#!/usr/bin/env python3
"""Manual único PVEMon + BCKMon (castellano e inglés). Reutiliza los capítulos de build.py e install.py
y los ordena en: introducción · parte I instalación · parte II uso común · parte III PVEMon · parte IV BCKMon · anexos.
Uso: python3 tools/manual/build_combo.py [salida]   (por defecto: landing/ )"""
import html, os, re, sys
from playwright.sync_api import sync_playwright
import build, install
from build import Doc, VER, b64

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'landing')
DATE = {'es': '19 de noviembre de 2026', 'en': '19 November 2026'}
PUB = os.path.join(HERE, '..', '..', 'public')


def chapters(d):
    """{título: [partes html]} en el orden del Doc."""
    out, cur = {}, None
    for p in d.parts:
        m = re.match(r'<h1 id="s\d+">(.*)</h1>', p)
        if m:
            cur = html.unescape(m.group(1)); out[cur] = []
        elif cur is not None:
            out[cur].append(p)
    return out


class Combo:
    def __init__(self, lang):
        self.lang, self.items, self.toc, self.n = lang, [], [], 0
        self.d = Doc('pvemon', lang)   # solo para t(), x() y las tablas

    def t(self, es, en): return es if self.lang == 'es' else en

    def part(self, es, en, es2, en2):
        self.n += 1
        self.toc.append(('part', f'p{self.n}', self.t(es, en)))
        self.items.append(f'<div class="part" id="p{self.n}"><div class="pn">{self.t("Parte", "Part")} {"I II III IV V".split()[sum(1 for x in self.toc if x[0]=="part")-1]}</div><h1 class="pt">{html.escape(self.t(es, en))}</h1><p>{html.escape(self.t(es2, en2))}</p></div>')

    def chap(self, title, parts, new_title=None):
        self.n += 1
        t = new_title or title
        self.toc.append(('ch', f's{self.n}', t))
        self.items.append(f'<h1 id="s{self.n}">{html.escape(t)}</h1>' + ''.join(parts))

    def raw_chapter(self, es, en, fn):
        """Capítulo escrito aquí con los métodos de Doc."""
        d = Doc('pvemon', self.lang); fn(d)
        ch = chapters(d)
        for k, v in ch.items(): self.chap(k, v)

    def render(self):
        accent = '#3a6df0'; cu = '#c9741f'
        pve = b64(os.path.join(PUB, 'icon.svg')); bck = b64(os.path.join(PUB, 'palettes', 'bckmon', 'cobre', 'icon.svg'))
        toc = ''
        for kind, i, t in self.toc:
            toc += f'<li class="t{kind}"><a href="#{i}">{html.escape(t)}</a></li>'
        css = f'''
@page{{size:A4;margin:18mm 16mm 20mm}}
*{{box-sizing:border-box}}
body{{font:10.5pt/1.5 Inter,"DejaVu Sans",sans-serif;color:#1b2233;margin:0}}
h1{{font-size:19pt;color:{accent};margin:9mm 0 4mm;padding-bottom:2mm;border-bottom:2px solid {accent};page-break-after:avoid}}
h1.bck{{color:{cu};border-color:{cu}}}
h2{{font-size:13pt;margin:6mm 0 2mm;color:#1b2233;page-break-after:avoid}}
p{{margin:0 0 3mm}} ul,ol{{margin:0 0 3mm;padding-left:6mm}} li{{margin-bottom:1.2mm}}
code{{font:9pt "DejaVu Sans Mono",monospace;background:#eef1f7;padding:0 1mm;border-radius:1mm}}
pre{{page-break-inside:avoid}}
table{{border-collapse:collapse;width:100%;margin:2mm 0 4mm;font-size:9.5pt;page-break-inside:avoid}}
th{{background:{accent};color:#fff;text-align:left;padding:1.6mm 2.4mm}} td{{border-bottom:1px solid #d8deea;padding:1.6mm 2.4mm;vertical-align:top}}
.box{{border-left:3px solid {accent};background:#f2f5fb;padding:2.5mm 3.5mm;margin:2mm 0 4mm;border-radius:0 2mm 2mm 0;page-break-inside:avoid}}
.box.warn{{border-color:#d33a3a;background:#fdf1f1}} .bckpart .box{{border-color:{cu};background:#fdf4ea}}
.bckpart th{{background:{cu}}}
figure{{margin:2mm 0 5mm;page-break-inside:avoid;text-align:center}} figure img{{max-width:100%;max-height:150mm;border-radius:2mm;border:1px solid #cfd6e4}}
figure.narrow img{{max-height:120mm;max-width:75%}}
figcaption{{font-size:8.5pt;color:#667089;margin-top:1.2mm}}
.cover{{height:250mm;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;page-break-after:always}}
.cover .row{{display:flex;align-items:center;gap:7mm}} .cover .lg{{width:34mm;height:34mm;border-radius:8mm}}
.cover .n1{{font-size:54pt;font-weight:800;letter-spacing:-1px;line-height:1}} .cover .n1 i,.cover .n2 i{{font-style:normal;background:linear-gradient(90deg,#2f5bea,#7c3aed);-webkit-background-clip:text;color:transparent}}
.cover .n2{{font-size:30pt;font-weight:800;line-height:1}} .cover .n2 i{{background:linear-gradient(90deg,#d9822b,#9a4a0c);-webkit-background-clip:text;color:transparent}}
.cover .row2{{display:flex;align-items:center;gap:5mm;margin:6mm 0 0 8mm}} .cover .row2 .lg{{width:17mm;height:17mm;border-radius:4mm}}
.cover .pl{{font-size:30pt;font-weight:700;color:#667089}}
.cover .g{{font-size:22pt;font-weight:700;margin-top:14mm}} .cover .s{{font-size:12pt;color:#667089;margin-top:3mm}} .cover .v{{margin-top:6mm;color:#667089}}
.toc{{list-style:none;padding:0;font-size:10pt}} .toc li{{margin-bottom:.6mm}} .toc li.tpart{{margin-top:3mm;font-weight:800;font-size:11pt}} .toc li.tch{{padding-left:6mm}} .toc a{{color:#1b2233;text-decoration:none}}
.part{{page-break-before:always;page-break-after:always;padding-top:85mm}}
.part .pn{{font-size:12pt;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:#667089}} .part h1.pt{{font-size:34pt;border:0;margin:2mm 0 6mm;page-break-before:avoid}} .part p{{font-size:13pt;color:#445}}
h1{{page-break-before:always}}
'''
        cover = f'''<div class="cover"><div class="row"><img class="lg" src="{pve}"><div class="n1">PVE<i>Mon</i></div></div>
<div class="row2"><span class="pl">+</span><img class="lg" src="{bck}"><div class="n2">BCK<i>Mon</i></div></div>
<div class="g">{self.t("Manual de instalación y de usuario", "Installation and user manual")}</div>
<div class="s">{self.t("Monitores de homelab: nodos Proxmox, máquinas y copias de seguridad", "Homelab monitors: Proxmox nodes, machines and backups")}</div>
<div class="v">{self.t("Versión", "Version")} {VER} · {DATE[self.lang]}<br>{self.t("Software libre · Dagarin", "Free software · Dagarin")} · dagarin.es/PVEMon</div></div>'''
        return f'<!doctype html><meta charset="utf-8"><style>{css}</style>{cover}<h1 style="page-break-before:avoid;margin-top:0">{self.t("Índice", "Contents")}</h1><ul class="toc">{toc}</ul>' + ''.join(self.items)


