# PENDIENTES (PVEMon + BCKMon + Atalaya)

Solo se genera versión cuando Daniel dice «genera». Al publicar, vaciar lo hecho.

## Estado (27/12/2026)
- Web y manuales actualizados (sin versión nueva): firma DagaLab en la portada, contacto y soporte centinela@dagalab.es, capturas sin efectos CSS, botones de descarga del manual. Falta que Daniel mire el PDF en Vista Previa del Mac.
- Generada la 3.7.1 con Atalaya 1.1.1. Falta probar en el móvil: ↻ (círculo en el widget, sin ventana), tarjeta sin VPN, elegir letra, menú en el móvil corto.
- Visto en su móvil (27/12): el widget 1.1.0 se ve bien, con temperatura.
- Instalada y probada antes: 3.4.0, manuales subidos, CrowdSec con su LAPI real.
- `actualizar.sh`: sube todo a GitHub sin preguntar; probado solo en simulación con repositorios locales.

## Por hacer
- **Enlace del logo de DagaLab** (29/12, aprobado por Daniel): cambiar `https://dagarin.es/dagalab` por `https://dagalab.es/` en `public/index.html` (pie del menú y login). Hasta que se publique, la 3.7.1 abre `dagarin.es/dagalab`: no borrar esa página sin redirigirla.
- **Avisos solo por Telegram** (decidido): Atalaya no tendrá notificaciones propias.
- **Asistente de formatos de correo (3.0.0)**: solo entiende palabras y frases sueltas; los correos cuyo resultado sale de una tabla siguen necesitando el formulario manual. La fecha de la copia es siempre la del correo.
- **Avisos de imágenes Docker**: vigilar con el uso real (registros con límite 429, registros privados, contenedores fijados por digest).
- **Atalaya**: lo que salga del uso diario (siguiente: 1.1.2). Descargas tipo blob no soportadas.

## Aparcado / descartado
- Descartado: WireGuard integrado en Atalaya (basta el aviso «¿Tienes conectado el móvil a la VPN?»).
- Aparcado: «Centinela» es solo una referencia en las webs y apps (no será dominio ni organización): comprobación de nombre descartada.
- Al publicar cada versión: `CLAUDE.md` y `PENDIENTES.md` (vaciado de lo hecho) van en la raíz del zip, junto a `package.json`.
