#!/bin/bash
# actualizar.sh — actualiza PVEMon y BCKMon en local a partir de un zip (sin GitHub ni Docker Hub)
#
# Uso:  bash /opt/actualizar.sh
#
# Qué hace:
#   1. Busca el ÚNICO .zip que haya en /opt (pvemon-v….zip). Si hay cero o varios, se para y te lo dice.
#   2. Lo descomprime en /var/tmp/pvemon-build (borrando antes lo que hubiera de la vez anterior).
#   3. Construye las dos imágenes:  pvemon-local  y  bckmon-local
#   4. Recrea los contenedores en /opt/pvemon y /opt/bckmon (no se toca la carpeta data de ninguno)
#   5. Si al empezar dices que sí, sube el código a GitHub: al repositorio de PVEMon y, si tienes su clon, también al de BCKMon
#      (commit + push + etiqueta; las betas van a la rama «beta»; cada repositorio publica su imagen en Docker Hub)
#   6. Borra el zip (si algo falla, el zip se conserva)
#
# Antes de empezar te pregunta si quieres subirlo también a GitHub.
# Para eso hace falta un clon del repositorio en $REPO (por defecto /root/pvemon-repo) con permiso de subida:
#   git clone https://github.com/Dagarin-es/PVEMon.git /root/pvemon-repo
# Y, opcional, otro del repositorio de BCKMon en $BCKREPO (por defecto /root/bckmon-repo):
#   git clone https://github.com/Dagarin-es/BCKMon.git /root/bckmon-repo
#
# Variables opcionales:  BASE=/opt  PVE_DIR=/opt/pvemon  BCK_DIR=/opt/bckmon  BUILD=/var/tmp/pvemon-build  REPO=/root/pvemon-repo  BCKREPO=/root/bckmon-repo

BASE="${BASE:-/opt}"
BUILD="${BUILD:-/var/tmp/pvemon-build}"   # fuera de /opt para que Arcane no lo vea como proyecto
PVE_DIR="${PVE_DIR:-$BASE/pvemon}"
BCK_DIR="${BCK_DIR:-$BASE/bckmon}"
REPO="${REPO:-/root/pvemon-repo}"          # fuera de /opt por lo mismo
BCKREPO="${BCKREPO:-/root/bckmon-repo}"

fallo() { echo; echo "✗ $1"; exit 1; }

# ---- comprobaciones previas ----
command -v docker >/dev/null || fallo "No encuentro docker."
docker compose version >/dev/null 2>&1 || fallo "No encuentro «docker compose»."
command -v unzip >/dev/null || fallo "Falta unzip. Instálalo con:  apt install -y unzip"
[ -d "$PVE_DIR" ] || fallo "No existe la carpeta $PVE_DIR"
[ -d "$BCK_DIR" ] || fallo "No existe la carpeta $BCK_DIR"

