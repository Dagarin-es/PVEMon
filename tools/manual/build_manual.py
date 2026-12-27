#!/usr/bin/env python3
"""Manual PVEMon + BCKMon con el diseño del manual de Agendario (ES y EN).
Reutiliza el contenido de build_combo.py (aplanado, capítulos numerados), añade capítulos de detalle y
genera: portada aparte (sin pie) + cuerpo con índice con páginas (2 pasadas con pdftotext) y los une con pypdf.
Uso: python3 tools/manual/build_manual.py [salida]   (por defecto: docs/landing/manual/)"""
import html, os, re, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
from pypdf import PdfReader, PdfWriter
import build, build_combo, install
from build import Doc, VER, CONTACT, b64, flat
from build_combo import chapters

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'docs', 'landing', 'manual')
PUB = os.path.join(HERE, '..', '..', 'public')
SH2 = os.path.join(HERE, 'shots2')
DATE = build.DATE
DAGALAB = os.path.join(HERE, '..', '..', 'docs', 'brand', 'dagalab-horizontal.png')
FILES = {'es': 'PVEMon-BCKMon-Manual.pdf', 'en': 'PVEMon-BCKMon-Manual-EN.pdf'}

# --- capturas nuevas (datos de ejemplo) con la antigua como respaldo -------------------------------
_old_img = Doc.img


def _img(self, name, es, en, narrow=False, old=False):
    p = os.path.join(SH2, f'{self.ed}-{self.lang}-{name}.jpg')
    if old or not os.path.exists(p):
        return _old_img(self, name, es, en, narrow, old)
    cls = 'shot narrow' if narrow else 'shot'
    self.parts.append(f'<figure class="{cls}"><img src="{flat(p)}"><figcaption>{html.escape(self.t(es, en))}</figcaption></figure>')


Doc.img = _img


# --- capítulos nuevos ------------------------------------------------------------------------------
def phones(lang, items):
    """Móviles en fila: items = [(ed, nombre, texto es, texto en)]"""
    out = '<div class="phones">'
    for ed, n, es, en in items:
        out += f'<div class="ph"><img src="{flat(os.path.join(SH2, f"{ed}-{lang}-{n}.jpg"), frame=0.035)}"><div class="cap">{html.escape(es if lang == "es" else en)}</div></div>'
    return out + '</div>'


def mobile_chapter(d):
    d.h1('La app en el móvil', 'The app on your phone')
    d.p('En el móvil la pantalla se reorganiza: las tarjetas pasan a una columna, el menú se abre con el botón de las tres rayas y las fichas ocupan todo el ancho. Todo lo que haces en el ordenador lo haces igual aquí. Si la instalas como app (capítulo «Instalar como app»), se abre a pantalla completa y recibe notificaciones push.',
        'On a phone the screen rearranges itself: cards move to one column, the menu opens with the three-line button and tiles use the full width. Everything you do on a computer works the same here. If you install it as an app (chapter «Installing as an app») it opens full screen and receives push notifications.')
    d.parts.append(phones(d.lang, [('pvemon', 'm-estado', 'Estado de un vistazo (PVEMon)', 'State at a glance (PVEMon)'), ('pvemon', 'm-ficha', 'Ficha de un elemento', 'Detail of an item'),
                                   ('pvemon', 'm-menu', 'El menú lateral', 'The side menu'), ('bckmon', 'm-backups', 'Copias en BCKMon (cobre)', 'Backups in BCKMon (copper)')]))
    d.h2('Consejos para el móvil', 'Phone tips')
    d.ul([('Tira hacia abajo en cualquier pantalla para refrescar los datos al momento.', 'Pull down on any screen to refresh the data at once.'),
          ('Para recibir avisos con el móvil bloqueado, instala la app e inicia sesión **una vez** con HTTPS (los avisos push no funcionan sin él).', 'To receive notices while the phone is locked, install the app and sign in **once** over HTTPS (push notices do not work without it).'),
          ('Activa los avisos en **Personalizar › Mis avisos** y comprueba con el botón de prueba que llega uno.', 'Turn notices on in **Customise › My notices** and check with the test button that one arrives.'),
          ('iOS solo permite push en apps instaladas en la pantalla de inicio (iOS 16.4 o superior).', 'iOS only allows push in apps installed on the home screen (iOS 16.4 or later).')])


