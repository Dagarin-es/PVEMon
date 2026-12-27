# ChangeLog de PVEMon
Historial reconstruido desde la primera versión numerada. Lo más reciente, primero.

## 3.7.1 · 27/12/2026
- **Atalaya 1.1.1: el botón ↻ del widget ya no abre ninguna ventana.** Mientras actualiza gira un círculo en el propio widget.
- **Sin VPN:** sale solo la tarjeta de «desconectado», sin oscurecer la pantalla. Enseña la hora de los últimos datos, en rojo solo si tienen más de una hora.

## 3.7.0 · 27/12/2026
- **Atalaya 1.1.0: el widget, rehecho.** Eliges el tamaño de la letra (Normal, Grande o Muy grande) al añadirlo y luego en sus ajustes. Sigue el modo claro u oscuro del móvil, lleva el icono de Atalaya, el título y la hora grandes y un botón ↻ fácil de acertar.
- **Más datos en el widget grande:** disco y temperatura de cada nodo, y cuántas VM, LXC y contenedores están en marcha, con el nombre de los parados. La temperatura solo sale en los nodos con acceso SSH configurado; de VM y contenedores cuentan los monitorizados. Necesita el servidor 3.7.0.

## 3.6.1 · 26/12/2026
- **Atalaya 1.0.1: el widget ya cambia al estirarlo.** En algunos móviles (visto en Samsung) al agrandarlo seguía mostrando solo las tres filas pequeñas.
- **Versión de Atalaya a la vista:** al pie del menú, junto a la del servidor, y en la pantalla de conexión.

## 3.6.0 · 26/12/2026
- **Atalaya 1.0.0: widgets para la pantalla de inicio.** Un widget que puedes estirar de 2×2 a 4×4: nodos y máquinas, copias, alertas activas y la copia que ha fallado, según lo que quepa. Se actualiza cada 15 minutos y con el botón ↻. Si lleva más de una hora sin datos, la hora y el botón se ponen en rojo; si al pulsarlo no puede conectar, te avisa de que actives la VPN o vuelvas a tu red local. Necesita PVEMon o BCKMon 3.6.0.
- **Menú de usuario en móviles cortos:** ahora se puede desplazar. En Atalaya, deslizar dentro de un menú ya no recarga la página.
- **DagaLab.** Su logotipo aparece en la pantalla de entrada, al pie del menú y en la pantalla de conexión de Atalaya.

## 3.5.0 · 26/12/2026
- **Seguridad en los kioscos (solo PVEMon, solo administradores).** Nueva ficha «Seguridad · CrowdSec» para tus paneles: IPs bloqueadas ahora, nuevas en 24 h, los motivos más frecuentes y los avisos activos, sin enseñar ninguna dirección IP. Se añade desde el editor del panel, en «Resúmenes y texto».
- **Capturas y manual al día.** El manual y la web del proyecto muestran ya el icono nuevo y las pantallas de Seguridad, Docker › Actualizaciones de imágenes y Dispositivos.

## 3.4.0 · 26/12/2026
- **Iconos nuevos.** PVEMon estrena icono (un faro dentro de un hexágono) en la web, la app instalada, la pestaña del navegador, las notificaciones, el manual y la web del proyecto. BCKMon conserva el suyo. Si usas la app instalada, el icono se actualiza al volver a abrirla; en el móvil puede que tengas que reinstalarla para verlo.
- **«Parte de Centinela».** Junto al icono de la familia Centinela (PVEMon, BCKMon y Atalaya), en la pantalla de entrada y en el pie del menú, con «por Dagarin». La app Atalaya muestra lo mismo (versión 0.1.1).
- **Botón «Abrir Arcane»** en Docker › Actualizaciones de imágenes. Si pones la dirección de tu Arcane (opcional), aparece un botón para abrirlo y actualizar desde ahí. PVEMon sigue sin tocar Docker: solo mira y avisa.

## 3.3.0 · 19/12/2026
- **Nueva marca de familia: Centinela.** PVEMon, BCKMon y Atalaya pasan a ser «de la familia Centinela, por Dagarin». Solo cambian textos: aparece en la pantalla de entrada, en el menú, en los README y en el manual (portada y pie). Iconos, colores y nombres de las aplicaciones siguen igual, y nada cambia en tus instalaciones, imágenes Docker ni en la app Atalaya.

## 3.2.1 · 19/12/2026
- **Corrección importante de la 3.2.0:** al comprobar las imágenes Docker, PVEMon podía cerrarse solo y reiniciarse (el contenedor aparecía como «finalizado con código 1»). Corregido. Si ya instalaste la 3.2.0, actualiza.

## 3.2.0 · 19/12/2026
- **Avisos de actualización de imágenes Docker (solo PVEMon).** PVEMon compara la imagen de cada contenedor en marcha con la del registro (Docker Hub, GHCR, lscr.io…) y te avisa **una vez** cuando hay una nueva; si aparece otra actualización, el aviso lista **todas las pendientes**. Mientras queden pendientes, un recordatorio semanal (configurable, o ninguno). Llega por tus canales de siempre y queda abierto en Alertas hasta que actualices. En la pestaña Docker, tarjeta «Actualizaciones de imágenes» (comprobar cada 6, 12 o 24 horas, «Comprobar ahora», solo contenedores vigilados) y etiqueta «Actualización disponible» en las listas. PVEMon **no actualiza nada**: solo avisa.
- **Importante para esta función:** el socket-proxy de cada máquina Docker necesita ahora `IMAGES: 1` además de `CONTAINERS: 1` (la pestaña Docker te enseña el YAML actualizado). Sin ello, esa máquina dice «falta IMAGES=1» y el resto sigue funcionando. Se omiten los contenedores parados, los fijados por digest, las imágenes locales y los registros privados.
- **Dispositivos (PVEMon y BCKMon).** En **Personalizar › Perfil › Dispositivos** generas un código (y un QR) por cada móvil. Con él, una app entra sin usuario ni contraseña; cada dispositivo se puede quitar al instante. Un dispositivo no puede cambiar la contraseña, el 2FA ni gestionar otros dispositivos. Solo se guarda una huella del código, nunca el código.
- **Atalaya (APK de Android) en la carpeta `android/`.** Envoltorio de la web que se conecta a tu PVEMon o BCKMon por la dirección que le des (por ejemplo la local, por VPN) y, si no puede conectar, te pregunta «¿Tienes conectado el móvil a la VPN?» con atajos a WireGuard o Tailscale. Se compila y firma en GitHub con la etiqueta `atalaya-vX.Y.Z`; instrucciones en `android/INSTALAR.md`.
- `/api/health` indica ahora la edición (`app`: pvemon o bckmon).

