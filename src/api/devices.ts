/**
 * Dispositivos autorizados (la app de Android, etc.). Cada dispositivo tiene un código largo que se enseña UNA vez al crearlo;
 * en la BD solo se guarda su hash. El código se canjea por una sesión normal del usuario que lo creó (POST /api/auth/device).
 * Quitar el dispositivo borra también sus sesiones abiertas: la app deja de funcionar al momento.
 * Las sesiones de un dispositivo no pueden cambiar la contraseña, el 2FA ni gestionar dispositivos (eso exige entrar con contraseña).
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { getSetting, setSetting } from '../alerts/notify.js';
import { db, schema } from '../db/index.js';

export interface Device { id: string; userId: string; name: string; hash: string; prefix: string; createdAt: number; lastUsedAt: number | null; lastIp: string | null }

const KEY = 'devices.tokens';
const hashOf = (t: string) => createHash('sha256').update(t).digest('hex');
const all = (): Device[] => getSetting<Device[]>(KEY) ?? [];
const nowSec = () => Math.floor(Date.now() / 1000);
export const SESSION_UA_PREFIX = 'dispositivo:';

export const devicesOf = (userId: string) => all().filter((d) => d.userId === userId).map(({ hash: _h, ...d }) => d);

export function createDevice(userId: string, name: string): { id: string; token: string } {
  const token = 'pvd_' + randomBytes(24).toString('base64url');
  const d: Device = { id: crypto.randomUUID(), userId, name, hash: hashOf(token), prefix: token.slice(0, 8), createdAt: nowSec(), lastUsedAt: null, lastIp: null };
  setSetting(KEY, [...all(), d]);
  return { id: d.id, token };
}

/** Quita un dispositivo del usuario y cierra sus sesiones. */
export function deleteDevice(userId: string, id: string): boolean {
  const cur = all();
  const next = cur.filter((d) => !(d.id === id && d.userId === userId));
  if (next.length === cur.length) return false;
  setSetting(KEY, next);
  db.delete(schema.sessions).where(eq(schema.sessions.userAgent, SESSION_UA_PREFIX + id)).run();
  return true;
}

/** Al borrar un usuario se van también sus dispositivos. */
export function deleteUserDevices(userId: string) {
  for (const d of all().filter((x) => x.userId === userId)) deleteDevice(userId, d.id);
}

export function verifyDevice(raw: string, ip: string): Device | null {
  if (!/^pvd_[A-Za-z0-9_-]{20,80}$/.test(raw)) return null;
  const h = Buffer.from(hashOf(raw), 'hex');
  const found = all().find((d) => { const b = Buffer.from(d.hash, 'hex'); return b.length === h.length && timingSafeEqual(b, h); });
  if (!found) return null;
  const now = nowSec();
  setSetting(KEY, all().map((d) => (d.id === found.id ? { ...d, lastUsedAt: now, lastIp: ip } : d)));
  return found;
}

/** ¿La sesión viene de un dispositivo (y no de entrar con contraseña)? */
export function isDeviceSession(sessionId: string | null): boolean {
  if (!sessionId) return false;
  const r = db.select({ ua: schema.sessions.userAgent }).from(schema.sessions).where(eq(schema.sessions.id, sessionId)).get();
  return !!r?.ua?.startsWith(SESSION_UA_PREFIX);
}
