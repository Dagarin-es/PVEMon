# PENDIENTES (PVEMon + BCKMon + Atalaya)

Solo se genera versión cuando Daniel dice «genera». Al publicar, vaciar lo hecho.

## Estado (26/12/2026)
- Instalada y probada por Daniel: 3.4.0 (iconos nuevos, «Parte de Centinela», Abrir Arcane), manuales subidos, CrowdSec probado con su LAPI real y OK. Falta confirmar la APK Atalaya 0.1.1 (la compila GitHub al subir `atalaya-v0.1.1`; ahora lo hace solo `actualizar.sh`).
- `actualizar.sh` nuevo: sube todo a GitHub sin preguntar (main + etiqueta vX.Y.Z en PVEMon y BCKMon) y la etiqueta `atalaya-vX.Y.Z` si la versión de Atalaya es nueva; no borra etiquetas. Probado en simulación con repositorios locales; no con GitHub real.

## Por hacer
- **Avisos solo por Telegram** (decidido): Atalaya no tendrá notificaciones propias.
- **Asistente de formatos de correo (3.0.0)**: solo entiende palabras y frases sueltas; los correos cuyo resultado sale de una tabla siguen necesitando el formulario manual. La fecha de la copia es siempre la del correo.
- **Avisos de imágenes Docker**: vigilar con el uso real (registros con límite 429, registros privados, contenedores fijados por digest).
- **Atalaya**: lo que salga del uso diario (siguiente: 0.1.2). Descargas tipo blob no soportadas.

## Aparcado / descartado
- Descartado: WireGuard integrado en Atalaya (basta el aviso «¿Tienes conectado el móvil a la VPN?»).
- Aparcado: widgets en Atalaya; «Centinela» es solo una referencia en las webs y apps (no será dominio ni organización): comprobación de nombre descartada.
- Al publicar cada versión: `CLAUDE.md` y `PENDIENTES.md` (vaciado de lo hecho) van en la raíz del zip, junto a `package.json`.
