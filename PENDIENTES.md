# PENDIENTES (PVEMon + BCKMon)

Solo se generan cuando Daniel dice «genera». Al publicar, vaciar lo hecho.

## Hecho sin publicar (tras la 3.0.0)
- Nada todavía.

## Próxima versión (cuando lo diga)
- Al publicar cada versión: `CLAUDE.md` y `PENDIENTES.md` (vaciado de lo hecho) van en la raíz del zip, junto a `package.json`.
- CrowdSec (3.0.0): falta el widget de kiosko (los kioscos no llevan sesión: habría que decidir qué datos de seguridad pueden verse en ellos) y probarlo con el CrowdSec real de Daniel (LAPI `http://192.168.35.63:8088`, clave de bouncer puesta por él en la app, nunca por chat).
- Asistente de formatos (3.0.0): solo entiende palabras y frases sueltas; correos cuyo resultado se deduce de una tabla siguen necesitando el formulario manual. La fecha de la copia es siempre la del correo, por eso no hay paso de fecha.

## Aparcado
- App Android Atalaya (su login exigiría un endpoint de token de dispositivo).
- Nombre de familia para PVEMon+BCKMon.
- Copia de seguridad de la clave de firma `atalaya.jks`.