## 3.0.0 · 01/12/2026
- **Seguridad · CrowdSec (solo PVEMon, solo administradores).** Pestaña nueva «Seguridad» que lee la API local de tu CrowdSec con una clave de bouncer de solo lectura (se guarda cifrada y no se vuelve a mostrar): IP bloqueadas ahora y nuevas en 24 h, lista de la comunidad (solo el número), último bloqueo, gráfico de bloqueos por hora con historial propio (7, 30 o 90 días), reparto por motivo y tabla de IP con buscador. Tarjeta resumen en Estado.
- **Poca carga para tu red:** el estado se consulta cada minuto (unos bytes), los bloqueos cada 5 minutos (1 a 15 a tu gusto, unos pocos KB) y la lista de la comunidad, que pesa varios MB, solo se cuenta como mucho cada 6 horas.
- **Avisos de seguridad** en la lista de Alertas y por Telegram, webhook, Teams, push y correo (a los administradores): CrowdSec no responde (crítica), pico de bloqueos, se bloquea una IP propia (crítica, con la orden para desbloquearla), motivo de bloqueo nuevo (desactivada por defecto) y sin datos o clave no válida.
- **API de solo lectura:** nuevo `/api/v1/crowdsec` y bloque `crowdsec` en `/api/v1/summary`.
- **Asistente para crear formatos de correo** (Ajustes › Backups › Otros backups › Por correo › «Crear formato con el asistente»): pegas un correo de ejemplo y, paso a paso, señalas el nombre de la copia, el origen, la palabra de «va bien» y la de «falla». Avisa si una palabra sale también en un correo que va bien, prueba el formato con tus correos de ejemplo y solo guarda si lo confirmas. Todo local, sin inteligencia artificial.
- Incluye todo lo de la 2.5.0 (rejilla de copias, edición en ventana, selector NFS, aviso de alertas que se actualiza solo) y el manual nuevo con los capítulos de CrowdSec y del asistente.

## 2.5.0 · 01/12/2026
- **Vista de rejilla de copias** (ahora la predeterminada) en **Backups** y en **Ajustes › Otros backups**: una fila por copia con la bolita de estado (verde, amarilla o roja), el icono del tipo, el nombre, el origen y la fecha de la última copia correcta; las que fallan salen primero y con el motivo. Un botón arriba alterna con la vista de detalle de siempre y la app recuerda la última que usaste (en cada navegador).
- **Edición de una copia en una ventana aparte** con todos sus datos (nombre, tipo, ruta NFS, límite de días y horas, tamaño mínimo), el error y el último archivo encontrado, y un único «Guardar». En la rejilla de Ajustes cada fila lleva el lápiz; en Backups, una copia con error abre directamente su edición (solo administradores). Si no, abre la ficha.
- **Ficha de una copia con problema:** botón «Configurar esta copia» (administradores).
- **Ajustes › copias:** los botones de cada copia (Comprobar ahora, Editar, Duplicar, Quitar) van en una banda con el mismo tamaño y orden en todas.
- **Selector de carpeta NFS:** el título del campo cambia según elijas archivo o carpeta, y la fila «↰ Subir» aparece siempre (desde la carpeta compartida vuelve a la lista de carpetas del servidor).
- **Aviso de alertas de la cabecera:** se actualiza solo cada 15 segundos y al volver a la pestaña; ya no hace falta salir y entrar para que desaparezca.
- **Manual** combinado PVEMon + BCKMon con el diseño nuevo (portada, índice con páginas, capítulos numerados) y más detalle, en castellano e inglés.

## 2.4.4 · 16/11/2026
- **Móvil:** la cabecera ya no pisa el título con los botones de navegación (Estado, Backups, Kiosko): ahora van a la derecha, junto al avatar, y el aviso de alertas baja a una segunda línea.

## 2.4.3 · 15/11/2026
- **Corregido:** el Panel (resumen del servidor), el panel de copias por correo, el elemento «Estado copias» del kiosko y el resumen `/api/v1/summary` daban las copias por buenas cuando **no había ninguna copia correcta** (por ejemplo «Copias: 0 correctas» en verde). Ahora, sin ninguna copia correcta se muestra «Sin copias» en aviso, las máquinas sin copia se cuentan aparte y el resumen de la API deja de decir `ok`.

## 2.4.2 · 15/11/2026
- **Corregido:** si Proxmox no deja leer el contenido de un almacén de copias (permiso o conexión), las copias de las VM/LXC aparecían como «sin copias» **sin ningún aviso**. Ahora se muestra el error con el motivo.
- Las órdenes para dar el permiso Sys.Syslog dan al token **PVEAuditor + MonSyslog** en `/nodes`: en Proxmox, un permiso en una ruta más concreta sustituye al heredado de `/`, y con solo `MonSyslog` el token perdía la lectura (Sys.Audit) en los nodos. Manuales y guías actualizados.

## 2.4.1 · 15/11/2026
Versión de consolidación: sin funciones nuevas, para dejar una base limpia y estable.
- **Manual renovado** (PVEMon y BCKMon, castellano e inglés): portada con el nuevo logo, secciones nuevas de **colores, tema e iconos**, **accesos fallidos a Proxmox** (con las órdenes para dar el permiso) y **elementos del kiosko**, capturas nuevas con los datos de ejemplo y novedades al día.
- **Guía de instalación desde cero** (4 PDF): Docker Compose, Docker Hub (`docker run`) y gestores gráficos (Arcane, Portainer, Dockge, Synology), primer acceso, HTTPS con Nginx Proxy Manager, mantenimiento y problemas frecuentes. Enlace nuevo en el menú: **Instalación · PDF**.
- **Depuración del código:** eliminadas funciones y variables sin uso en servidor y cliente, CSS huérfano y un pequeño resto de código de pruebas; el compilador avisa ahora de código sin uso. 0 vulnerabilidades en dependencias. Los datos que se leen del registro de Proxmox se acotan en longitud.
- El texto de ayuda de la consola (`cli.js`) incluye `reset-2fa`.
- Corregido en el manual: el primer administrador se crea con `create-admin`, no desde la web.

## 2.4.0 · 15/11/2026
- **Accesos fallidos a Proxmox (solo PVEMon):** nueva tarjeta en cada nodo (y un resumen en Inicio) con los intentos de acceso fallidos de las últimas 24 h, los de los últimos 15 min, la IP más activa y los últimos eventos. Se leen del registro de `pvedaemon` cada 5 min. Necesita que el token tenga el privilegio **Sys.Syslog** en `/nodes`; si falta, la tarjeta lo explica. Un aviso de sesión caducada de la web de Proxmox también cuenta como fallo.
- **Alerta por Telegram:** nueva regla «Accesos fallidos a Proxmox» (más de 4 fallos en 15 min). Nuevas métricas `auth.fail` y `auth.fail.recent`. La API `/api/v1/summary` incluye el bloque `security`.
- Si falta el permiso, la tarjeta muestra las órdenes exactas del nodo (rol Sys.Syslog para el token) con botón **Copiar**. Los títulos de los elementos del kiosko son más grandes.
- **Kiosco:** nuevos elementos **«Estado copias»** (verde si todo va bien, rojo con las copias que fallan) y **«Detalle de copias»**.
- **Carita del contador** más pequeña.
- **Nueva identidad gráfica «Atalaya»:** torre con anillo y ondas para PVEMon y torre dentro de un escudo para BCKMon, en las cinco paletas. Versión simplificada para favicon e insignia de notificaciones.

