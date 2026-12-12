#!/usr/bin/env bash
# Exporta la web y mueve los archivos que Expo deja en "assets/node_modules".
# Cloudflare Pages no publica carpetas llamadas node_modules (las fuentes daban 404).
set -euo pipefail
npx expo export -p web
if [ -d dist/assets/node_modules ]; then
  mv dist/assets/node_modules dist/assets/vendor
  grep -rlF '/assets/node_modules/' dist --include='*.js' --include='*.html' --include='*.css' --include='*.json' \
    | xargs -r sed -i 's#/assets/node_modules/#/assets/vendor/#g'
fi
