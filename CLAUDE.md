# PVEMon + BCKMon · guía para Claude

Un solo código, dos ediciones: **PVEMon** (monitor de nodos Proxmox, VMs, LXC, Docker y copias) y **BCKMon** (solo copias de seguridad; `EDITION=bckmon`). Todo cambio se piensa para las dos. Versión actual: ver `package.json`.

## Usuario y reglas de trabajo
- Daniel. Responde siempre en castellano, claro y breve. Es principiante en Linux: pasos concretos, uno a uno.
- Trabaja como root en sus servidores: **nunca pongas `sudo`** en los comandos que le des.
- **Nunca le pidas que pegue claves, tokens ni contraseñas en el chat**; se introducen en Ajustes de la app.
- Solo se genera versión nueva cuando él dice «genera». Mientras, los cambios se apuntan en `PENDIENTES.md`.
- No subas nada a GitHub tú mismo salvo que lo pida expresamente.
- No se usará IA dentro de la app (decidido el 01/12/2026).
- Usa Mac y Edge; el servidor es el LXC PVEMON (`/opt/pvemon`, `/opt/bckmon`).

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
- Manual único PVEMon+BCKMon (ES/EN, diseño como el de Agendario): `tools/manual/build_manual.py` → `landing/PVEMon-BCKMon-Manual(.pdf|-EN.pdf)`. Capturas con datos de ejemplo en `tools/manual/shots2/`. `build_combo.py` queda de respaldo; guías de instalación en `tools/manual/install.py`.
- Web de presentación: `landing/` (`build_landing.py` → `pvemon-landing.html`, para un widget HTML de Elementor en dagarin.es/PVEMon). Imágenes y PDF en `wp-content/uploads/pvemon/`.
- Marca: torre «Atalaya» en 5 paletas (Aurora, Lima, Cobre, Índigo, Grafito); `tools/palette-icons.py`.

## Cómo probar
- Datos de ejemplo, nunca reales. Levanta el servidor con `DATA_DIR`, `PORT` y `SECRET_KEY` propios y prueba con Playwright en claro/oscuro, escritorio y móvil, sin errores de consola.
- Desde la nube no se llega a su red (NAS, Proxmox, CrowdSec): se prueba con simulaciones y se dice qué NO se ha podido verificar.

## Publicar
Ver la habilidad `pvemon-release`. Resumen: versión en `package.json` y `tools/manual/build.py` (`VER`), changelog ES/EN, notas de release, manual, zip `pvemon-vX.Y.Z.zip` con raíz `pvemon/`, y él instala con `bash /opt/actualizar.sh` (un solo zip en `/opt`).

## Piezas de la 3.0
- Seguridad · CrowdSec (solo PVEMon): `src/crowdsec/monitor.ts` (cliente LAPI, sondeo, historial, avisos propios), `src/routes/crowdsec.ts`, `public/security.js` (se carga bajo demanda). Sus avisos no cuelgan de ningún elemento: van por `dispatchAdmins` (notify.ts) y se mezclan en `/api/alerts` con `kind:'crowdsec'`.
- Asistente de formatos de correo: `src/mail/wizard.ts` (analizar, patrón por contexto, probar con `parseMail`), rutas `/api/mail/wizard/*` en `src/routes/mail.ts`, interfaz `public/wizard.js`. Sin IA.
- Probar CrowdSec sin servidor real: un LAPI simulado con `/health` y `/v1/decisions` (clave `X-Api-Key`).

## Marca de familia (3.3)
- «Centinela» es la marca paraguas (PVEMon, BCKMon, Atalaya), «por Dagarin». Texto largo: «De la familia Centinela · por Dagarin» / «Part of the Centinela family · by Dagarin». Texto corto: «Centinela · por Dagarin». Solo textos: los iconos, colores y nombres técnicos no cambian.

## Piezas de la 3.1 y 3.2
- Avisos de actualización de imágenes Docker (solo PVEMon): `src/docker/registry.ts` (HEAD al manifiesto, token anónimo), `src/docker/updates.ts` (comprobación, aviso agrupado + recordatorio, estado en el ajuste `docker.updates.state`), rutas `/api/docker/updates*`. El socket-proxy necesita `IMAGES: 1`. Probado con registro y socket-proxy simulados; nunca con los reales.
- Dispositivos: `src/api/devices.ts` (token `pvd_…`, solo se guarda el hash SHA-256), `src/routes/devices.ts` (`/api/devices`, canje `/api/auth/device`), sesiones con userAgent `dispositivo:<id>` que no pueden cambiar contraseña/2FA/dispositivos. `/api/health` devuelve `app` (edición).
- App Android «Atalaya» en `android/` (Kotlin, WebView, paquete `es.dagarin.atalaya`). Se compila en GitHub con la etiqueta `atalaya-vX.Y.Z` (`.github/workflows/atalaya.yml`); las etiquetas `vX.Y.Z` son solo de la imagen Docker. Pasos en `android/INSTALAR.md`. La clave de firma (`android/crear-clave.sh`) nunca se sube al repositorio. Está en `.dockerignore`.
