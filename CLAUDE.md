# PVEMon + BCKMon · guía para Claude

Un solo código, dos ediciones: **PVEMon** (monitor de nodos Proxmox, VMs, LXC, Docker y copias) y **BCKMon** (solo copias de seguridad; `EDITION=bckmon`). Todo cambio se piensa para las dos. Versión actual: ver `package.json`.

## Usuario y reglas de trabajo
- Daniel. Responde siempre en castellano, claro y breve. Es principiante en Linux: pasos concretos, uno a uno.
- Trabaja como root en sus servidores: **nunca pongas `sudo`** en los comandos que le des.
- **Nunca le pidas que pegue claves, tokens ni contraseñas en el chat**; se introducen en Ajustes de la app.
- Solo se genera versión nueva cuando él dice «genera». Mientras, los cambios se apuntan en `PENDIENTES.md`.
- No subas nada a GitHub tú mismo salvo que lo pida expresamente. Excepción: «actualiza la web» / «actualiza los manuales» (ver «Actualizar la web y los manuales»).
- No se usará IA dentro de la app (decidido el 01/12/2026).
- Usa Mac y Edge; el servidor es el LXC PVEMON (`/opt/pvemon`, `/opt/bckmon`).
- No toques `/opt/pvemon/data`, `/opt/bckmon/data` ni los `.env` sin preguntar. Sin claves en el chat: las pone él en Ajustes o como secretos de GitHub.
- Cada cambio de texto visible lleva su traducción en `public/i18n/en.json` (pantalla) o `en-server.json` (servidor).

## Pila
- Node 22, Fastify, drizzle + SQLite (config.db y metrics.db en `data/`), TypeScript (`npm run build`, `npm run typecheck`).
- Interfaz: PWA en un solo fichero `public/index.html` + `public/app.css`; textos con `T()` y traducciones en `public/i18n/en.json` (castellano por defecto, inglés).
- Comprobar traducciones: `node tools/i18n-check.mjs` (debe decir «Todo traducido»).
- Alertas: `src/alerts/` (engine, notify, maintenance). Accesos fallidos a Proxmox: `src/proxmox/authlog.ts` (solo PVEMon).
- CLI: `node dist/cli.js create-admin|reset-password|reset-2fa`. Salud: `/api/health`. API de solo lectura: `/api/v1/*` con clave `pvm_` (120 peticiones/min).
- Docker se lee con tecnativa docker-socket-proxy. SSH opcional y limitado a comprobar, temperatura y versión.
- Permisos Proxmox: `PVEAuditor` en `/` y `MonSyslog` + `PVEAuditor` en `/nodes` (un rol propio no puede empezar por «PVE»).

## Documentación y web
- Changelog: `public/changelog.md` (castellano) y `public/changelog.en.md`. Notas de release: `NOTAS-RELEASE-X.Y.Z.md` (ES + EN).
- Manual único PVEMon+BCKMon (ES/EN, diseño como el de Agendario): `python3 tools/manual/build_manual.py docs/landing/manual` → `PVEMon-BCKMon-Manual(.pdf|-EN.pdf)`. Capturas con datos de ejemplo en `tools/manual/shots2/`. `build_combo.py` queda de respaldo; guías de instalación en `tools/manual/install.py`.
- Web de presentación: `docs/landing/landing-PVEMon.html`, publicada en dagalab.es/pvemon/ (repositorio `Dagarin-es/dagalab`, carpeta `/pvemon/`). Imágenes en `docs/landing/img/` y manuales en `docs/landing/manual/`.
- Marca: torre «Atalaya» en 5 paletas (Aurora, Lima, Cobre, Índigo, Grafito); `tools/palette-icons.py`.

## Actualizar la web y los manuales (orden del 27/12/2026)
Cuando Daniel diga «actualiza la web» o «actualiza los manuales», hacerlo entero y publicarlo, sin pedirle que suba nada. La orden es el permiso para esos push.

