import { eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { verifyDevice } from '../api/devices.js';
import { audit } from '../auth/audit.js';
import { allowedElementIds } from '../auth/access.js';
import { db, schema } from '../db/index.js';
import { EDITION } from '../edition.js';
import { listAlerts } from './alerts.js';

const { users, elements, servers, backupStatus } = schema;

/**
 * Resumen para los widgets de Atalaya. Se autentica con el código del dispositivo en cada petición y NO abre sesión:
 * canjear el código (/auth/device) cerraría la sesión que tiene abierta la app. Solo lectura y solo lo que ve el usuario.
 */
export const widgetRoutes: FastifyPluginAsync = async (app) => {
  app.post('/widget', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (req, reply) => {
    const b = z.object({ token: z.string().max(100) }).safeParse(req.body);
    const d = b.success ? verifyDevice(b.data.token, req.ip) : null;
    const user = d ? db.select().from(users).where(eq(users.id, d.userId)).get() : null;
    if (!d || !user || user.disabled) {
      audit(null, 'device.fail', undefined, { ip: req.ip });
      return reply.code(401).send({ error: 'Dispositivo no autorizado' });
    }

    const allowed = allowedElementIds(user);
    const seen = db.select().from(elements).all().filter((e) => !e.missing && (allowed === null || (allowed.has(e.id) && e.monitored)));
    const conn = new Map(db.select().from(servers).all().map((s) => [s.id, s]));
    const name = (e: (typeof seen)[number]) => e.alias ?? e.name;
    const up = (e: (typeof seen)[number]) => e.status === 'running' && conn.get(e.serverId)?.status !== 'offline';
    const count = (list: typeof seen) => ({ up: list.filter(up).length, total: list.length });
    const pct = (v: number | undefined) => (v == null ? null : Math.min(100, Math.max(0, Math.round(v))));

    // Temperatura: solo si es reciente (sin acceso SSH deja de llegar y no hay que enseñar una vieja)
    const fresh = (v: { ts: number; value: number } | undefined) => (v && Date.now() / 1000 - v.ts < 600 ? Math.round(v.value) : null);
    // Los parados, con su nombre (máximo 8): los widgets grandes los listan
    const stopped = (list: typeof seen) => list.filter((e) => !up(e)).slice(0, 8).map((e) => ({ name: name(e), kind: e.kind }));
    const docker = EDITION === 'pvemon' ? seen.filter((e) => e.kind === 'docker' && e.monitored) : [];

    const nodes = EDITION === 'pvemon' ? seen.filter((e) => e.kind === 'node' && conn.get(e.serverId)?.kind !== 'mail') : [];
    const guests = EDITION === 'pvemon' ? seen.filter((e) => (e.kind === 'vm' || e.kind === 'lxc') && e.monitored) : [];

    // Mismas copias que las fichas del kiosko
    const bk = new Map(db.select().from(backupStatus).all().map((r) => [r.elementId, r]));
    const copies = seen.filter((e) => bk.has(e.id) && (e.kind === 'backup' || (['vm', 'lxc', 'docker'].includes(e.kind) && e.monitored)));
    const bad = copies.filter((e) => ['error', 'stale'].includes(bk.get(e.id)!.state));

    const active = listAlerts(user).active;

    return {
      app: EDITION,
      at: Math.floor(Date.now() / 1000),
      nodes: EDITION === 'pvemon' ? {
        ...count(nodes),
        list: nodes.slice(0, 6).map((e) => {
          const m = app.metrics.latest(e.id, ['cpu.usage', 'mem.usage', 'disk.usage', 'temp.cpu']);
          return {
            name: name(e), up: up(e), cpu: pct(m['cpu.usage']?.value), mem: pct(m['mem.usage']?.value),
            disk: pct(m['disk.usage']?.value), temp: fresh(m['temp.cpu']),
          };
        }),
      } : null,
      guests: EDITION === 'pvemon' ? { ...count(guests), stopped: stopped(guests) } : null,
      docker: EDITION === 'pvemon' ? { ...count(docker), stopped: stopped(docker) } : null,
      backups: {
        ok: copies.filter((e) => bk.get(e.id)!.state === 'ok').length,
        total: copies.length,
        bad: bad.length,
        list: bad.slice(0, 6).map((e) => ({ name: name(e), state: bk.get(e.id)!.state, lastOkAt: bk.get(e.id)!.lastOkAt ?? null })),
      },
      alerts: {
        total: active.length,
        list: active.slice(0, 8).map((a) => ({ severity: a.severity, elementName: a.elementName, title: a.ruleName })),
      },
    };
  });
};
