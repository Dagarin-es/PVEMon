import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { audit } from '../auth/audit.js';
import { requireAdmin } from '../auth/guard.js';
import { decrypt } from '../crypto.js';
import { CS_DEFAULT, cleanUrl, csBrief, csSummary, encKey, getCsConfig, pollCapi, pollDecisions, pollHealth, saveCsConfig, testConn, validUrl } from '../crowdsec/monitor.js';

const body = z.object({
  enabled: z.boolean(), url: z.string().max(300), key: z.string().max(300).optional(),
  decisionsEvery: z.number().int().min(1).max(15), historyDays: z.number().int().min(7).max(90),
  ownIps: z.string().max(500), spikeCount: z.number().int().min(1).max(10000), spikeMinutes: z.number().int().min(1).max(120),
  alerts: z.object({ down: z.boolean(), spike: z.boolean(), self: z.boolean(), scenario: z.boolean(), nodata: z.boolean() }),
});

/** Seguridad · CrowdSec (solo PVEMon). Todo es de administrador: enseña IPs bloqueadas y la configuración. */
export const crowdsecRoutes: FastifyPluginAsync = async (app) => {
  app.get('/crowdsec', { preHandler: requireAdmin }, async () => csSummary());

  /** Cifras para la ficha «Seguridad» de los kioscos (sin IP). */
  app.get('/crowdsec/brief', { preHandler: requireAdmin }, async () => csBrief());

  app.get('/crowdsec/config', { preHandler: requireAdmin }, async () => {
    const c = getCsConfig();
    return { ...c, keyEnc: undefined, hasKey: !!c.keyEnc, defaults: CS_DEFAULT };
  });

  app.put('/crowdsec/config', { preHandler: requireAdmin }, async (req, reply) => {
    const b = body.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    const old = getCsConfig();
    const url = cleanUrl(b.data.url);
    if (b.data.enabled && !validUrl(url)) return reply.code(400).send({ error: 'La dirección debe empezar por http:// o https://' });
    const keyEnc = b.data.key ? encKey(b.data.key.trim()) : old.keyEnc;
    if (b.data.enabled && !keyEnc) return reply.code(400).send({ error: 'Falta la clave de bouncer' });
    const { key: _k, ...rest } = b.data;
    saveCsConfig({ ...rest, url, keyEnc });
    audit(req.user!.id, 'crowdsec.config', url, { enabled: b.data.enabled, keyChanged: !!b.data.key });
    return { ok: true };
  });

  /** Prueba con lo escrito en el formulario; si la clave se deja en blanco usa la guardada */
  app.post('/crowdsec/test', { preHandler: requireAdmin, config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req, reply) => {
    const b = z.object({ url: z.string().max(300), key: z.string().max(300).optional() }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    const c = getCsConfig();
    const key = b.data.key?.trim() || (c.keyEnc ? decrypt(c.keyEnc) : null);
    return testConn(cleanUrl(b.data.url), key);
  });

  /** Consulta ahora (los bloqueos siempre; la lista de la comunidad, como mucho una vez por hora) */
  app.post('/crowdsec/refresh', { preHandler: requireAdmin, config: { rateLimit: { max: 12, timeWindow: '1 minute' } } }, async () => {
    const c = getCsConfig();
    await pollHealth(c); await pollDecisions(c); await pollCapi(c, true);
    return csSummary();
  });
};