def intro(d):
    d.h1('Para empezar: dos programas, un manual', 'Getting started: two programs, one manual')
    d.p('**PVEMon** y **BCKMon** son dos aplicaciones web autoalojadas que comparten el mismo código, el mismo servidor y casi todas las pantallas. Se diferencian en lo que vigilan:',
        '**PVEMon** and **BCKMon** are two self-hosted web applications that share the same code, the same server and almost all the screens. They differ in what they watch:')
    d.table([('', ''), ('PVEMon', 'PVEMon'), ('BCKMon', 'BCKMon')],
            [(('Qué vigila', 'What it watches'), ('Nodos Proxmox, máquinas virtuales, contenedores LXC y Docker, discos, y las copias de seguridad.', 'Proxmox nodes, virtual machines, LXC and Docker containers, disks, and backups.'), ('Solo las copias de seguridad: las que avisan por correo, las de Proxmox, comprobaciones de archivos y la suya propia.', 'Only backups: those that report by e-mail, Proxmox ones, file checks and its own.')),
             (('Se conecta a', 'It connects to'), ('Tus nodos Proxmox (token de solo lectura), buzones de correo (IMAP) y destinos de copia.', 'Your Proxmox nodes (read-only token), mailboxes (IMAP) and backup destinations.'), ('Buzones de correo (IMAP) y destinos de copia. No necesita acceso a tus servidores.', 'Mailboxes (IMAP) and backup destinations. It needs no access to your servers.')),
             (('Puerto de ejemplo', 'Example port'), ('3000', '3000'), ('3001', '3001')),
             (('Paleta por defecto', 'Default palette'), ('Aurora (azul y violeta)', 'Aurora (blue and violet)'), ('Cobre', 'Copper')),
             (('Imagen Docker', 'Docker image'), ('`dagarines/pvemon`', '`dagarines/pvemon`'), ('`dagarines/bckmon`', '`dagarines/bckmon`')),
             (('Código', 'Source'), ('github.com/Dagarin-es/PVEMon', 'github.com/Dagarin-es/PVEMon'), ('github.com/Dagarin-es/BCKMon', 'github.com/Dagarin-es/BCKMon'))])
    d.h2('Cómo está organizado este manual', 'How this manual is organised')
    d.ul([('**Parte I · Instalación**: de cero a la aplicación funcionando con Docker Compose, Docker Hub o un gestor gráfico (Arcane, Portainer, Dockge, Synology). Vale para los dos programas.', '**Part I · Installation**: from scratch to a working application with Docker Compose, Docker Hub or a graphical manager (Arcane, Portainer, Dockge, Synology). It applies to both programs.'),
          ('**Parte II · Uso común**: entrar, menú, colores y iconos, alertas, kioscos, tu cuenta, instalación como app, privacidad, seguridad y la API. Es **idéntico** en los dos programas.', '**Part II · Common use**: signing in, menu, colours and icons, alerts, kiosks, your account, installing as an app, privacy, security and the API. It is **identical** in both programs.'),
          ('**Parte III · PVEMon**: lo exclusivo de PVEMon (panel, nodos, máquinas, Docker, accesos fallidos a Proxmox y sus ajustes).', '**Part III · PVEMon**: what is exclusive to PVEMon (dashboard, nodes, machines, Docker, failed Proxmox logins and its settings).'),
          ('**Parte IV · BCKMon**: lo exclusivo de BCKMon (su pantalla de copias, sus primeros pasos y sus ajustes).', '**Part IV · BCKMon**: what is exclusive to BCKMon (its backup screen, first steps and settings).')])
    d.note('En las partes I y II, donde veas «PVEMon», en BCKMon es igual cambiando el nombre (y la imagen Docker, la carpeta y el puerto). Las capturas de esas partes son de PVEMon; las de la parte IV son de BCKMon, con su paleta cobre. Todas usan datos de ejemplo.',
           'In parts I and II, wherever you read «PVEMon», BCKMon is the same changing the name (and the Docker image, folder and port). The screenshots in those parts are from PVEMon; those in part IV are from BCKMon, in its copper palette. All use sample data.')
    d.h2('Qué necesitas saber de antemano', 'What you need to know beforehand')
    d.p('Lo justo para copiar unos comandos en una terminal de Linux y entrar en una web. Todo lo demás está explicado aquí. Los comandos se ejecutan como **root** en el servidor, por eso no llevan `sudo`.',
        'Just enough to copy some commands into a Linux terminal and open a web page. Everything else is explained here. Commands are run as **root** on the server, which is why they carry no `sudo`.')


