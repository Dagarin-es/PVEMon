import type { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';
import QRCode from 'qrcode';
import { z } from 'zod';
import { createDevice, deleteDevice, devicesOf, isDeviceSession, SESSION_UA_PREFIX, verifyDevice } from '../api/devices.js';
import { audit } from '../auth/audit.js';
import { requireAuth } from '../auth/guard.js';
import { COOKIE_NAME, SESSION_TTL_SEC, createSession } from '../auth/sessions.js';
import { db, schema } from '../db/index.js';
import { publicUser } from './auth.js';

const { users } = schema;

export const deviceRoutes: FastifyPluginAsync = async (app) => {
  const own = async (req: Parameters<typeof requireAuth>[0], reply: Parameters<typeof requireAuth>[1]) => {
    await requireAuth(req, reply);
    if (reply.sent) return;
    if (isDeviceSession(req.sessionId)) return reply.code(403).send({ error: 'Desde un dispositivo no se pueden gestionar dispositivos: entra con tu contraseña' });
  };

  app.get('/devices', { preHandler: own }, async (req) => ({ devices: devicesOf(req.user!.id) }));

  const createBody = z.object({ name: z.string().trim().min(1).max(60), origin: z.string().url().max(200) });
  app.post('/devices', { preHandler: own, config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req, reply) => {
    const b = createBody.safeParse(req.body);
    if (!b.success || !/^https?:$/.test(new URL(b.data.origin).protocol)) return reply.code(400).send({ error: 'Datos no válidos' });
    if (devicesOf(req.user!.id).length >= 10) return reply.code(400).send({ error: 'Máximo 10 dispositivos por usuario' });
    const { id, token } = createDevice(req.user!.id, b.data.name);
    audit(req.user!.id, 'device.create', b.data.name);
    const url = new URL(b.data.origin).origin;
    // Enlace de emparejado: lo escanea la app. Lleva la dirección y el código.
    const link = `atalaya://pair?u=${encodeURIComponent(url)}&t=${token}`;
    return { id, token, url, link, svg: await QRCode.toString(link, { type: 'svg', margin: 1 }) };
  });

  app.delete('/devices/:id', { preHandler: own }, async (req, reply) => {
    const { id } = z.object({ id: z.string().max(64) }).parse(req.params);
    if (!deleteDevice(req.user!.id, id)) return reply.code(404).send({ error: 'No existe ese dispositivo' });
    audit(req.user!.id, 'device.delete', id);
    return { ok: true };
  });

  /** Canje del código del dispositivo por una sesión (cookie), como si hubiera entrado con contraseña. */
  app.post('/auth/device', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (req, reply) => {
    const b = z.object({ token: z.string().max(100) }).safeParse(req.body);
    const d = b.success ? verifyDevice(b.data.token, req.ip) : null;
    const user = d ? db.select().from(users).where(eq(users.id, d.userId)).get() : null;
    if (!d || !user || user.disabled) {
      audit(null, 'device.fail', undefined, { ip: req.ip });
      return reply.code(401).send({ error: 'Dispositivo no autorizado' });
    }
    // Una sola sesión viva por dispositivo: cada vez que la app abre se renueva, y la anterior se cierra
    db.delete(schema.sessions).where(eq(schema.sessions.userAgent, SESSION_UA_PREFIX + d.id)).run();
    const token = createSession(user.id, SESSION_UA_PREFIX + d.id);
    audit(user.id, 'device.login', d.name, { ip: req.ip });
    reply.setCookie(COOKIE_NAME, token, { httpOnly: true, sameSite: 'strict', secure: 'auto', path: '/', maxAge: SESSION_TTL_SEC });
    return { user: publicUser(user), device: d.name };
  });
};