def alert_ref(d):
    d.h1('Referencia de alertas', 'Alert reference')
    d.p('Estas son las reglas que vienen **de serie**. El administrador puede cambiar umbrales y tiempos, desactivarlas o crear otras en **Ajustes › Alertas**. Una alerta salta cuando la condición dura el tiempo indicado y se resuelve sola tras un minuto estable.',
        'These are the rules that come **by default**. The administrator can change thresholds and times, switch them off or create others in **Settings › Alerts**. An alert fires when the condition lasts the given time and resolves itself after a minute of stability.')
    if not d.bck:
        d.table([('Regla', 'Rule'), ('Condición', 'Condition'), ('Durante', 'For'), ('Gravedad', 'Severity')], [
            (('Nodo sin conexión', 'Node offline'), ('No responde', 'Not responding'), ('3 min', '3 min'), ('Crítica', 'Critical')),
            (('Parado o sin respuesta', 'Stopped or unresponsive'), ('Máquina/LXC/contenedor parado', 'Machine/LXC/container stopped'), ('2 min', '2 min'), ('Crítica', 'Critical')),
            (('Docker sin respuesta', 'Docker unresponsive'), ('El proxy de Docker no contesta', 'The Docker proxy does not answer'), ('3 min', '3 min'), ('Aviso', 'Warning')),
            (('Contenedor en mal estado', 'Unhealthy container'), ('Healthcheck en rojo', 'Failing healthcheck'), ('2 min', '2 min'), ('Aviso', 'Warning')),
            (('Máquina con contenedores caídos', 'Machine with stopped containers'), ('Alguno parado', 'Any stopped'), ('5 min', '5 min'), ('Aviso', 'Warning')),
            (('Temperatura alta del nodo', 'High node temperature'), ('Más de 85 °C', 'Above 85 °C'), ('5 min', '5 min'), ('Aviso', 'Warning')),
            (('CPU alta', 'High CPU'), ('Más del 90 %', 'Above 90 %'), ('5 min', '5 min'), ('Aviso', 'Warning')),
            (('Memoria alta (nodo / LXC)', 'High memory (node / LXC)'), ('Más del 90 %', 'Above 90 %'), ('5 min', '5 min'), ('Aviso', 'Warning')),
            (('Disco casi lleno', 'Disk almost full'), ('Más del 90 %', 'Above 90 %'), ('10 min', '10 min'), ('Crítica', 'Critical')),
            (('Almacén de copias casi lleno', 'Backup storage almost full'), ('Más del 90 %', 'Above 90 %'), ('10 min', '10 min'), ('Aviso', 'Warning')),
            (('Disco con fallo (SMART o ZFS)', 'Failing disk (SMART or ZFS)'), ('Cualquier fallo', 'Any failure'), ('1 min', '1 min'), ('Crítica', 'Critical')),
            (('Desgaste alto del SSD', 'High SSD wear'), ('Más del 90 %', 'Above 90 %'), ('1 min', '1 min'), ('Aviso', 'Warning')),
            (('Disco muy caliente', 'Very hot disk'), ('Más de 65 °C', 'Above 65 °C'), ('10 min', '10 min'), ('Aviso', 'Warning')),
            (('Copia con problema', 'Backup with a problem'), ('Falta, falla o es antigua', 'Missing, failing or too old'), ('1 min', '1 min'), ('Crítica', 'Critical')),
            (('Accesos fallidos a Proxmox', 'Failed Proxmox logins'), ('Más de 4 recientes', 'More than 4 recent'), ('Al instante', 'Instant'), ('Aviso', 'Warning'))])
    else:
        d.table([('Regla', 'Rule'), ('Condición', 'Condition'), ('Durante', 'For'), ('Gravedad', 'Severity')], [
            (('Copia con problema', 'Backup with a problem'), ('Falta, falla o es antigua', 'Missing, failing or too old'), ('1 min', '1 min'), ('Crítica', 'Critical')),
            (('Almacén de copias casi lleno', 'Backup storage almost full'), ('Más del 90 %', 'Above 90 %'), ('10 min', '10 min'), ('Aviso', 'Warning'))])
    d.note('Los nodos y su temperatura, las máquinas, Docker, los discos y los accesos fallidos solo existen en PVEMon. BCKMon solo trae las reglas de copias.',
           'Nodes and their temperature, machines, Docker, disks and failed logins exist only in PVEMon. BCKMon only ships the backup rules.')