def api_chapter(d):
    d.h1('La API de solo lectura y Home Assistant', 'The read-only API and Home Assistant')
    d.p('Los dos programas ofrecen una **API REST de solo lectura** para llevar su estado a Home Assistant, a un panel propio o a un script. Solo admite consultas (`GET`) y se protege con **claves** que creas tú.',
        'Both programs offer a **read-only REST API** to bring their state to Home Assistant, your own dashboard or a script. It only accepts queries (`GET`) and is protected by **keys** that you create.')
    d.h2('Crear una clave', 'Creating a key')
    d.ol([('Entra como administrador y ve a **Ajustes › Sistema › Servicios externos**.', 'Sign in as administrator and go to **Settings › System › External services**.'),
          ('En «API de solo lectura» escribe un nombre (por ejemplo «Home Assistant») y pulsa crear.', 'Under «Read-only API» type a name (for example «Home Assistant») and create it.'),
          ('**Copia la clave en ese momento** (empieza por `pvm_`): no se vuelve a mostrar. Solo se guarda su huella, no la clave.', '**Copy the key right then** (it starts with `pvm_`): it is not shown again. Only its hash is stored, not the key.'),
          ('Puedes crear hasta 20 claves y borrar cualquiera cuando quieras. La lista muestra el último uso de cada una y desde qué dirección.', 'You can create up to 20 keys and delete any whenever you want. The list shows the last use of each and from which address.')])
    d.h2('Consultar', 'Querying')
    d.p('Envía la clave en la cabecera `Authorization: Bearer pvm_…` (o en `X-API-Key`). Hay un límite de 120 consultas por minuto.',
        'Send the key in the `Authorization: Bearer pvm_…` header (or in `X-API-Key`). There is a limit of 120 queries per minute.')
    d.table([('Dirección', 'Address'), ('Qué devuelve', 'What it returns')],
            [(('`/api/v1/summary`', '`/api/v1/summary`'), ('El resumen para un sensor: `ok` (todo bien o no), contadores y nombres de lo que falla, y el bloque `security` con los accesos fallidos a Proxmox.', 'The summary for a sensor: `ok` (all fine or not), counters and names of what fails, and the `security` block with failed Proxmox logins.')),
             (('`/api/v1/nodes`', '`/api/v1/nodes`'), ('Nodos Proxmox y su estado (PVEMon).', 'Proxmox nodes and their state (PVEMon).')),
             (('`/api/v1/guests`', '`/api/v1/guests`'), ('Máquinas virtuales, LXC y contenedores (PVEMon).', 'Virtual machines, LXC and containers (PVEMon).')),
             (('`/api/v1/backups`', '`/api/v1/backups`'), ('Todas las copias vigiladas y su estado.', 'All monitored backups and their state.')),
             (('`/api/v1/disks`', '`/api/v1/disks`'), ('Salud de los discos (PVEMon).', 'Disk health (PVEMon).')),
             (('`/api/v1/alerts`', '`/api/v1/alerts`'), ('Las alertas activas.', 'Active alerts.'))])
    d.p('Prueba desde cualquier terminal (sustituye la dirección y la clave):', 'Try it from any terminal (replace the address and the key):')
    install.code(d, 'curl -H "Authorization: Bearer pvm_TU_CLAVE" https://pvemon.tudominio.com/api/v1/summary' if d.lang == 'es' else 'curl -H "Authorization: Bearer pvm_YOUR_KEY" https://pvemon.yourdomain.com/api/v1/summary')
    d.h2('Ejemplo en Home Assistant', 'Home Assistant example')
    d.p('En `configuration.yaml`, un sensor binario que se enciende cuando algo necesita atención. Guarda la cabecera completa en `secrets.yaml` (`pvemon_bearer: "Bearer pvm_…"`):',
        'In `configuration.yaml`, a binary sensor that turns on when something needs attention. Keep the full header in `secrets.yaml` (`pvemon_bearer: "Bearer pvm_…"`):')
    install.code(d, '''rest:
  - resource: https://pvemon.tudominio.com/api/v1/summary
    scan_interval: 120
    headers:
      Authorization: !secret pvemon_bearer
    binary_sensor:
      - name: "PVEMon necesita atención"
        device_class: problem
        value_template: "{{ not value_json.ok }}"
    sensor:
      - name: "PVEMon copias con problema"
        value_template: "{{ value_json.backups.problems }}"''' if d.lang == 'es' else '''rest:
  - resource: https://pvemon.yourdomain.com/api/v1/summary
    scan_interval: 120
    headers:
      Authorization: !secret pvemon_bearer
    binary_sensor:
      - name: "PVEMon needs attention"
        device_class: problem
        value_template: "{{ not value_json.ok }}"
    sensor:
      - name: "PVEMon backups with problems"
        value_template: "{{ value_json.backups.problems }}"''')
    d.note('Después de editar `configuration.yaml`, comprueba la configuración y recárgala (Herramientas para desarrolladores › YAML). En BCKMon la API es la misma, pero sin nodos, máquinas ni discos.',
           'After editing `configuration.yaml`, check the configuration and reload it (Developer tools › YAML). In BCKMon the API is the same, but without nodes, machines or disks.')
    d.note('La clave solo sirve para leer. Si alguna vez se filtra, bórrala en Ajustes y crea otra: la anterior deja de funcionar al instante.',
           'A key can only read. If one ever leaks, delete it in Settings and create another: the old one stops working instantly.')