## 2.3.4 · 12/11/2026
- **Panel Backups:** la columna «Alarma en» pasa a llamarse **«Estado»** y muestra solo la carita y el contador (sin texto). La columna que decía «Estado» (Correcta / Con error…) pasa a llamarse **«Resultado»**.
- **Contador:** ya no lleva la palabra «días» detrás. Cuenta **días** mientras falte más de un día; después **horas:minutos** (HH:MM) y, en la última hora, **minutos:segundos** (MM:SS), avanzando en directo.
- Ficha de la copia: mismo contador, sin «días» detrás.

## 2.3.3 · 12/11/2026
- Ficha de una copia: el botón «Dejar de monitorizar / Monitorizar» queda alineado con la última línea del cuadro y ya no sobresale.

## 2.3.2 · 12/11/2026
- **Ficha de una copia más clara:** se quita el cuadro de arriba («Copia · en marcha» y «Origen»), que repetía lo que ya dice el estado. El botón **Dejar de monitorizar / Monitorizar** pasa al cuadro principal, abajo a la derecha.

## 2.3.1 · 12/11/2026
- **Tarjetas de Ajustes con banda de título:** todas las tarjetas con título interior llevan ahora la misma banda de color separada del contenido que las de «Activas» y «Últimas alertas».
- **Copias por correo:** «Copias que llegan por correo» pasa a «Copias por mail» y va dentro de una tarjeta propia, como las cuentas de correo. El texto queda centrado con su icono y los botones Editar/Quitar a la altura del título (también en cuentas y orígenes).
- Ajustes › Backups (BCKMon): desaparece la pestaña «Copias», que ya no tenía sentido.
- **Menú:** el Tema pasa a ser lo primero.
- **Ficha de cada copia:** se quitan las tarjetas repetidas de «Correcta» y de la antigüedad (y los botones de rango) y se añade, junto al estado, una **carita con contador** como la del tiempo encendido de PVEMon: cambia de cara y color según se acerca la fecha de la alarma, y está en crisis si la copia falló o se pasó la fecha.
- **Nombre de la aplicación:** «PVEMon» y «BCKMon» se escriben siempre con mayúsculas (antes salía «bckmon» o «pvemon» en varios textos, p. ej. el latido).
- Guías PDF actualizadas con todo lo anterior.

## 2.3.0 · 12/11/2026
- **Manuales actualizados y el primero exclusivo de BCKMon.** Cuatro guías en PDF (PVEMon y BCKMon, en castellano y en inglés) con capturas nuevas, que se descargan desde el menú: **Manual · PDF**, debajo del © (en tu idioma y de tu edición). Se generan con `tools/manual/build.py`.
- **Menú reordenado:** **Salir** va justo después de las opciones (sin separador), y **Tema** pasa al final, en una sola línea con los tres botones (Auto, Claro, Oscuro) más pequeños y con icono.
- **Cabecera:** los botones de navegación quedan centrados con la página (antes se desplazaban a la derecha).
- **El resumen semanal pasa a Ajustes › Notificaciones**, debajo del correo, con el título **«Enviar resumen semanal»**; desaparece la pestaña Resumen de Backups.
- **Alertas:** el título y la regla «Copia de seguridad con problema» se unen en una sola tarjeta, con «Durante N min [gravedad]» y Guardar en una línea y la casilla debajo.
- **Formatos de correo mejor explicados:** los campos de equipo y tarea se renombran («nombre fijo» / «patrón que lo saca del correo», con ejemplo) y se añade una explicación con un ejemplo completo.
- **Backups:** la copia de la propia aplicación sale la primera y se llama «Copia de PVEMon» / «Copia de BCKMon».
- Corregido: en el panel Backups, el motivo de una copia con problema desbordaba la fila y descolocaba las columnas.

## 2.2.4 · 08/11/2026
- **La copia de la propia aplicación sale en el panel Backups** como una copia más (solo administradores), en su propia tarjeta: estado (correcta / con error / antigua), última correcta, tamaño y «Alarma en», con un icono propio monocromo que sigue la paleta y el modo claro/oscuro. Pulsarla lleva a Ajustes › Sistema › Backups. Aparece en cuanto activas la copia automática o haces la primera copia. Salta como «antigua» si pasa más tiempo del previsto (el mayor hueco entre copias programadas más 3 horas).
- Las píldoras de las pestañas de Ajustes ya no son transparentes: tienen un fondo sólido casi igual al de la página.

## 2.2.3 · 08/11/2026
- **Copia automática: nuevo destino Microsoft OneDrive** (cuenta personal o de empresa), con el mismo explorador de carpetas. Se autoriza con `rclone authorize "onedrive"` y pvemon detecta solo la unidad de la cuenta al guardar.
- Dropbox, Google Drive y OneDrive: si rclone renueva el token de acceso, pvemon guarda el nuevo (cifrado) para que las copias no dejen de funcionar con el tiempo.

## 2.2.2 · 08/11/2026
- Copia automática: los campos con botón («Carpeta de destino» + «Elegir carpeta…», «Nombre de la carpeta nueva» + «Crear carpeta») quedan alineados.
- Mensaje más claro cuando el servidor NFS responde «solo lectura»: indica que la regla NFS que se aplica a la IP de pvemon no permite escribir.

## 2.2.1 · 08/11/2026
- **Ajustes reorganizados** para que no se hagan tan largos:
  - **Backups** (nuevo): pestañas **Backups PVE**, **Otros backups** y **Resumen** (el resumen semanal que estaba en Sistema). En BCKMon: **Copias** y **Resumen**.
  - **Sistema** ahora tiene tres pestañas: **Exportación BCKMon** (pasar y traer copias entre aplicaciones), **Servicios externos** (latido y API de Home Assistant) y **Backups PVEMon** (la copia automática a un destino y la restauración desde un archivo).
  - Se quita el botón de descargar a mano la copia cifrada: ya están las copias automáticas.
