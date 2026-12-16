# AGENTS.md — front/

## Stack

- Vite 5 + JavaScript vanilla (sin framework)
- globe.gl para el globo 3D
- datasets/geo-countries para los datos GeoJSON de países
- hls.js (carga dinámica) para las transmisiones TV en vivo
- CSS plano en varios archivos importados desde `main.js` (`src/styles/`): tokens, layout, componentes, reproductor y modales
- Nunito (variable, OFL) autoalojada en `public/fonts/` como subconjunto latino woff2
- eslint como devDependency, solo para `no-undef` y `no-unused-vars`

## Puesta en marcha

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Instalar globe.gl y otras dependencias:
   ```bash
   npm install globe.gl @turf/turf
   ```
3. Levantar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
4. La aplicación estará disponible en http://localhost:5173
5. Asegurarse de que la API esté corriendo en http://127.0.0.1:8000
   - Desde api/: `php artisan serve`
   - La variable VITE_API_URL en front/.env apunta a http://127.0.0.1:8000/api por defecto
6. Comprobar el código antes de commitear:
   ```bash
   node --check main.js
   npx eslint main.js src
   npm run build
   ```

## Estructura de archivos

```
front/
├── index.html          # Página principal con canvas del globo
├── main.js             # Punto de entrada: imports (CSS y módulos) e init()
├── eslint.config.js    # Config mínima del refactor (no-undef y no-unused-vars)
├── src/
│   ├── estado.js       # Estado compartido mediante leerEstado/escribirEstado
│   ├── registro.js     # Detenedores, oyentes de sesión y fábrica del corazón
│   ├── utils.js        # API_BASE, volumen y logos
│   ├── paises.js       # Códigos ISO-2 y nombres de países
│   ├── iconos.js       # Iconos SVG con createElementNS + currentColor
│   ├── tema.js         # Tema claro/oscuro (data-theme, localStorage, prefers-color-scheme)
│   ├── api.js          # peticionApi, mostrarAviso y hook del 401
│   ├── radio.js        # Carga de emisoras con AbortController
│   ├── tv.js           # Carga de canales con AbortController
│   ├── panel.js        # Panel lateral de radio y TV (cabecera, estados y tarjetas)
│   ├── panel-ui.js     # Cabecera y estados del panel (módulo neutral)
│   ├── hoja.js         # Hoja inferior (móvil): plegar/expandir y controles del panel
│   ├── favoritos.js    # Corazones, lista y peticiones de favoritos
│   ├── auth.js         # Token, cierre de sesión y /auth/me
│   ├── modal-auth.js   # Modal de login y registro
│   ├── cuenta.js       # Botón y menú de cuenta
│   ├── admin.js        # Botón Bloquear y modal .modal-bloqueo-* de tarjeta
│   ├── admin-bloqueo-form.js # Formulario del panel "Bloqueos" (.panel-bloqueo-*)
│   ├── admin-bloqueos.js # Panel "Bloqueos": lista, estados y desbloqueo
│   ├── bloqueo-sync.js # Sincronización compartida al bloquear y anuncio aria-live
│   ├── globo.js        # Globo, clic de país, cámara y controles
│   ├── toolbar.js      # Pestañas Radio/TV
│   ├── reproductor-radio.js
│   ├── reproductor-tv.js
│   ├── boton-reproducir.js # Botón circular de tarjeta y C2 (panel y favoritos)
│   ├── reproductor-ui.js # X, minimizar, Escape y corazón del dock compartidos
│   └── styles/         # CSS importado desde main.js (sustituye a main.css)
│       ├── tokens.css        # variables, escala, tema, foco, [hidden]
│       ├── layout.css        # cuadrícula de body, barra superior, hoja
│       ├── componentes.css   # panel, tarjetas, acciones, estados, esqueletos
│       ├── reproductor.css   # dock de radio/TV y estado minimizado
│       └── modales.css       # modales, menú de cuenta y avisos (toasts)
├── tools/              # Scripts de verificación (sin dependencias)
│   ├── comprobar-layout.js    # solapes, scroll, <44px, tamaño #globe (consola)
│   └── comprobar-contraste.mjs # tabla de contraste WCAG (node)
├── .env                # Variables de entorno (VITE_API_URL) - NUNCA versionar
├── .env.example        # Ejemplo de variables de entorno - SÍ versionar
├── .gitignore          # Ignora .env y node_modules front
└── node_modules/       # Dependencias (ignorado por git)
```

