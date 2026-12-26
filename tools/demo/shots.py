#!/usr/bin/env python3
"""Capturas PVEMon con datos de demostración → JPG. Uso: shots.py PUERTO FICHERO_CLAVE SALIDA   (hace es y en, escritorio y móvil)"""
import sys, re, os
from playwright.sync_api import sync_playwright
port, pwf, out = sys.argv[1], sys.argv[2], sys.argv[3]
pw = re.search(r'Contraseña:\s*(\S+)', open(pwf).read()).group(1)
CH = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'
TABS = {'es': dict(alertas='Alertas', notif='Notificaciones', usuarios='Usuarios', sistema='Sistema', dev='Dispositivos', upd='Actualizaciones de imágenes'),
        'en': dict(alertas='Alerts', notif='Notifications', usuarios='Users', sistema='System', dev='Devices', upd='Image updates')}
def jpg(png): 
    from PIL import Image
    Image.open(png).convert('RGB').save(png[:-4] + '.jpg', quality=82); os.remove(png)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH)
    for lang in ('es', 'en'):
        T = TABS[lang]; pre = f'{out}/pvemon-{lang}-'
        for mobile in (False, True):
            ctx = b.new_context(viewport={'width': 390, 'height': 844} if mobile else {'width': 1400, 'height': 1094}, device_scale_factor=2 if mobile else 1, reduced_motion='reduce', is_mobile=mobile, has_touch=mobile)
            ctx.add_init_script(f"localStorage.setItem('pvemon.theme','{'dark' if mobile else 'light'}');localStorage.setItem('pvemon.lang','{lang}')")
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(f'http://127.0.0.1:{port}/'); pg.wait_for_selector('input[autocomplete="username"]')
            pg.fill('input[autocomplete="username"]', 'admin'); pg.fill('input[type=password]', pw); pg.keyboard.press('Enter'); pg.wait_for_timeout(2500)
            def go(h, w=1500): pg.goto(f'http://127.0.0.1:{port}/#/{h}'); pg.wait_for_timeout(w)
            def sh(name, full=False): pg.wait_for_timeout(500); pg.screenshot(path=f'{pre}{name}.png', full_page=full); jpg(f'{pre}{name}.png')
            eid = pg.evaluate("fetch('/api/tree').then(r=>r.json()).then(t=>{let f=null;const w=l=>l.forEach(e=>{if(e.name==='Docker-Host')f=e.id;w(e.children||[])});w(t.tree);return f})")
            if mobile:
                go(''); sh('m-estado'); go('backups'); sh('m-backups'); go('e/' + eid); sh('m-ficha')
                pg.locator('.menubtn').click(); pg.wait_for_timeout(500); sh('m-menu')
            else:
                go(''); sh('estado'); go('backups'); sh('backups'); go('e/' + eid); sh('ficha')
                go('seguridad'); sh('seguridad'); go('kioscos'); sh('kioscos')
                go('docker'); pg.locator('.card', has_text='Arcane').first.screenshot(path=f'{pre}docker-upd.png'); jpg(f'{pre}docker-upd.png')
                go('cuenta'); pg.locator('.sec').filter(has=pg.locator('b', has_text=re.compile('^' + T['dev'] + '$'))).last.screenshot(path=f'{pre}dispositivos.png'); jpg(f'{pre}dispositivos.png')
                go('cuenta'); sh('cuenta')
                go('ajustes')
                for k in ('alertas', 'notif', 'usuarios', 'sistema'):
                    pg.get_by_role('tab', name=T[k], exact=True).first.click(); pg.wait_for_timeout(1000); sh({'alertas': 'alertas', 'notif': 'notif', 'usuarios': 'usuarios', 'sistema': 'sistema'}[k])
                go('kiosko/principal', 3500); sh('kiosko')
            print(lang, 'móvil' if mobile else 'escritorio', 'errores:', errs[:3])
            ctx.close()
    b.close()
