/**
 * Seguridad · CrowdSec (solo PVEMon).
 * Lee la API local (LAPI) de CrowdSec con una clave de «bouncer» (solo lectura, la pone el administrador en Ajustes, cifrada):
 *  - GET /health                                   cada 1 min (ligero)
 *  - GET /v1/decisions?origins=crowdsec,cscli      cada 5 min por defecto (1–15): IPs bloqueadas por TU CrowdSec
 *  - GET /v1/decisions?origins=CAPI                cada 6 h como mucho: solo se guarda el NÚMERO (la lista de la comunidad pesa varios MB)
 * Guarda un historial propio por horas (30 días por defecto) y avisa de: CrowdSec caído, pico de bloqueos, bloqueo de una IP propia,
 * motivo nuevo (desactivada por defecto) y falta de datos / clave no válida.
 */
import type { FastifyBaseLogger } from 'fastify';
import { randomUUID } from 'node:crypto';
import { request } from 'undici';
import { dispatchAdmins, getSetting, setSetting } from '../alerts/notify.js';
import { decrypt, encrypt } from '../crypto.js';
import { log, setLogger } from '../log.js';
import type { AlertNote } from '../alerts/notify.js';

export interface CsConfig {
  enabled: boolean; url: string; keyEnc: string | null;
  decisionsEvery: number; // minutos (1–15)
  historyDays: number; // 7–90
  ownIps: string; // IPs o rangos (a.b.c.d o a.b.c.d/nn) separados por comas; las privadas (LAN) cuentan siempre
  spikeCount: number; // IPs nuevas…
  spikeMinutes: number; // …en estos minutos
  alerts: { down: boolean; spike: boolean; self: boolean; scenario: boolean; nodata: boolean };
}
export const CS_DEFAULT: CsConfig = {
  enabled: false, url: '', keyEnc: null, decisionsEvery: 5, historyDays: 30, ownIps: '', spikeCount: 15, spikeMinutes: 10,
  alerts: { down: true, spike: true, self: true, scenario: false, nodata: true },
};
export const getCsConfig = (): CsConfig => {
  const c = getSetting<Partial<CsConfig>>('crowdsec') ?? {};
  return { ...CS_DEFAULT, ...c, alerts: { ...CS_DEFAULT.alerts, ...(c.alerts ?? {}) } };
};
export const saveCsConfig = (c: CsConfig) => { setSetting('crowdsec', c); poke(); };
export const encKey = (k: string) => encrypt(k);

export interface Decision { ip: string; scenario: string; type: string; origin: string; scope: string; until: number }
interface Hist { h: number; n: number; a: number } // hora (s, redondeada), IPs nuevas, activas al final de esa hora
interface Ev { id: string; kind: Kind; severity: 'warning' | 'critical'; title: string; text: string; start: number; end: number | null }
type Kind = 'down' | 'spike' | 'self' | 'scenario' | 'nodata';

const nowSec = () => Math.floor(Date.now() / 1000);
const HOUR = 3600;
const CAPI_EVERY = 6 * HOUR;

/* ───────── estado en memoria (el historial y los avisos se guardan en la BD) ───────── */
const S = {
  up: null as boolean | null, healthAt: 0, healthErr: null as string | null, downSince: 0,
  keyOk: null as boolean | null, decAt: 0, decErr: null as string | null, noDataSince: 0,
  decisions: [] as Decision[], ids: new Set<string>(), baseline: false,
  newEvents: [] as { ts: number; n: number }[],
  last: null as { ip: string; scenario: string; ts: number } | null,
  capi: null as { count: number; at: number; kb: number } | null,
  stats: { ms: 0, kb: 0, polls: 0 },
  events: [] as Ev[], hist: [] as Hist[], scenarios: {} as Record<string, number>,
};
let loaded = false;
const load = () => {
  if (loaded) return; loaded = true;
  S.events = getSetting<Ev[]>('crowdsec.events') ?? [];
  S.hist = getSetting<Hist[]>('crowdsec.hist') ?? [];
  S.scenarios = getSetting<Record<string, number>>('crowdsec.scen') ?? {};
  S.capi = getSetting<typeof S.capi>('crowdsec.capi') ?? null;
};

