# Atalaya (carpeta `android/`)

App de Android para ver **PVEMon** y **BCKMon** desde el móvil sin abrir nada a internet.
Es un envoltorio de la web: abre la interfaz de tu servidor a pantalla completa y entra con un
**código de dispositivo** (no guarda tu contraseña). Si no puede conectar, avisa:

> **¿Tienes conectado el móvil a la VPN?**

## Cómo funciona

1. En la web de PVEMon/BCKMon (versión 3.2 o posterior): **Personalizar › Dispositivos › Añadir dispositivo**. Sale un código y un QR, una sola vez.
2. En Atalaya: escribes la dirección del servidor (por ejemplo `192.168.35.63:3000`) y el código, o escaneas el QR.
3. Al abrir la app, Atalaya canjea el código por una sesión normal de tu usuario y carga la web.
4. Si pierdes el móvil: en la web, **Quitar** el dispositivo. La app deja de funcionar al instante; tu contraseña y tus otros dispositivos no se tocan.

Con el código la app entra con tu mismo usuario (administrador o monitor), pero **no puede** cambiar la contraseña, el 2FA ni gestionar dispositivos.

## Widgets

Mantén pulsada la pantalla de inicio › **Widgets** › **Atalaya**. Un solo widget que se estira de 2×2 a 4×4. Se actualiza cada 15 minutos y con ↻; con más de una hora sin datos, la hora sale en rojo. Si ↻ no conecta, pide activar la VPN. Necesita PVEMon/BCKMon 3.6.0 o posterior (`POST /api/widget`, solo lectura, no abre sesión).

## VPN

Atalaya no lleva VPN propia (fase 1): usa la del móvil. Activa WireGuard (o Tailscale) como siempre y abre Atalaya.
Si no hay respuesta, el aviso lo recuerda y ofrece un botón para abrir la app de VPN que tengas instalada.
Android solo permite una VPN activa a la vez; por eso no se integra todavía (ver `PENDIENTES.md`).

## Seguridad

- El código se guarda cifrado con una clave del Keystore de Android (`EncryptedSharedPreferences`).
- En el servidor solo se guarda un hash del código.
- Se permite `http://` porque el servidor suele abrirse por IP local; con la VPN el tráfico va cifrado de todas formas.
- Los enlaces que salen del servidor se abren en el navegador, no dentro de la app.

## Límites conocidos

- Las descargas que genera la propia web (blobs, p. ej. exportar a BCKMon) no funcionan dentro de la app; hazlo desde el navegador.
- Certificados HTTPS autofirmados no se aceptan: usa un certificado válido o `http://` dentro de la VPN.

## Instalar y compilar

Ver [INSTALAR.md](INSTALAR.md). Resumen: tres secretos de firma en este repositorio y subir la etiqueta `atalaya-v1.1.1`;
GitHub compila `Atalaya-1.0.1.apk` y la adjunta a la Release. Las etiquetas `vX.Y.Z` son de PVEMon (imagen Docker) y no compilan la APK.

## Desarrollo

```
cd android && gradle testDebugUnitTest      # pruebas (conexión, código malo, «no es PVEMon», «sin respuesta»)
gradle assembleDebug          # APK de pruebas sin firmar con tu clave
```

Necesita JDK 17 y el SDK de Android (plataforma 34). Licencia: MIT.