shopt -s nullglob
ZIPS=("$BASE"/*.zip)
shopt -u nullglob
[ "${#ZIPS[@]}" -eq 1 ] || fallo "Tiene que haber exactamente UN zip en $BASE y hay ${#ZIPS[@]}${ZIPS[*]:+: ${ZIPS[*]}}"
ZIP="${ZIPS[0]}"

# ---- los dos docker-compose deben usar las imágenes locales ----
comp() { for f in docker-compose.yml docker-compose.yaml compose.yml compose.yaml; do [ -f "$1/$f" ] && { echo "$1/$f"; return; }; done; }
PVE_YML="$(comp "$PVE_DIR")"; BCK_YML="$(comp "$BCK_DIR")"
[ -n "$PVE_YML" ] || fallo "No hay docker-compose.yml en $PVE_DIR"
[ -n "$BCK_YML" ] || fallo "No hay docker-compose.yml en $BCK_DIR"

if ! grep -Eq '^[[:space:]]*image:[[:space:]]*pvemon-local[[:space:]]*(#.*)?$' "$PVE_YML"; then
  echo "En $PVE_YML la línea «image:» no es «pvemon-local»:"
  grep -n 'image:' "$PVE_YML"
  printf "¿La cambio a «image: pvemon-local»? Guardo una copia del archivo como .bak (s/n) "
  read -r R
  case "$R" in s|S|si|SI|sí|Sí) ;; *) fallo "Sin ese cambio no se usaría la imagen nueva. Cámbialo a mano y vuelve a lanzar el script.";; esac
  cp "$PVE_YML" "$PVE_YML.bak"
  sed -i -E 's|^([[:space:]]*)image:[[:space:]]*.*$|\1image: pvemon-local|' "$PVE_YML"
  echo "  hecho (copia en $PVE_YML.bak)"
fi
grep -Eq '^[[:space:]]*image:[[:space:]]*bckmon-local[[:space:]]*(#.*)?$' "$BCK_YML" || fallo "En $BCK_YML la línea «image:» tiene que ser «image: bckmon-local»."


# ---- ¿subir también a GitHub? (se pregunta ahora, antes de empezar) ----
SUBIR=n; SUBIR_BCK=n; OLD_TAG=""
printf "¿Subir también el código a GitHub al terminar? (s/n) "
read -r R
case "$R" in s|S|si|SI|sí|Sí) SUBIR=s;; esac
if [ "$SUBIR" = s ]; then
  command -v git >/dev/null || fallo "Falta git. Instálalo con:  apt install -y git"
  [ -d "$REPO/.git" ] || fallo "No hay un clon del repositorio en $REPO. Créalo con:  git clone https://github.com/Dagarin-es/PVEMon.git $REPO   (y deja guardadas las credenciales de GitHub)"
  [ -n "$(git -C "$REPO" config user.name)" ] && [ -n "$(git -C "$REPO" config user.email)" ] || fallo "Git no sabe quién eres. Ejecuta:  git config --global user.name \"Tu nombre\"  y  git config --global user.email \"tu@correo\""
  git -C "$REPO" ls-remote -q origin >/dev/null 2>&1 || fallo "No consigo hablar con GitHub desde $REPO (¿credenciales?). Prueba a mano:  cd $REPO && git ls-remote origin"
  if [ -d "$BCKREPO/.git" ]; then
    git -C "$BCKREPO" ls-remote -q origin >/dev/null 2>&1 || fallo "No consigo hablar con GitHub desde $BCKREPO (¿credenciales?). Prueba a mano:  cd $BCKREPO && git ls-remote origin"
    SUBIR_BCK=s; echo "  También se subirá al repositorio de BCKMon ($BCKREPO)."
  else
    echo "  (No hay clon de BCKMon en $BCKREPO: solo se sube PVEMon. Para añadirlo:  git clone https://github.com/Dagarin-es/BCKMon.git $BCKREPO)"
  fi
  ZV="$(unzip -p "$ZIP" pvemon/package.json | grep -m1 '"version"' | sed -E 's/.*"version": *"([^"]+)".*/\1/')"
  case "$ZV" in
    *-*) echo "  Es una beta ($ZV): irá a la rama «beta» y no se borra ninguna etiqueta.";;
    *)   git -C "$REPO" fetch -q --tags origin 2>/dev/null || true
         PREV="$(git -C "$REPO" tag -l 'v[0-9]*' | sed 's/^v//' | grep -v -- '-' | grep -vx "$ZV" | sort -V | tail -1)"
         echo "  Es una versión estable ($ZV) y irá a «main»."
         if [ -n "$PREV" ]; then
           echo "  Versión anterior publicada en GitHub: $PREV"
           printf "  ¿Borrar su etiqueta v$PREV? (s = sí, Enter = no, o escribe otra versión) "
           read -r R2
           case "$R2" in s|S) OLD_TAG="$PREV";; ""|n|N) OLD_TAG="";; *) OLD_TAG="$R2";; esac
         else
           echo "  (No hay versiones anteriores publicadas en GitHub.)"
           OLD_TAG=""
         fi;;
  esac
fi
echo
echo "Zip:        $ZIP"
echo "Carpeta:    $BUILD"
echo "PVEMon:     $PVE_DIR"
echo "BCKMon:     $BCK_DIR"
echo

set -e