Los módulos de `src/` no tienen efectos secundarios al importarse: no crean
DOM, no registran eventos ni leen `localStorage`. Todo eso ocurre en funciones
que llama `init()`, en el mismo orden que el `main.js` original.

Para romper ciclos se usa `src/registro.js`: radio y TV se detienen entre sí con
`registrarDetenedor`/`detenerRegistrado`, auth avisa de los cambios de sesión
con `alCambiarSesion`/`notificarCambioSesion` y `favoritos.js` publica la fábrica
del corazón del reproductor con `registrarCorazonFavorito`/`crearCorazonFavorito`
(así ningún reproductor importa favoritos). El modal se inyecta en favoritos
con `configurarAperturaAuth`.

La administración se divide en `admin.js` (botón "Bloquear" y modal de tarjeta
con prefijo `.modal-bloqueo-*`), `admin-bloqueo-form.js` (formulario del panel
con prefijo `.panel-bloqueo-*`) y `admin-bloqueos.js` (panel "Bloqueos":
cabecera, estados, lista y desbloqueo) para no superar ~500 líneas por archivo.
El sentido de dependencia es `admin.js` → `admin-bloqueos.js`; el segundo no
importa al primero. La sincronización al bloquear vive en `bloqueo-sync.js`:
`sincronizarBloqueo(item, tarjeta)` detiene el reproductor activo solo si
coinciden tipo e id (los reproductores exportan
`itemRadioSonando()`/`itemTvSonando()`), quita la tarjeta visible
`[data-tipo][data-item-id]` y limpia el `Map` de favoritos; `anunciarBloqueo`
escribe en `#bloqueos-anuncio` (`aria-live="polite"`). Las tarjetas de panel y
favoritos llevan `data-tipo`/`data-item-id`; el panel "Bloqueos" no usa IDs ni
clases `modal-bloqueo-*` y el modal no usa `panel-bloqueo-*`, para que puedan
convivir abiertos sin IDs duplicados. La visibilidad de la administración se
controla con la clase `es-admin` en `<body>`: los botones "Bloquear" se crean
siempre y el CSS los muestra u oculta, así las listas ya pintadas se actualizan
al cambiar de sesión sin re-renderizar. El panel "Bloqueos" solo se monta y pide
datos con rol `admin`; su formulario usa radios nativos TV|Radio recortados a
1 px con `label`/`span` de 44 px de zona táctil y estilizado `:checked +` /
`:focus-visible +` (TV por defecto). Al recargar la lista,
`actualizarListaVisible` repinta solo `.bloqueos-lista` para no perder el
formulario; las respuestas tardías de una vista abandonada se ignoran.

## Funcionalidades

- **Globo 3D**: Países como Features clicables usando globe.gl + GeoJSON de datasets/geo-countries
- **Códigos ISO-2**: Lógica en main.js usa `ISO_A2` → `WB_A2` → excepciones `{ "Norway": "NO" }`; territorios sin código quedan vacíos
- **Panel lateral**: Al hacer clic en un país muestra su nombre, chip ISO-2 y la lista de radio o TV según la pestaña activa, con estados de carga, vacío y error; "Mis favoritos" y "Bloqueos" reutilizan el mismo panel.
- **Bloqueos (solo admin)**: desde el menú de cuenta se abre el panel "Bloqueos" con formulario de creación (Identificador monoespaciado, Tipo TV|Radio con TV por defecto, Motivo obligatorio), validación local y errores 422 por campo, 403 debajo del formulario sin cerrar sesión y aviso global ante fallo de red. La lista muestra chip de tipo, identificador, fecha corta `Intl`, motivo y botón "Desbloquear" de 44 px con `window.confirm`; 200/204 y 404 quitan la fila, reubican el foco y anuncian "Contenido desbloqueado". Estados de carga (esqueleto), vacío ("No hay contenido bloqueado") y error con URL. El modal de tarjeta (`.modal-bloqueo-*`) y el formulario del panel comparten `bloqueo-sync.js` para detener el reproductor, quitar la tarjeta y limpiar favoritos si el bloqueo coincide por tipo e id.
- **Barra de pestañas**: "Radio" y "TV" cambian la lista del panel y el reproductor activo.
- **API**: Consume endpoints `/api/countries/{code}/radio` y `/api/countries/{code}/tv` desde la API Laravel

## Diseño responsivo