1. `git pull` y editar las fuentes en este repositorio (landing, imágenes y manual). Regenerar el manual si ha cambiado.
2. Commit y push de esos cambios en este repositorio.
3. Añadir y clonar `Dagarin-es/dagalab` junto a este repositorio, leer su `CLAUDE.md` y ejecutar `python3 _herramientas/migrar.py pvemon`, con este repositorio en la carpeta `pvemon`. Si se cambia algo, copiar también los cambios en BCKMon.
4. Comprobar que no hay imágenes ni enlaces rotos, commit y push en `dagalab`, y decir en dos líneas qué ha cambiado.

- No editar a mano las páginas generadas en `dagalab` ni tocar las carpetas de otros proyectos. No tocar nada de dagarin.es.
- Actualizar web o manuales NO es generar versión: no cambiar números de versión ni crear etiquetas.
- El mismo script sirve para los demás proyectos: `agendario` (carpeta `agendario`, rama `main`; incluye Regalario y la privacidad), `lite` (rama `lite` de Agendario en la carpeta `ag-lite`) y `mementos` (carpeta `mementos`; antes `cd landing && python3 construir.py`).

## Cómo probar
- Datos de ejemplo, nunca reales. Levanta el servidor con `DATA_DIR`, `PORT` y `SECRET_KEY` propios y prueba con Playwright en claro/oscuro, escritorio y móvil, sin errores de consola.
- Desde la nube no se llega a su red (NAS, Proxmox, CrowdSec): se prueba con simulaciones y se dice qué NO se ha podido verificar.

## Publicar
Ver la habilidad `pvemon-release`. Resumen: versión en `package.json` y `tools/manual/build.py` (`VER`), changelog ES/EN, notas de release, manual, zip `pvemon-vX.Y.Z.zip` con raíz `pvemon/`, y él instala con `bash /opt/actualizar.sh` (un solo zip en `/opt`).

## Piezas de la 3.0
- Seguridad · CrowdSec (solo PVEMon): `src/crowdsec/monitor.ts` (cliente LAPI, sondeo, historial, avisos propios), `src/routes/crowdsec.ts`, `public/security.js` (se carga bajo demanda). Sus avisos no cuelgan de ningún elemento: van por `dispatchAdmins` (notify.ts) y se mezclan en `/api/alerts` con `kind:'crowdsec'`.
- Asistente de formatos de correo: `src/mail/wizard.ts` (analizar, patrón por contexto, probar con `parseMail`), rutas `/api/mail/wizard/*` en `src/routes/mail.ts`, interfaz `public/wizard.js`. Sin IA.
- Ficha de kiosko «security» (3.5.0): `/crowdsec/brief` (solo admin, sin IPs), `csBrief()`; solo admin y PVEMon (se valida en `checkLayout`).
- Probar CrowdSec sin servidor real: un LAPI simulado con `/health` y `/v1/decisions` (clave `X-Api-Key`).

## Marca de familia (3.3)
- «Centinela» es la marca paraguas (PVEMon, BCKMon, Atalaya), «por Dagarin». Desde la 3.4.0 el texto es **«Parte de Centinela · por Dagarin»** (EN «Part of Centinela · by Dagarin») acompañado del **icono de Centinela** (`docs/brand/centinela.svg`, `public/centinela.svg`): en login, pie del menú, README, portada y pies del manual, landing y pantallas de Atalaya.

## Piezas de la 3.1 y 3.2
- Avisos de actualización de imágenes Docker (solo PVEMon): `src/docker/registry.ts` (HEAD al manifiesto, token anónimo), `src/docker/updates.ts` (comprobación, aviso agrupado + recordatorio, estado en el ajuste `docker.updates.state`), rutas `/api/docker/updates*`. El socket-proxy necesita `IMAGES: 1`. Probado con registro y socket-proxy simulados; nunca con los reales.
- Dispositivos: `src/api/devices.ts` (token `pvd_…`, solo se guarda el hash SHA-256), `src/routes/devices.ts` (`/api/devices`, canje `/api/auth/device`), sesiones con userAgent `dispositivo:<id>` que no pueden cambiar contraseña/2FA/dispositivos. `/api/health` devuelve `app` (edición).
- App Android «Atalaya» en `android/` (Kotlin, WebView, paquete `es.dagarin.atalaya`). Se compila en GitHub con la etiqueta `atalaya-vX.Y.Z` (`.github/workflows/atalaya.yml`); las etiquetas `vX.Y.Z` son solo de la imagen Docker. Pasos en `android/INSTALAR.md`. La clave de firma (`android/crear-clave.sh`) nunca se sube al repositorio. Está en `.dockerignore`.

