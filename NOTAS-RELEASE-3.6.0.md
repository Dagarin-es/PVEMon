# PVEMon y BCKMon 3.6.0 · Atalaya 1.0.0

## Español
- **Atalaya 1.0.0: widgets para la pantalla de inicio.** Un widget que puedes estirar de 2×2 a 4×4: nodos y máquinas, copias, alertas activas y la copia que ha fallado, según lo que quepa. Se actualiza cada 15 minutos y con el botón ↻. Si lleva más de una hora sin datos, la hora y el botón se ponen en rojo; si al pulsarlo no puede conectar, te avisa de que actives la VPN o vuelvas a tu red local. Necesita PVEMon o BCKMon 3.6.0.
- **Menú de usuario en móviles cortos:** ahora se puede desplazar. En Atalaya, deslizar dentro de un menú ya no recarga la página.
- **DagaLab.** Su logotipo aparece en la pantalla de entrada, al pie del menú y en la pantalla de conexión de Atalaya.

**Instalar:** deja `pvemon-v3.6.0.zip` en `/opt` (un solo zip) y ejecuta `bash /opt/actualizar.sh`. Después instala `Atalaya-1.0.0.apk` desde Releases, encima de la anterior, y añade el widget manteniendo pulsada la pantalla de inicio › Widgets › Atalaya.

Sin cambios en la base de datos. Nueva ruta `POST /api/widget` (con el código del dispositivo; solo lectura, sin abrir sesión).

## English
- **Atalaya 1.0.0: home screen widgets.** One widget you can stretch from 2×2 to 4×4: nodes and machines, backups, active alerts and the failed backup, depending on what fits. It refreshes every 15 minutes and with the ↻ button. After more than an hour without data the time and button turn red; if tapping it cannot connect, it tells you to turn on the VPN or go back to your local network. Needs PVEMon or BCKMon 3.6.0.
- **User menu on short phones:** it now scrolls. In Atalaya, swiping inside a menu no longer reloads the page.
- **DagaLab.** Its logo appears on the sign-in screen, at the bottom of the menu and on the Atalaya connection screen.

**Install:** put `pvemon-v3.6.0.zip` in `/opt` (a single zip) and run `bash /opt/actualizar.sh`. Then install `Atalaya-1.0.0.apk` from Releases over the previous one, and add the widget by long-pressing the home screen › Widgets › Atalaya.

No database changes. New route `POST /api/widget` (uses the device code; read only, opens no session).