- **Copia automática: destino NFS** (NFSv3, con el cliente propio de pvemon, sin montar nada). El explorador muestra las carpetas que exporta el NAS, deja crear subcarpetas y sirve también para restaurar. El NAS tiene que permitir escribir a la IP de pvemon (en Synology: regla NFS de lectura/escritura con «Asignar todos los usuarios a admin»).
- La tarjeta «Encendido desde hace» pasa a **«Encendido hace»**, para que quepa en una línea.

## 2.2.0 · 07/11/2026
- **Copia de seguridad automática a un destino** (Ajustes → **Copia de seguridad**, solo administradores). Guarda la misma copia cifrada de siempre (configuración, usuarios, claves y avisos) en el sitio que elijas y borra las más antiguas:
  - **Destinos**: carpeta del servidor (también una carpeta montada: disco USB, NAS por NFS…), **carpeta de red SMB/CIFS** (Synology, Ugreen…), **SFTP/SSH**, **Dropbox** y **Google Drive**. Los cuatro últimos usan **rclone**, que ya viene en la imagen.
  - **Explorador de carpetas**: tras indicar el destino, pulsas «Elegir carpeta…», navegas, entras en las carpetas, creas una nueva y eliges la que quieras. «Probar conexión» comprueba usuario, clave y carpeta.
  - **Programación**: marcas los **días de la semana** y una o varias **horas** (hasta 6 al día) y cuántas copias conservar (las más antiguas se borran). Se muestra la hora del servidor y la próxima copia. Si pvemon estaba apagado a la hora, la copia sale en cuanto arranca ese mismo día. Si una copia falla, avisa por correo y Telegram a los administradores.
  - **Cifrado**: las copias van cifradas con una contraseña que pones tú (mínimo 8 caracteres) y que se guarda cifrada en la base de datos. Las claves del destino y el token de Dropbox/Drive también se guardan cifrados y no vuelven a mostrarse.
  - **Restaurar desde la app**: «Ver copias del destino» lista lo que hay y **Restaurar** descarga, comprueba y aplica la copia (reinicia pvemon; la configuración anterior se guarda por si acaso). También hay «Copiar ahora».
  - Dropbox y Google Drive: la cuenta se autoriza con `rclone authorize` en un ordenador con navegador y se pega el token en la pantalla (la pantalla lo explica). Hace falta una carpeta montada si usas «Carpeta del servidor» (ejemplo en `docker-compose.yml`).
- **Backups**: los datos de «Última correcta» van centrados en su columna.

## 2.1.3 · 07/11/2026
- **Backups**: las cabeceras de la tabla caben en una sola línea; «Tipo de copia» pasa a **«Tipo»** y «Salta la alarma en» a **«Alarma en»** (el texto largo sigue como ayuda al pasar el ratón). Columnas reajustadas para que el estado y el tamaño no se partan.

## 2.1.2 · 07/11/2026
- **Backups**: tabla de copias más ordenada. El semáforo de «Monitorizada», el estado y «Salta la alarma en» van centrados bajo su título, el tamaño alineado a la derecha y con más ancho, y «Última correcta» muestra solo la fecha (sin el «hace…»).

## 2.1.1 · 07/11/2026
- **Backups**: la tabla de copias tiene dos columnas nuevas, **Tipo de copia** (Proxmox, Synology Hyper Backup, Duplicati, archivo NFS…) y **Monitorizada** (semáforo verde/rojo).
- Se puede **ordenar por cualquier columna** pulsando su título; la columna activa se marca y una flecha (▲ ascendente, ▼ descendente) indica el sentido. Pulsar de nuevo invierte el orden. En móvil hay un selector «Ordenar por» con botón de sentido. Por defecto: Estado ascendente (primero las que tienen problemas).

## 2.1.0 · 07/11/2026
**Primera versión estable de la serie 2.** Reúne todo lo de las betas 2.0.0-beta.1 a beta.16 (ver abajo). Puedes volver a la 1.5.7 cuando quieras (`docs/VOLVER-A-1.5.7.md`); la base de datos no cambia.
- Nuevo desplegable de plantillas de formato con una opción **«Plantilla en blanco»** que vacía el formulario para empezar desde cero.
- Los desplegables tienen una flecha propia, más clara y visible en modo claro y oscuro.
- Se retira la etiqueta «Beta» de la cabecera y del login: se mostrará sola en cualquier versión futura con guion (por ejemplo 2.2.0-beta.1).

## 2.0.0-beta.16 · 07/11/2026
- **Cabecera de los anillos**: el texto «usado/total» pasa debajo del título (ya no se desalinea) y a la derecha hay un **semáforo** según el porcentaje de uso: verde por debajo del 80 %, amarillo del 80 al 95 %, rojo por encima del 95 %. Vale para nodos, máquinas y contenedores.
- **Formato integrado de Synology Hyper Backup**: el interruptor es ahora un botón claro («Desactivar / Activar formato integrado») con su estado («activado / desactivado») junto al nombre.
- **Plantillas de formato**: los botones pasan a ser un desplegable con Duplicati, Cobian, Synology Hyper Backup y **Proxmox** (correos «vzdump backup status»: origen = nodo del asunto). Al elegir una se rellena el formulario y se indica qué falta por completar.

## 2.0.0-beta.15 · 07/11/2026
- Los tres anillos (CPU, Memoria y Disco) van ahora **encima** de la tabla, tanto en el panel de nodos como en la ficha de cada máquina.
- **Ficha de un contenedor**: ahora también muestra sus tres anillos (CPU, memoria y disco) respecto a la máquina que lo aloja.

## 2.0.0-beta.14 · 07/11/2026
- **Nodos**: los tres anillos (CPU, Memoria y Disco) van ahora en una fila, bajo la tabla de máquinas, sin leyendas. Los textos se reducen a «4,2/12 hilos», «8,9 GB/15 GB» y «75 GB/326 GB», y la tabla pasa a tener las columnas CPU, Memoria y Disco (usado/asignado).
- Al marcar una fila de la tabla (o un trozo de cualquier anillo) se resalta esa máquina en los tres anillos y el % del centro cambia al de esa máquina; sin marcar, vuelve al total.
- **Ficha de una máquina**: una sola tarjeta con la tabla de sus contenedores (CPU, Memoria y Disco) y, debajo, los tres anillos con el mismo comportamiento. La ficha de un nodo también muestra ya los tres indicadores.

## 2.0.0-beta.13 · 07/11/2026
- **Tabla por máquina** sobre los anillos de cada nodo, con columnas CPU («2,4 de 4 hilos»), porcentaje y memoria, y una fila con el total del nodo. Al pasar el ratón (o el foco) por una fila, o por un trozo o línea de cualquier anillo, se resalta a la vez esa máquina en los tres anillos (CPU, Memoria y Disco). Pulsar abre su ficha.
- Tarjeta CPU: la leyenda indica «x de y hilos · porcentaje» por máquina y el encabezado «x hilos en uso de N».

