#!/bin/sh
set -eu

cd "$(dirname "$0")"
mkdir -p dist

cp index.html privacidad.html eliminar-datos.html terminos.html piloto-chat.html home.css \
  site.css styles.css premium.css readability.css coselun.css contact-chat.css \
  app.js contact-chat.js favicon.svg dist/
cp -R assets fonts dist/