def commands_chapter(d):
    d.h1('Comandos útiles', 'Useful commands')
    d.p('Todos se ejecutan como **root** en el servidor donde corre Docker, desde la carpeta del proyecto (por ejemplo `/opt/pvemon`). Para BCKMon cambia el nombre `pvemon` por `bckmon`.',
        'All of them run as **root** on the server where Docker runs, from the project folder (for example `/opt/pvemon`). For BCKMon replace the name `pvemon` with `bckmon`.')
    d.h2('Día a día', 'Day to day')
    d.table([('Para…', 'To…'), ('Orden', 'Command')], [
        (('Ver si está sano', 'Check it is healthy'), ('`curl http://localhost:3000/api/health`', '`curl http://localhost:3000/api/health`')),
        (('Ver el estado del contenedor', 'See the container state'), ('`docker compose ps`', '`docker compose ps`')),
        (('Ver los registros en directo', 'Follow the logs live'), ('`docker logs --tail 100 -f pvemon`', '`docker logs --tail 100 -f pvemon`')),
        (('Reiniciar', 'Restart'), ('`docker compose restart`', '`docker compose restart`')),
        (('Actualizar a la última versión', 'Update to the latest version'), ('`docker compose pull && docker compose up -d`', '`docker compose pull && docker compose up -d`')),
        (('Parar sin perder datos', 'Stop without losing data'), ('`docker compose down`', '`docker compose down`'))])
    d.h2('Cuentas de usuario', 'User accounts')
    d.table([('Para…', 'To…'), ('Orden', 'Command')], [
        (('Crear un administrador', 'Create an administrator'), ('`docker compose exec pvemon node dist/cli.js create-admin NOMBRE`', '`docker compose exec pvemon node dist/cli.js create-admin NAME`')),
        (('Restablecer una contraseña', 'Reset a password'), ('`docker compose exec pvemon node dist/cli.js reset-password NOMBRE`', '`docker compose exec pvemon node dist/cli.js reset-password NAME`')),
        (('Quitar la verificación en dos pasos', 'Remove two-step verification'), ('`docker compose exec pvemon node dist/cli.js reset-2fa NOMBRE`', '`docker compose exec pvemon node dist/cli.js reset-2fa NAME`'))])
    d.note('La contraseña nueva se muestra **una sola vez** en pantalla. Apúntala y cámbiala al entrar.', 'The new password is shown **only once** on screen. Write it down and change it when you sign in.')
    d.h2('Copia manual de los datos', 'Manual copy of the data')
    install.code(d, 'cd /opt/pvemon\ndocker compose stop\ntar czf /root/pvemon-data-$(date +%F).tgz data .env\ndocker compose start')
    d.p('Guarda ese archivo fuera del servidor. Sin la `SECRET_KEY` (el `.env`) los datos cifrados no se pueden recuperar.', 'Keep that file off the server. Without the `SECRET_KEY` (the `.env`) the encrypted data cannot be recovered.')


def version_chapter(d):
    d.h1('Cómo saber la versión', 'How to know the version')
    d.ol([('Pulsa el botón **ChangeLog** del menú: lista las novedades de cada versión y la primera es la que tienes instalada.', 'Press the **ChangeLog** button in the menu: it lists the changes of each version and the first one is the version you have installed.'),
          ('En el servidor, `docker images dagarines/pvemon` muestra la etiqueta y la fecha de la imagen descargada.', 'On the server, `docker images dagarines/pvemon` shows the tag and date of the downloaded image.'),
          (f'Si fijaste una versión en el `docker-compose.yml` (por ejemplo `dagarines/pvemon:{VER}`), esa es la que corre.', f'If you pinned a version in `docker-compose.yml` (for example `dagarines/pvemon:{VER}`), that is the one running.')])
    d.h2('Soporte y contacto', 'Support and contact')
    d.p(f'¿Un fallo, una duda o una idea? Escribe a **{CONTACT}**. Indica la versión que tienes instalada y no envíes contraseñas, tokens ni claves.',
        f'Found a bug, have a question or an idea? Write to **{CONTACT}**. Tell us the version you have installed and do not send passwords, tokens or keys.')
    d.note('Para saber si hay una versión nueva, mira las etiquetas en Docker Hub o las «Releases» del repositorio en GitHub.', 'To know whether a newer version exists, check the tags on Docker Hub or the repository «Releases» on GitHub.')