## Cómo lo despliega Daniel
- Deja UN solo `pvemon-vX.Y.Z.zip` en `/opt` del LXC y ejecuta `bash /opt/actualizar.sh` (copia en `tools/actualizar.sh`): construye `pvemon-local` y `bckmon-local`, recrea los contenedores y sube sin preguntar código y etiqueta `vX.Y.Z` a GitHub (clones en `/root/pvemon-repo` y `/root/bckmon-repo`; el flujo `docker.yml` publica la imagen en Docker Hub `dagarines/*`).
- Atalaya (APK) aparte: etiqueta `atalaya-vX.Y.Z` en el repositorio; clave de firma creada con `android/crear-clave.sh` en `/root/atalaya-clave/` (fuera del repo) y guardada en Vaultwarden; secretos de GitHub `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`.
- Docker se monitoriza con docker-socket-proxy (`CONTAINERS: 1` e `IMAGES: 1`).

## Entorno de pruebas (la nube de Claude)
- `npm install --ignore-scripts` (better-sqlite3 trae binarios; compilar falla). Pruebas con `npx tsx`. Sin internet salvo registros de paquetes: nunca se prueban registros Docker, Proxmox, NAS ni CrowdSec reales; se simulan y se dice qué NO se verificó.
- Servidores de prueba: `DATA_DIR`, `SECRET_KEY=$(openssl rand -base64 32)`, `PORT`, y `EDITION=bckmon` para la otra edición; admin con `npx tsx src/cli.ts create-admin admin` (muestra la contraseña una vez). Playwright con Chromium en `/opt/pw-browsers/chromium-*/chrome-linux64/chrome`; selector de login `input[autocomplete="username"]`.
- Android: JDK 17/21, Gradle 8.x y SDK 34 se instalan desde dl.google.com / maven (acceso permitido). `gradle testDebugUnitTest assembleDebug` dentro de `android/`.
- Manual: `python3 tools/manual/build_manual.py <salida>` (≈3 min). La portada se convierte en imagen a propósito: las sombras y transparencias de un PDF salen como recuadros grises en Vista Previa de macOS. No uses `box-shadow` con desenfoque en los PDF.
- No uses `rm -rf *` ni comodines con `cd`: la herramienta de la nube lo bloquea; usa rutas completas.

## Marca y textos
- Familia **Centinela**: icono = anillo de tres colores con faro. PVEMon = faro dentro de hexágono (`docs/brand/pvemon.svg`; el generador `tools/palette-icons.py` lo pinta en las 5 paletas). BCKMon conserva su escudo y Atalaya su icono de torre con ondas.
- Al cambiar la landing, sus imágenes o los manuales: publicarlos como dice «Actualizar la web y los manuales». Antes de montar un zip, `git pull`: `actualizar.sh` sustituye el repositorio entero.
- Cuando cambie algo visible: actualizar también la landing (funciones, hoja de ruta, preguntas) y el manual.

## Despliegue y GitHub (desde 26/12/2026)
- `bash /opt/actualizar.sh` (root, sin sudo) no pregunta nada: construye, recrea contenedores y sube a GitHub (main + vX.Y.Z en PVEMon y BCKMon; betas a `beta`). Si la versión de Atalaya (`android/app/build.gradle.kts`, `appVersion`) es nueva, sube `atalaya-vX.Y.Z` y GitHub compila la APK. Para publicar una APK nueva hay que subir esa versión. `SIN_GITHUB=1` = solo local. No borra etiquetas.

