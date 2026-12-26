/**
 * Actualizaciones de imágenes Docker (solo PVEMon). Solo avisa: no descarga ni actualiza nada.
 * Cada N horas (6, 12 o 24), por cada contenedor en marcha:
 *   1. pregunta al socket-proxy con qué imagen se creó (/containers/{id}/json) y qué digests tiene (/images/{id}/json, necesita IMAGES=1);
 *   2. pide al registro (HEAD, sin descargar) el digest actual de esa etiqueta;
 *   3. si no coincide, hay una imagen más nueva.
 * Avisos: UNO agrupado cuando aparece alguna actualización nueva (con TODAS las pendientes) y un recordatorio con la lista completa
 * cada X días mientras quede alguna sin actualizar (0 = no recordar).
 */
import type { FastifyBaseLogger } from 'fastify';
import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '../db/index.js';
import { dispatchAdmins, getSetting, setSetting, type AlertNote } from '../alerts/notify.js';
import { log, setLogger } from '../log.js';
import { containerImage, containerName, DockerError, imageDigests, listContainers, type Endpoint } from './client.js';
import { parseRef, remoteDigest, type ImageRef, type RemoteResult } from './registry.js';

const { elements, dockerEndpoints } = schema;

export interface UpCfg { enabled: boolean; everyHours: 6 | 12 | 24; remindDays: number; onlyMonitored: boolean; arcaneUrl: string }
export const UP_DEFAULT: UpCfg = { enabled: true, everyHours: 12, remindDays: 7, onlyMonitored: false, arcaneUrl: '' };
export const getUpCfg = (): UpCfg => ({ ...UP_DEFAULT, ...(getSetting<Partial<UpCfg>>('docker.updates') ?? {}) });
export const saveUpCfg = (c: UpCfg) => { setSetting('docker.updates', c); };

export type ItemStatus = 'ok' | 'update' | 'skip' | 'error';
export interface UpItem {
  elementId: string; name: string; guestId: string; guestName: string; image: string;
  status: ItemStatus; reason?: string; since?: number; checkedAt: number; remote?: string;
}
interface UpState {
  items: Record<string, UpItem>;
  guests: Record<string, { name: string; error?: string }>;
  notified: string[]; // contenedores ya avisados
  notifiedAt: number; runAt: number; running?: boolean;
  events: { id: string; start: number; end: number | null; count: number }[];
}
const EMPTY: UpState = { items: {}, guests: {}, notified: [], notifiedAt: 0, runAt: 0, events: [] };
const loadState = (): UpState => ({ ...EMPTY, ...(getSetting<Partial<UpState>>('docker.updates.state') ?? {}) });
const saveState = (s: UpState) => setSetting('docker.updates.state', s);

/** Para las pruebas */
export const _hooks = { remote: remoteDigest as (r: ImageRef) => Promise<RemoteResult>, dispatch: dispatchAdmins as (n: AlertNote[]) => Promise<void> };

const nowSec = () => Math.floor(Date.now() / 1000);
const DAY = 86400;

/* ───────── una pasada de comprobación ───────── */
let busy = false;

