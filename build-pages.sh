#!/bin/sh
set -eu

cd "$(dirname "$0")"
mkdir -p dist/ayuda dist/en dist/pt

cp index.html privacidad.html eliminar-datos.html terminos.html piloto-chat.html home.css \
  site.css styles.css premium.css readability.css coselun.css contact-chat.css \
  app.js home-theme.js contact-chat.js favicon.svg dist/
cp ayuda/index.html ayuda/ayuda.css ayuda/ayuda.js dist/ayuda/
cp -R ayuda/capturas dist/ayuda/
cp en/index.html dist/en/
cp pt/index.html dist/pt/
cp -R assets fonts dist/