## Widgets y DagaLab (3.6.0 / Atalaya 1.0.0)
- `POST /api/widget {token}` (`src/routes/widget.ts`): resumen de solo lectura con el código del dispositivo; **no abre sesión** (canjearlo cerraría la de la app).
- Android: `Widgets.kt` (pintado y refresco por JobScheduler cada 15 min), `WidgetPlan.kt` (qué cabe según tamaño; con pruebas), `RefreshActivity.kt` (ventana de ↻), `WidgetData.kt`. Los layouts de widget solo admiten vistas de RemoteViews. Desde 1.0.1, en Android 12+ se entregan todos los tamaños a la vez (`RemoteViews` con mapa `SizeF`, máx. 16): en Samsung no bastaban las medidas que avisa el móvil.
- La web muestra la versión de Atalaya en el pie del menú con `window.AtalayaNative.version()`; la app, en la pantalla de conexión.
- La web avisa a Atalaya de menús/ventanas abiertos con `window.AtalayaNative.overlay()` para no recargar al deslizar.
- Logo DagaLab (`public/dagalab.png`, insignia `.dlab` con fondo blanco): login, pie del menú y pantalla de emparejado de Atalaya.
- Para ver widgets sin móvil: copiar `android/` fuera del repo y dibujarlos con Robolectric (`graphicsMode=NATIVE`; en la nube hay que bajar `android-all-instrumented` con curl y usar `robolectric.offline`).

## Widget (3.7.0 / Atalaya 1.1.0)
- Letra por widget: `TextSize` (Normal/Grande/Muy grande), elegida en `WidgetSizeActivity` (configure + reconfigurable), guardada en `atalaya_widget_size` (no se borra al emparejar). Cabecera siempre grande (icono, título, ↻ de 48 dp).
- Claro/oscuro: colores `wd_*` en `values/` y `values-night/` (los `w_*` son de las ventanas, oscuras). En código usa `RemoteViews.color()` (Android 12+ cambia sin refrescar). Icono `w_logo.png` por modo.
- Tamaños: 16 como máximo en `SIZES`; alturas de línea estimadas en `WidgetPlan` (ajustar allí si algo se corta).
- `/api/widget`: `disk`, `temp` (solo si es reciente), `guests.stopped`, `docker` (solo monitorizados).
- Procesos de prueba: arrancar el servidor con `exec node --import tsx src/server.ts`; matar `npx tsx` deja el hijo en el puerto.

## ↻ del widget (3.7.1 / Atalaya 1.1.1)
- `RefreshActivity` es invisible mientras consulta (alpha 0, no tocable ni enfocable); el círculo lo pinta `Widgets.render(busy = true)`. Solo se hace visible si falla, con la tarjeta sin fondo oscuro.

## Iconos y anclas (3.4.0)
- `python3 -I tools/palette-icons.py` regenera todos los iconos de PVEMon/BCKMon (necesita Playwright). Las PNG de marca (32/180/192/512/1024) están en `docs/brand/`.
- Landing: anclas `#app-pvemon`, `#app-bckmon`, `#app-atalaya` y `#centinela` (la página DagaLab enlaza a ellas: `<URL de la landing>#app-atalaya`). El `#pvemon` del contenedor es solo CSS, no es ancla.
- Docker › Actualizaciones: ajuste `arcaneUrl` (solo enlace; PVEMon no llama a Arcane). Dispositivos: enlace de descarga de Atalaya (página de Releases de GitHub).
- Capturas del manual y la landing: se rehacen con datos ficticios (`tools/demo/`: Proxmox, Docker y CrowdSec simulados; ver su README). Las de BCKMon y las pantallas «old» (img-pvemon-*) siguen siendo antiguas.

## Estado de lo no verificado (a 26/12/2026)
- Probado por Daniel en real: 3.2.x instalada, avisos de imágenes Docker y Atalaya en el móvil.
- CrowdSec probado por Daniel con su LAPI real: OK.
- 3.6.0 / Atalaya 1.0.0: widgets y ventana de aviso solo probados en simulador (Robolectric), no en un móvil.
- 3.7.0 / Atalaya 1.1.0: widget nuevo y elección de letra solo probados en simulador; `/api/widget` con nodo simulado (sin temperatura real).
