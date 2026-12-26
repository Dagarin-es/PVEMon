/* Datos ficticios para capturas (ver tools/demo/README.md). Se ejecuta con DATA_DIR de DEMOSTRACIÓN, nunca con datos reales:
 *   DATA_DIR=/tmp/demo/pve npx tsx tools/demo/seed.ts */
import { and, eq } from 'drizzle-orm';
import { config } from '../../src/config.js';
import { db, schema } from '../../src/db/index.js';
import { SqliteMetricsStore, type Point } from '../../src/metrics/store.js';
import { setSetting } from '../../src/alerts/notify.js';
import { createMailSource, evaluateAll } from '../../src/mail/monitor.js';

if (!/demo/i.test(config.dataDir ?? process.env.DATA_DIR ?? '')) throw new Error('Esto solo se ejecuta con un DATA_DIR de demostración');
const { elements, mailEvents } = schema;
const now = Math.floor(Date.now() / 1000);
const store = new SqliteMetricsStore(config.metricsDbPath);

/* ── histórico de 24 h ── */
const els = db.select().from(elements).where(eq(elements.missing, false)).all().filter((e) => e.monitored);
const pts: Point[] = [];
const base: Record<string, [number, number]> = { cpu: [12, 8], mem: [55, 6], disk: [30, 1] };
let n = 0;
for (const e of els) {
  if (!['node', 'vm', 'lxc', 'docker'].includes(e.kind)) continue;
  n++;
  const ph = n * 1.3;
  for (let t = now - 86400; t <= now; t += 300) {
    const x = (t - (now - 86400)) / 3600;
    const wave = (a: number) => Math.sin(x / 3.2 + ph) * a + (Math.random() - 0.5) * a * 0.6;
    const day = x > 8 && x < 18 ? 1.8 : 1;
    pts.push({ elementId: e.id, metricKey: 'status', ts: t, value: 1 });
    pts.push({ elementId: e.id, metricKey: 'cpu.usage', ts: t, value: Math.max(1, base.cpu![0] * day + wave(base.cpu![1]!) + (n % 3) * 5) });
    pts.push({ elementId: e.id, metricKey: 'mem.usage', ts: t, value: Math.min(95, base.mem![0]! + (n % 4) * 7 + wave(3)) });
    if (e.kind !== 'vm') pts.push({ elementId: e.id, metricKey: 'disk.usage', ts: t, value: base.disk![0]! + (n % 5) * 6 + x * 0.02 });
    if (e.kind !== 'node') { pts.push({ elementId: e.id, metricKey: 'net.in', ts: t, value: Math.max(0, 40000 * day + wave(30000)) }, { elementId: e.id, metricKey: 'net.out', ts: t, value: Math.max(0, 15000 * day + wave(12000)) }); }
    if (e.kind === 'node') { pts.push({ elementId: e.id, metricKey: 'load.1m', ts: t, value: Math.max(0.1, 0.5 * day + wave(0.3)) }, { elementId: e.id, metricKey: 'temp.cpu', ts: t, value: 46 + day * 4 + wave(2) }); }
  }
}
for (let i = 0; i < pts.length; i += 5000) store.write(pts.slice(i, i + 5000));
console.log('histórico:', pts.length, 'puntos');