/* ───────── cliente LAPI ───────── */
export const cleanUrl = (u: string) => u.trim().replace(/\/+$/, '');
export const validUrl = (u: string) => { try { const p = new URL(u); return p.protocol === 'http:' || p.protocol === 'https:'; } catch { return false; } };

async function lapi(url: string, key: string | null, path: string): Promise<{ status: number; body: string; bytes: number }> {
  const res = await request(cleanUrl(url) + path, {
    method: 'GET', headers: key ? { 'X-Api-Key': key, 'user-agent': 'pvemon' } : { 'user-agent': 'pvemon' },
    headersTimeout: 10_000, bodyTimeout: 30_000,
  });
  const body = await res.body.text();
  return { status: res.statusCode, body, bytes: Buffer.byteLength(body) };
}

/** «3h59m59.12s», «45m», «30s»… → segundos */
export function parseDur(s: unknown): number {
  if (typeof s !== 'string') return 0;
  let t = 0; const m = s.matchAll(/(-?\d+(?:\.\d+)?)(h|m|s|ms)/g);
  for (const x of m) { const v = Number(x[1]); t += x[2] === 'h' ? v * 3600 : x[2] === 'm' ? v * 60 : x[2] === 's' ? v : v / 1000; }
  return Math.max(0, Math.round(t));
}

export function parseDecisions(body: string, now = nowSec()): Decision[] {
  let j: unknown; try { j = JSON.parse(body); } catch { return []; }
  if (!Array.isArray(j)) return []; // sin bloqueos CrowdSec responde «null»
  const out: Decision[] = [];
  for (const d of j as Record<string, unknown>[]) {
    if (d.simulated === true) continue;
    out.push({
      ip: String(d.value ?? '').slice(0, 64), scenario: String(d.scenario ?? '?').replace(/^crowdsecurity\//, '').slice(0, 80),
      type: String(d.type ?? 'ban'), origin: String(d.origin ?? ''), scope: String(d.scope ?? 'Ip'), until: now + parseDur(d.duration),
    });
  }
  return out;
}

/* IPs propias: privadas (LAN) siempre; más las que indique el administrador */
const ip4 = (s: string) => { const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s); return m && m.slice(1).every((x) => Number(x) < 256) ? (((+m[1]! << 24) | (+m[2]! << 16) | (+m[3]! << 8) | +m[4]!) >>> 0) : null; };
export function isOwn(ip: string, own: string): boolean {
  const a = ip4(ip.split('/')[0]!);
  if (a === null) return false;
  const top = a >>> 24, sec = (a >>> 16) & 255;
  if (top === 10 || top === 127 || (top === 192 && sec === 168) || (top === 172 && sec >= 16 && sec <= 31) || (top === 169 && sec === 254)) return true;
  for (const part of own.split(',').map((x) => x.trim()).filter(Boolean)) {
    const [b, bits] = part.split('/'); const n = ip4(b ?? ''); if (n === null) continue;
    const len = bits === undefined ? 32 : Math.min(32, Math.max(0, Number(bits)));
    const mask = len === 0 ? 0 : (~0 << (32 - len)) >>> 0;
    if (((a & mask) >>> 0) === ((n & mask) >>> 0)) return true;
  }
  return false;
}

/* ───────── avisos (propios: no cuelgan de ningún nodo) ───────── */
const ICON = { critical: '🔴', warning: '🟠' } as const;
const open = new Map<Kind, Ev>();
const clearSince = new Map<Kind, number>();
const persistEv = () => setSetting('crowdsec.events', S.events.slice(0, 60));