export async function checkUpdates(force = false): Promise<{ ok: boolean; message?: string }> {
  const cfg = getUpCfg();
  if (busy) return { ok: false, message: 'Ya hay una comprobación en curso' };
  if (!cfg.enabled && !force) return { ok: false, message: 'Desactivado' };
  busy = true;
  try {
    const prev = loadState();
    const now = nowSec();
    const next: UpState = { ...prev, items: {}, guests: {}, runAt: now };
    const remoteCache = new Map<string, Promise<RemoteResult>>();
    const remote = (ref: ImageRef) => {
      const k = `${ref.host}/${ref.repo}:${ref.tag}`;
      let p = remoteCache.get(k); if (!p) { p = _hooks.remote(ref); remoteCache.set(k, p); } return p;
    };

    const eps = db.select({ ep: dockerEndpoints, g: elements }).from(dockerEndpoints)
      .innerJoin(elements, eq(elements.id, dockerEndpoints.elementId))
      .where(and(eq(dockerEndpoints.enabled, true), eq(elements.missing, false))).all();

    for (const { ep, g } of eps) {
      const guestName = g.alias ?? g.name;
      if (g.status !== 'running') { next.guests[g.id] = { name: guestName, error: 'La máquina está apagada' }; keepOld(prev, next, g.id); continue; }
      const endpoint: Endpoint = { host: ep.host, port: ep.port };
      const kids = db.select().from(elements).where(and(eq(elements.parentId, g.id), eq(elements.kind, 'docker'), eq(elements.missing, false))).all()
        .filter((k) => !cfg.onlyMonitored || k.monitored);
      next.guests[g.id] = { name: guestName };
      let list;
      try { list = await listContainers(endpoint); }
      catch (e) { next.guests[g.id]!.error = (e as Error).message; keepOld(prev, next, g.id); continue; }
      const idByName = new Map(list.filter((c) => c.State === 'running').map((c) => [containerName(c), c.Id]));

      for (const el of kids) {
        const cid = idByName.get(el.externalId);
        if (!cid) continue; // parado: no se comprueba
        const base = { elementId: el.id, name: el.alias ?? el.name, guestId: g.id, guestName, checkedAt: now };
        const put = (it: Omit<UpItem, keyof typeof base | 'image'> & { image?: string }) => {
          const old = prev.items[el.id];
          // un fallo pasajero (registro caído, límite de consultas…) no borra una actualización ya conocida: así no se avisa dos veces
          next.items[el.id] = it.status === 'error' && old?.status === 'update' ? { ...old, checkedAt: now } : { ...base, image: it.image ?? '', ...it };
        };
        try {
          const { ref, imageId } = await containerImage(endpoint, cid);
          const parsed = parseRef(ref);
          if ('skip' in parsed) { put({ image: ref, status: 'skip', reason: parsed.skip === 'pinned' ? 'Imagen fijada por digest' : 'Imagen local o sin nombre' }); continue; }
          const local = await imageDigests(endpoint, imageId);
          if (!local.length) { put({ image: ref, status: 'skip', reason: 'Imagen construida en local o sin digest' }); continue; }
          const r = await remote(parsed);
          if (!r.ok) { put({ image: ref, status: r.kind === 'private' || r.kind === 'notfound' ? 'skip' : 'error', reason: r.message }); continue; }
          if (local.includes(r.digest)) { put({ image: ref, status: 'ok', remote: r.digest }); continue; }
          const was = prev.items[el.id];
          put({ image: ref, status: 'update', remote: r.digest, since: was?.status === 'update' && was.remote === r.digest ? (was.since ?? now) : now });
        } catch (e) {
          const msg = (e as Error).message;
          if (e instanceof DockerError && /IMAGES=1/.test(msg)) { next.guests[g.id]!.error = msg; keepOld(prev, next, g.id); break; } // sin permiso en este socket-proxy: no insistir y conservar lo que se sabía
          put({ image: '', status: 'error', reason: msg });
        }
      }
    }

    await decide(cfg, prev, next, now, force);
    next.running = false;
    saveState(next);
    return { ok: true };
  } catch (e) {
    log.warn({ err: (e as Error).message }, 'Docker: comprobación de actualizaciones falló');
    return { ok: false, message: (e as Error).message };
  } finally { busy = false; }
}

/** Si una máquina no se pudo consultar, se conserva lo último que se sabía de sus contenedores (sin avisar de nuevo). */
function keepOld(prev: UpState, next: UpState, guestId: string) {
  for (const [k, it] of Object.entries(prev.items)) if (it.guestId === guestId) next.items[k] = it;
}

