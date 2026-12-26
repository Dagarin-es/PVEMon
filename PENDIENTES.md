# PENDIENTES (PVEMon + BCKMon + Atalaya)

Solo se genera versión cuando Daniel dice «genera». Al publicar, vaciar lo hecho.

## Estado (26/12/2026)
- Generada la 3.6.0 con Atalaya 1.0.0 (widgets, menú con desplazamiento, logo DagaLab). Falta que Daniel la instale y pruebe en el móvil: widget al estirarlo, aviso de VPN con ↻ y menú en el móvil corto. Los widgets solo se han visto en simulador.
- Instalada y probada antes: 3.4.0, manuales subidos, CrowdSec con su LAPI real.
- `actualizar.sh`: sube todo a GitHub sin preguntar; probado solo en simulación con repositorios locales.

## Por hacer
- **Avisos solo por Telegram** (decidido): Atalaya no tendrá notificaciones propias.
- **Asistente de formatos de correo (3.0.0)**: solo entiende palabras y frases sueltas; los correos cuyo resultado sale de una tabla siguen necesitando el formulario manual. La fecha de la copia es siempre la del correo.
- **Avisos de imágenes Docker**: vigilar con el uso real (registros con límite 429, registros privados, contenedores fijados por digest).
- **Atalaya**: lo que salga del uso diario (siguiente: 1.0.1). Descargas tipo blob no soportadas.

## Aparcado / descartado
- Descartado: WireGuard integrado en Atalaya (basta el aviso «¿Tienes conectado el móvil a la VPN?»).
- Aparcado: «Centinela» es solo una referencia en las webs y apps (no será dominio ni organización): comprobación de nombre descartada.
- Al publicar cada versión: `CLAUDE.md` y `PENDIENTES.md` (vaciado de lo hecho) van en la raíz del zip, junto a `package.json`.