async function raise(kind: Kind, severity: Ev['severity'], title: string, text: string) {
  const cur = open.get(kind);
  clearSince.delete(kind);
  if (cur) { cur.text = text; return; }
  const ev: Ev = { id: randomUUID(), kind, severity, title, text, start: nowSec(), end: null };
  open.set(kind, ev); S.events.unshift(ev); persistEv();
  await notify(ev, 'firing');
}
async function clear(kind: Kind, grace = 60) {
  const cur = open.get(kind); if (!cur) return;
  const t = clearSince.get(kind) ?? nowSec(); clearSince.set(kind, t);
  if (nowSec() - t < grace) return;
  cur.end = nowSec(); open.delete(kind); clearSince.delete(kind); persistEv();
  await notify(cur, 'resolved');
}
async function notify(ev: Ev, state: 'firing' | 'resolved') {
  const n: AlertNote = {
    eventId: ev.id, tag: 'crowdsec|' + ev.kind, state, severity: ev.severity, elementId: 'crowdsec',
    title: state === 'firing' ? `${ICON[ev.severity]} CrowdSec: ${ev.title}` : `✅ CrowdSec: ${ev.title} · resuelto`,
    text: state === 'firing' ? ev.text : 'Recuperado', path: 'Seguridad',
  };
  try { await dispatchAdmins([n]); } catch (e) { log.warn({ err: (e as Error).message }, 'aviso de CrowdSec falló'); }
}
/** Para el aviso «sin conexión»: se cierra cuando todo vuelve */
const nowOpen = () => [...open.values()];

/* ───────── sondeo ───────── */
let busyH = false, busyD = false, busyC = false;
const key = (c: CsConfig) => (c.keyEnc ? decrypt(c.keyEnc) : null);

export async function pollHealth(c = getCsConfig()): Promise<void> {
  if (busyH || !c.enabled || !validUrl(c.url)) return;
  busyH = true;
  try {
    const r = await lapi(c.url, null, '/health');
    S.up = r.status === 200; S.healthErr = S.up ? null : `Respuesta ${r.status}`;
  } catch (e) { S.up = false; S.healthErr = (e as Error).message; }
  finally { busyH = false; }
  S.healthAt = nowSec();
  if (S.up) { S.downSince = 0; if (c.alerts.down) await clear('down', 60); }
  else {
    S.downSince ||= nowSec();
    if (c.alerts.down && nowSec() - S.downSince >= 180) await raise('down', 'critical', 'no responde', `La API de CrowdSec no responde desde hace ${Math.round((nowSec() - S.downSince) / 60)} min${S.healthErr ? ` (${S.healthErr})` : ''}`);
  }
}

function hourRow(ts: number): Hist {
  const h = Math.floor(ts / HOUR) * HOUR;
  let r = S.hist[S.hist.length - 1];
  if (!r || r.h !== h) { r = { h, n: 0, a: 0 }; S.hist.push(r); }
  return r;
}

export async function pollDecisions(c = getCsConfig()): Promise<void> {
  if (busyD || !c.enabled || !validUrl(c.url) || !c.keyEnc) return;
  busyD = true; const t0 = Date.now(); const now = nowSec();
  try {
    const r = await lapi(c.url, key(c), '/v1/decisions?origins=crowdsec,cscli');
    if (r.status === 401 || r.status === 403) { S.keyOk = false; S.decErr = 'Clave no válida (la API respondió ' + r.status + ')'; throw new Error(S.decErr); }
    if (r.status !== 200) throw new Error('La API respondió ' + r.status);
    S.keyOk = true; S.decErr = null; S.noDataSince = 0; S.decAt = now;
    const list = parseDecisions(r.body, now);
    S.stats = { ms: Date.now() - t0, kb: Math.round(r.bytes / 1024 * 10) / 10, polls: S.stats.polls + 1 };
    const fresh = list.filter((d) => !S.ids.has(d.ip + '|' + d.scenario));
    if (S.baseline && fresh.length) {
      S.newEvents.push({ ts: now, n: fresh.length });
      hourRow(now).n += fresh.length;
      const f = fresh[fresh.length - 1]!; S.last = { ip: f.ip, scenario: f.scenario, ts: now };
      for (const d of fresh) S.scenarios[d.scenario] = now;
      await checkFresh(c, fresh);
    } else if (!S.baseline) { for (const d of list) S.scenarios[d.scenario] ??= now; }
    S.baseline = true; S.decisions = list; S.ids = new Set(list.map((d) => d.ip + '|' + d.scenario));
    hourRow(now).a = list.length;
    const cut = now - c.historyDays * 86400; S.hist = S.hist.filter((x) => x.h >= cut);
    S.newEvents = S.newEvents.filter((x) => x.ts >= now - c.spikeMinutes * 60 * 3);
    for (const k of Object.keys(S.scenarios)) if (S.scenarios[k]! < cut) delete S.scenarios[k];
    setSetting('crowdsec.hist', S.hist); setSetting('crowdsec.scen', S.scenarios);
    const total = S.newEvents.filter((x) => x.ts >= now - c.spikeMinutes * 60).reduce((s, x) => s + x.n, 0);
    if (c.alerts.spike && total > c.spikeCount) await raise('spike', 'warning', 'pico de bloqueos', `${total} IPs nuevas bloqueadas en los últimos ${c.spikeMinutes} min`);
    else await clear('spike', 600);
    if (c.alerts.nodata) await clear('nodata', 60);
  } catch (e) {
    S.decErr = (e as Error).message;
    S.noDataSince ||= now;
    if (c.alerts.nodata && now - S.noDataSince >= 300) {
      await raise('nodata', 'warning', S.keyOk === false ? 'clave no válida' : 'sin datos recientes', S.keyOk === false ? 'La clave de bouncer no es válida: PVEMon no puede leer los bloqueos' : `No se consiguen datos de CrowdSec desde hace ${Math.round((now - S.noDataSince) / 60)} min (${S.decErr})`);
    }
  } finally { busyD = false; }
}