/* ───────── avisos: uno al aparecer algo nuevo (con todas las pendientes) y recordatorio periódico ───────── */
async function decide(cfg: UpCfg, prev: UpState, next: UpState, now: number, manual: boolean) {
  const pend = Object.values(next.items).filter((i) => i.status === 'update');
  const ids = new Set(pend.map((i) => i.elementId));
  const notified = prev.notified.filter((id) => ids.has(id)); // lo ya actualizado deja de contar
  const fresh = pend.filter((i) => !notified.includes(i.elementId));
  next.notified = notified; next.notifiedAt = prev.notifiedAt; next.events = prev.events;

  const open = next.events.find((e) => e.end === null);
  if (!pend.length) { if (open) open.end = now; next.notified = []; return; }
  if (!open) next.events.unshift({ id: randomUUID(), start: now, end: null, count: pend.length });
  else open.count = pend.length;
  next.events = next.events.slice(0, 30);

  const remind = cfg.remindDays > 0 && now - prev.notifiedAt >= cfg.remindDays * DAY;
  if (!fresh.length && !remind) return;
  // la primera pasada tras activar la función no se llama «recordatorio»; si solo toca recordar, se dice
  const reminder = fresh.length === 0;
  if (manual && reminder) return; // «Comprobar ahora» no repite avisos
  await send(pend, reminder);
  next.notified = pend.map((i) => i.elementId); next.notifiedAt = now;
}

const MAX_LINES = 15;
export function buildNote(pend: UpItem[], reminder: boolean): AlertNote {
  const sorted = [...pend].sort((a, b) => a.guestName.localeCompare(b.guestName) || a.name.localeCompare(b.name));
  const lines = sorted.slice(0, MAX_LINES).map((i) => `• ${i.name} (${i.guestName}) · ${i.image}`);
  const head = pend.length === 1 ? '1 contenedor tiene una imagen más nueva:' : `${pend.length} contenedores tienen una imagen más nueva:`;
  return {
    eventId: randomUUID(), tag: 'docker-updates', state: 'firing', severity: 'warning', elementId: 'docker-updates',
    title: reminder ? '📦 Recordatorio: contenedores pendientes de actualizar' : '📦 Actualizaciones de contenedores disponibles',
    text: head + '\n' + lines.join('\n') + (pend.length > MAX_LINES ? `\n… y ${pend.length - MAX_LINES} más` : ''),
    path: 'Docker',
  };
}
async function send(pend: UpItem[], reminder: boolean) {
  try { await _hooks.dispatch([buildNote(pend, reminder)]); } catch (e) { log.warn({ err: (e as Error).message }, 'aviso de actualizaciones Docker falló'); }
}

/* ───────── lo que ve la pantalla ───────── */
export function updatesSummary() {
  const c = getUpCfg(), s = loadState();
  const items = Object.values(s.items);
  return {
    config: c, runAt: s.runAt || null, running: busy,
    pending: items.filter((i) => i.status === 'update').sort((a, b) => a.guestName.localeCompare(b.guestName) || a.name.localeCompare(b.name)),
    counts: { ok: items.filter((i) => i.status === 'ok').length, update: items.filter((i) => i.status === 'update').length, skip: items.filter((i) => i.status === 'skip').length, error: items.filter((i) => i.status === 'error').length },
    byElement: Object.fromEntries(items.map((i) => [i.elementId, { status: i.status, reason: i.reason, since: i.since, image: i.image }])),
    skipped: items.filter((i) => i.status === 'skip' || i.status === 'error').map((i) => ({ elementId: i.elementId, name: i.name, guestName: i.guestName, image: i.image, status: i.status, reason: i.reason })),
    guests: Object.entries(s.guests).map(([id, g]) => ({ id, ...g })),
    notifiedAt: s.notifiedAt || null,
  };
}
/** Aviso abierto mientras haya contenedores pendientes (para la lista de Alertas). */
export function activeUpdateEvent() {
  const s = loadState(); const e = s.events.find((x) => x.end === null);
  if (!e) return null;
  const n = Object.values(s.items).filter((i) => i.status === 'update').length;
  return n ? { id: e.id, start: e.start, count: n } : null;
}

/* ───────── arranque ───────── */
export function startDockerUpdates(logger: FastifyBaseLogger): () => void {
  setLogger(logger);
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    const c = getUpCfg(); if (!c.enabled) return;
    const s = loadState();
    if (nowSec() - s.runAt >= c.everyHours * 3600 - 60) await checkUpdates();
  };
  const first = setTimeout(() => void tick(), 90_000); // sin prisa tras arrancar; si se reinicia a menudo no repite: lo marca runAt
  const t = setInterval(() => void tick(), 10 * 60_000);
  return () => { stopped = true; clearTimeout(first); clearInterval(t); };
}
