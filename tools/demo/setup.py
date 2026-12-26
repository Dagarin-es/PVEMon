#!/usr/bin/env python3
"""Configura un PVEMon de DEMOSTRACIÓN por API (nodo simulado, Docker, CrowdSec, kiosco). Uso: setup.py PUERTO FICHERO_CLAVE_ADMIN"""
import sys, json, re, urllib.request, http.cookiejar
port, pwf = sys.argv[1], sys.argv[2]
pw = re.search(r'Contraseña:\s*(\S+)', open(pwf).read()).group(1)
cj = http.cookiejar.CookieJar()
op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
def call(m, p, b=None):
    r = urllib.request.Request(f'http://127.0.0.1:{port}/api{p}', method=m, data=json.dumps(b).encode() if b is not None else None, headers={'content-type': 'application/json'})
    try: return json.loads(op.open(r).read() or b'null')
    except urllib.error.HTTPError as e: print(m, p, e.code, e.read()[:200]); raise
call('POST', '/auth/login', {'username': 'admin', 'password': pw})
try:
    sid = call('POST', '/servers', {'name': 'GEEKCOM', 'baseUrl': 'https://127.0.0.1:18006', 'tokenId': 'demo@pve!pvemon', 'tokenSecret': 'x' * 36, 'verifyTls': False})['server']['id']
except urllib.error.HTTPError:
    sid = next(e['serverId'] for e in call('GET', '/tree')['tree'])
call('POST', f'/servers/{sid}/monitor-all', {'monitored': True})
els = call('GET', '/tree')
def flat(l):
    for e in l:
        yield e
        yield from flat(e.get('children', []))
els = list(flat(els['tree']))
vm = next(e for e in els if e['kind'] == 'vm' and e['name'] == 'Docker-Host')
print('docker:', call('PUT', f"/elements/{vm['id']}/docker", {'host': '127.0.0.1', 'port': 12375}))
call('POST', f'/servers/{sid}/monitor-all', {'monitored': True})
call('PUT', '/crowdsec/config', {'enabled': True, 'url': 'http://127.0.0.1:18088', 'key': 'demo-bouncer-key', 'decisionsEvery': 2, 'historyDays': 30, 'ownIps': '', 'spikeCount': 50, 'spikeMinutes': 10, 'alerts': {'down': True, 'spike': True, 'self': True, 'scenario': True, 'nodata': True}})
print('crowdsec:', str(call('POST', '/crowdsec/refresh', {}))[:160])

by = {e['name']: e['id'] for e in els}
T = lambda i, eid, x, y, w, h, **k: {'id': i, 'elementId': eid, 'x': x, 'y': y, 'w': w, 'h': h, 'cpu': True, 'mem': True, 'disk': False, **k}
S = lambda i, ty, x, y, w, h: {'id': i, 'elementId': '', 'type': ty, 'x': x, 'y': y, 'w': w, 'h': h, 'cpu': False, 'mem': False, 'disk': False}
k = call('POST', '/kiosks', {'name': 'Sala de máquinas', 'aspect': 1.78})
layout = [S('a', 'systems', 1, 2, 34, 29), S('b', 'security', 37, 2, 30, 28), S('c', 'bkstatus', 69, 2, 30, 28),
          T('d', by['pve-geekcom'], 1, 34, 32, 26, disk=True), T('e', by['Frigate'], 35, 33, 32, 26), T('f', by['HomeAssistant'], 69, 33, 30, 26),
          T('g', by['Windows-Oficina'], 35, 62, 32, 26), T('h', by['Nginx-Proxy-Manager'], 69, 62, 30, 26)]
call('PUT', f"/kiosks/{k['id']}", {'layout': layout, 'theme': 'dark'})
call('PUT', '/kiosks-main', {'kind': 'panel', 'id': k['id']})
print('kiosco', k['id'])
