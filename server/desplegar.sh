#!/usr/bin/env bash
# Publica en este servidor la última versión del repositorio (pasos en server/DESPLIEGUE.md).
#
#   bash server/desplegar.sh                 baja los cambios, prueba, compila y publica
#   SIN_PRUEBAS=1 bash server/desplegar.sh   lo mismo, sin las pruebas
#
# Si algo falla se detiene y la web publicada se queda como estaba.
# No usa sudo ni toca nada fuera de la carpeta del sitio.
set -euo pipefail

# Todo va dentro de una función: así «git pull» puede cambiar este archivo mientras se ejecuta.
publicar() {
  local app site web
  app="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)" # el repositorio
  site="$(dirname "$app")"                              # p. ej. /var/www/vizius.es
  web="$site/public"                                    # lo único que sirve nginx

  for programa in git node npm rsync; do
    command -v "$programa" > /dev/null || { echo "Falta instalar: $programa" >&2; return 1; }
  done

  cd "$app"
  git pull --ff-only
  npm ci --no-audit --no-fund
  if [ -z "${SIN_PRUEBAS:-}" ]; then
    # El servidor puede tener PHP-FPM sin el programa «php»: sus pruebas se saltan.
    command -v php > /dev/null || echo "AVISO: no hay PHP en este equipo; no se prueban sus scripts."
    PHP_BIN="$(command -v php || true)" npm test
  fi
  npm run build

  mkdir -p "$web"
  # Los archivos nuevos se colocan al final, para no dejar la web a medias.
  # Permisos fijos para que nginx pueda leerlos; la carpeta del sitio sigue cerrada a otros.
  rsync -a --delete --delay-updates --chmod=D755,F644 \
    --exclude=/api/booking.config.php --exclude=/api/download.config.php \
    dist/ "$web/"

  if [ ! -f "$site/booking.config.php" ]; then
    echo "AVISO: falta $site/booking.config.php; los formularios no enviarán."
  fi
  if [ ! -f "$site/descargas/catalogo.json" ]; then
    echo "AVISO: faltan las canciones en $site/descargas; las descargas no funcionarán."
  fi
  echo "Publicado: $(git log -1 --format='%h %s')"
}

publicar "$@"
