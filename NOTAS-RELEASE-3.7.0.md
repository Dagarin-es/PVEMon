# PVEMon + BCKMon 3.7.0 · Atalaya 1.1.0

## Español
- **Widget de Atalaya rehecho:** tamaño de letra a elegir (Normal, Grande, Muy grande), modo claro u oscuro según el móvil, icono de Atalaya, título y hora grandes y botón ↻ de 48 dp.
- **Más datos:** disco y temperatura de CPU de cada nodo; VM, LXC y Docker en marcha y nombres de los parados (solo los monitorizados).
- **Servidor:** `/api/widget` añade `disk`, `temp`, `docker` y `stopped`. No hay cambios de base de datos.

**Para actualizar:** instala el servidor como siempre y después la APK de Atalaya 1.1.0. Los widgets que ya tenías salen con letra Grande; para cambiarla, mantén pulsado el widget y abre sus ajustes (si tu móvil no lo ofrece, quítalo y vuelve a añadirlo). La temperatura solo aparece con el acceso SSH configurado.

**Sin probar en un móvil real:** el widget y la elección de letra se han comprobado en un simulador (Robolectric). La pantalla de elección de letra no se ha abierto desde un lanzador.

## English
- **Rebuilt Atalaya widget:** selectable text size (Normal, Large, Extra large), light or dark mode following the phone, Atalaya icon, large title and time and a 48 dp ↻ button.
- **More data:** disk and CPU temperature per node; running VMs, LXC and Docker containers and the names of the stopped ones (monitored only).
- **Server:** `/api/widget` adds `disk`, `temp`, `docker` and `stopped`. No database changes.

**To update:** install the server as usual, then the Atalaya 1.1.0 APK. Existing widgets use the Large size; to change it, long-press the widget and open its settings (if your phone does not offer it, remove it and add it again). Temperature only shows with SSH access set up.

**Not tested on a real phone:** the widget and the text size choice were checked in a simulator (Robolectric). The size screen has not been opened from a launcher.
