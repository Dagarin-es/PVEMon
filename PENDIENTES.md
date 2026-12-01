# PENDIENTES (PVEMon + BCKMon)

Solo se generan cuando Daniel dice «genera». Al publicar, vaciar lo hecho.

## Hecho sin publicar (tras la 2.5.0)
- Nada todavía.

## Próxima versión (cuando lo diga)
- `actualizar.sh`: al preguntar si borra la versión anterior, mostrar el número de esa versión.
- Al publicar cada versión: `CLAUDE.md` y `PENDIENTES.md` (vaciado de lo hecho) van en la raíz del zip, junto a `package.json`.

## Versión 3.0 «Seguridad» (CrowdSec), solo PVEMon — aprobada, no empezar hasta que lo diga
- Pestaña «Seguridad»: estado de CrowdSec, IPs bloqueadas ahora (+nuevas 24 h), número de la lista de la comunidad, último bloqueo, gráfico de bloqueos nuevos por hora (historial propio, 30 días configurable), desglose por motivo y tabla de IPs (IP, motivo, tipo, tiempo restante, origen) con buscador.
- LAPI `http://192.168.35.63:8088`, cabecera `X-Api-Key` (clave de bouncer, solo lectura; la pone él en Ajustes, cifrada; nunca por chat). `GET /health`; `GET /v1/decisions?origins=crowdsec,cscli`; `GET /v1/decisions?origins=CAPI` (~15 000 entradas, 3–4 MB estimados: solo el número y casi nunca).
- Consultas: `/health` cada 1 min; bloqueos cada 5 min por defecto (1–15 configurable); número CAPI cada 6 h y al abrir la pestaña si hace mucho. En Ajustes: última consulta, duración y KB descargados.
- Alertas: CrowdSec no responde (crítica, 3 min); pico de bloqueos (>15 IPs nuevas en 10 min); te has bloqueado a ti mismo (IP de la LAN o pública propia, crítica); motivo nuevo (30 días, desactivada por defecto); sin datos recientes o clave inválida (5 min).
- También: widget de kiosko, tarjeta en Inicio, resumen en `/api/v1`. Opcional más adelante: accesos fallidos a Proxmox en la misma pestaña.
- No incluido: país de origen (las decisiones no lo traen) ni historial de alertas con detalle (necesita credencial de máquina).
- Se probará con un CrowdSec simulado. Maquetas ya aprobadas.

## Asistente de plantillas por marcado (sin versión asignada)
- Para correos de copias de programas nuevos: pegar un correo de ejemplo y, paso a paso, «señala dónde está el nombre», «qué palabra indica que ha ido bien», «qué palabra indica que ha fallado», «dónde está la fecha» (opcional); cada paso con confirmación y posibilidad de volver atrás; al final prueba con el ejemplo y con los correos existentes del remitente y solo guarda si confirma. Todo local. **Sin IA.** Antes de programar, enseñar maqueta de los pasos.

## Aparcado
- App Android Atalaya (su login exigiría un endpoint de token de dispositivo).
- Nombre de familia para PVEMon+BCKMon.
- Copia de seguridad de la clave de firma `atalaya.jks`.
