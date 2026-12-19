#!/usr/bin/env bash
# Crea la clave con la que se firma la APK de Atalaya (solo hay que hacerlo UNA vez).
# No necesita Java: si no está instalado usa Docker.
# Genera: atalaya.jks (la clave), atalaya-clave.txt (contraseña) y atalaya.jks.base64 (para el secreto de GitHub).
set -euo pipefail
# Los archivos se crean FUERA del repositorio (por defecto en /root/atalaya-clave) para que nunca se suban a GitHub
# ni los borre actualizar.sh. Otra carpeta:  bash crear-clave.sh /ruta
DEST="${1:-/root/atalaya-clave}"
mkdir -p "$DEST" && chmod 700 "$DEST"
cd "$DEST"
[ -e atalaya.jks ] && { echo "Ya existe atalaya.jks: no la sobrescribo. Bórrala a mano solo si estás seguro."; exit 1; }
PASS=$(openssl rand -base64 24 | tr -d '/+=' | head -c 24)
ARGS=(-genkeypair -keystore atalaya.jks -storepass "$PASS" -keypass "$PASS" -alias atalaya -keyalg RSA -keysize 4096 -validity 36500 -dname "CN=Atalaya, O=Dagarin, C=ES")
if command -v keytool >/dev/null 2>&1; then
  keytool "${ARGS[@]}"
else
  docker run --rm -v "$PWD:/w" -w /w eclipse-temurin:17-jre keytool "${ARGS[@]}"
fi
base64 -w0 atalaya.jks > atalaya.jks.base64 2>/dev/null || base64 atalaya.jks | tr -d '\n' > atalaya.jks.base64
printf '%s\n' "$PASS" > atalaya-clave.txt
chmod 600 atalaya.jks atalaya-clave.txt atalaya.jks.base64
cat <<MSG

Listo. Se han creado en $PWD (fuera del repositorio):
  atalaya.jks          la clave de firma  -> GUÁRDALA en Vaultwarden (si la pierdes no podrás actualizar la app)
  atalaya-clave.txt    su contraseña      -> también en Vaultwarden
  atalaya.jks.base64   la misma clave en texto, para GitHub

Ahora, en GitHub: repositorio > Settings > Secrets and variables > Actions > New repository secret:
  ANDROID_KEYSTORE_BASE64    = contenido de atalaya.jks.base64
  ANDROID_KEYSTORE_PASSWORD  = contenido de atalaya-clave.txt
  ANDROID_KEY_ALIAS          = atalaya

Cuando lo tengas guardado, borra atalaya-clave.txt y atalaya.jks.base64 de esa carpeta (y NO subas ningún fichero .jks a GitHub).
MSG