## 2.0.0-beta.12 · 07/11/2026
- **Tarjeta «CPU»** en cada nodo, junto a Memoria y Disco: anillo con el uso real del procesador en el centro («de N hilos») y el reparto por máquina (hilos que consume cada una ahora mismo), «Sistema y otros» y «Libre».
- **Sesiones independientes**: BCKMon usa su propia cookie de sesión (`bckmon_sid`), así que entrar en PVEMon y en BCKMon desde el mismo navegador y la misma IP (distinto puerto) ya no cierra la sesión de la otra aplicación. PVEMon no cambia. En BCKMon hay que iniciar sesión una vez tras actualizar.
- **Formato de Synology Hyper Backup**: nuevo interruptor para desactivar el formato integrado (Ajustes › Copias › Otros programas de copia) y usar solo formatos propios.
- **Plantillas orientativas** de formato propio para Duplicati y Cobian: rellenan el formulario de «Añadir un formato nuevo» para ajustarlo con un correo real.

## 2.0.0-beta.11 · 01/11/2026
- **Paletas de color** en las dos aplicaciones: Aurora (cian/violeta, la de PVEMon), Lima (verde, la de BCKMon hasta ahora), Cobre, Índigo y Grafito. Cada una tiene modo oscuro y claro, y su propio logo (icono de la app, favicon y manifiesto de la PWA). Por defecto PVEMon sigue en Aurora (sin cambios) y BCKMon pasa a Cobre. Se elige en Personalizar pulsando el logo; se guarda por usuario.
- **Personalizar** reorganizado: pestaña «Perfil» con una sola tarjeta (foto, idioma, color, contraseña y verificación en dos pasos) y pestaña «Avisos» aparte. El idioma ya no está en el menú del usuario.
- **Login**: el idioma es ahora un desplegable pequeño a la izquierda del pie (español por defecto), para no confundirlo con el botón de entrar.
- «PVEMon» se escribe con mayúsculas en los textos de la edición PVEMon (antes salían nombres en minúscula en algunas pantallas).

## 2.0.0-beta.10 · 01/11/2026
- «BCKMon» se escribe con mayúsculas en todos los textos de la edición BCKMon (antes salía «bckmon» en la tarjeta del latido y su ayuda).
- Las copias del formato integrado de Synology Hyper Backup tienen su propio icono (un NAS azul) en las listas de copias y en los ajustes.
- Imagen Docker basada en Debian 13 (`node:22-trixie-slim`) en lugar de Debian 12: menos vulnerabilidades conocidas en el informe de Docker Scout. El código y las dependencias de la aplicación ya salían limpios.
- Repositorio propio para BCKMon: el flujo de GitHub Actions construye solo la imagen del repositorio en el que se ejecuta (PVEMon → `dagarines/pvemon`, BCKMon → `dagarines/bckmon`). Incluye README y docker-compose de BCKMon.

## 2.0.0-beta.9 · 01/11/2026
- Las reglas del formato integrado de Synology Hyper Backup (Backup_local, NAS externo…) ya se pueden ver en «Otros programas de copia» y hay un botón **Crear copia editable** que genera un formato propio equivalente, con todos sus campos modificables. Los formatos propios se aplican antes que el integrado.
- Los formatos propios tienen un campo nuevo: «Ignorar si el asunto contiene…» (para avisos que no son una copia, como comprobaciones de integridad).

## 2.0.0-beta.8 · 01/11/2026
- Nuevo: botón **Duplicar** en los formatos de correo propios («Otros programas de copia»). Crea una copia con otro nombre y abre el formulario con todos sus campos (asunto, remitente, texto, palabras de bien/mal, origen y tarea) para cambiar lo que haga falta. Útil con formatos parecidos o si cambia el formato de un correo.

## 2.0.0-beta.7 · 01/11/2026
- Al editar una copia que llega por correo ahora aparecen todos sus campos: origen, nombre y el plazo (días y horas) tras el cual avisa si no llega una copia correcta, con botón «Usar el límite del origen».
- Al editar una comprobación de archivo se ve el origen y hay botón **Probar** para comprobar la conexión antes de guardar.
- Botón **Cancelar** también en el formulario de añadir comprobación de archivo.

## 2.0.0-beta.6 · 01/11/2026
- Corregido: no se podían editar las cuentas de correo (error de orden en el código de la beta 4) ni las copias que llegan por correo (fallo antiguo: el formulario de edición se rompía). Ya se editan en PVEMon y en BCKMon.
- Nuevo: botón **Duplicar** en las cuentas de correo (la copia queda desactivada, con la misma contraseña) y en las comprobaciones de archivo (misma ruta y límites, con otro nombre). Al duplicar se abre el formulario para ajustar lo que haga falta. Las copias que llegan por correo no se duplican: se crean solas con cada correo, y una copia sin correos propios se quedaría siempre «sin datos».

## 2.0.0-beta.5 · 01/11/2026
- Corregido: la etiqueta BETA de la cabecera ya no ocupa ancho. Ahora es un pequeño superíndice pegado al nombre, así que en el móvil el menú y el avatar ya no se descuadran (PVEMon y BCKMon).

## 2.0.0-beta.4 · 01/11/2026
- Nuevo: **varias cuentas de correo**. En Ajustes › Copias puedes añadir, editar, probar y quitar cuentas; cada una tiene sus carpetas (entrada, procesados, excluidos), su marcado como leído y su interruptor. La cuenta que ya tenías se convierte sola en la primera (la configuración antigua queda intacta, por si vuelves a la 1.5.7). Los remitentes excluidos y los formatos propios valen para todas.
- Nuevo: Ajustes › Copias se reorganiza en tres vistas: **Por correo** (cuentas, copias que llegan por correo, remitentes excluidos, correos que no se entienden y formatos propios), **Por archivo** (comprobaciones NFS y las copias que se comprueban así) y **Por origen** (cada NAS o equipo con todas sus copias).
- Nuevo: la pantalla de acceso muestra la versión (y BETA).
- Pasar las copias entre aplicaciones: las cuentas de correo se exportan con la contraseña (el archivo va cifrado) y al importar quedan **desactivadas**, para que PVEMon y BCKMon no lean y muevan a la vez los mismos correos. Los archivos de la beta 2 y 3 siguen valiendo.

## 2.0.0-beta.3 · 01/11/2026
- Las copias ahora se pueden pasar **en los dos sentidos**: exportar en PVEMon e importar en BCKMon, o exportar en BCKMon e importar en PVEMon (Ajustes › Sistema tiene las dos tarjetas en ambas aplicaciones). Mismo formato de archivo (`.bckmonx`); solo añade lo que falta.
- Nuevo script `actualizar.sh` para actualizar en local las dos imágenes y los dos contenedores a partir de un zip en `/opt`.