# --- ensamblado --------------------------------------------------------------------------------------
ROM = 'I II III IV V'.split()


def build_chapters(lang):
    c = build_combo.build_combo(lang)
    entries = []  # (id, titulo, html, grupo)
    group = ''
    for (kind, i, t), it in zip(c.toc, c.items):
        if kind == 'part':
            group = t; continue
        entries.append([i, t, it, group])

    def mk(fn):
        d = Doc('pvemon', lang); fn(d)
        return list(chapters(d).items()), d
    # insertar capítulos nuevos: móvil antes del primero del grupo PVEMon; anexos al final
    idx = next(n for n, e in enumerate(entries) if e[3] in ('PVEMon',))
    for k, (t, parts) in reversed(list(enumerate(mk(mobile_chapter)[0]))):
        entries.insert(idx, ['x', t, f'<h1>{html.escape(t)}</h1>' + ''.join(parts), 'Uso común' if lang == 'es' else 'Common use'])
    nov = next((n for n, e in enumerate(entries) if e[3] in ('Anexos', 'Appendices')), len(entries))
    ins = []
    for fn in (alert_ref, commands_chapter, version_chapter):
        for t, parts in mk(fn)[0]:
            ins.append(['x', t, f'<h1>{html.escape(t)}</h1>' + ''.join(parts), 'Anexos' if lang == 'es' else 'Appendices'])
    entries[nov:nov] = ins
    return entries


def badge_for(group, title, lang):
    b = []
    if group == 'PVEMon': b.append('<span class="bd pve">PVE</span>')
    if group == 'BCKMon': b.append('<span class="bd bck">BCK</span>')
    if re.search(r'Ajustes|Settings', title): b.append('<span class="bd adm">ADMIN</span>')
    return ''.join(b)


def body_html(lang, entries, pages=None):
    t = lambda es, en: es if lang == 'es' else en
    toc, body, n = '', '', 0
    for e in entries:
        i, title, htm, group = e
        n += 1
        tok = f'c{n}'
        h2s = re.findall(r'<h2>(.*?)</h2>', htm)
        # número y badge en el h1, token invisible en h1 y h2
        htm = re.sub(r'<h1[^>]*>(.*?)</h1>', lambda m: f'<h1 id="{tok}"><span class="num">{n}</span>{m.group(1)}{badge_for(group, html.unescape(m.group(1)), lang)}<span class="tk">§{tok}§</span></h1>', htm, count=1)
        sub = ''
        for k, h in enumerate(h2s):
            st = f'{tok}h{k}'
            htm = htm.replace(f'<h2>{h}</h2>', f'<h2 id="{st}">{h}<span class="tk">§{st}§</span></h2>', 1)
            pg = (pages or {}).get(st, '·')
            sub += f'<li class="l2"><a href="#{st}"><span>{h}</span><i></i><b>{pg}</b></a></li>'
        pg = (pages or {}).get(tok, '·')
        toc += f'<li class="l1"><a href="#{tok}"><span><em>{n}</em>{html.escape(title)}</span><i></i><b>{pg}</b></a></li>{sub}'
        htm = re.sub(r'<ol start="(\d+)">', lambda m: f'<ol style="counter-reset:st {int(m.group(1))-1}">', htm)
        htm = re.sub(r'(</ol>(?:<pre.*?</pre>|<div class="box.*?</div>)+)<ol>', r'\1<ol class="cont">', htm, flags=re.S)
        body += htm
    return toc, body


