# PENDIENTES (PVEMon + BCKMon + Atalaya)

Solo se genera versión cuando Daniel dice «genera». Al publicar, vaciar lo hecho.

## Estado (26/12/2026)
- 3.4.0 generada (iconos nuevos, «Parte de Centinela», botón Abrir Arcane, descarga de Atalaya) y Atalaya 0.1.1 lista para etiquetar (`atalaya-v0.1.1`). Falta que Daniel la instale y suba la etiqueta.
- Probada por Daniel: PVEMon/BCKMon 3.2.x (avisos de imágenes Docker, Dispositivos). La 3.3.0 (marca Centinela, solo textos) está generada; falta confirmar que la ha instalado y Atalaya 0.1.0 (APK compilada en GitHub, funciona en el móvil).
- Landing y manual (3.3.0) actualizados; falta que Daniel suba los PDF a `wp-content/uploads/pvemon/` (o ponga su URL en `manual`/`manualEn`).

## Por hacer
- **Recapturar pantallas** del manual y la landing con el icono nuevo (hoy las capturas muestran el anterior en la cabecera) y añadir las de Seguridad, Docker › Actualizaciones y Dispositivos.
- **Avisos solo por Telegram** (decidido): Atalaya no tendrá notificaciones propias.
- **Comprobar el nombre «Centinela»** (Daniel): usuario/organización en GitHub y Docker Hub, dominio y búsqueda en OEPM/EUIPO. No se pudo verificar desde la nube.
- **CrowdSec (3.0.0)**: probarlo con su LAPI real (`http://192.168.35.63:8088`; la clave de bouncer la pone él en la app, nunca por chat) y anotar fallos.
- **Widget de CrowdSec para los kioscos**: los kioscos no llevan sesión; decidir qué datos de seguridad pueden verse.
- **Asistente de formatos de correo (3.0.0)**: solo entiende palabras y frases sueltas; los correos cuyo resultado sale de una tabla siguen necesitando el formulario manual. La fecha de la copia es siempre la del correo.
- **Avisos de imágenes Docker**: vigilar con el uso real (registros con límite 429, registros privados, contenedores fijados por digest).
- **Atalaya**: lo que salga del uso diario (siguiente: 0.1.2). Descargas tipo blob no soportadas.

## Aparcado / descartado
- Descartado: WireGuard integrado en Atalaya (basta el aviso «¿Tienes conectado el móvil a la VPN?»).
- Aparcado: widgets en Atalaya; nombre de familia ya decidido (Centinela), falta solo la comprobación de arriba.
- Al publicar cada versión: `CLAUDE.md` y `PENDIENTES.md` (vaciado de lo hecho) van en la raíz del zip, junto a `package.json`.