## 2.0.0-beta.2 · 01/11/2026
- Nuevo: **Exportar a BCKMon** (PVEMon, Ajustes › Sistema). Crea un archivo cifrado (`.bckmonx`) solo con lo que necesita BCKMon: orígenes de copias, copias, correo IMAP, remitentes excluidos, formatos propios y comprobaciones de archivo (NFS), con su historial. No lleva servidores Proxmox, Docker, usuarios, kioscos ni alertas.
- Nuevo: **Importar desde PVEMon** (BCKMon, Ajustes › Sistema). Solo añade lo que falta, no sustituye nada; el correo se configura únicamente si BCKMon aún no tiene uno. La contraseña del correo se vuelve a cifrar con la `SECRET_KEY` de BCKMon.
- Corregido: BCKMon podía seguir mostrando el icono de PVEMon si el navegador lo tenía guardado en la misma dirección (los iconos se guardan 30 días). Ahora BCKMon pide sus iconos con una dirección propia.

## 2.0.0-beta.1 · 01/11/2026
- **Versión beta.** La cabecera muestra «BETA» mientras la versión lleve «-beta». La estable sigue siendo la 1.5.7 (`dagarines/pvemon:1.5.7`); en Docker Hub `latest` no apunta a la beta. Guía para volver: `docs/VOLVER-A-1.5.7.md`.
- **Nace BCKMon**, una segunda aplicación hecha con la misma base de código y centrada solo en las copias de seguridad: se llega con `EDITION=bckmon` (imagen `dagarines/bckmon`). Otro nombre, icono y colores (verdes), la pantalla de inicio es Backups, Ajustes reordenados (Copias, Alertas de copias, Notificaciones, Usuarios, Sistema), sin nodos, VM, LXC, Docker, discos ni actualizaciones, y la API de solo lectura solo ofrece copias y alertas. No se conecta a Proxmox, ni a Docker, ni explora la red.
- PVEMon sigue exactamente igual (salvo el distintivo «BETA»). No hay cambios en la base de datos: `data/` vale también para la 1.5.7.
- Interno: nueva variable `EDITION` (`pvemon` por defecto) y archivos `/brand.js`, `/manifest.webmanifest` e iconos propios de cada edición.

## 1.5.7 · 01/11/2026
- Nuevo: tercera carpeta en «Correo donde llegan los avisos de copias»: «Carpeta a la que se mueven los excluidos». Los correos de remitentes excluidos se mueven ahí **sin marcarlos como leídos**, para que puedas revisarlos y decidir si ya no hace falta excluirlos. Déjala vacía para no moverlos. Funciona aunque «Marcar como leído y mover» esté desactivado. La carpeta se crea si no existe.
- Los correos excluidos ya no salen en el aviso «sin mover» cuando esta carpeta está configurada.

## 1.5.6 · 01/11/2026
- Mejorado: la línea de estado del buzón ahora dice qué correos de la carpeta de entrada no se han movido y por qué (formato no reconocido, tipo de correo que PVEMon ignora, remitente excluido, o el origen «X» no está dado de alta).

## 1.5.5 · 01/11/2026
- Corregido: con «Marcar como leído y mover», los correos de una tarea a la que se había dado «Dejar de monitorizar» se quedaban siempre en la carpeta de entrada. Ahora se mueven igualmente (el origen está dado de alta y el correo se reconoce).
- Nuevo: tras cada consulta, la línea de estado del buzón indica cuántos correos de la carpeta de entrada no se han movido y por qué («sin mover: N (su origen no está dado de alta o no se reconoce el correo)»). Para que se muevan, da de alta su origen en «Orígenes de copias».

## 1.5.4 · 01/11/2026
- Corregido: con «Marcar como leído y mover» activado, los correos que PVEMon ya había leído en una consulta anterior (por ejemplo, porque activaste la opción después, o un intento anterior falló) no se marcaban ni se movían nunca a la carpeta de procesados; solo se movían los recién llegados. Ahora se procesan también esos.
- Mejorado: todos los campos de los Ajustes (correo, notificaciones, usuarios, copias, API, kioskos…) llevan ahora un título visible encima, que no desaparece al rellenarlos. El ejemplo sigue dentro del campo.

## 1.5.3 · 01/11/2026
- Nuevo en GitHub: formularios para abrir Issues (fallo y sugerencia) en castellano e inglés, que piden versión, logs y avisan de no pegar claves ni IPs. No cambia nada en la aplicación.

## 1.5.2 · 01/11/2026
- Corregido: la API de solo lectura (`/api/v1/backups`) dejaba fuera copias que la pantalla Backups sí mostraba: las de elementos sin monitorizar y las tareas recién dadas de alta que aún no tenían estado. Ahora lista todas las copias que PVEMon conoce, con un campo nuevo `monitored`, y una tarea nueva sale como «none» hasta su primera evaluación.
- El resumen (`/api/v1/summary`) y su «ok» siguen contando solo las copias monitorizadas, igual que las alertas.
- Home Assistant: si el sensor cuenta las copias con `backups | length`, usa `backups | selectattr('monitored') | list | length` para contar solo las vigiladas.

## 1.5.1 · 01/11/2026
- Corregido: en el kiosko (vista y editor), cualquier ficha de un nodo, VM, LXC, contenedor o copia mostraba «T is not a function» en lugar de la ficha. Era un fallo de la 1.5.0 (el parámetro de una función ocultaba la función de traducción).
- Corregido: la pantalla «Mis avisos» de cada usuario tenía el mismo problema de nombres y no se podía abrir.
- Corregido: en el resumen semanal, el selector del día salía en castellano en la interfaz en inglés (lunes, martes…).
- Ejemplos de la interfaz y de los changelogs con datos genéricos (correo, IP y nombre de archivo).
- Guía de usuario en PDF, en castellano e inglés, con capturas nuevas hechas con datos ficticios; se descarga desde el README.
- Interno: la caché del navegador pasa a `pvemon-v90`.

## 1.5.0 · 31/10/2026
- **PVEMon ya está en dos idiomas: castellano e inglés.** El castellano es el idioma por defecto. Se cambia con el selector **Español / English** de la pantalla de acceso y de Menú → Idioma. La elección se recuerda en el navegador y en tu usuario, así que en otro dispositivo aparece en tu idioma al entrar.
- Se traduce todo: pantallas, ayudas, kioscos y editor de paneles, el ChangeLog, los errores y mensajes del servidor, las alertas y sus reglas, los correos, las notificaciones push y el resumen semanal. Cada persona recibe los avisos en su idioma. Los canales sin usuario concreto (Telegram, webhook y Teams) usan el idioma del administrador más antiguo.
- Fechas, horas y decimales siguen el idioma elegido (coma decimal en castellano, punto en inglés).
- La API de solo lectura (/api/v1) no cambia: sigue en castellano para no romper lo que ya la usa.
- Seguridad: dependencias actualizadas (`@fastify/static` 10.1.8 con `glob`/`minimatch` corregidos): 0 vulnerabilidades en producción.
- Interno: el texto en castellano es la clave del diccionario (public/i18n/en.json y en-server.json); un texto sin traducción se ve en castellano. Nueva columna de idioma por usuario (migración automática) y herramienta tools/i18n-check.mjs para comprobar que no queda ningún texto sin traducir.