async function checkFresh(c: CsConfig, fresh: Decision[]) {
  if (c.alerts.self) {
    const mine = fresh.filter((d) => d.scope.toLowerCase() === 'ip' && isOwn(d.ip, c.ownIps));
    if (mine.length) await raise('self', 'critical', 'IP propia bloqueada', `CrowdSec ha bloqueado ${mine.slice(0, 3).map((d) => d.ip).join(', ')}${mine.length > 3 ? '…' : ''} (${mine[0]!.scenario}). Si eres tú, desbloquea con: cscli decisions delete --ip ${mine[0]!.ip}`);
  }
  if (c.alerts.scenario) {
    const seen = getSetting<string[]>('crowdsec.seen') ?? [];
    const nu = [...new Set(fresh.map((d) => d.scenario))].filter((s) => !seen.includes(s));
    if (nu.length && seen.length) await raise('scenario', 'warning', 'motivo nuevo', `Aparece un motivo de bloqueo nuevo: ${nu.slice(0, 3).join(', ')}`);
    setSetting('crowdsec.seen', [...new Set([...seen, ...nu])].slice(-200));
  }
}

export async function pollCapi(c = getCsConfig(), force = false): Promise<void> {
  if (busyC || !c.enabled || !validUrl(c.url) || !c.keyEnc) return;
  if (S.capi && nowSec() - S.capi.at < (force ? HOUR : CAPI_EVERY)) return;
  busyC = true;
  try {
    const r = await lapi(c.url, key(c), '/v1/decisions?origins=CAPI');
    if (r.status !== 200) throw new Error('' + r.status);
    let n = 0; try { const j = JSON.parse(r.body); n = Array.isArray(j) ? j.length : 0; } catch { /* vacío */ }
    S.capi = { count: n, at: nowSec(), kb: Math.round(r.bytes / 1024) }; setSetting('crowdsec.capi', S.capi);
  } catch (e) { log.warn({ err: (e as Error).message }, 'CrowdSec: no se pudo contar la lista de la comunidad'); }
  finally { busyC = false; }
}

/** Prueba de conexión con datos del formulario (sin guardar) */
export async function testConn(url: string, keyPlain: string | null): Promise<{ ok: boolean; message: string; ms?: number }> {
  if (!validUrl(url)) return { ok: false, message: 'La dirección debe empezar por http:// o https://' };
  const t0 = Date.now();
  try {
    const h = await lapi(url, null, '/health');
    if (h.status !== 200) return { ok: false, message: `CrowdSec respondió ${h.status} en /health` };
    if (!keyPlain) return { ok: false, message: 'CrowdSec responde, pero falta la clave de bouncer' };
    const d = await lapi(url, keyPlain, '/v1/decisions?origins=crowdsec,cscli');
    if (d.status === 401 || d.status === 403) return { ok: false, message: 'CrowdSec responde, pero la clave no es válida' };
    if (d.status !== 200) return { ok: false, message: `La API respondió ${d.status} al pedir los bloqueos` };
    return { ok: true, message: `Conexión correcta · ${parseDecisions(d.body).length} bloqueos ahora mismo`, ms: Date.now() - t0 };
  } catch (e) { return { ok: false, message: 'No se pudo conectar: ' + (e as Error).message }; }
}