/* ── actualizaciones de imágenes Docker ── */
const dockers = db.select().from(elements).where(and(eq(elements.kind, 'docker'), eq(elements.missing, false))).all();
const guest = db.select().from(elements).where(eq(elements.id, dockers[0]?.parentId ?? '')).get();
if (guest) {
  const upd = new Set(['npm', 'frigate', 'vaultwarden']);
  const items: Record<string, unknown> = {};
  for (const d of dockers) {
    const image = ({ npm: 'jc21/nginx-proxy-manager:latest', vaultwarden: 'vaultwarden/server:latest', frigate: 'ghcr.io/blakeblackshear/frigate:stable', mosquitto: 'eclipse-mosquitto:2', zigbee2mqtt: 'koenkk/zigbee2mqtt:latest', arcane: 'ghcr.io/getarcaneapp/arcane:latest', pvemon: 'pvemon-local', crowdsec: 'crowdsecurity/crowdsec:latest' } as Record<string, string>)[d.externalId] ?? d.externalId;
    if (!d.monitored || d.status !== 'running') continue;
    const local = d.externalId === 'pvemon';
    items[d.id] = { elementId: d.id, name: d.name, guestId: guest.id, guestName: guest.name, image,
      status: local ? 'skip' : upd.has(d.externalId) ? 'update' : 'ok', reason: local ? 'Imagen local, sin registro' : undefined,
      since: upd.has(d.externalId) ? now - 86400 * (d.externalId === 'frigate' ? 6 : 2) : undefined, checkedAt: now - 1800, remote: 'sha256:' + 'ef'.repeat(32) };
  }
  setSetting('docker.updates.state', { items, guests: { [guest.id]: { name: guest.name } }, notified: [], notifiedAt: now - 86400, runAt: now - 1800, events: [] });
  setSetting('docker.updates', { enabled: true, everyHours: 12, remindDays: 7, onlyMonitored: false, arcaneUrl: 'http://192.168.35.60:3552' });
}

/* ── copias por correo (NAS) ── */
const mk = (src: string, task: string, fmt: string, evs: [number, boolean, string?, number?][]) => {
  const s = createMailSource(src).server;
  let el = db.select().from(elements).where(and(eq(elements.serverId, s.id), eq(elements.kind, 'backup'), eq(elements.externalId, task))).get();
  if (!el) {
    const parent = db.select().from(elements).where(and(eq(elements.serverId, s.id), eq(elements.kind, 'server'))).get();
    el = db.insert(elements).values({ serverId: s.id, parentId: parent?.id ?? null, kind: 'backup', externalId: task, name: task, status: 'unknown', monitored: true, isNew: false, info: { format: fmt } }).returning().get();
  }
  evs.forEach(([ago, ok, detail, size], i) => db.insert(mailEvents).values({ elementId: el!.id, messageId: `demo-${src}-${task}-${i}`, ok, at: now - ago * 3600, detail: detail ?? null, sender: 'nas@demo.invalid', size: size ?? null }).onConflictDoNothing().run());
};
const GB = 1024 ** 3;
mk('NAS-Oficina', 'Copia diaria de documentos', 'synology', [[5, true, undefined, 42 * GB], [29, true, undefined, 42 * GB], [53, true, undefined, 41 * GB]]);
mk('NAS-Oficina', 'Copia a la nube (Hyper Backup)', 'synology', [[7, true, undefined, 18 * GB], [31, true, undefined, 18 * GB]]);
mk('PC-Contabilidad', 'Duplicati - Contabilidad', 'duplicati', [[9, true, undefined, 6 * GB], [33, true, undefined, 6 * GB]]);
mk('PC-Contabilidad', 'Cobian - Facturas', 'cobian', [[11, false, 'Error: no se pudo acceder a la carpeta de destino'], [59, true, undefined, 2 * GB]]);
mk('Servidor-Web', 'Copia de la web', 'synology', [[14, true, undefined, 3 * GB], [38, true, undefined, 3 * GB]]);
mk('Servidor-Web', 'Base de datos', 'synology', [[340, true, undefined, 1 * GB]]);
evaluateAll(store);
const h0 = Math.floor(now / 3600) * 3600;
setSetting('crowdsec.hist', Array.from({ length: 24 * 14 }, (_, i) => { const h = h0 - (24 * 14 - 1 - i) * 3600; const hr = (h / 3600) % 24; return { h, n: Math.max(0, Math.round((hr > 1 && hr < 7 ? 5 : 2) + Math.sin(i / 3) * 2 + (i % 7 === 0 ? 6 : 0) + Math.random() * 2)), a: 0 }; }));
store.close();
console.log('listo');