- **Sistema de diseño**: tokens CSS en `:root` (`src/styles/tokens.css`): radios 12/16/24/píldora, espaciado 4–32, tipografía 12–28, paletas oscura y clara, acento dorado solo como relleno con texto oscuro. Tema mediante `html[data-theme]` y `color-scheme`; sin elección sigue `prefers-color-scheme`, con elección se guarda en `localStorage` (try/catch). Script mínimo en el `<head>` fija el tema antes de pintar. El globo y el cielo no cambian con el tema. Contraste verificado con `node tools/comprobar-contraste.mjs`.
- **Layout en CSS Grid (flujo normal)**: `body` es la cuadrícula (`layout.css`). Móvil `<768px`, una columna con filas `minmax(30dvh, 1fr) minmax(0, auto) auto`: globo / hoja (auto, `max-height: 45dvh`, scroll interno) / reproductor (auto). Escritorio `>=768px`: columnas globo + panel (`--ancho-panel`, 380px); el reproductor es un dock sobre el globo, abajo y dentro de su celda. Paisaje corto (`orientation: landscape` + `max-height: 500px`) pasa el panel a columna lateral (`--ancho-panel`, 320px; en anchos `>=768px` gana el valor de escritorio porque su media va después). `#sidebar` y la columna del panel usan la misma variable, sin repetir píxeles. La **barra superior se superpone al globo dentro de su misma celda de la cuadrícula** (`grid-area: globo`, `align-self: start`), no con `position: fixed`: así su ancho termina donde empieza el panel. Lleva `position: relative` (ancla el menú de cuenta móvil) y `pointer-events: none` para no bloquear el arrastre del planeta; cada botón lleva su propia superficie >=90% + borde y reactiva `pointer-events: auto`. Va en **una fila** en móvil (`display: flex` + `flex-wrap` + `justify-content: space-between`): tres botones a la izquierda y la píldora Radio/TV a la derecha; si no caben, la píldora baja a una segunda fila y queda **centrada** (`nav.segmentado { margin-inline: auto }`). En escritorio (≥768 px) es una cuadrícula de tres columnas (`minmax(max-content, 1fr) auto minmax(0, 1fr)`): la píldora se centra cuando sobra sitio y queda pegada tras los botones cuando la primera columna topa con `max-content`. Los controles flotantes son **circulares de 44×44 con icono de 20**; la cuenta es **solo icono en todos los anchos** (`aria-label` "Cuenta" / "Cuenta de <nombre>") y el nombre con sesión vive en el encabezado del menú. El botón de tema muestra el icono del **modo actual** (luna en oscuro, sol en claro) y su `aria-label` describe la acción. Márgenes: 16 px en móvil, 24 en escritorio y 12 por debajo de 360, con `env(safe-area-inset-*)`. Las pestañas miden 44 px de alto y el interruptor exterior 48 px (`padding: 1px 3px`). Además de la barra, solo modales/fondo, el menú de cuenta (anclado a su botón en escritorio y a la barra en móvil) y los avisos usan `fixed`/`absolute`. `100dvh` + `env(safe-area-inset-*)`; `min-width: 0`/`min-height: 0` en los hijos; un solo scroll (panel/hoja, no el body), invariante que mantiene quieta la barra al no ser `fixed`.
- **Hoja inferior**: por debajo de 768px, `aside#sidebar` es una bottom sheet **siempre visible** (C6): no existe estado oculto ni `:has()`; plegada muestra asa y cabecera (título, chip y X) y expandida limita su alto a `45dvh` con scroll interno en `#country-info`. Se expande sola al elegir un país y se pliega sin destruir el contenido. La X deselecciona el país y vuelve al estado vacío sin detener el reproductor; en "Mis favoritos"/"Bloqueos" vuelve a la lista del país si hay uno elegido. En escritorio es columna derecha fija.
- **Tarjetas (§5.4)**: `[ficha 48][texto 1fr][acciones]` con padding y gap de 12, radio 16 y contorno `borde-decorativo`. Nombre 16/22 en una línea con elipsis; chips de categoría/etiquetas (máximo 2 en radio) y aviso "Enlace no seguro" que envuelven antes que desbordar. El botón de reproducir es circular de 44 y **C2**: en la tarjeta que suena alterna pausa/reanudar (▶/pausa y `aria-label` "Pausar"/"Reanudar") y en las demás reproduce esa y detiene la anterior; el borde acento se mantiene en pausa. **C1 sacó el corazón de las tarjetas de país**: ahora vive en el reproductor expandido; en "Mis favoritos" la tarjeta conserva el corazón como único modo de quitar (el bloque 4 lo convierte en "Quitar"). "Bloquear" es texto (color de error, zona táctil 44) y va en la misma fila de acciones, entre el texto y reproducir.
- **Prioridad de pantalla (teléfono)**: por JS en `hoja.js`, al expandir la hoja la TV se minimiza vía `aplicarMinimizado`. Sin maquinaria de medidas (se eliminaron `--altura-barra`, `--altura-reproductor` y su `ResizeObserver`).
- **Pantalla completa**: `requestFullscreen`/`webkitRequestFullscreen` del contenedor; en iPhone `video.webkitEnterFullscreen()`. Tras entrar se pide una sola vez `screen.orientation.lock('landscape')` (salvo vídeo vertical); se libera con `fullscreenchange` (atrás de Android/Escape) y al cerrar. En pantalla completa el vídeo ocupa el viewport (`object-fit: contain`), info/controles/X se superponen y se auto-ocultan a los ~3 s reproduciendo (un toque los alterna; en pausa o con foco de teclado permanecen). Si no hay ninguna vía, se oculta el botón.
- **Movimiento reducido**: `@media (prefers-reduced-motion: reduce)` desactiva animaciones y transiciones (en `tokens.css`).
- **Reproductor (§5.5)**: tarjeta oscura en ambos temas, un solo reproductor visible y el estado minimizado compartido por radio y TV (la X reinicia la preferencia). En **escritorio** es un dock dentro de la celda del globo, abajo, con margen 16 y radio 24; el vídeo es 16:9 de ancho `clamp(240px,26vw,384px)` y a partir de 1024 px la barra se disuelve en la rejilla `[media | info + acciones / controles]`. En **móvil** es una fila propia bajo la hoja: vídeo 16:9 de ancho completo menos 32 con `max-height: 28dvh` (22dvh hasta 640 px de alto); radio usa una ficha de logo de 72 y no tiene pantalla completa. **Expandido** lleva corazón (C1), pausa/reanudar, volumen y, en TV, pantalla completa; la X y minimizar viven en `.reproductor-acciones`. A ≥1024 px `[♥][⏸]` quedan agrupados a la izquierda y `[🔊]` al extremo derecho. El corazón guarda el item que suena, se recrea al cambiar de contenido, usa `aria-pressed` y la etiqueta genérica "Añadir a favoritos"/"Quitar de favoritos", y se sincroniza con el `Map` de favoritos en ambos sentidos. **Minimizado** es una franja de 64 px con ficha 36, nombre con elipsis, pausa con acento, expandir y X, **sin corazón**; el `<video>` no se destruye y sigue vivo como miniatura de 96×54 (a 320 px se oculta). La X siempre mide 44. Escape cierra el reproductor expandido solo si el foco está dentro y no hay modal ni pantalla completa.