CSS = '''
@page{size:A4;margin:18mm 16mm 20mm}
*{box-sizing:border-box}
body{font:10pt/1.55 Inter,"DejaVu Sans",sans-serif;color:#1e1b3a;margin:0}
a{color:inherit;text-decoration:none}
.tk{font-size:1px;color:#fff;letter-spacing:0;font-weight:400}
h1{font-size:20pt;font-weight:800;letter-spacing:-.02em;color:#3a4bd0;margin:0 0 5mm;padding-bottom:2.2mm;border-bottom:1.6px solid #c9d0f5;page-break-before:always;page-break-after:avoid;display:flex;align-items:baseline;gap:3mm}
h1.first{page-break-before:avoid}
h1 .num{color:#9aa6ee;font-weight:700}
.bd{font:700 7.5pt Inter,sans-serif;letter-spacing:.06em;padding:.6mm 2mm;border-radius:1.2mm;align-self:center;margin-left:1mm}
.bd.pve{background:#e6ecff;color:#2f4fd0}.bd.bck{background:#fdeedd;color:#b3601a}.bd.adm{background:#fde4e4;color:#c02a2a}
h2{font-size:12.5pt;font-weight:800;margin:6.5mm 0 2.2mm;color:#1e1b3a;page-break-after:avoid}
p{margin:0 0 3mm}ul,ol{margin:0 0 3.5mm;padding-left:5.5mm}li{margin-bottom:1.3mm}
code{font:8.6pt "DejaVu Sans Mono",monospace;background:#eef0fb;color:#2a2f7a;padding:.2mm 1.1mm;border-radius:1mm}
pre{background:#1e1b3a!important;color:#e6e8ff;padding:3.2mm 4mm!important;border-radius:2.5mm!important;font:8.3pt/1.5 "DejaVu Sans Mono",monospace!important;page-break-inside:avoid}
ol{list-style:none;padding-left:0;counter-reset:st}
ol.cont{counter-reset:none}
ol>li{counter-increment:st;position:relative;padding-left:8.5mm;margin-bottom:2.6mm;min-height:6mm}
ol>li::before{content:counter(st);position:absolute;left:0;top:.1mm;width:5.6mm;height:5.6mm;border-radius:50%;background:#3a4bd0;color:#fff;font:700 8pt/5.6mm Inter,sans-serif;text-align:center}
.bckpart ol>li::before{background:#c9741f}
table{border-collapse:collapse;width:100%;margin:2mm 0 5mm;font-size:9pt;page-break-inside:avoid}
th{background:none;color:#6b6f8c;text-align:left;font:700 7.8pt Inter,sans-serif;letter-spacing:.05em;text-transform:uppercase;padding:1.6mm 2.4mm;border-bottom:1.4px solid #d5d9ee}
td{border-bottom:1px solid #e8eaf5;padding:2mm 2.4mm;vertical-align:top}
.box{border:1px solid #c5d0fa;border-left:3px solid #3a4bd0;background:#eef2ff;padding:2.6mm 3.8mm;margin:2mm 0 4.5mm;border-radius:1.5mm;page-break-inside:avoid}
.box.warn{border-color:#f3d37a;border-left-color:#e0a800;background:#fff8e1}
.bckpart h1{color:#b3601a;border-color:#f1d7bb}.bckpart h1 .num{color:#e0b283}
.bckpart .box{border-color:#f1d7bb;border-left-color:#c9741f;background:#fdf4ea}.bckpart code{background:#fbeede;color:#8a4a12}
figure{margin:2.5mm 0 5.5mm;page-break-inside:avoid;text-align:center}
figure img{max-width:100%;max-height:150mm}
figure.narrow img{max-height:125mm;max-width:72%}
figcaption{font-size:8.3pt;color:#6b6f8c;margin-top:1.6mm}
.phones{display:flex;justify-content:space-between;gap:3mm;margin:3mm 0 5mm;page-break-inside:avoid}
.ph{flex:1;text-align:center}.ph img{width:100%;display:block}
.ph .cap{font-size:8pt;color:#6b6f8c;margin-top:1.8mm}
/* índice */
.tocwrap h1{margin-bottom:4mm}
.toc{list-style:none;padding:0;margin:0}
.toc li{margin:0}.toc a{display:flex;align-items:baseline;gap:1.5mm}
.toc i{flex:1;border-bottom:1px dotted #b9bedb;transform:translateY(-1px)}
.toc .l1{margin-top:2.6mm;font-weight:800;font-size:10pt;color:#3a4bd0}.toc .l1 em{font-style:normal;margin-right:2mm;color:#9aa6ee}
.toc .l2{font-size:8.2pt;color:#4a4d6a;padding-left:6mm;line-height:1.38}.toc b{font-weight:600}
'''


