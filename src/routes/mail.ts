import { and, eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { audit } from '../auth/audit.js';
import { addrOf, captureRegex, countWord, splitSample, suggest, testFormat } from '../mail/wizard.js';
import type { CustomFormat } from '../mail/parse.js';
import { requireAdmin } from '../auth/guard.js';
import { db, schema } from '../db/index.js';
import { lastFiles, listChecks, runChecks } from '../filecheck/monitor.js';
import { getFetcher, resolveFolder } from '../mail/imap.js';
import {
  applyCache, createMailSource, evaluateAll, deleteAccount, duplicateAccount, getAccountsView, getExcluded, getFormats, getSynologyOn, setSynologyOn, getLastPoll, ignoreTask, imapConn, isPolling,
  mailSources, pendingSources, pollMail, readAccounts, resetMailCache, saveAccount, setExcluded, setFormats, unrecognized,
} from '../mail/monitor.js';

const { servers, elements, backupStatus } = schema;

const imapBody = z.object({
  name: z.string().trim().max(80).optional(),
  host: z.string().trim().max(200),
  port: z.number().int().min(1).max(65535),
  secure: z.boolean(),
  user: z.string().trim().max(200),
  password: z.string().max(300).optional(),
  inFolder: z.string().trim().min(1).max(200),
  doneFolder: z.string().trim().min(1).max(200),
  excludedFolder: z.string().trim().max(200).optional(),
  moveDone: z.boolean(),
  lookbackDays: z.number().int().min(3).max(90),
  enabled: z.boolean(),
});

const limitBody = z.object({ days: z.number().int().min(0).max(365), hours: z.number().int().min(0).max(23) })
  .refine((b) => b.days * 24 + b.hours >= 1, { message: 'El límite debe ser de al menos 1 hora' });

const formatItem = z.object({
  name: z.string().trim().min(1).max(60),
  subjectContains: z.string().trim().max(200).optional(),
  fromContains: z.string().trim().max(200).optional(),
  bodyContains: z.string().trim().max(200).optional(),
  fail: z.array(z.string().trim().min(1).max(200)).max(20),
  ok: z.array(z.string().trim().min(1).max(200)).max(20),
  taskRegex: z.string().trim().max(300).optional(),
  sourceRegex: z.string().trim().max(300).optional(),
  defaultSource: z.string().trim().max(80).optional(),
  defaultTask: z.string().trim().max(80).optional(),
  ignore: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
}).refine((f) => f.subjectContains || f.fromContains || f.bodyContains, { message: 'Cada formato necesita al menos una condición (asunto, remitente o texto)' })
  .refine((f) => f.ok.length + f.fail.length > 0, { message: 'Indica qué textos significan «bien» o «mal»' })
  .refine((f) => [f.taskRegex, f.sourceRegex].every((r) => { if (!r) return true; try { new RegExp(r); return true; } catch { return false; } }), { message: 'Una expresión regular no es válida' })
  .refine((f) => f.sourceRegex || f.defaultSource, { message: 'Indica el nombre del origen (equipo) fijo o cómo sacarlo del correo' });
const formatBody = z.array(formatItem).max(20);

export const mailRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', requireAdmin);

  const view = () => {
    const srv = mailSources();
    const els = db.select().from(elements).all().filter((e) => e.kind === 'backup');
    const bk = new Map(db.select().from(backupStatus).all().map((b) => [b.elementId, b]));
    const fc = new Map(listChecks().map((c) => [c.elementId, c]));
    return {
      accounts: getAccountsView(),
      formats: getFormats(),
      synologyOn: getSynologyOn(),
      excludedSenders: getExcluded(),
      sources: srv.map((s) => ({
        id: s.id, name: s.name, backupMaxHours: s.backupMaxHours,
        tasks: els.filter((e) => e.serverId === s.id).map((e) => {
          const b = bk.get(e.id);
          return {
            id: e.id, name: e.alias ?? e.name, state: b?.state ?? 'none', lastOkAt: b?.lastOkAt ?? null, lastAttemptAt: b?.lastAttemptAt ?? null,
            message: b?.message ?? null, maxHours: b?.maxHoursOverride ?? s.backupMaxHours, ownLimit: b?.maxHoursOverride != null,
            lastOkSize: b?.lastOkSize ?? null,
            format: (e.info as { format?: string } | null)?.format ?? null,
            fileCheck: fc.has(e.id) ? { protocol: 'nfs', host: fc.get(e.id)!.host, exportPath: fc.get(e.id)!.exportPath, file: fc.get(e.id)!.file, minBytes: Math.max(1, fc.get(e.id)!.minBytes ?? 1024), kind: fc.get(e.id)!.kind ?? 'file', lastFile: lastFiles.get(e.id) ?? null } : null,
          };
        }),
      })),
      pending: pendingSources(),
      unrecognized: unrecognized(),
      lastPoll: getLastPoll(),
      polling: isPolling(),
    };
  };

  app.get('/mail', async () => view());

  /* ───── cuentas de correo (varias) ───── */
  const needOk = (b: z.infer<typeof imapBody>, id?: string) => !b.enabled || (b.host && b.user && (b.password || (id && readAccounts().find((a) => a.id === id)?.passwordEnc)));
  app.post('/mail/accounts', async (req, reply) => {
    const b = imapBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    if (!needOk(b.data)) return reply.code(400).send({ error: 'Para activarlo hacen falta servidor, usuario y contraseña' });
    saveAccount(b.data);
    resetMailCache();
    audit(req.user!.id, 'mail.account.add', b.data.host, { user: b.data.user });
    return view();
  });
  app.put<{ Params: { id: string } }>('/mail/accounts/:id', async (req, reply) => {
    const b = imapBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    if (!readAccounts().some((a) => a.id === req.params.id)) return reply.code(404).send({ error: 'Cuenta no encontrada' });
    if (!needOk(b.data, req.params.id)) return reply.code(400).send({ error: 'Para activarlo hacen falta servidor, usuario y contraseña' });
    saveAccount(b.data, req.params.id);
    resetMailCache();
    audit(req.user!.id, 'mail.account.edit', b.data.host, { user: b.data.user, inFolder: b.data.inFolder, doneFolder: b.data.doneFolder, excludedFolder: b.data.excludedFolder, moveDone: b.data.moveDone, enabled: b.data.enabled });
    return view();
  });
  app.post<{ Params: { id: string } }>('/mail/accounts/:id/duplicate', async (req, reply) => {
    const newId = duplicateAccount(req.params.id);
    if (!newId) return reply.code(404).send({ error: 'Cuenta no encontrada' });
    audit(req.user!.id, 'mail.account.duplicate', req.params.id);
    return { ...view(), newId };
  });
  app.delete<{ Params: { id: string } }>('/mail/accounts/:id', async (req, reply) => {
    if (!deleteAccount(req.params.id)) return reply.code(404).send({ error: 'Cuenta no encontrada' });
    audit(req.user!.id, 'mail.account.delete', req.params.id);
    return view();
  });

  /** Prueba la conexión (con los datos del formulario; si es una cuenta ya guardada, con su contraseña) y comprueba que existen las carpetas */
  app.post('/mail/accounts/test', async (req, reply) => {
    const b = imapBody.partial().extend({ id: z.string().max(80).optional() }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    const conn = imapConn(b.data.id, b.data);
    if (!conn) return reply.code(400).send({ error: 'Faltan servidor, usuario o contraseña' });
    try {
      const folders = await getFetcher().listFolders(conn);
      const v = readAccounts().find((a) => a.id === b.data.id);
      const want = [b.data.inFolder ?? v?.inFolder, b.data.doneFolder ?? v?.doneFolder, b.data.excludedFolder ?? v?.excludedFolder].filter((x): x is string => !!x);
      const missing = want.filter((w) => !resolveFolder(w, folders.map((path) => ({ path }))));
      return { ok: true, folders, missing, canCreate: true };
    } catch (e) {
      return reply.code(502).send({ error: `No se pudo conectar: ${(e as Error).message}` });
    }
  });

  app.post('/mail/check', async (req, reply) => {
    const b = z.object({ id: z.string().max(80).optional() }).safeParse(req.body ?? {});
    const r = await pollMail(app.metrics, b.success ? b.data.id : undefined);
    if (!r.ok) return reply.code(502).send({ error: r.error ?? 'Falló la consulta del correo' });
    return view();
  });

  app.post('/mail/sources', async (req, reply) => {
    const nb = z.object({ name: z.string().trim().min(1).max(80) }).safeParse(req.body);
    if (!nb.success) return reply.code(400).send({ error: 'Escribe el nombre del NAS o equipo' });
    const lim = limitBody.safeParse(req.body);
    const hours = lim.success ? lim.data.days * 24 + lim.data.hours : undefined;
    const r = createMailSource(nb.data.name, hours);
    if (!r.created) return reply.code(409).send({ error: 'Ya existe un origen con ese nombre' });
    applyCache();
    evaluateAll(app.metrics);
    audit(req.user!.id, 'mail.source.add', nb.data.name);
    return reply.code(201).send(view());
  });

  /** Cambia el nombre de un origen y/o su límite general */
  app.put<{ Params: { id: string } }>('/mail/sources/:id', async (req, reply) => {
    const s = db.select().from(servers).where(eq(servers.id, req.params.id)).get();
    if (!s || s.kind !== 'mail') return reply.code(404).send({ error: 'Origen no encontrado' });
    const b = z.object({ name: z.string().trim().min(1).max(80) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Escribe el nombre del origen' });
    const same = (x: string) => x.trim().toLowerCase() === b.data.name.toLowerCase();
    if (mailSources().some((o) => o.id !== s.id && same(o.name))) return reply.code(409).send({ error: 'Ya existe un origen con ese nombre' });
    const lim = limitBody.safeParse(req.body);
    db.transaction((tx) => {
      tx.update(servers).set({ name: b.data.name, baseUrl: `mail://${encodeURIComponent(b.data.name)}`, ...(lim.success ? { backupMaxHours: lim.data.days * 24 + lim.data.hours } : {}) }).where(eq(servers.id, s.id)).run();
      tx.update(elements).set({ name: b.data.name }).where(and(eq(elements.serverId, s.id), eq(elements.kind, 'server'))).run();
    });
    resetMailCache(); // los correos se vuelven a asociar con el nombre nuevo
    applyCache();
    evaluateAll(app.metrics);
    audit(req.user!.id, 'mail.source.edit', b.data.name, { from: s.name });
    return view();
  });

  /** Nombre con el que se muestra una tarea (el original, el que viene en los correos, no cambia) */
  app.put<{ Params: { id: string } }>('/mail/tasks/:id', async (req, reply) => {
    const e = db.select().from(elements).where(eq(elements.id, req.params.id)).get();
    if (!e || e.kind !== 'backup') return reply.code(404).send({ error: 'Tarea no encontrada' });
    const b = z.object({ name: z.string().trim().max(80) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Nombre no válido' });
    db.update(elements).set({ alias: b.data.name && b.data.name !== e.name ? b.data.name : null }).where(eq(elements.id, e.id)).run();
    audit(req.user!.id, 'mail.task.edit', e.name, { alias: b.data.name });
    return view();
  });

  app.delete<{ Params: { id: string } }>('/mail/sources/:id', async (req, reply) => {
    const s = db.select().from(servers).where(eq(servers.id, req.params.id)).get();
    if (!s || s.kind !== 'mail') return reply.code(404).send({ error: 'Origen no encontrado' });
    db.delete(servers).where(eq(servers.id, s.id)).run();
    audit(req.user!.id, 'mail.source.delete', s.name);
    return view();
  });

  /** Quita una tarea y no la vuelve a crear aunque lleguen más correos suyos */
  app.delete<{ Params: { id: string } }>('/mail/tasks/:id', async (req, reply) => {
    const e = db.select().from(elements).where(eq(elements.id, req.params.id)).get();
    if (!e || e.kind !== 'backup') return reply.code(404).send({ error: 'Tarea no encontrada' });
    ignoreTask(e.serverId, e.externalId);
    db.delete(elements).where(eq(elements.id, e.id)).run();
    audit(req.user!.id, 'mail.task.delete', e.name);
    return view();
  });

  app.put('/mail/excluded', async (req, reply) => {
    const b = z.object({ senders: z.array(z.string().trim().min(1).max(200)).max(100) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    setExcluded(b.data.senders);
    audit(req.user!.id, 'mail.excluded', undefined, { n: b.data.senders.length });
    if (readAccounts().some((a) => a.enabled)) void pollMail(app.metrics).catch(() => undefined); else evaluateAll(app.metrics);
    return view();
  });

  /** Activa o desactiva el formato integrado de Synology Hyper Backup */
  app.put('/mail/synology', async (req, reply) => {
    const b = z.object({ enabled: z.boolean() }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    setSynologyOn(b.data.enabled);
    resetMailCache();
    audit(req.user!.id, 'mail.synology', undefined, { enabled: b.data.enabled });
    if (readAccounts().some((a) => a.enabled)) void pollMail(app.metrics).catch(() => undefined);
    return view();
  });

  app.put('/mail/formats', async (req, reply) => {
    const b = formatBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: b.error.issues[0]?.message ?? 'Datos no válidos' });
    setFormats(b.data);
    resetMailCache(); // se vuelven a interpretar todos los correos con los formatos nuevos
    audit(req.user!.id, 'mail.formats', undefined, { n: b.data.length });
    // Releer todo el buzón puede tardar (y el proxy cortaría la petición): se hace en segundo plano y la pantalla se refresca sola
    if (readAccounts().some((a) => a.enabled)) void pollMail(app.metrics).catch(() => undefined);
    return view();
  });

  /* ───── Asistente de formatos: analizar un correo de ejemplo, sacar patrones y probar (nada se guarda aquí) ───── */
  const sampleBody = z.object({ raw: z.string().min(1).max(80_000), from: z.string().max(300).optional(), subject: z.string().max(300).optional() });

  app.post('/mail/wizard/analyze', async (req, reply) => {
    const b = sampleBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Pega el correo de ejemplo' });
    const s = splitSample(b.data.raw, b.data.from, b.data.subject);
    if (!s.body) return reply.code(400).send({ error: 'No se ve el texto del correo. Pega también el cuerpo, no solo el asunto' });
    return { ...s, addr: addrOf(s.from), suggestions: suggest(s) };
  });

  app.post('/mail/wizard/capture', async (req, reply) => {
    const b = z.object({ subject: z.string().max(300), body: z.string().max(60_000), selection: z.string().min(1).max(200) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    const full = `${b.data.subject}\n${b.data.body}`;
    const sel = b.data.selection.trim();
    return { found: full.includes(sel), regex: captureRegex(full, sel) };
  });

  app.post('/mail/wizard/word', async (req, reply) => {
    const b = z.object({ subject: z.string().max(300), body: z.string().max(60_000), word: z.string().min(1).max(200) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: 'Datos no válidos' });
    return { count: countWord({ from: '', subject: b.data.subject, body: b.data.body }, b.data.word) };
  });

  app.post('/mail/wizard/test', async (req, reply) => {
    const smp = z.object({ label: z.string().max(60), from: z.string().max(300), subject: z.string().max(300), body: z.string().max(60_000) });
    const b = z.object({ format: formatItem, samples: z.array(smp).min(1).max(4) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: b.error.issues[0]?.message ?? 'Datos no válidos' });
    const known = (view().unrecognized ?? []).filter((u) => !b.data.format.fromContains || u.from.toLowerCase().includes(b.data.format.fromContains.toLowerCase())).length;
    return { results: testFormat(b.data.format as CustomFormat, b.data.samples), unrecognizedFromSender: known };
  });

  /** Límite propio de una copia (o null para volver al del origen) */
  app.put<{ Params: { id: string } }>('/elements/:id/backup-limit', async (req, reply) => {
    const e = db.select().from(elements).where(eq(elements.id, req.params.id)).get();
    if (!e || e.kind !== 'backup') return reply.code(404).send({ error: 'Copia no encontrada' });
    const body = req.body as { reset?: boolean } | null;
    let maxHours: number | null = null;
    if (!body?.reset) {
      const b = limitBody.safeParse(req.body);
      if (!b.success) return reply.code(400).send({ error: b.error.issues[0]?.message ?? 'Datos no válidos' });
      maxHours = b.data.days * 24 + b.data.hours;
    }
    const row = db.select().from(backupStatus).where(eq(backupStatus.elementId, e.id)).get();
    if (row) db.update(backupStatus).set({ maxHoursOverride: maxHours }).where(eq(backupStatus.elementId, e.id)).run();
    else db.insert(backupStatus).values({ elementId: e.id, serverId: e.serverId, state: 'none', checkedAt: Math.floor(Date.now() / 1000), maxHoursOverride: maxHours }).run();
    audit(req.user!.id, 'backup.limit.task', e.name, { maxHours });
    evaluateAll(app.metrics);
    await runChecks(app.metrics, e.id); // si es una comprobación de archivo, se reevalúa con el nuevo límite
    return { ok: true, maxHours };
  });
};