## Manejo de códigos ISO-2

El dataset `ne_110m_admin_0_countries.geojson` (Natural Earth 110m) usa los campos:
- `ISO_A2`: código ISO-2 de 2 letras (o "-99" si no disponible)
- `WB_A2`: código World Bank de 2 letras (alternativa cuando ISO_A2 es "-99")

**Lógica en `src/paises.js`** (función `getIso2`):
1. Si `ISO_A2` tiene 2 letras y no es "-99", úsalo
2. Si no, si `WB_A2` tiene 2 letras y no es "-99", úsalo
3. Si no, busca en excepciones manuales: `{ "Norway": "NO" }`
4. Si no hay nada, devuelve vacío (territorio sin código)

Países verificados:
- **Mexico**: ISO-2 = MX (directo)
- **France**: ISO-2 = -99 en ISO_A2, WB_A2 = "FR" → usa "FR" (via WB_A2)
- **Norway**: ISO-2 = -99 en ISO_A2, WB_A2 = "-99" → excepción manual → "NO"
- **Spain**: ISO-2 = ES (directo)
- **Colombia**: ISO-2 = CO (directo)
- **Kosovo**: ISO-2 = XK (directo)
- **Taiwan**: ISO-2 = TW (directo)
- **Northern Cyprus**: ISO-2 = -99 en ambos campos → vacío
- **Somaliland**: ISO-2 = -99 en ambos campos → vacío

## Reglas

- El front **nunca** llama directamente a fuentes externas; todo pasa por la api/
- Las variables de entorno van en `.env`, nunca escritas en el código fuente
- `front/.env` y `front/node_modules` están en `.gitignore` (archivo raíz)
- Documentar en `PROGRESS.md` cualquier decisión abierta