## 1.4.3 · 31/10/2026
- El **marcador de tiempo encendido** también aparece en las pantallas **Nodos**, **VM** y **LXC**, en cada fila, entre el nombre y los medidores de memoria y almacenamiento/disco.
- En la pantalla principal (Estado), el marcador está en la cabecera de cada nodo, justo a la izquierda del indicador «ENCENDIDO».
- Tema claro: las cifras del marcador ya no son negras; ahora son tarjetas claras con la cifra en el color de acento, a juego con el resto de la interfaz. El tema oscuro conserva el aspecto de cartel luminoso.

## 1.4.2 · 31/10/2026
- Nuevo **marcador de tiempo encendido**, al estilo de los carteles de «días sin accidentes» de las fábricas: un contador de cifras luminosas con los **días sin reiniciar** (horas o minutos si lleva menos de un día) y una carita que cambia de humor según lo que lleve encendido el servidor.
- Aparece en la ficha de cada **nodo**, **VM** y **LXC**, junto al estado, y en las tarjetas de cada servidor de Menú → Nodos (donde sustituye al dato «Encendido desde hace»; al pasar el ratón por el marcador se ve el tiempo exacto).
- Humores: recién arrancado (< 1 h, mareado), con ganas de aguantar más (< 1 día, triste), cogiendo ritmo (< 3 días), todo en orden (< 30 días, contento), estable como una roca (30-100 días, ojos de estrella) y leyenda del uptime (100+ días, con corona). Apagado: cara en reposo y contador apagado.
- Animaciones suaves que respetan «reducir movimiento» del sistema; funciona en tema claro y oscuro y en el móvil.

## 1.4.1 · 27/10/2026
- El botón **Kiosko** ahora **despliega un menú** bajo el propio botón para elegir qué kiosko abrir, en lugar de abrir una pantalla de selección. Muestra primero los kioscos y después los paneles sueltos, con ★ en el principal y resaltado el último usado. Se cierra con Escape o pulsando fuera.
- Dentro del kiosko, el menú «⋯» incluye «Cambiar de kiosko» con la misma lista.

## 1.4.0 · 27/10/2026
- Editor de paneles del kiosko: **Cmd/Ctrl + Z** deshace el último cambio (varias veces) y **Cmd/Ctrl + Mayús + Z** (o Ctrl + Y) lo rehace. Deshace mover, redimensionar, añadir, quitar, indicadores, texto y proporción de pantalla. Dentro de un campo de texto sigue valiendo el deshacer normal del navegador.
- Editor de paneles: las **flechas del teclado** mueven la ficha (o fichas) seleccionada de medio en medio punto; con Mayús, de 5 en 5.
- **Varios kioscos**: lo que antes eran «grupos rotativos» pasa a llamarse **kioscos**. Un kiosko reúne los paneles que quieras (un mismo panel puede estar en varios) y rota entre ellos. El botón **Kiosko** de arriba permite **elegir cuál abrir** (recuerda el último usado); si solo hay uno, lo abre directamente.
- El resumen «Estado de backups» (y los avisos y resúmenes de copias de los nodos) **ya no muestran las máquinas que no se monitorizan**.

## 1.3.0 · 25/10/2026
- Fichas de máquinas: ahora muestran la dirección IP (y las demás si tiene varias) de cada VM y LXC, junto a núcleos, memoria y disco.
- Fichas de VM: muestran el estado del agente invitado (qemu-guest-agent): instalado y respondiendo, activado pero sin respuesta, o no activado en Proxmox.
- Ficha del nodo: muestra la dirección con la que pvemon se conecta a él (cuando el servidor tiene un único nodo).

## 1.2.2 · 25/10/2026
- Corregido: al editar una comprobación de archivo salía «Invalid input: expected "nfs"» y no se guardaba.

## 1.2.1 · 25/10/2026
- Copiar la clave de API funciona también cuando pvemon se abre por HTTP (sin portapapeles del navegador).
- Los errores al guardar una edición (tareas, formatos, comprobaciones) ahora se ven dentro del formulario.
- Al guardar formatos o remitentes excluidos, la relectura del correo se hace en segundo plano para que el guardado no se quede esperando.

## 1.2.0 · 25/10/2026
- Correo de copias: dos ajustes nuevos, «carpeta donde llegan los correos» y «carpeta a la que se mueven». Con «Marcar como leído y mover», pvemon marca como leído y mueve los correos ya incorporados (solo de orígenes dados de alta; nunca borra). Crea la carpeta de procesados si no existe. Así Home Assistant ya no tiene que encargarse.
- Botón «Editar» en orígenes (nombre), tareas (nombre; en las comprobaciones de archivo, todos los datos) y formatos propios (todos los campos, incluidas las expresiones regulares de origen y tarea).
- Comprobación de archivos: el nombre admite comodines (* y ?). Por ejemplo «carpeta/copia_*.ics» comprueba el archivo más reciente que cumpla el patrón, con los mismos límites de antigüedad y tamaño.
- Máquinas: pvemon guarda la IP de cada VM/LXC y si el agente invitado (qemu-guest-agent) está activado y responde. Salen en /api/v1/guests (ip, ips, guestAgent).

## 1.1.0 · 25/10/2026
- Nueva API de solo lectura (/api/v1) para Home Assistant, la futura app de Android y scripts: resumen, nodos, máquinas, copias de seguridad, discos y alertas. Ninguna clave puede cambiar nada.
- Claves de API en Ajustes → Sistema: una por programa, se muestran una sola vez, con fecha del último uso y botón de borrar.
- Discos: ahora se guardan también los ciclos de encendido (junto a las horas, la temperatura y el desgaste).
- Actualizaciones pendientes: pvemon las comprueba solo (al arrancar y cada 6 h, solo lectura) para tener el dato sin pulsar nada.

## 1.0.0 · 25/10/2026
- Primera versión estable: se quita la etiqueta BETA.
- Nuevo subtítulo «Monitor de nodos PVE y Backups» en la pantalla de acceso, la barra y el manifiesto.
- Comprobación de archivos en disco de red: se retiran las opciones SMB y FTP «en desarrollo» (solo NFS).
- Dependencias actualizadas (Fastify, Nodemailer, Mailparser y otras): 0 vulnerabilidades en producción.
- README reescrito y ordenado.