# ---- 1. descomprimir ----
echo "▶ Descomprimiendo…"
rm -rf "$BUILD"
mkdir -p "$BUILD"
unzip -q "$ZIP" -d "$BUILD"
[ -d "$BUILD/pvemon" ] || fallo "El zip no tiene la carpeta pvemon dentro."
VERSION="$(grep -m1 '"version"' "$BUILD/pvemon/package.json" | sed -E 's/.*"version": *"([^"]+)".*/\1/')"
echo "  versión: $VERSION"

# ---- 2. construir las dos imágenes ----
cd "$BUILD/pvemon"
echo "▶ Construyendo pvemon-local (descarga la base actualizada; unos minutos)…"
docker build --pull -q -t pvemon-local . >/dev/null
echo "▶ Construyendo bckmon-local…"
docker build --pull -q --build-arg EDITION=bckmon -t bckmon-local . >/dev/null

# ---- 3. recrear los contenedores ----
echo "▶ Recreando PVEMon…"
(cd "$PVE_DIR" && docker compose up -d --force-recreate)
echo "▶ Recreando BCKMon…"
(cd "$BCK_DIR" && docker compose up -d --force-recreate)


# ---- 4. subir a GitHub (si lo pediste) ----
# push_repo CARPETA_DEL_CLON EDICION(pvemon|bckmon)
push_repo() {
  local DIR="$1" ED="$2" RAMA NOMBRE URL
  case "$VERSION" in *-*) RAMA=beta;; *) RAMA=main;; esac
  [ "$ED" = bckmon ] && NOMBRE=BCKMon || NOMBRE=PVEMon
  cd "$DIR"
  git fetch -q origin 2>/dev/null || true
  if [ "$(git rev-parse --abbrev-ref HEAD 2>/dev/null)" != "$RAMA" ]; then
    if git show-ref -q --verify "refs/heads/$RAMA"; then git checkout -q "$RAMA"
    elif git show-ref -q --verify "refs/remotes/origin/$RAMA"; then git checkout -q -b "$RAMA" "origin/$RAMA"
    else git checkout -q -b "$RAMA"; fi
  fi
  find "$DIR" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
  cp -a "$BUILD/pvemon/." "$DIR/"
  if [ "$ED" = bckmon ]; then
    # el repositorio de BCKMon lleva su propio README y su docker-compose; los de PVEMon quedan como README-PVEMON*
    mv "$DIR/README.md" "$DIR/README-PVEMON.md"; mv "$DIR/README.es.md" "$DIR/README-PVEMON.es.md"
    cp "$DIR/repo-bckmon/README.md" "$DIR/README.md"; cp "$DIR/repo-bckmon/README.es.md" "$DIR/README.es.md"
    cp "$DIR/repo-bckmon/docker-compose.yml" "$DIR/docker-compose.yml"
  fi
  rm -rf "$DIR/repo-bckmon"
  git add -A
  if git diff --cached --quiet; then echo "  (no hay cambios respecto a lo ya subido en $NOMBRE: no hago commit)"; else git commit -q -m "$NOMBRE $VERSION"; fi
  git push -u origin "$RAMA"
  if [ -n "$OLD_TAG" ] && [ "$OLD_TAG" != "-" ]; then
    git tag -d "v$OLD_TAG" 2>/dev/null || true
    git push origin --delete "v$OLD_TAG" 2>/dev/null || echo "  (la etiqueta v$OLD_TAG no estaba en GitHub)"
  fi
  git tag -f "v$VERSION"
  git push -f origin "v$VERSION"
  URL="$(git remote get-url origin | sed -E 's#\.git$##; s#^git@github.com:#https://github.com/#')"
  echo "  $NOMBRE subido (rama $RAMA, etiqueta v$VERSION). La imagen se construye en $URL/actions"
}
if [ "$SUBIR" = s ]; then
  echo "▶ Subiendo PVEMon a GitHub…"
  push_repo "$REPO" pvemon
  if [ "$SUBIR_BCK" = s ]; then
    echo "▶ Subiendo BCKMon a GitHub…"
    push_repo "$BCKREPO" bckmon
  fi
  case "$VERSION" in *-*) echo "  Recuerda: en GitHub crea la Release de v$VERSION en cada repositorio y marca «Set as a pre-release».";; esac
fi

# ---- 5. limpieza ----
docker image prune -f >/dev/null 2>&1 || true
rm -f "$ZIP"

echo
echo "✓ Listo: PVEMon y BCKMon están en la versión $VERSION.$( [ "$SUBIR" = s ] && echo " Subido a GitHub.") Zip borrado."
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}' | grep -Ei 'NAMES|pvemon|bckmon' || true
echo
echo "Si algo fallara, mira los logs:  (cd $PVE_DIR && docker compose logs --tail 30)   y   (cd $BCK_DIR && docker compose logs --tail 30)"
