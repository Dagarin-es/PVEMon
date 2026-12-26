import { and, desc, eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { allowedElementIds } from '../auth/access.js';
import { audit } from '../auth/audit.js';
import { requireAdmin, requireAuth } from '../auth/guard.js';
import { describeValue, pathOf } from '../alerts/engine.js';
import { db, schema } from '../db/index.js';
import { EDITION } from '../edition.js';
import { csSummary } from '../crowdsec/monitor.js';
import { activeUpdateEvent } from '../docker/updates.js';

const { alertRules, alertEvents, elements } = schema;

const ruleBody = z.object({
  enabled: z.boolean().optional(),
  threshold: z.number().int().min(0).max(1_000_000_000).optional(),
  forSeconds: z.number().int().min(0).max(86_400).optional(),
  severity: z.enum(['warning', 'critical']).optional(),
});

/** Alertas abiertas, pospuestas y resueltas que puede ver un usuario (la web y el widget de Atalaya). */
export function listAlerts(user: { id: string; role: string }) {
  const allowed = allowedElementIds(user);
  const els = new Map(db.select().from(elements).all().map((e) => [e.id, e]));
  const rules = new Map(db.select().from(alertRules).all().map((r) => [r.id, r]));
  const visible = (e: { elementId: string }) => allowed === null || allowed.has(e.elementId);
  const shape = (e: typeof alertEvents.$inferSelect) => {
    const el = els.get(e.elementId);
    const rule = rules.get(e.ruleId);
    return {
      id: e.id, state: e.state, severity: rule?.severity ?? 'warning', ruleName: rule?.name ?? '',
      elementId: e.elementId, elementName: el?.alias ?? el?.name ?? '?', kind: el?.kind ?? '',
      path: el ? pathOf(el, els) : '', text: rule ? describeValue(rule, Number(e.value), e.elementId) : '',
      startedAt: e.startedAt, resolvedAt: e.resolvedAt, snoozedUntil: e.snoozedUntil,
    };
  };
  const active = db.select().from(alertEvents).where(eq(alertEvents.state, 'firing')).orderBy(desc(alertEvents.startedAt)).all();
  const recent = db.select().from(alertEvents).where(eq(alertEvents.state, 'resolved')).orderBy(desc(alertEvents.resolvedAt)).limit(100).all();
  const now = Math.floor(Date.now() / 1000);
  const isSnoozed = (e: typeof alertEvents.$inferSelect) => (e.snoozedUntil ?? 0) > now;
  // Seguridad (CrowdSec): sus avisos no cuelgan de ningún nodo; los ven los administradores y salen en la misma lista
  const cs = EDITION === 'pvemon' && user.role === 'admin' ? csSummary().events : { active: [], recent: [] };
  const csShape = (e: (typeof cs.active)[number]) => ({
    id: e.id, state: e.end ? 'resolved' : 'firing', severity: e.severity, ruleName: e.title, elementId: 'crowdsec', elementName: 'CrowdSec', kind: 'crowdsec',
    path: 'Seguridad', text: e.text, startedAt: e.start, resolvedAt: e.end, snoozedUntil: null,
  });
  // Docker: mientras haya contenedores con imagen nueva sale un aviso abierto (solo administradores)
  const up = EDITION === 'pvemon' && user.role === 'admin' ? activeUpdateEvent() : null;
  const upShape = up ? [{
    id: up.id, state: 'firing', severity: 'warning', ruleName: up.count === 1 ? '1 contenedor con imagen nueva' : `${up.count} contenedores con imagen nueva`,
    elementId: 'docker-updates', elementName: 'Docker', kind: 'docker-updates', path: 'Docker', text: 'Hay actualizaciones de imágenes pendientes', startedAt: up.start, resolvedAt: null, snoozedUntil: null,
  }] : [];
  return {
    active: [...upShape, ...cs.active.map(csShape), ...active.filter(visible).filter((e) => !isSnoozed(e)).map(shape)],
    snoozed: active.filter(visible).filter(isSnoozed).map(shape),
    recent: [...cs.recent.map(csShape), ...recent.filter(visible).map(shape)].sort((a, b) => (b.resolvedAt ?? 0) - (a.resolvedAt ?? 0)).slice(0, 50),
  };
}

export const alertRoutes: FastifyPluginAsync = async (app) => {
  /** Alertas abiertas y las últimas resueltas. Un Monitor solo ve las de lo que tiene asignado. */
  app.get('/alerts', { preHandler: requireAuth }, async (req) => listAlerts(req.user!));

  /** Pospone una alerta abierta (minutos; 0 = quitar el aplazamiento). Mientras dura no cuenta como activa ni avisa. */
  app.post<{ Params: { id: string } }>('/alerts/:id/snooze', { preHandler: requireAdmin }, async (req, reply) => {
    const b = z.object({ minutes: z.number().int().min(0).max(60 * 24 * 30) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    const ev = db.select().from(alertEvents).where(eq(alertEvents.id, req.params.id)).get();
    if (!ev || ev.state !== 'firing') return reply.code(404).send({ error: 'Esa alerta ya no está activa' });
    const until = b.data.minutes > 0 ? Math.floor(Date.now() / 1000) + b.data.minutes * 60 : null;
    // también las anteriores de la misma regla y elemento, para que no «herede» un aplazamiento viejo al reabrirse
    db.update(alertEvents).set({ snoozedUntil: until }).where(and(eq(alertEvents.ruleId, ev.ruleId), eq(alertEvents.elementId, ev.elementId))).run();
    audit(req.user!.id, until ? 'alert.snooze' : 'alert.unsnooze', ev.elementId, { minutes: b.data.minutes });
    return { ok: true, snoozedUntil: until };
  });

  app.get('/alert-rules', { preHandler: requireAdmin }, async () => ({
    rules: db.select().from(alertRules).all().map((r) => ({
      id: r.id, name: r.name, metricKey: r.metricKey, operator: r.operator, threshold: r.threshold,
      forSeconds: r.forSeconds, severity: r.severity, enabled: r.enabled,
    })),
  }));

  app.put<{ Params: { id: string } }>('/alert-rules/:id', { preHandler: requireAdmin }, async (req, reply) => {
    const b = ruleBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    const rule = db.select().from(alertRules).where(eq(alertRules.id, req.params.id)).get();
    if (!rule) return reply.code(404).send({ error: 'Regla no encontrada' });
    if (Object.keys(b.data).length > 0) db.update(alertRules).set(b.data).where(eq(alertRules.id, rule.id)).run();
    audit(req.user!.id, 'alert-rule.update', rule.name, b.data);
    return { ok: true };
  });
};