def render_body(pg, lang, entries, pages):
    toc, body = body_html(lang, entries, pages)
    title = 'Índice' if lang == 'es' else 'Contents'
    html_ = f'<!doctype html><meta charset="utf-8"><style>{CSS}</style><div class="tocwrap"><h1 class="first"><span>{title}</span></h1><ul class="toc">{toc}</ul></div>{body}'
    pg.set_content(html_, wait_until='load')
    foot = f'<div style="font:8pt Inter,sans-serif;color:#6b6f8c;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>PVEMon + BCKMon · Manual · v{VER} · Parte de Centinela · {"por" if lang=="es" else "by"} Dagarin · {CONTACT}</span><span class="pageNumber"></span></div>'
    f = tempfile.mktemp(suffix='.pdf')
    pg.pdf(path=f, format='A4', display_header_footer=True, header_template='<div></div>', footer_template=foot,
           margin={'top': '18mm', 'bottom': '20mm', 'left': '16mm', 'right': '16mm'}, print_background=True)
    return f


def find_pages(pdf):
    n = len(PdfReader(pdf).pages); pages = {}
    for p in range(1, n + 1):
        txt = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), pdf, '-'], capture_output=True, text=True).stdout
        for m in re.finditer(r'§(c\d+(?:h\d+)?)§', txt):
            pages.setdefault(m.group(1), p)
    return pages