def build_combo(lang):
    P, B = build.build('pvemon', lang), build.build('bckmon', lang)
    IP, IB = install.build_install('pvemon', lang), install.build_install('bckmon', lang)
    cp, cb, ip, ib = chapters(P), chapters(B), chapters(IP), chapters(IB)
    nm = lambda ed, es, en: (es if lang == 'es' else en).replace('{N}', ed)
    c = Combo(lang)
    ck = lambda src, k, new=None: c.chap(k, src[k], new)
    t = c.t
    c.raw_chapter('', '', intro)
    # Parte I
    c.part('Instalación', 'Installation', 'De cero a la aplicación funcionando, con Docker Compose, Docker Hub o un gestor gráfico. Los pasos valen para PVEMon y BCKMon.', 'From scratch to a working application, with Docker Compose, Docker Hub or a graphical manager. The steps apply to PVEMon and BCKMon.')
    keys = list(ip)
    ant, A, Bk, C, prim, _con, ext, mant, prob = keys
    fix = lambda parts: [re.sub(r'<td>(\d)</td></tr>', lambda m: '<td>' + {'2': t('Camino A', 'Path A'), '3': t('Camino B', 'Path B'), '4': t('Camino C', 'Path C')}.get(m.group(1), m.group(1)) + '</td></tr>', p).replace('<th>Capítulo</th>', '<th>Sección</th>').replace('<th>Chapter</th>', '<th>Section</th>') for p in parts]
    c.chap(ant, fix(ip[ant]), t('Antes de empezar', 'Before you start'))
    c.chap(A, ip[A]); c.chap(Bk, ip[Bk]); c.chap(C, ip[C]); c.chap(prim, ip[prim]); c.chap(ext, ip[ext]); c.chap(mant, ip[mant]); c.chap(prob, ip[prob])
    # Parte II
    c.part('Uso común', 'Common use', 'Lo que ves y haces igual en PVEMon y en BCKMon.', 'What you see and do the same in PVEMon and BCKMon.')
    for k in cp:
        if k.startswith(('Entrar', 'Signing in')): c.chap(k, cp[k])
    for k in cp:
        if k.startswith(('Barra de', 'Title bar')): c.chap(k, cp[k])
    for k in cp:
        if k.startswith(('Colores', 'Colours')): c.chap(k, cp[k])
    for k in cp:
        if k in ('Alertas', 'Alerts', 'Kiosko', 'Kiosk') or k.startswith(('Personalizar', 'Customising', 'Instalar PVEMon', 'Installing PVEMon', 'Privacidad', 'Privacy')): c.chap(k, cp[k])
    for k in cp:
        if k.startswith(('Seguridad', 'Security')): c.chap(k, cp[k])
    for k in cp:
        if k.startswith(('Dispositivos', 'Devices')): c.chap(k, cp[k])
    c.raw_chapter('', '', api_chapter)
    # Parte III
    c.part('PVEMon', 'PVEMon', 'Lo exclusivo de PVEMon: el panel de nodos, las máquinas, Docker, los accesos fallidos a Proxmox y los ajustes de administración.', 'What is exclusive to PVEMon: the node dashboard, machines, Docker, failed Proxmox logins and the administration settings.')
    first = lambda ks, *p: next(k for k in ks if k.startswith(p))
    ck(cp, first(cp, 'Qué es', 'What it is'), t('PVEMon: qué es y qué puedes hacer', 'PVEMon: what it is and what you can do'))
    ck(cp, 'El Panel' if lang == 'es' else 'The Dashboard')
    c.chap(_con, ip[_con], t('Conectar tus nodos Proxmox', 'Connecting your Proxmox nodes'))
    ck(cp, first(cp, 'Nodos,', 'Nodes,'))
    ck(cp, first(cp, 'Pantalla Backups', 'Backups screen'), t('Pantalla Backups (PVEMon)', 'Backups screen (PVEMon)'))
    ck(cp, first(cp, 'Accesos fallidos', 'Failed logins'))
    ck(cp, first(cp, 'Avisos de actualización', 'Docker image update'))
    ck(cp, first(cp, 'Ajustes', 'Settings'), t('Ajustes de PVEMon (administradores)', 'PVEMon settings (administrators)'))
    # Parte IV
    c.part('BCKMon', 'BCKMon', 'Lo exclusivo de BCKMon: su pantalla de copias, sus primeros pasos y sus ajustes. Aquí las capturas son de BCKMon, en paleta cobre.', 'What is exclusive to BCKMon: its backup screen, first steps and settings. Here the screenshots are from BCKMon, in the copper palette.')
    start = len(c.items)
    ck(cb, first(cb, 'Qué es', 'What it is'), t('BCKMon: qué es y qué puedes hacer', 'BCKMon: what it is and what you can do'))
    ck(ib, first(ib, 'Primeros pasos', 'First steps'))
    ck(cb, first(cb, 'Pantalla Backups', 'Backups screen'), t('Pantalla Backups (BCKMon)', 'Backups screen (BCKMon)'))
    ck(cb, first(cb, 'Ajustes', 'Settings'), t('Ajustes de BCKMon (administradores)', 'BCKMon settings (administrators)'))
    for i in range(start, len(c.items)):  # envolver la parte IV en bckpart y teñir h1
        c.items[i] = '<div class="bckpart">' + c.items[i].replace('<h1 ', '<h1 class="bck" ') + '</div>'
    c.part('Anexos', 'Appendices', 'Novedades de las versiones recientes.', 'Changes in recent versions.')
    ck(cp, first(cp, 'Novedades', 'Recent'))
    return c


def main():
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang, name in (('es', 'PVEMon-BCKMon-Manual.pdf'), ('en', 'PVEMon-BCKMon-Manual-EN.pdf')):
            c = build_combo(lang)
            pg = b.new_page(); pg.set_content(c.render(), wait_until='load')
            foot = f'<div style="font:8pt Inter,sans-serif;color:#667089;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>PVEMon + BCKMon · {c.t("Manual", "Manual")} · v{VER}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'
            pg.pdf(path=os.path.join(OUT, name), format='A4', display_header_footer=True, header_template='<div></div>', footer_template=foot,
                   margin={'top': '18mm', 'bottom': '20mm', 'left': '16mm', 'right': '16mm'}, print_background=True)
            pg.close(); print('ok', name, os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB')
        b.close()


if __name__ == '__main__':
    main()
