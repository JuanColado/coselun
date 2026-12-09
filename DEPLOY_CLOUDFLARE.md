# Publicar la web comercial en Cloudflare Pages

Este repositorio contiene solo la presentación estática de COSELUN. El panel, la API, PostgreSQL y las conexiones de mensajería no se publican desde Pages.

## Crear el proyecto

1. En Cloudflare, abrir **Workers & Pages → Create application → Pages → Import an existing Git repository** y conectar `JuanColado/coselun` en GitHub.
2. Elegir la rama de producción `main` y **Framework preset: None**.
3. Configurar **Build command:** `sh ./build-pages.sh` y **Build output directory:** `dist`. Dejar el directorio raíz del proyecto en el valor predeterminado.
4. Abrir la URL temporal `*.pages.dev` y comprobar inicio, privacidad, eliminación de datos, imágenes, estilos, menú, modo oscuro y enlaces de contacto.
5. Una vez aprobada la URL temporal, desvincular `coselun.com.ar` del Site comercial anterior y quitar en Cloudflare los dos registros A del dominio raíz que apuntan a Sites. Es el corte de alojamiento: puede haber una interrupción breve, por lo que debe hacerse después de validar Pages. Conservar los valores anteriores para poder revertir. No alterar registros de correo.
6. En el proyecto Pages, abrir **Custom domains → Set up a custom domain** y agregar `coselun.com.ar`. Como Cloudflare ya administra sus nameservers, Pages creará el CNAME correspondiente tras confirmar el DNS. No agregar un CNAME manual sin asociar antes el dominio en Pages.
7. Confirmar que `https://coselun.com.ar/`, `/privacidad.html` y `/eliminar-datos.html` abren sin cuenta de ChatGPT y con HTTPS. La hoja de ruta privada es un Site distinto y permanece privada.

`build-pages.sh` copia explícitamente los archivos públicos a `dist/`. La salida se ignora en Git. No agregar archivos privados, claves ni datos de clientes a este repositorio.
