#!/usr/bin/env node
/* Servicios simulados SOLO para sacar capturas con datos ficticios (nunca datos reales):
 *   Proxmox  https://127.0.0.1:18006 (certificado propio)   ·   Docker (socket-proxy) http://127.0.0.1:12375   ·   CrowdSec LAPI http://127.0.0.1:18088 */
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
const now = Math.floor(Date.now() / 1000);
const GB = 1024 ** 3;
const rnd = (a, b) => a + Math.random() * (b - a);
const json = (res, data, code = 200) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };

/* ── Proxmox ── */
const guests = [
  { type: 'qemu', vmid: 101, name: 'HomeAssistant', status: 'running', maxcpu: 2, maxmem: 4 * GB, mem: 2.1 * GB, cpu: 0.06, maxdisk: 32 * GB, uptime: 86400 * 41, tags: 'domotica' },
  { type: 'qemu', vmid: 102, name: 'Windows-Oficina', status: 'running', maxcpu: 4, maxmem: 8 * GB, mem: 5.4 * GB, cpu: 0.14, maxdisk: 120 * GB, uptime: 86400 * 9 },
  { type: 'qemu', vmid: 103, name: 'Docker-Host', status: 'running', maxcpu: 4, maxmem: 8 * GB, mem: 4.6 * GB, cpu: 0.21, maxdisk: 80 * GB, uptime: 86400 * 17 },
  { type: 'lxc', vmid: 201, name: 'Nginx-Proxy-Manager', status: 'running', maxcpu: 1, maxmem: 1 * GB, mem: 0.3 * GB, cpu: 0.01, maxdisk: 8 * GB, disk: 2.1 * GB, uptime: 86400 * 41 },
  { type: 'lxc', vmid: 202, name: 'Vaultwarden', status: 'running', maxcpu: 1, maxmem: 1 * GB, mem: 0.2 * GB, cpu: 0.01, maxdisk: 8 * GB, disk: 1.4 * GB, uptime: 86400 * 41 },
  { type: 'lxc', vmid: 203, name: 'Frigate', status: 'running', maxcpu: 4, maxmem: 6 * GB, mem: 3.8 * GB, cpu: 0.33, maxdisk: 60 * GB, disk: 22 * GB, uptime: 86400 * 12 },
];
const resources = () => [
  { type: 'node', node: 'pve-geekcom', status: 'online', cpu: rnd(.08, .18), maxcpu: 16, mem: 17.4 * GB, maxmem: 32 * GB, disk: 96 * GB, maxdisk: 930 * GB, uptime: 86400 * 41 },
  { type: 'storage', node: 'pve-geekcom', storage: 'local-lvm', status: 'available', content: 'images,rootdir', disk: 210 * GB, maxdisk: 700 * GB, plugintype: 'lvmthin' },
  ...guests.map((g) => ({ ...g, node: 'pve-geekcom', cpu: Math.max(0.005, g.cpu * rnd(.7, 1.3)), disk: g.disk ?? 0, netin: Math.floor(now * 800 + Math.random() * 1e6), netout: Math.floor(now * 300 + Math.random() * 1e6), id: `${g.type}/${g.vmid}` })),
];
const pve = https.createServer({ key: fs.readFileSync(process.env.DEMO_KEY ?? '/tmp/demo/k.pem'), cert: fs.readFileSync(process.env.DEMO_CERT ?? '/tmp/demo/c.pem') }, (req, res) => {
  const u = new URL(req.url, 'http://x'); const p = u.pathname.replace('/api2/json', '');
  const wrap = (d) => json(res, { data: d });
  if (p === '/version') return wrap({ version: '9.0.3', release: '9.0' });
  if (p === '/cluster/resources') return wrap(resources());
  if (p === '/storage') return wrap([{ storage: 'local-lvm', type: 'lvmthin' }]);
  if (/^\/nodes\/[^/]+\/status$/.test(p)) return wrap({ cpuinfo: { model: 'AMD Ryzen 7 6800H with Radeon Graphics', cpus: 16, sockets: 1, mhz: '3194' }, memory: { total: 32 * GB, used: 17.4 * GB }, rootfs: { total: 930 * GB, used: 96 * GB }, swap: { total: 8 * GB }, loadavg: ['0.42', '0.38', '0.35'], 'current-kernel': { release: '6.14.8-2-pve', machine: 'x86_64' }, 'boot-info': { mode: 'efi' }, pveversion: 'pve-manager/9.0.3' });
  if (/hardware\/pci$/.test(p)) return wrap([{ class: '0x030000', vendor_name: 'AMD', device_name: 'Radeon 680M' }]);
  if (/\/config$/.test(p)) return wrap({ ostype: 'l26', onboot: 1, agent: '1' });
  if (/disks\/list$/.test(p)) return wrap([{ devpath: '/dev/nvme0n1', model: 'Samsung SSD 980 PRO 1TB', serial: 'DEMO0001', size: 1000204886016, type: 'nvme', health: 'PASSED', wearout: 96 }]);
  if (/disks\/smart/.test(p)) return wrap({ health: 'PASSED', type: 'text', text: 'Temperature: 38 Celsius\nPercentage Used: 4%\nPower On Hours: 5120\n' });
  if (/disks\/zfs$/.test(p)) return wrap([]);
  if (/\/tasks/.test(p)) return wrap([]);
  if (/backup-info/.test(p)) return wrap([]);
  if (/storage\/.*\/content/.test(p)) return wrap([]);
  if (/interfaces$|network-get-interfaces$/.test(p)) return wrap(p.includes('lxc') ? [{ name: 'eth0', inet: '192.168.35.' + (50 + Math.floor(Math.random() * 3)) + '/24' }] : { result: [{ name: 'eth0', 'ip-addresses': [{ 'ip-address': '192.168.35.60', 'ip-address-type': 'ipv4' }] }] });
  if (/journal|syslog/.test(p)) return wrap([]);
  return wrap({});
}).listen(18006, '127.0.0.1');

