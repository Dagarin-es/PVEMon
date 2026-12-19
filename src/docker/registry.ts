/**
 * Consulta de solo lectura a los registros de imágenes (Docker Hub, ghcr.io, lscr.io, quay.io…):
 * se pide con HEAD el «digest» de la etiqueta (cabecera Docker-Content-Digest) sin descargar nada.
 * Las consultas HEAD no cuentan para el límite de descargas de Docker Hub.
 * Fuera de alcance: registros privados (con usuario y contraseña) y registros por IP o con puerto.
 */
import { request } from 'undici';

export interface ImageRef { host: string; repo: string; tag: string }
export type RemoteResult =
  | { ok: true; digest: string }
  | { ok: false; kind: 'private' | 'notfound' | 'ratelimit' | 'error'; message: string };

/** «nginx», «jc21/nginx-proxy-manager:latest», «ghcr.io/x/y:1.2» → partes. null si no se puede comparar (por digest o sin nombre). */
export function parseRef(ref: string): ImageRef | { skip: 'pinned' | 'local' } {
  const r = ref.trim();
  if (!r || /^sha256:/.test(r) || /^[a-f0-9]{12,64}$/.test(r)) return { skip: 'local' };
  if (r.includes('@')) return { skip: 'pinned' };
  const slash = r.indexOf('/');
  let host = 'docker.io', rest = r;
  if (slash > 0) {
    const first = r.slice(0, slash);
    if (first.includes('.') || first.includes(':') || first === 'localhost') { host = first.toLowerCase(); rest = r.slice(slash + 1); }
  }
  const colon = rest.lastIndexOf(':');
  let tag = 'latest', repo = rest;
  if (colon > rest.lastIndexOf('/')) { tag = rest.slice(colon + 1); repo = rest.slice(0, colon); }
  if (!repo || !/^[a-z0-9][a-z0-9._\-/]*$/.test(repo) || !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/.test(tag)) return { skip: 'local' };
  if (host === 'docker.io' || host === 'index.docker.io') { host = 'registry-1.docker.io'; if (!repo.includes('/')) repo = 'library/' + repo; }
  if (host === 'lscr.io') host = 'ghcr.io'; // lscr.io es un alias de ghcr.io (LinuxServer)
  return { host, repo, tag };
}

/** Registros que no se consultan: IPs, nombres sin punto, con puerto o locales (privados). */
export const isPublicHost = (h: string) => !/^\d+\.\d+\.\d+\.\d+$/.test(h) && !h.includes(':') && h.includes('.') && !/\.(local|lan|home|internal|localdomain)$/.test(h);

const ACCEPT = [
  'application/vnd.oci.image.index.v1+json', 'application/vnd.docker.distribution.manifest.list.v2+json',
  'application/vnd.oci.image.manifest.v1+json', 'application/vnd.docker.distribution.manifest.v2+json',
].join(', ');
const UA = { 'user-agent': 'pvemon' };
const tokens = new Map<string, { t: string; exp: number }>();

async function head(url: string, auth?: string, hops = 0): Promise<{ status: number; headers: Record<string, string | string[] | undefined> }> {
  const res = await request(url, {
    method: 'HEAD', headers: { ...UA, accept: ACCEPT, ...(auth ? { authorization: 'Bearer ' + auth } : {}) },
    headersTimeout: 10_000, bodyTimeout: 10_000,
  });
  // un HEAD no trae cuerpo: se cierra sin esperar; sin este manejador el «abort» del cierre tumbaba todo el proceso
  res.body.on('error', () => undefined);
  res.body.destroy();
  const loc = res.headers.location;
  if ([301, 302, 307, 308].includes(res.statusCode) && typeof loc === 'string' && hops < 3 && loc.startsWith('https://')) return head(loc, auth, hops + 1);
  return { status: res.statusCode, headers: res.headers };
}

async function bearer(challenge: string, cacheKey: string): Promise<string | null> {
  const c = tokens.get(cacheKey);
  if (c && c.exp > Date.now()) return c.t;
  const p = (k: string) => new RegExp(`${k}="([^"]*)"`, 'i').exec(challenge)?.[1];
  const realm = p('realm');
  if (!realm || !realm.startsWith('https://')) return null;
  const u = new URL(realm);
  const service = p('service'), scope = p('scope');
  if (service) u.searchParams.set('service', service);
  if (scope) u.searchParams.set('scope', scope);
  const res = await request(u.toString(), { method: 'GET', headers: UA, headersTimeout: 10_000, bodyTimeout: 10_000 });
  const body = await res.body.text();
  if (res.statusCode !== 200) return null;
  try { const j = JSON.parse(body) as { token?: string; access_token?: string }; const t = j.token ?? j.access_token ?? null; if (t) tokens.set(cacheKey, { t, exp: Date.now() + 120_000 }); return t; } catch { return null; }
}

/** Digest actual de la etiqueta en el registro. */
export async function remoteDigest(r: ImageRef): Promise<RemoteResult> {
  if (!isPublicHost(r.host)) return { ok: false, kind: 'private', message: 'Registro privado o local' };
  const url = `https://${r.host}/v2/${r.repo}/manifests/${r.tag}`;
  try {
    let h = await head(url);
    if (h.status === 401) {
      const www = String(h.headers['www-authenticate'] ?? '');
      const t = /^bearer/i.test(www) ? await bearer(www, r.host + '|' + r.repo) : null;
      if (!t) return { ok: false, kind: 'private', message: 'El registro pide usuario y contraseña' };
      h = await head(url, t);
    }
    if (h.status === 429) return { ok: false, kind: 'ratelimit', message: 'El registro limita las consultas (429)' };
    if (h.status === 401 || h.status === 403) return { ok: false, kind: 'private', message: 'El registro pide usuario y contraseña' };
    if (h.status === 404) return { ok: false, kind: 'notfound', message: 'La imagen o la etiqueta no existe en el registro' };
    if (h.status !== 200) return { ok: false, kind: 'error', message: `El registro respondió ${h.status}` };
    const d = String(h.headers['docker-content-digest'] ?? '');
    if (!/^sha256:[a-f0-9]{64}$/.test(d)) return { ok: false, kind: 'error', message: 'El registro no devolvió el digest' };
    return { ok: true, digest: d };
  } catch (e) {
    const err = e as Error & { code?: string; cause?: { code?: string } };
    const code = err.code ?? err.cause?.code;
    return { ok: false, kind: 'error', message: code === 'ENOTFOUND' || code === 'EAI_AGAIN' ? 'No se resuelve el nombre del registro (¿tiene PVEMon salida a internet?)' : code === 'UND_ERR_CONNECT_TIMEOUT' || err.name === 'TimeoutError' ? 'El registro no responde' : err.message };
  }
}