/* ───────── lo que ve la pantalla ───────── */
export function csSummary(now = nowSec()) {
  load();
  const c = getCsConfig();
  const byScen = new Map<string, number>();
  for (const d of S.decisions) byScen.set(d.scenario, (byScen.get(d.scenario) ?? 0) + 1);
  const hours = S.hist.filter((x) => x.h >= now - 30 * 86400);
  return {
    configured: !!(c.url && c.keyEnc), enabled: c.enabled,
    status: { up: S.up, healthAt: S.healthAt || null, healthError: S.healthErr, keyOk: S.keyOk, dataAt: S.decAt || null, dataError: S.decErr },
    total: S.decisions.length,
    new24h: S.hist.filter((x) => x.h >= now - 86400).reduce((s, x) => s + x.n, 0),
    last: S.last, capi: S.capi,
    hours, scenarios: [...byScen.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
    decisions: [...S.decisions].sort((a, b) => b.until - a.until).slice(0, 1000).map((d) => ({ ...d, remaining: Math.max(0, d.until - now) })),
    events: { active: nowOpen().map(pub), recent: S.events.filter((e) => e.end !== null).slice(0, 30).map(pub) },
    polling: { ...S.stats, everyMin: c.decisionsEvery },
  };
}
/** Resumen mínimo para las fichas de kiosko: solo cifras y nombres de escenarios, nunca IP concretas */
export function csBrief(now = nowSec()) {
  load();
  const c = getCsConfig();
  const byScen = new Map<string, number>();
  for (const d of S.decisions) byScen.set(d.scenario, (byScen.get(d.scenario) ?? 0) + 1);
  return {
    configured: !!(c.url && c.keyEnc), enabled: c.enabled, up: S.up, keyOk: S.keyOk, dataAt: S.decAt || null,
    total: S.decisions.length,
    new24h: S.hist.filter((x) => x.h >= now - 86400).reduce((s, x) => s + x.n, 0),
    activeEvents: nowOpen().length,
    scenarios: [...byScen.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => ({ name, count })),
  };
}
const pub = (e: Ev) => ({ id: e.id, kind: e.kind, severity: e.severity, title: e.title, text: e.text, start: e.start, end: e.end });
export const activeCsEvents = () => { load(); return nowOpen().map(pub); };

/* ───────── arranque ───────── */
let wake: (() => void) | null = null;
const poke = () => wake?.();

export function startCrowdsec(logger: FastifyBaseLogger): () => void {
  setLogger(logger); load();
  for (const e of S.events) if (e.end === null) { open.set(e.kind, e); }
  let stopped = false, lastD = 0;
  const tick = async () => {
    if (stopped) return;
    try {
      const c = getCsConfig();
      if (c.enabled) {
        await pollHealth(c);
        if (nowSec() - lastD >= Math.min(15, Math.max(1, c.decisionsEvery)) * 60 - 5) { lastD = nowSec(); await pollDecisions(c); }
        await pollCapi(c);
      }
    } catch (e) { log.warn({ err: (e as Error).message }, 'CrowdSec: sondeo falló'); }
  };
  wake = () => { lastD = 0; void tick(); };
  const first = setTimeout(() => void tick(), 20_000);
  const t = setInterval(() => void tick(), 60_000);
  return () => { stopped = true; clearTimeout(first); clearInterval(t); };
}

export const _test = { S, open, clearSince, reset: () => { S.ids.clear(); S.baseline = false; S.decisions = []; S.newEvents = []; S.hist = []; loaded = true; } };
