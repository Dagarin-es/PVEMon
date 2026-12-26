# Instalar Atalaya (una sola vez)

Está dentro del repositorio de PVEMon, en la carpeta `android/`. Se compila en GitHub con una etiqueta propia (`atalaya-vX.Y.Z`),
distinta de las de PVEMon (`vX.Y.Z`): subir una versión de PVEMon no compila la APK y al revés.

1. Servidor en PVEMon/BCKMon 3.2 o posterior (trae «Personalizar › Dispositivos»).
2. Clave de firma, solo la primera vez: `bash android/crear-clave.sh` (desde el código descomprimido). Crea los archivos en `/root/atalaya-clave/`, fuera del repositorio.
   Guarda `atalaya.jks` y su contraseña en Vaultwarden. Si pierdes la clave no podrás actualizar la app.
3. Secretos en GitHub (repositorio de PVEMon › Settings › Secrets and variables › Actions › New repository secret):
   `ANDROID_KEYSTORE_BASE64` (contenido de `atalaya.jks.base64`), `ANDROID_KEYSTORE_PASSWORD` (contenido de `atalaya-clave.txt`) y `ANDROID_KEY_ALIAS` = `atalaya`.
4. Etiqueta: `git tag atalaya-v0.1.1` y `git push origin atalaya-v0.1.1` (o créala desde GitHub › Releases).
5. En unos 5 minutos aparece `Atalaya-0.1.1.apk` en Releases. Instálala en el móvil.
6. Emparejar: web › Personalizar › Dispositivos › Añadir dispositivo, y en la app «Escanear QR».