## 0.14.7 · 24/10/2026
- Panel de estado y ficha del nodo: se identifican todos los discos físicos del nodo (modelo, tipo, tamaño y dispositivo), no solo el del sistema, y «Salud de los discos» lista cada disco (y pool ZFS) con su estado.

## 0.14.6 · 24/10/2026
- Notificaciones push: icono pequeño propio de PVEMon (silueta blanca sobre transparente) en la barra de estado de Android, en lugar del de Edge.

## 0.14.5 · 24/10/2026
- Se quita la flecha «atrás» de la cabecera en todas las pantallas.
- Móvil: Estado, Backups y Kiosko caben en la primera línea junto al menú; los avisos van en una línea propia debajo, más visibles.
- Ajustes: si las pestañas no caben pasan a una segunda línea en vez de deslizarse.
- ChangeLog: botón pequeño en la misma línea que la versión, antes de BETA.

## 0.14.4 · 24/10/2026
- Móvil: la cabecera pasa a dos líneas (marca, avisos y menú arriba; Estado, Backups y Kiosko debajo) y el menú queda solo con la foto.
- El panel de estado ya no muestra «Todo en orden» ni «Todo OK»: el banner y el aviso solo aparecen cuando hay problemas.
- Kiosko: en un grupo rotativo se pasa al panel siguiente o anterior deslizando el dedo (también «Panel anterior» en el menú ⋯).

## 0.14.3 · 24/10/2026
- Corregido: el usuario activo ya puede cambiar su propia contraseña desde Ajustes → Usuarios (pide la actual y la nueva).
- Nuevo botón ChangeLog junto a la versión en el menú y aviso de copyright.

## 0.14.2 · 24/10/2026
- Alineado el texto de actualizaciones pendientes con su botón y la casilla de cada regla de alertas con su título.
- «Eliminar el acceso SSH» deja el nodo limpio (clave, script y gancho de apt antiguo).

## 0.14.1 · 24/10/2026
- Corregido el error interno al pulsar «Olvidar acceso».
- Iconos en los títulos «Memoria» y «Disco» del panel de estado.

## 0.14.0 · 24/10/2026
- PVEMon solo lee: se elimina actualizar/reiniciar desde la app y el arreglo del aviso de suscripción; solo avisa de actualizaciones pendientes.
- Script SSH v4 de solo lectura (check, temp, version), opcional, y apartado «Eliminar el acceso SSH».
- Tarjeta Discos antes de «Conexión y mantenimiento».
- Panel de estado: nueva fila «Salud de los discos» y títulos de las cajas con icono y tamaño unificado.

## 0.13.0
- Monitorización de discos: SMART, desgaste, temperatura y ZFS cada 30 minutos, con alertas.
- Notificaciones por webhook genérico y por Microsoft Teams.
- Posponer alertas activas.
- Verificación en dos pasos (2FA) con app autenticadora.

## 0.12.1
- Kiosko: grupos de paneles rotativos con orden, tiempo y transición (difusión de píxeles o desenfoque).
- Botón «Kiosko» en la barra: abre en pantalla completa el panel o grupo marcado como ★ Principal.
- Cuadro de texto, selección múltiple con recuadro y tamaños personalizados.
- Los avisos llevan al primer elemento con problema.

## 0.11.2
- Kiosko: tema por panel, fichas de resumen (sistemas y backups) y fichas MINI más ajustadas.

## 0.11.1
- Kiosko: redimensionar por los lados, botón MINI, clic en una ficha para abrir el elemento y vista previa.

## 0.11.0
- Modo kiosko: pantallas limpias con fichas de nodos, VM, LXC, Docker y copias, editor de lienzo, banda de errores y un panel por dispositivo.

## 0.10.3
- Ajustes de pantalla estrecha (barras del listado de Nodos y botón de menú en el móvil).

## 0.10.2
- Icono de PVEMon en la pantalla de bienvenida.

## 0.10.1
- Tamaño mínimo por defecto de 1 KB en comprobaciones de archivo e iconos por tipo de copia.

## 0.10.0
- Comprobar un archivo en un disco de red (NFS) con navegador de carpetas y «archivo más reciente».

## 0.9.3
- La gestión de cada nodo pasa a su ficha («Conexión y mantenimiento») y botón «Añadir nodo o buscar en la red».

## 0.9.2
- Nodos como listado y ficha de nodo con datos del equipo y gráficas.

## 0.9.1
- Fichas de VM y LXC; anillos de memoria y disco con usado y libre.

## 0.9.0
- Menús VM y LXC agrupados por nodo y ayuda para configurar el latido.

## 0.8.0
- Copia de seguridad cifrada de PVEMon y restauración.
- Latido externo (Healthchecks, Uptime Kuma…).
- Modo mantenimiento de 1 h, 4 h o 24 h.
- Resumen semanal de copias y control del espacio de los almacenes.

## 0.7.2
- Botones Estado y Backups en la barra de título.

## 0.7.1
- Tamaño de las copias de Hyper Backup, diagnóstico de almacenes y tamaño de copias de Proxmox desde el registro de tareas.

## 0.7.0
- Pantalla Backups con el estado de todas las copias y Docker desplegable por máquina.

## 0.6.6
- Botón para corregir el aviso «No hay una suscripción válida» (retirado en 0.14.0).

## 0.6.5
- Arreglo del acceso desde redes con proxy, oficina o VPN.

## 0.6.4
- Seguridad: cabeceras, comprobación de origen, bloqueo de cuenta y límites de peticiones.

## 0.6.3
- Rendimiento: compresión de respuestas y caché de tipografías e iconos.

## 0.6.2
- Pestañas de Ajustes con el mismo ancho.

## 0.6.1
- Modo oscuro con degradado apagado en botones y ayudas.

## 0.6.0
- Docker desplegable en la lista de máquinas.

## 0.5.x
- 0.5.0: versiones numeradas, Ajustes con pestañas y avisos por Telegram.
- 0.5.3: actualización con barra de progreso (retirada en 0.14.0).
- 0.5.4 y 0.5.5: ayudas emergentes «?».
- 0.5.6: iconos y color por tipo de elemento.

## Antes de la 0.5 (fases 1–26)
- Monitorización de nodos, VM, LXC y Docker por la API de Proxmox con token de solo lectura.
- Alertas con reglas, avisos por correo y notificaciones push.
- Usuarios con roles administrador y monitor, y acceso por elemento.
- Copias de Proxmox y copias de NAS por correo (IMAP).
- Temas claro y oscuro, foto de perfil, búsqueda de nodos en la red y despliegue con Docker.
- Todo pasa a ser «Nodos», sin el concepto de clúster en la interfaz.
