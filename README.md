# Explorador Planet
 
Web para descubrir el mundo con un globo 3D: giras el planeta, tocas un país y escuchas sus emisoras de radio o ves sus canales de TV en vivo.
 
**Estado:** prototipo funcional (etiqueta `v0.2-diseno`). Todavía no está publicado en internet.
 
## Qué hace
 
- **Globo 3D clicable** con la Tierra, relieve, atmósfera y cielo estrellado. Al tocar un país se resalta y el panel muestra su nombre en español.
- **Radio y TV por país.** Un interruptor Radio | TV cambia el contenido del panel. Cada tarjeta muestra logo, nombre y categoría o etiquetas.
- **Reproductores.** Radio con volumen, silenciar, pausa, minimizar y cerrar. TV con hls.js, los mismos controles y pantalla completa (en Android intenta bloquear la orientación en horizontal). Solo suena una cosa a la vez.
- **Cuentas y favoritos.** Registro, inicio de sesión y favoritos de TV y de radio. El corazón se pulsa desde el reproductor, y "Mis favoritos" los separa en dos secciones.
- **Administración.** Una cuenta con rol `admin` puede bloquear un canal o una emisora (desde su tarjeta o por identificador), ver la lista de bloqueos y desbloquear. Los bloqueos se aplican al instante, porque se filtran después de la caché.
- **Verificación automática de canales caídos.** Un comando programado prueba los enlaces de TV y oculta los que fallan tres veces seguidas.
- **Modo claro y oscuro**, y diseño adaptado a móvil (un solo punto de quiebre en 768 px).
 
## Cómo funciona
 
```
fuentes externas  ->  API (Laravel)  ->  frontend (Vite + globe.gl)
(iptv-org, Radio Browser)
```
 
La API consulta las fuentes, normaliza los datos y los guarda en caché durante 6 horas. El frontend nunca habla con las fuentes directamente. El video y el audio no pasan por la API: ella solo entrega el enlace y el navegador lo reproduce.
 
## Tecnologías
 
| Parte | Qué se usa |
|---|---|
| API | PHP, Laravel 13, Laravel Sanctum (tokens Bearer), MySQL |
| Frontend | Vite, JavaScript con módulos ES (sin framework), globe.gl, hls.js |
| Herramientas | ESLint; pruebas de la API con `php artisan test` |
| Tipografía | Nunito, autoalojada |
 
Las versiones exactas están en `api/composer.json` y `front/package.json`. El frontend no tiene pruebas automáticas: se verificó con comprobadores propios (`front/tools/`) y a mano.
 
## Fuentes de datos y créditos
 
| Recurso | Uso | Licencia |
|---|---|---|
| [Radio Browser](https://www.radio-browser.info/) | Emisoras de radio | API pública y gratuita. Condiciones de uso comercial: **pendiente de verificar** |
| [iptv-org](https://github.com/iptv-org/api) | Canales de TV y sus enlaces | Según su README, la lista está bajo CC0. Los streams son de terceros |
| Natural Earth (110m) | Fronteras de los países | Dominio público según su sitio web: **pendiente de verificar** |
| [three-globe](https://github.com/vasturiano/three-globe) | Texturas del globo | La librería es MIT. La licencia de cada textura: **pendiente de verificar** |
| Nunito | Tipografía | SIL OFL 1.1 (`front/public/fonts/OFL.txt`) |
| Google Stitch | Maquetas de diseño de `docs/diseno/` | Herramienta usada para generarlas |
 
## Aviso legal
 
Este proyecto **no aloja ni retransmite contenido**: solo enlaza streams públicos de terceros indexados por iptv-org. Los derechos pertenecen a sus titulares, y este proyecto no afirma que esos canales sean legales o estén autorizados. El administrador puede retirar cualquier contenido, y debe haber un contacto para solicitudes de retirada antes de publicar.
 
## Puesta en marcha
 
Requisitos: PHP 8.3 o superior, Composer, MySQL y Node.js. Los comandos están escritos para PowerShell en Windows. El detalle de la API (creación de las bases de datos, endpoints y pruebas) está en [`api/README.md`](api/README.md).
 
**API** (una terminal):
 
```
cd api
composer install
Copy-Item .env.example .env
php artisan key:generate
```
 
Configura la base de datos en `api/.env` y créala (ver `api/README.md`). Después:
 
```
php artisan migrate
php artisan admin:create
php artisan serve
```
 
Para `admin:create` define `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` en `api/.env`, ejecútalo y **borra `ADMIN_PASSWORD`** del archivo.
 
**Frontend** (otra terminal):
 
```
cd front
Copy-Item .env.example .env
npm install
npm run dev
```
 
`VITE_API_URL` en `front/.env` debe apuntar a la API (por defecto `http://127.0.0.1:8000/api`).
 
**Comprobaciones:**
 
```
cd api
php artisan test
cd ../front
npm run build
```
 
## Estructura
 
```
api/            API en Laravel (rutas, controladores, servicios, pruebas)
front/          Frontend
  src/          Módulos de JavaScript (globo, panel, reproductores, cuentas...)
  src/styles/   CSS con tokens de diseño
  tools/        Comprobadores de contraste y de solapes
docs/diseno/    Maquetas de Stitch, design.md y DISENO.md (especificación)
PROGRESS.md     Registro del trabajo hecho y pendiente
```
 
## Diseño de referencia
 
Las imágenes de `docs/diseno/` son **maquetas generadas con Stitch**, no capturas de la aplicación. La especificación que se siguió para construir la interfaz es [`docs/diseno/DISENO.md`](docs/diseno/DISENO.md).
 
| Pantalla | Escritorio | Móvil |
|---|---|---|
| Inicio | [ver](docs/diseno/01-inicio-escritorio.png) | [ver](docs/diseno/01-inicio-movil.png) |
| País elegido | [ver](docs/diseno/02-pais-escritorio.png) | [ver](docs/diseno/02-pais-movil.png) |
| TV reproduciendo | [ver](docs/diseno/03-tv-escritorio.png) | [ver](docs/diseno/03-tv-movil.png) |
| Mis favoritos | [ver](docs/diseno/07-favoritos-escritorio.png) | [ver](docs/diseno/07-favoritos-movil.png) |
 
**Capturas de la aplicación real:** pendiente.
 
## Estado y límites conocidos
 
- **Algunos canales no se reproducen en el navegador** aunque su enlace funcione, porque el servidor del canal no permite ser reproducido desde otra página (CORS).
- **Los enlaces `http://` no se reproducen** si el frontend se sirve por HTTPS.
- **La verificación de canales depende del país del servidor** que ejecuta el comando: un canal con restricción geográfica puede parecer caído y ocultarse.
- **Las emisoras con enlace HLS (`.m3u8`)** no suenan en el elemento de audio de Chrome ni de Firefox.
- **El volumen no se puede cambiar desde la página en iPhone**; en pantallas táctiles solo hay botón de silenciar.
- **No probado** en Safari, iOS ni Firefox, ni en un teléfono real con muesca, ni con un lector de pantalla. El modo claro se validó con cálculos de contraste, sin una referencia visual.
- La primera consulta de TV de cada país tarda unos segundos (descarga y filtra los datos de iptv-org).
 
## Antes de publicar
 
- `APP_DEBUG=false` y errores que no revelen rutas ni trazas.
- CORS limitado al dominio del frontend.
- Recuperación de contraseña (necesita correo) y política de privacidad.
- Decidir si se monetiza algo y qué hacer con TV; consultar a un abogado antes de cobrar.
- Limpiar CSS sin uso y revisar el modo claro contra capturas reales.
 
## Licencia
 
Pendiente de definir.
 