def cover_html(lang):
    t = lambda es, en: es if lang == 'es' else en
    cen = b64(os.path.join(PUB, 'centinela.svg')); pve = b64(os.path.join(PUB, 'icon.svg')); bck = b64(os.path.join(PUB, 'palettes', 'bckmon', 'cobre', 'icon.svg'))
    ph = lambda ed, n, rot, x, y, z: f'<div class="pp" style="left:{x}mm;top:{y}mm;transform:rotate({rot}deg);z-index:{z}"><img src="{b64(os.path.join(SH2, f"{ed}-{lang}-{n}.jpg"))}"></div>'
    return f'''<!doctype html><meta charset="utf-8"><style>
@page{{size:A4;margin:0}}*{{box-sizing:border-box}}
body{{margin:0;font-family:Inter,sans-serif;color:#1e1b3a}}
.pg{{width:210mm;height:297mm;position:relative;overflow:hidden;background:linear-gradient(180deg,#eef0ff 0,#fff 55%,#fff7e6 100%)}}
.bar{{position:absolute;left:0;top:0;bottom:0;width:14mm;background:linear-gradient(180deg,#3a4bd0 0,#7c5cf0 55%,#f0b45a 100%)}}
.in{{position:absolute;left:34mm;top:48mm;right:20mm}}
.lg{{display:flex;gap:5mm;align-items:center}}.lg img{{width:34mm;height:34mm;border-radius:8mm;box-shadow:0 8px 24px rgba(58,75,208,.28)}}.lg img+img{{box-shadow:0 8px 24px rgba(201,116,31,.3)}}
.lg .pl{{font-size:26pt;font-weight:700;color:#8a8fb0}}
h1{{font-size:36pt;white-space:nowrap;font-weight:800;letter-spacing:-.03em;margin:16mm 0 0;color:#2d2a78;line-height:1;border:0;display:block;page-break-before:avoid}}
h1 i{{font-style:normal;color:#b3601a}}
.s{{font-size:16pt;color:#3a4bd0;margin-top:4mm}}
.fm{{font-size:10.5pt;letter-spacing:.08em;color:#8a8fb0;margin-top:3mm;display:flex;align-items:center;gap:2.5mm}}.fm img{{width:7mm;height:7mm;border-radius:2mm}}
.d{{font-size:11pt;color:#4a4d6a;margin-top:9mm;max-width:105mm;line-height:1.55}}
.pp{{position:absolute;width:44mm;background:#15132b;padding:1.6mm;border-radius:6mm;box-shadow:0 14px 30px rgba(30,27,58,.3)}}.pp img{{width:100%;border-radius:4.6mm;display:block}}
.v{{position:absolute;left:34mm;bottom:22mm;font-size:10pt;color:#4a4d6a;line-height:1.6}}.v b{{color:#1e1b3a}}
.sig{{position:absolute;right:16mm;bottom:12mm;text-align:right}}.sig span{{display:block;font-size:10pt;font-style:italic;color:#6b6f8c;margin-bottom:1.5mm}}.sig img{{width:48mm;display:block}}
</style><div class="pg"><div class="bar"></div><div class="in"><div class="lg"><img src="{pve}"><span class="pl">+</span><img src="{bck}"></div>
<h1>PVE<i>Mon</i> <span style="color:#8a8fb0;font-weight:700">+</span> BCK<i>Mon</i></h1>
<div class="s">{t("Manual de instalación y uso", "Installation and user manual")}</div>
<div class="fm"><img src="{cen}">{t("Parte de Centinela · por Dagarin", "Part of Centinela · by Dagarin")}</div>
<div class="d">{t("Monitores de homelab autoalojados: nodos Proxmox, máquinas virtuales, contenedores Docker y copias de seguridad, en la web y en el móvil.", "Self-hosted homelab monitors: Proxmox nodes, virtual machines, Docker containers and backups, on the web and on your phone.")}</div></div>
{ph("pvemon", "m-estado", -6, 50, 165, 1)}{ph("pvemon", "m-ficha", 0, 98, 155, 3)}{ph("bckmon", "m-backups", 6, 146, 165, 2)}
<div class="v"><b>{t("Versión", "Version")} {VER}</b> · {DATE[lang]}<br>{t("Software libre", "Free software")} · Docker · Web (PWA) · dagalab.es/pvemon<br>{t("Contacto", "Contact")}: <b>{CONTACT}</b></div>
<div class="sig"><span>{t("Parte de", "Part of")}</span><img src="{b64(DAGALAB)}" alt="DagaLab"></div></div>'''


def main():
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        for lang in ('es', 'en'):
            entries = build_chapters(lang)
            pg = b.new_page()
            f1 = render_body(pg, lang, entries, None)
            pages = find_pages(f1)
            f2 = render_body(pg, lang, entries, pages)
            pages2 = find_pages(f2)
            if pages2 != pages:  # una pasada más si el índice cambió de longitud
                f2 = render_body(pg, lang, entries, pages2)
            cv = tempfile.mktemp(suffix='.pdf')
            # La portada lleva sombras y degradados que Vista Previa de macOS dibuja como recuadros grises:
            # se convierte en una imagen (JPEG) y la página del PDF lleva solo esa imagen.
            ctx = b.new_context(viewport={'width': 794, 'height': 1123}, device_scale_factor=2.4)
            cp = ctx.new_page(); cp.set_content(cover_html(lang), wait_until='load'); cp.wait_for_timeout(300)
            jpg = tempfile.mktemp(suffix='.jpg'); cp.screenshot(path=jpg, type='jpeg', quality=92, clip={'x': 0, 'y': 0, 'width': 794, 'height': 1123}); ctx.close()
            pg.set_content('<!doctype html><style>@page{size:210mm 297mm;margin:0}html,body{margin:0}img{display:block;width:210mm;height:297mm}</style><img src="' + b64(jpg) + '">', wait_until='load')
            pg.pdf(path=cv, width='210mm', height='297mm', print_background=True)
            w = PdfWriter()
            for r in (PdfReader(cv), PdfReader(f2)):
                for pgx in r.pages: w.add_page(pgx)
            out = os.path.join(OUT, FILES[lang]); w.write(out)
            print('ok', out, len(w.pages), 'págs', os.path.getsize(out) // 1024, 'KB')
            pg.close()
        b.close()


if __name__ == '__main__':
    main()