/* ── Docker (socket-proxy) ── */
const ctrs = [
  ['npm', 'jc21/nginx-proxy-manager:latest', 'running'], ['vaultwarden', 'vaultwarden/server:latest', 'running'], ['frigate', 'ghcr.io/blakeblackshear/frigate:stable', 'running'],
  ['mosquitto', 'eclipse-mosquitto:2', 'running'], ['zigbee2mqtt', 'koenkk/zigbee2mqtt:latest', 'running'], ['arcane', 'ghcr.io/getarcaneapp/arcane:latest', 'running'],
  ['pvemon', 'pvemon-local', 'running'], ['crowdsec', 'crowdsecurity/crowdsec:latest', 'running'], ['watchtower-old', 'containrrr/watchtower:latest', 'exited'],
].map(([n, img, st], i) => ({ Id: 'c0ffee' + String(i).padStart(58, '0'), Names: ['/' + n], Image: img, State: st, Status: st === 'running' ? 'Up ' + (3 + i) + ' days' : 'Exited (0) 2 weeks ago', Created: now - 86400 * (20 + i) }));
let cpuTot = 1e9, sysTot = 1e11;
const docker = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/_ping') { res.writeHead(200); return res.end('OK'); }
  if (p === '/containers/json') return json(res, ctrs);
  let m;
  if ((m = /^\/containers\/([^/]+)\/json$/.exec(p))) { const c = ctrs.find((x) => x.Id === m[1]); return json(res, { RestartCount: 0, SizeRw: 40e6, SizeRootFs: 300e6, Image: 'sha256:' + 'ab'.repeat(32), Config: { Image: c?.Image }, State: { Status: c?.State, Running: c?.State === 'running', StartedAt: new Date((now - 86400 * 5) * 1000).toISOString() } }); }
  if ((m = /^\/containers\/([^/]+)\/stats$/.exec(p))) { cpuTot += 4e7; sysTot += 1.6e9; return json(res, { cpu_stats: { cpu_usage: { total_usage: cpuTot }, system_cpu_usage: sysTot }, memory_stats: { usage: 180e6 + Math.random() * 50e6, limit: 8 * GB, stats: { inactive_file: 20e6 } }, networks: { eth0: { rx_bytes: Date.now() * 10, tx_bytes: Date.now() * 4 } } }); }
  if (/^\/images\//.test(p)) return json(res, { RepoDigests: ['x@sha256:' + 'cd'.repeat(32)] });
  res.writeHead(404); res.end();
}).listen(12375, '127.0.0.1');

/* ── CrowdSec LAPI ── */
const scen = ['crowdsecurity/ssh-bf', 'crowdsecurity/http-probing', 'crowdsecurity/http-crawl-non_statics', 'crowdsecurity/http-bad-user-agent', 'crowdsecurity/nginx-req-limit-exceeded', 'crowdsecurity/http-cve-probing'];
const decisions = Array.from({ length: 48 }, (_, i) => ({ id: i + 1, origin: 'crowdsec', type: 'ban', scope: 'Ip', value: `${[198, 203, 192][i % 3]}.${[51, 0, 0][i % 3]}.${[100, 113, 2][i % 3]}.${10 + i}`, duration: `${Math.floor(rnd(1, 3.9))}h${Math.floor(rnd(1, 59))}m${Math.floor(rnd(1, 59))}s`, scenario: scen[(i * 7 + (i % 4)) % (i % 5 === 0 ? 6 : 3)] }));
let nid = 100;
setInterval(() => { if (decisions.length < 64) decisions.push({ id: nid, origin: 'crowdsec', type: 'ban', scope: 'Ip', value: `203.0.113.${nid++ % 250}`, duration: '3h58m1s', scenario: scen[nid % 3] }); }, 12000);
const lapi = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/health') { res.writeHead(200); return res.end('{"status":"up"}'); }
  if (u.pathname === '/v1/decisions') { if (u.searchParams.get('origins') === 'CAPI') return json(res, Array.from({ length: 21000 }, (_, i) => ({ value: '10.' + (i >> 8 & 255) + '.' + (i & 255) + '.1', scope: 'Ip', origin: 'CAPI', type: 'ban', scenario: 'x', duration: '1h' }))); return json(res, decisions); }
  res.writeHead(404); res.end();
}).listen(18088, '127.0.0.1');
console.log('mocks listos: PVE 18006 · Docker 12375 · CrowdSec 18088');
