/**
 * Asistente de formatos de correo: ayuda a crear un formato propio señalando textos de un correo de ejemplo.
 * Todo es local y determinista (sin IA): analiza el correo pegado, saca un patrón a partir de lo señalado y
 * prueba el formato con el mismo intérprete que usa la app (parseMail).
 */
import { parseMail, type CustomFormat, type ParseResult, type RawMail } from './parse.js';

export interface Sample { from: string; subject: string; body: string }

const HDR: [RegExp, 'from' | 'subject' | 'date'][] = [[/^(?:from|de)\s*:\s*(.+)$/i, 'from'], [/^(?:subject|asunto)\s*:\s*(.+)$/i, 'subject'], [/^(?:date|fecha|enviado)\s*:\s*(.+)$/i, 'date']];

/** Separa cabeceras (De/Asunto/Fecha) del cuerpo si se ha pegado el correo entero; si no, todo es cuerpo */
export function splitSample(raw: string, from = '', subject = ''): Sample & { date?: string } {
  const lines = raw.replace(/\r/g, '').split('\n');
  const got: Record<string, string> = {};
  let i = 0;
  for (; i < Math.min(lines.length, 12); i++) {
    const l = lines[i]!.trim();
    if (!l) { if (Object.keys(got).length) { i++; break; } continue; }
    const m = HDR.map(([re, k]) => [re.exec(l), k] as const).find(([r]) => r);
    if (!m) break;
    got[m[1]] ??= m[0]![1]!.trim();
  }
  const hasHdr = Object.keys(got).length > 0;
  const body = (hasHdr ? lines.slice(i) : lines).join('\n').trim();
  return { from: (from || got.from || '').slice(0, 300), subject: (subject || got.subject || '').slice(0, 300), body: body.slice(0, 60_000), date: got.date };
}

/** Dirección de correo dentro de «Nombre <a@b.c>» (o el texto tal cual) */
export const addrOf = (from: string) => (/<([^>]+)>/.exec(from)?.[1] ?? from).trim().toLowerCase();

const NAME_KEYS = /(tarea|task|trabajo|job|nombre|name|backup|copia|plan|perfil|profile)/i;
const OK_WORDS = /(correct\w*|completad\w*|finalizad\w*|éxito|exito|success\w*|finished|done|completed|ok\b|sin errores|no errors)/i;
const FAIL_WORDS = /(error\w*|fall\w+|failed|failure|warning|aviso|advertencia|incorrect\w*|cancelad\w*|interrumpid\w*)/i;

export interface Suggestions { names: string[]; ok: string[]; fail: string[]; source: string[] }

/** Candidatos que se ofrecen para pulsar en vez de señalar con el ratón */
export function suggest(s: Sample): Suggestions {
  const out: Suggestions = { names: [], ok: [], fail: [], source: [] };
  const push = (a: string[], v: string) => { const t = v.trim().replace(/\s+/g, ' ').slice(0, 80); if (t.length >= 2 && !a.includes(t) && a.length < 6) a.push(t); };
  for (const l of s.body.split('\n')) {
    const m = /^\s*([^:\n]{2,40}?)\s*:\s*(.+?)\s*$/.exec(l);
    if (!m) continue;
    if (NAME_KEYS.test(m[1]!)) push(out.names, m[2]!);
    if (/(estado|status|resultado|result)/i.test(m[1]!)) { const v = m[2]!; if (OK_WORDS.test(v)) push(out.ok, v); if (FAIL_WORDS.test(v)) push(out.fail, v); }
  }
  const sm = /^\s*\[([^\]]+)\]/.exec(s.subject); if (sm) push(out.source, sm[1]!);
  const fm = /^\s*"?([^"<@]{2,40}?)"?\s*</.exec(s.from); if (fm) push(out.source, fm[1]!);
  const dom = /@([^>\s.]+)/.exec(s.from); if (dom) push(out.source, dom[1]!);
  for (const w of `${s.subject}\n${s.body}`.match(new RegExp(OK_WORDS.source, 'gi')) ?? []) push(out.ok, w);
  // El correo de ejemplo es de una copia correcta: sus palabras de «fallo» no sirven (salen también cuando va bien).
  // Se ofrecen palabras habituales que NO aparecen en él; el usuario puede señalar la palabra real en un correo de fallo.
  out.fail = [];
  for (const w of ['Error', 'Failed', 'Fallo', 'Fallida', 'Warning', 'Aviso', 'Cancelada']) if (!countWord(s, w)) push(out.fail, w);
  return out;
}

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clean = (t: string) => t.replace(/\s+/g, ' ').trim();

/**
 * Patrón que saca de cada correo el texto señalado: se apoya en lo que hay antes y después en esa misma línea.
 * Se comprueba que, aplicado al correo de ejemplo, devuelve exactamente lo señalado; si no, devuelve null.
 */
export function captureRegex(full: string, selection: string): string | null {
  const sel = selection.trim();
  if (!sel || sel.includes('\n')) return null;
  const at = full.indexOf(sel);
  if (at < 0) return null;
  const ls = full.lastIndexOf('\n', at - 1) + 1;
  let le = full.indexOf('\n', at); if (le < 0) le = full.length;
  const pre = full.slice(ls, at), post = full.slice(at + sel.length, le);
  const tries: [string, string][] = [];
  for (const pl of [24, 12, 40, 0]) for (const ql of [18, 0, 36]) tries.push([pre.trimEnd().slice(-pl || 0), post.trimStart().slice(0, ql)]);
  for (const [p, q] of tries) {
    const src = (p ? esc(p) + '\\s*' : '^\\s*') + '(.+?)' + (q ? '\\s*' + esc(q) : '\\s*$');
    try {
      const m = new RegExp(src, 'im').exec(full);
      if (m?.[1] && clean(m[1]) === clean(sel)) return src;
    } catch { /* patrón no válido: siguiente intento */ }
  }
  return null;
}

/** Cuántas veces sale una palabra en el correo (para avisar si «Error» aparece también en un correo que va bien) */
export function countWord(s: Sample, w: string): number {
  const hay = `${s.subject}\n${s.body}`.toLowerCase(), n = w.trim().toLowerCase();
  if (!n) return 0;
  let c = 0; for (let i = hay.indexOf(n); i >= 0; i = hay.indexOf(n, i + n.length)) c++;
  return c;
}

export interface TestOut { label: string; result: 'ok' | 'fail' | 'ignored' | 'unknown'; source?: string; task?: string; detail?: string | null }

/** Prueba el formato con los correos de ejemplo usando el intérprete real */
export function testFormat(fm: CustomFormat, samples: (Sample & { label: string })[]): TestOut[] {
  return samples.map((s) => {
    const mail: RawMail = { messageId: 'wizard', subject: s.subject, from: s.from, date: Math.floor(Date.now() / 1000), text: s.body };
    const r: ParseResult = parseMail(mail, [fm], false);
    if (r.kind === 'parsed') return { label: s.label, result: r.parsed.ok ? 'ok' : 'fail', source: r.parsed.source, task: r.parsed.task, detail: r.parsed.detail };
    return { label: s.label, result: r.kind === 'ignored' ? 'ignored' : 'unknown' };
  });
}
