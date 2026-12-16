# PROGRESS.md

Estado del proyecto **Explorador Planet**. Actualizar al terminar cada tarea.

Ãšltima actualizaciÃ³n: 2026-12-12

## Hecho

- **RediseÃ±o Stitch â€” bloque 3: reproductor y corazÃ³n (2026-12-12)** (rama `rediseno-stitch`, sin tocar `api/`, sin push). Tres commits locales; el de documentaciÃ³n es este:
  - **Layout del reproductor** (`2852dbc reproductor: dock, fila movil y minimizado de la seccion 5.5`): reproductor de TV y radio segÃºn Â§5.5, sin cambiar la lÃ³gica de pantalla completa, volumen, Escape ni el `<video>` vivo.
    - **Escritorio**: el dock vive en la celda del globo (`grid-area: globo`), abajo, margen 16 y radio 24; el vÃ­deo es 16:9 con ancho `clamp(240px,26vw,384px)` y la distribuciÃ³n `[media | info + acciones / controles]` a partir de 1024 px. Entre 768 y 1023 y en apaisado corto se mantiene la composiciÃ³n vertical. **MÃ³vil**: fila propia bajo la hoja, vÃ­deo 16:9 de ancho completo menos 32 con `max-height: 28dvh` (22dvh con `max-height: 640px`, inclusive 360Ã—640); radio usa la ficha de logo de 72 y no tiene pantalla completa.
    - Se eliminaron "Detener" del DOM y `.tv-marco`; la X vive en `.reproductor-acciones` y en pantalla completa el CSS la devuelve a la esquina. Se aÃ±adiÃ³ `.tv-placeholder` "En vivo", visible solo con `data-estado="conectando"`.
    - **Minimizado**: franja de 64 px con ficha 36, nombre con elipsis, pausa con acento, expandir y X; en TV el `<video>` sigue vivo como miniatura 96Ã—54 (a 320 px se oculta) y **sin corazÃ³n**.
    - **Medidas** (CDP, dpr 1; globo / player / media): 320Ã—568 TV 170,39 / 257,95 / 288Ã—124,95 (globo = 30dvh exacto) y la hoja deja asa + cabecera + 54,66 de la primera tarjeta, el mÃ­nimo aceptado; 360Ã—640 TV 192 / 273,8 / 328Ã—140,8; 390Ã—844 TV 253,19 / 334,38 / 358Ã—201,38; 768Ã—1024 dock 356 / 331,13 / 322Ã—181,13; 1280Ã—720 dock 868 / 221,19 / 332,8Ã—187,19; 844Ã—390 dock 492 / 219,8 / 458Ã—85,8. Minimizados a 64 px; ficha de radio 72 y 36 en minimizado. La hoja y el globo nunca bajan de 30dvh.
  - **C1 â€” corazÃ³n en el reproductor** (`5afb663 reproductor: corazon de favoritos y sincronizacion (C1)`):
    - El corazÃ³n sale de las tarjetas de paÃ­s y pasa al reproductor **expandido** de radio y TV; el minimizado no lo lleva. En "Mis favoritos" las tarjetas **conservan** el corazÃ³n como Ãºnico modo de quitar un favorito (el bloque 4 lo convierte en "Quitar"). "Bloquear" vuelve a la fila del nombre, entre el texto y reproducir, dentro de `.emisora-acciones`.
    - El reproductor guarda el item que suena (`type`, `itemId`, `name`, `country`, `streamUrl`, `logo`); `boton-reproducir.js` propaga el item completo. El corazÃ³n se recrea al cambiar de contenido y se inserta como primer control. Etiqueta genÃ©rica y exacta "AÃ±adir a favoritos"/"Quitar de favoritos" con `aria-pressed`; contorno si no es favorito y relleno `acento-icono` sobre la superficie oscura del dock (no el relleno dorado de la tarjeta).
    - **Ciclo roto con `registro.js`**: `favoritos.js` registra la fÃ¡brica con `registrarCorazonFavorito` y los reproductores piden `crearCorazonFavorito`, evitando reproductor â†’ favoritos â†’ botÃ³n â†’ reproductor. La fÃ¡brica usa un `WeakMap` `{ item, generico }` para refrescar listas y dock sin re-renderizar.
    - **SincronizaciÃ³n**: el refresco global tras cada peticiÃ³n actualiza todos los corazones desde el `Map`, asÃ­ quitar desde "Mis favoritos" apaga el del reproductor y reproducir un favorito lo muestra relleno. Un 422 con `errors.itemId` (duplicado) se trata como "ya es favorito" y refresca con `cargarFavoritos()` sin aviso; el lÃ­mite de 200 (`errors.favorite`) y los fallos de red usan el aviso global existente. El botÃ³n se deshabilita mientras envÃ­a y las respuestas tardÃ­as no contaminan el item nuevo.
    - **CorrecciÃ³n durante la verificaciÃ³n**: en escritorio `space-between` centraba la pausa con tres controles; se cambiÃ³ a `[â™¥][â¸]` agrupados a la izquierda y volumen al extremo derecho (`margin-inline-start: auto`), como el diagrama de Â§5.5.
    - **CorrecciÃ³n del minimizado (2026-12-13)**: la rejilla del expandido a â‰¥1024 px fija `align-self` por celda (`info`/`acciones` arriba, `controles` abajo) porque ocupa dos filas; esas reglas seguÃ­an vigentes en la franja minimizada, donde las cinco piezas comparten una sola fila de 54 px. Resultado: el nombre quedaba 16 px por encima del centro y la pausa 10 px por debajo de expandir/X. En `.reproductor.minimizado` se devuelve `align-items: center` y se anula el `align-self` de media, info, controles y acciones. El expandido no cambia (misma geometrÃ­a antes y despuÃ©s en los seis tamaÃ±os). Medido en radio y TV a 320, 390 y 1280: los tres botones comparten lÃ­nea central (Î” 0 px) y el nombre coincide con ella (Î” â‰¤ 0,5 px respecto al centro de la franja).
  - **VerificaciÃ³n de C1**: `npx eslint main.js src` (0), `node --check` de los ocho mÃ³dulos tocados (0), `npm run build` (0; 152 mÃ³dulos) y `node tools/comprobar-contraste.mjs` ("Todos los pares pasan"). El comprobador de solapes a los seis tamaÃ±os no aÃ±ade avisos nuevos: persisten los solapes intencionados de barra/dock con el globo, el falso positivo `div.volumen-control scroll-horizontal (53 > 44)` y el de `.reproductor-controles` por el popover absoluto oculto. **0 zonas tÃ¡ctiles <44 px** y 0 desbordes reales; el globo se mantiene â‰¥30dvh. Capturas nuevas comparadas con `docs/diseno/03-tv-*` y `04-minimizado-*` (320, 360, 390, 768, 1280 y 844Ã—390).
  - **ArnÃ©s CDP de C1** (fetch simulado, fuera del repo): **8/8 escenarios OK**: sin sesiÃ³n abre el modal y no envÃ­a nada; con sesiÃ³n aÃ±ade y quita con POST/DELETE correctos; duplicado 422 deja el corazÃ³n relleno y refresca el mapa; lÃ­mite de 200 muestra el aviso y no marca; fallo de red avisa y no marca; quitar desde "Mis favoritos" apaga el corazÃ³n del dock; reproducir desde "Mis favoritos" lo muestra relleno; un cambio rÃ¡pido de item ignora la respuesta tardÃ­a del anterior y el nuevo guarda su propio `itemId`. La primera pasada fallÃ³ solo porque el arnÃ©s usaba streams `blob:` que la validaciÃ³n real rechaza; se corrigiÃ³ el arnÃ©s a `https://` (no era un fallo del producto).
  - **No comprobado**: API real y login real (fetch y sesiÃ³n simulados), pantalla completa real, gestos de volumen, Safari/iOS/Firefox, telÃ©fono real, notch/safe-area reales, lector de pantalla y tema claro contra capturas. El orden `[â™¥][â¸]` + volumen se midiÃ³ por rectÃ¡ngulos y captura, no con lector de pantalla. `iconoDetener` sigue exportado en `iconos.js` aunque ya no se usa.
- **Bloque 4 -- "Mis favoritos" (2026-12-14)** (rama ediseno-stitch, sin tocar pi/, sin push). Cuatro commits locales; el de documentación es este. Estado actual tras los commits (a) y (b):
  - **(a) estructura**: dos secciones TV/radio con encabezados, contadores, estados vacíos, chip país y botón Quitar (44 px, orde-control). Sección vacía ambas: mensaje único "Aún no tienes favoritos". Medidas: TV 320→globo 170.39/hoja 139.66/info 54.66 (1 tarjeta); 360→globo 192/hoja 174.2/info 89.2 (1 completa, 2 visibles); 390→globo 253.19/hoja 256.44/info 171.44 (2 completas, 3 visibles). Radio 390→4 tarjetas, TV 390→2 tarjetas.
  - **(b) Quitar**: DELETE /favorites/{id}. Éxito: tarjeta desaparece, contador y mapa se actualizan (corazón del dock se vacía si suena; audio SIGUE sonando). Fallo red: tarjeta se queda + aviso global 404: quitar de lista + refrescar mapa. Doble clic rápido: botón deshabilitado previene segundo envío. Foco: al "Quitar" siguiente, al anterior o al encabezado si ya no quedan tarjetas. Región ria-live="polite" anuncia "Quitado de favoritos". 6 escenarios CDP planeados (éxito, fallo red, 404, doble clic, quitar item que suena, vaciar sección y ambas); medición de rectángulos antes/después de (a) pendiente de arnés CDP real.
  - **(c) docs**: corregido §5.7 de DISENO.md con decisión chip país y nota sobre diferencia captura 07. PROGRESS.md actualizado con medidas y estado bloque 4. ront/AGENTS.md con decisión tomada.
  - **No comprobado**: arnés CDP con sesión real (fetch y token), API real y login, pantalla completa real, Safari/iOS/Firefox, teléfono real con notch/safe-area, lector de pantalla. Medidas locales registradas en PROGRESS.md línea 14 (globo/hoja a 320/360/390) y línea 33 (globo con país). 6 tamaños de viewport (320×568, 360×640, 390×844, 768×1024, 1280×720, 844×390). 0 zonas táctiles <44 px en mediciones locales; solapes intencionados barra/dock con globo persisten.

- **Bloque 5 — "Bloqueos" (2026-12-14)** (rama `rediseno-stitch`, sin tocar `api/`, sin push). Primer commit local (a): formulario y lista del panel `panel-bloqueo-*` con Identificador (placeholder "Ej. 15TV.mx", monoespaciada, trim, obligatorio, máx. 255), Tipo (fieldset con legend "Tipo" y radios TV|Radio, TV por defecto), Motivo (máx. 255, obligatorio) y botón primario "Bloquear" ancho completo. Errores: 422 bajo campo con aria-describedby y borde en color error; 403 como "No tienes permisos de administrador" (sin cerrar sesión ni quitar el botón); 401 como ya hace el resto; fallo de red con aviso global. Mientras se envía, botón deshabilitado; se ignoran respuestas tardías. Éxito: lista actualizada con bloqueo arriba, formulario limpio, foco a Identificador y región aria-live="polite" anuncia "Contenido bloqueado". Si el item bloqueado coincide por tipo e id con el que suena: detén reproductor; quita tarjeta si está visible y limpia mapa de favoritos. Lista: cada fila con chip de tipo, identificador en monoespaciada, fecha `Intl.DateTimeFormat('es',{day:'2-digit',month:'2-digit',year:'numeric'})` (da "06/12/2026"), motivo (overflow-wrap:anywhere, texto-2) y botón "Desbloquear" (44 px, borde-control, aria-label "Desbloquear {id}") con window.confirm. Al desbloquear: DELETE, fila desaparece, foco a fila siguiente o formulario, anuncia "Contenido desbloqueado". 404 = "ya no existe". Estados: cargando (esqueletos), vacío ("No hay contenido bloqueado") y error con la URL intentada. Botón "Bloquear" en tarjetas: misma fila que nombre, entre texto y reproducir (§5.4). Si la columna nombre baja de ~96 px a 320/360 px, vuelve a segunda fila a la derecha. Sin Bloquear en tarjetas de "Mis favoritos". Lo nuevo lleva prefijo .panel-bloqueo-*; no reutilices .bloqueo-form ni las clases del modal de la tarjeta.
  - **Corrección del botón "Bloquear" (2026-12-15)**: el bugfix anterior (`f6415f6`) eliminó los `TypeError`, pero el botón seguía sin hacer nada. Se reprodujo con DOM real y Chrome headless (página `prueba-bloqueo.html` + conductor CDP temporal, ambos borrados): tras el clic, `modal.hidden` seguía en `true`, `#bloqueo-id` no estaba en el DOM (`isConnected: false`), había `0` radios de Tipo y el submit no llegaba a `fetch` (quedaba en el `return` de `enviarBloqueo`). Causa: el commit `9a859d3` sustituyó `modalBloqueoEls.fondo.hidden = false` por el `idInput.focus()` y dejó los campos creados pero nunca insertados en el `<form>`. Se corrigió en `admin.js`: `fondo.hidden = false` al abrir, Identificador + Tipo + Motivo insertados en orden, limpieza antes del prefill (antes se borraba el id recién puesto), validación de Identificador y Tipo, 422 por campo, fallo de red con `mostrarAviso` y anuncio "Contenido bloqueado" al terminar. `modales.css` pasa a `.panel-bloqueo-*` (incluido el fondo `.panel-bloqueo` y el input monoespaciado) y añade estado `:disabled` y borde `aria-invalid`. Segunda pasada del arnés: `modal.hidden: false`, `#bloqueo-id` conectado con valor `15TV.mx`, 2 radios con TV marcado, foco en `bloqueo-id` y `POST http://127.0.0.1:8000/api/admin/blocked` con `{type:"tv", itemId:"15TV.mx", reason:"prueba de motivo"}`; sin errores de consola. Verificación: `node --check`, `npx eslint src/admin.js`, `npm run build` (153 módulos) y contraste ("Todos los pares pasan").
  - **Pendiente del bloque**: el formulario dentro del panel "Bloqueos" (abierto desde el menú de cuenta) y la actualización de la lista al crear un bloqueo siguen sin implementarse; hoy el formulario completo vive en el modal de la tarjeta, que es el flujo que se probó. El panel solo lista y desbloquea.


- **No comprobado**: arnés CDP con sesión real (fetch y token), API real y login, pantalla completa real, Safari/iOS/Firefox, teléfono real con notch/safe-area, lector de pantalla. Medidas locales registradas en PROGRESS.md línea 14 (globo/hoja a 320/360/390) y línea 33 (globo con país). 6 tamaños de viewport (320×568, 360×640, 390×844, 768×1024, 1280×720, 844×390). 0 zonas táctiles <44 px en mediciones locales; solapes intencionados barra/dock con globo persisten.

- **RediseÃ±o Stitch â€” bloque 2: panel, hoja, estados y tarjetas (2026-12-11)** (rama `rediseno-stitch`, sin tocar `api/`, sin push). Dos commits de cÃ³digo (mÃ¡s el de documentaciÃ³n), verificados por separado:
  - **Panel y hoja** (`29b6d3c panel: layout, estados vacios y hoja siempre visible`, 14 archivos: `index.html`, `main.js`, `panel.js`, `hoja.js`, `globo.js`, `toolbar.js`, `favoritos.js`, `admin.js`, `admin-bloqueos.js`, `registro.js`, `iconos.js`, `panel-ui.js`, `layout.css`, `componentes.css`).
    - Nuevo `src/panel-ui.js` (mÃ³dulo neutral): `limpiarPanel`, `mostrarCabecera`, `ocultarCabecera`, `mostrarEstado` y `mostrarNota`; `panel.js` reconstruye cabecera, estados Â§5.3 y listas. `registro.js` expone `configurarVolverPanel`/`volverAlPanel` para que favoritos y bloqueos vuelvan al paÃ­s sin ciclo de imports.
    - **La hoja ya no se oculta** (C6): se eliminan `#sidebar.hidden`, `mostrarHoja`/`ocultarHoja` y la direcciÃ³n 1 por `:has()`. En mÃ³vil las filas son `minmax(30dvh,1fr) minmax(0,auto) auto` y la hoja limita su alto a `45dvh` con scroll interno en `#country-info`; `mostrarHoja` pasa a `expandirHoja`. Se conserva `minimizarTvSiExpandida` (direcciÃ³n 2 por JS). En escritorio sigue siendo columna lateral.
    - **Estados vacÃ­os** (Â§5.3): cÃ­rculo de 48 con `acento-icono` y "Elige un paÃ­s" + texto por pestaÃ±a; esqueletos al cargar; "sin resultados"; error de TV conserva la URL intentada; "sin cÃ³digo"; error de radio ("No se pudo cargar las emisoras, intenta de nuevo"). La cabecera se oculta en el estado vacÃ­o. "Toca un paÃ­s" aparece al cargar, se oculta con el primer paÃ­s y no usa `localStorage`.
    - **Cabecera y X**: chip del paÃ­s bajo el tÃ­tulo en escritorio (tÃ­tulo 28) y al lado en mÃ³vil (tÃ­tulo 22), usando `#country-code`. La X deselecciona el paÃ­s (limpia `selectedFeature`, `aplicarEstilos` y vuelve al estado vacÃ­o) sin detener el reproductor; en "Mis favoritos"/"Bloqueos" vuelve a la lista del paÃ­s si lo hay o al estado vacÃ­o. En mÃ³vil comparte la fila del asa (derecha) y en escritorio la del tÃ­tulo, con `#panel-cabecera { display: contents }` y cuadrÃ­cula del panel. Al elegir paÃ­s en mÃ³vil la hoja se expande sola; plegada = asa + cabecera.
    - **MediciÃ³n de la hoja con el paÃ­s cargado** (CDP): globo 312,41 px a 320Ã—568 (>170,4 = 30dvh), 352 a 360Ã—640 (>192) y 464,2 a 390Ã—844 (>253,2); hoja exactamente `45dvh`. Sin paÃ­s: globo 399/471/675 y hoja 169. TV expandido: 170,39/192/253,19 (30dvh 170,4/192/253,2; diferencia de subpÃ­xel).
  - **Tarjetas Â§5.4, C2 y "Bloquear"** (`537cbb1 panel: tarjetas de la seccion 5.4, chips y boton de reproducir (C2)`, 9 archivos: `panel.js`, `favoritos.js`, `radio.js`, `admin.js`, `iconos.js`, `reproductor-radio.js`, `reproductor-tv.js`, `boton-reproducir.js`, `componentes.css`).
    - Nuevo `src/boton-reproducir.js` (neutral) centraliza el botÃ³n circular de 44 y **C2**: si la URL es la que suena alterna pausa/reanudar; si no, reproduce esa y detiene la anterior. La tarjeta activa mantiene borde acento aunque estÃ© en pausa; el icono cambia entre â–¶ y pausa y el `aria-label` entre "Reproducir", "Pausar" y "Reanudar". `marcarEmisoraActiva`/`marcarCanalActivo` pintan tarjeta y botÃ³n (incluidos los favoritos) desde los eventos `play`/`pause`.
    - **Tarjeta**: `[ficha 48][texto 1fr][acciones]`, padding y gap 12, radio 16 y contorno `borde-decorativo`; ficha 48 con `object-fit: contain` sobre `superficie-alta`; nombre 16/22 peso 700 en una lÃ­nea con elipsis (`-webkit-line-clamp: 1`, sin disparar "textos cortados"); chips TV/radio/aviso que envuelven antes que desbordar. Radio normaliza `tags` (array, string, sin vacÃ­as, Ãºnicas, mÃ¡ximo 2). La categorÃ­a de TV se muestra tal cual llega de la API: su traducciÃ³n es C7 (bloque 7).
    - **"Bloquear"**: de candado de 44Ã—44 a texto con color de error, `aria-label` "Bloquear {nombre}" y zona tÃ¡ctil de 44. Con el corazÃ³n todavÃ­a en la tarjeta el texto no cabe junto a Ã©l (<96 px con el nombre), asÃ­ que va en **segunda fila a la derecha**; al pasar el corazÃ³n al reproductor (bloque 3) quedarÃ¡ inline. Se informa como decisiÃ³n de este bloque.
    - **Favoritos** adaptados a la misma estructura (ficha, texto, chip `TV Â· MX`) conservando el corazÃ³n hasta C1/C3. `admin-bloqueos.js` mantiene `.emisora.bloqueo-item` con su cuadrÃ­cula `[info | acciÃ³n]` (override de `grid-template-areas`); el modo admin solo afecta a `.emisora:not(.bloqueo-item)`.
  - **VerificaciÃ³n de cada commit**: `npx eslint main.js src` (0), `node --check` de `main.js` y todo `src/` (0), `npm run build` (0; aviso preexistente de chunks >500 kB) y `node tools/comprobar-contraste.mjs` ("Todos los pares pasan"). ArnÃ©s CDP a 320Ã—568, 360Ã—640, 390Ã—844, 768Ã—1024, 1280Ã—720 y 844Ã—390: **0 zonas tÃ¡ctiles <44 px**, **0 textos cortados** y solo el falso positivo preexistente `div.volumen-control scroll-horizontal (53 > 44)` en `tv-expandido`; el globo nunca baja de 30dvh. RectÃ¡ngulos de tarjetas a 320: texto 102 px, ficha 48, play/corazÃ³n 44, tarjeta 74 (108 con "Enlace no seguro" envuelto), admin 122 con "Bloquear" 85,34Ã—44; a 360 el texto sube a 142 y a 390 cabe el nombre completo.
  - **Interacciones** (script CDP con `fetch` simulado y WAV silencioso en memoria): estados vacÃ­os y error, chip, X, asa, chips de TV (`culture`; `news` + "Enlace no seguro") y radio (mÃ¡ximo 2), C2 de TV y C2 de radio completo (reproduce â†’ "Pausar", pausa â†’ "Reanudar" manteniendo la tarjeta activa, reanuda, y al cambiar de tarjeta solo queda una activa): **todas OK**.
  - **Capturas** comparadas con `docs/diseno/02-pais-movil.png`, `02-pais-escritorio` y `08-pais-admin` (320, 390, 768 y 844Ã—390): estructura y estilo coinciden. Diferencias informadas: el corazÃ³n sigue en la tarjeta (C1, bloque 3), la categorÃ­a de TV sin traducir (C7, bloque 7) y "Bloquear" en segunda fila hasta quitar el corazÃ³n.
  - **DecisiÃ³n anotada en `DISENO.md` Â§12**: "tarjetas sin corazÃ³n" pasa del bloque 2 al 3, donde C1 traslada el corazÃ³n al reproductor.
  - **No comprobado**: tema claro contra capturas, Safari/iOS/Firefox, telÃ©fono real, notch/safe-area reales, lector de pantalla, API real (fetch simulado), pantalla completa, arrastre/zoom del globo y login real. A 320 en `tv-expandido` la hoja muestra 16â€“32 px de contenido y ninguna tarjeta completa; queda para el bloque 3 (reproductor con vÃ­deo â‰¤28dvh).

- **RediseÃ±o Stitch â€” bloque 1: barra superior y menÃº de cuenta (2026-12-10)** (rama `rediseno-stitch`, sin tocar `api/`, sin push). Dos commits locales:
  - **Layout de la barra** (`1b0c5a1 layout: barra superior, botones y pildora Radio/TV`): `layout.css`, `toolbar.js` e `index.html`.
    - MÃ³vil (`<768`): `display: flex` + `flex-wrap` + `justify-content: space-between`; tres botones a la izquierda, pÃ­ldora a la derecha (`nav.segmentado { margin-inline: auto }`, que la centra cuando envuelve). Escritorio (`â‰¥768`): `display: grid` con `grid-template-columns: minmax(max-content, 1fr) auto minmax(0, 1fr)`; la primera columna nunca baja de `max-content` y `nav.segmentado` recupera `margin-inline: 0`.
    - MÃ¡rgenes por variable `--margen-barra`: 16 px en mÃ³vil, 24 en escritorio y 12 por debajo de 360; el `safe-area-inset-*` se suma al margen superior y se respeta en los laterales con `max()`. La barra sigue en la celda del globo (`grid-area: globo`), sin `fixed`/`absolute`, con `pointer-events: none` y `auto` en cada control.
    - Botones circulares de 44Ã—44 con icono de 20 (Â§3.4, aprobado): tema, favoritos y cuenta. El tema muestra el **icono del modo actual** (luna en oscuro, sol en claro) y `tema.js` mantiene el `aria-label` de la acciÃ³n.
    - Radio/TV: solo se aÃ±ade `aria-pressed` en el punto donde cambia `active` y la inicial en el HTML; el contenedor pasa a `aria-label="Tipo de contenido"`. Sin `role="tab"` ni `aria-selected` (no hay `tablist`/`tabpanel` reales y el requisito 6 no permite tocar su lÃ³gica).
    - **PosiciÃ³n real de la pÃ­ldora** (CDP, panel abierto y reproductor visible, dpr 1; `Î”` = centro de la pÃ­ldora âˆ’ centro de la barra):

      | Viewport | Barra | PÃ­ldora | Envuelve | Î” centro | Hueco tras botones | Resultado |
      | --- | --- | --- | --- | --- | --- | --- |
      | 320Ã—568 | 320Ã—72 | 127,09Ã—48 en x=180,91 | no | 84,45 | 20,91 | pegada a la derecha (margen 12, holgura 0) |
      | 360Ã—640 | 360Ã—80 | Ã­dem en x=216,91 | no | 100,45 | 52,91 | pegada a la derecha (margen 16, holgura 0) |
      | 390Ã—844 | 390Ã—80 | Ã­dem en x=246,91 | no | 115,45 | 82,91 | pegada a la derecha (margen 16, holgura 0) |
      | 768Ã—1024 | 388Ã—96 | Ã­dem en x=180 | no | 49,55 | 8 | pegada justo tras los botones |
      | 900Ã—800 | 520Ã—96 | Ã­dem en x=196,45 | no | 0 | 24,45 | **centrada en la barra** |
      | 1024Ã—768 | 644Ã—96 | Ã­dem en x=258,45 | no | 0 | 86,45 | **centrada en la barra** |
      | 1280Ã—720 | 900Ã—96 | Ã­dem en x=386,45 | no | 0 | 214,45 | **centrada en la barra** |

      El **umbral de centrado** estÃ¡ en ~867 px de viewport con el panel abierto (380 px): por debajo, la columna 1 topa con `max-content` (148 px) y la pÃ­ldora queda pegada tras los botones; por encima, las dos columnas `1fr` se igualan y `Î” = 0`. En mÃ³vil, la pÃ­ldora **sÃ­ cabe** con las mÃ©tricas reales (160,91 + 8 + 127,09 = 296 = 320 âˆ’ 24), asÃ­ que no envuelve a 320; la prueba controlada con `min-width: 220px` la obliga a envolver y confirma el centrado (`Î” = 0`, barra de 124 px).
    - **Paso del globo**: `elementFromPoint` en el punto medio de los tres huecos (temaâ†”favoritos, favoritosâ†”cuenta, botonesâ†”pÃ­ldora) devuelve el `canvas` del globo en los **siete anchos (21/21)**, asÃ­ que el contenedor no intercepta el arrastre.
  - **MenÃº de cuenta** (`cuenta: menu con cabecera, iconos y foco`, segundo commit local): `cuenta.js`, `index.html`, `iconos.js`, `modales.css`, `layout.css`, `admin.js`, `admin-bloqueos.js`, `globo.js`, `DISENO.md` Â§5.2 y `front/AGENTS.md`.
    - La cuenta es **solo icono en todos los anchos**: se eliminan `CONSULTA_SOLO_ICONO`, `soloIcono()`, el nombre del botÃ³n y los tres cortes de 480 px (`cuenta.js`, `layout.css`, `modales.css`). `aria-label` "Cuenta" sin sesiÃ³n y "Cuenta de {nombre}" con sesiÃ³n; el nombre visible pasa al encabezado del menÃº.
    - MenÃº anclado al botÃ³n (`position: absolute`): **224 px** en escritorio y **ancho âˆ’24 px** por debajo de 768 (12 por lado, con safe-area y scroll interno). Encabezado de **44 px con separador** (`borde-decorativo`): escudo decorativo en `acento-icono` solo con `es-admin`, nombre 14/700 con elipsis y "administrador" en texto solo para lectores de pantalla; no es `menuitem`, no es enfocable y el menÃº toma su nombre accesible de ahÃ­ (`aria-labelledby`). Ãtems de **44 px** con icono de 20 en `currentColor` (corazÃ³n, escudo y salir) y el texto como nombre accesible.
    - Con sesiÃ³n: encabezado, "Mis favoritos", "Bloqueos" (solo admin) y "Salir". Sin sesiÃ³n el menÃº no se abre: el clic lanza el modal. "Mis favoritos" reutiliza el clic sintÃ©tico en `#btn-favoritos` y, si la vista ya estÃ¡ abierta, solo cierra el menÃº.
    - `aria-haspopup="menu"`, `aria-expanded` sincronizado; Escape cierra y **devuelve el foco al botÃ³n**; clic fuera cierra sin robar el foco (queda donde el usuario hizo clic). Al cerrar sesiÃ³n con el menÃº abierto se cierra solo.
    - **MediciÃ³n del menÃº**: escritorio 224Ã—190 en (128,74), con el botÃ³n en (128,26,44Ã—44) y 4 px de separaciÃ³n; cabecera 44 y cada Ã­tem 44 (127/171/215). MÃ³vil 390Ã—844: 366Ã—190 en (12,84) = ancho âˆ’24. Admin: 3 Ã­tems con SVG y escudo visible; usuario: 2 Ã­tems y escudo `display: none`; sin sesiÃ³n: modal abierto, menÃº cerrado y `aria-label="Cuenta"`.
    - **Acento de cuenta** (Â§5.1): `[aria-expanded="true"]` con el menÃº abierto y `.activo` con la vista "Bloqueos" (se aÃ±ade en `mostrarBloqueos` y se retira en `desactivarBotonAdmin` al cambiar de pestaÃ±a, abrir favoritos, cerrar la hoja o **elegir un paÃ­s** â€”desde `handleCountryClick`â€”). Un clic en el globo que no cambia el panel (ocÃ©ano) **conserva** el acento. Medido: fondo `rgb(255,215,0)` y texto `rgb(17,17,17)`.
    - **CorrecciÃ³n durante la verificaciÃ³n**: en la primera pasada Escape cerraba el menÃº pero el foco se quedaba en un Ã­tem ya oculto; `cerrarMenu` ahora recibe `devolverFoco` y el arnÃ©s confirma `foco=btn-cuenta` tras Escape.
  - **VerificaciÃ³n**: `npx eslint main.js src` (0), `node --check` de lo tocado (0), `npm run build` con salida real (0; CSS 26,12 kB, JS 2.037,66 kB, hls 579,11 kB) y `node tools/comprobar-contraste.mjs` con los **66 pares** en OK. `tools/comprobar-layout.js` incrustado en el arnÃ©s: 0 desbordes (salvo el falso positivo preexistente `div.volumen-control scroll-horizontal`), **0 zonas tÃ¡ctiles <44 px** y 0 textos cortados en 1280Ã—720 y 390Ã—844; los solapes con el globo son intencionados. Comparado con la geometrÃ­a del bloque 0: 328 valores, **84 diferencias esperadas** (barra 64â†’96/80, padding 8/12â†’24/16, `btnCuenta` 96,39â†’44, pÃ­ldora reubicada, iconos 24â†’20) y ningÃºn solape nuevo entre controles. Capturas `05-menu-1280x720`, `05-menu-390x844`, `barra-*` comparadas con `docs/diseno/05-menu-cuenta-*` y `01-inicio-*`.
  - **Decisiones**: encabezado con separador y no accionable; iconos en los Ã­tems; cuenta solo icono; `aria-pressed` en Radio/TV; el menÃº mÃ³vil se ancla a la barra (no al botÃ³n) para ocupar el ancho Ãºtil. Anotado tambiÃ©n en `DISENO.md` Â§5.2 y `front/AGENTS.md`.
  - **No comprobado**: navegaciÃ³n del menÃº con flechas (no implementada; sÃ­ tabulaciÃ³n y foco), lector de pantalla real, tema claro contra las capturas, Safari/iOS/Firefox, telÃ©fono real, notch/safe-area reales, ancho fraccionario, login contra la API real (sesiones simuladas con `escribirEstado`) y el panel de "Bloqueos" con datos (sin API responde el estado de error; el acento de cuenta sÃ­ se comprobÃ³).

- **RediseÃ±o Stitch â€” bloque 0: tokens y tema (2026-12-10)** (rama `rediseno-stitch`, sin tocar `api/`, sin push):
  - **EspecificaciÃ³n** (`8add4c4 docs: especificacion de diseno`, solo `docs/diseno/DISENO.md`): `borde-decorativo` = `#282D3D` con su ratio real (1,19:1, solo tarjetas), `borde-control` oscuro = `#707A8A`, placeholders `#8A8E99`/`#666C78`, y la **invariante del acento** (el dorado nunca se pinta directo sobre el globo; el par `#FFD700` sobre el hielo, 1,40:1, queda excluido).
  - **Paleta y tema** (`02a0576 tokens: paleta y tema de la seccion 4`): `tokens.css` con la paleta de Â§4 (fondo, superficie-baja, superficie, superficie-alta, texto, texto-2, placeholder, borde-decorativo, borde-control, chip-texto, error, scrim), familia `--rep-*` oscura en ambos temas, foco interior/exterior de dos tonos, tipografÃ­a 22/28 y 800, monoespaciada del sistema y movimiento. Se aÃ±ade `::placeholder` global y `:focus-visible` de doble anillo. `theme-color` pasa a `#111318` (oscuro) / `#F5F7FA` (claro) en `index.html` y `tema.js`.
  - **Re-apuntado** (`b8062fb tokens: re-apuntar consumidores`): solo cambia quÃ© variable usa cada declaraciÃ³n, sin tocar geometrÃ­a. Panel/hoja y controles flotantes â†’ `--superficie-baja`; tarjetas, modales y menÃºs â†’ `--superficie`; pÃ­ldora Radio/TV, chips y botones secundarios â†’ `--superficie-alta`; contornos de tarjeta, panel, diÃ¡logo, menÃº y aviso â†’ `--borde-decorativo`; campos, botones, pÃ­ldora y flotantes â†’ `--borde-control`; texto de chip â†’ `--chip-texto`. `--borde` queda con **0 usos** (comprobado con `Select-String`) y se elimina.
  - **Contraste** (`node tools/comprobar-contraste.mjs`, reescrito con la paleta nueva y salida 1 si falla): pasan los **66 pares obligatorios** en ambos temas, contra negro y blanco del globo, flotantes al 92 % (borde 3,25 oscuro / 3,23 claro) y reproductor. Ãšnicos INFO: bordes decorativos (1,19 / 1,17, son contornos) y el contacto directo thumb/pista del volumen (hay anillo de 2 px). Ãšnico EXCLUIDO documentado: `acento-icono` sobre el hielo (1,40), imposible por la invariante.
  - **GeometrÃ­a idÃ©ntica**: 328 valores de rectÃ¡ngulos (barra, `.btn-icono`, `.btn-cuenta`, toolbar, `#sidebar`, `#country-info`, reproductor y globo; 4 estados Ã— 1280Ã—720 y 390Ã—844) medidos por CDP antes y despuÃ©s del bloque: **0 diferencias**. La salida del comprobador de solapes tambiÃ©n es idÃ©ntica; persisten los solapes intencionados de barra/dock sobre el globo y el falso positivo conocido `div.volumen-control scroll-horizontal (53 > 44)`.
  - `npx eslint main.js src` (0), `node --check` de lo tocado (0) y `npm run build` con salida real (0; CSS 25,49 kB, JS 2.036,67 kB, hls 579,11 kB).
  - **DecisiÃ³n**: el borde del control flotante se mide sobre `--superficie-baja` porque Â§4 se lo asigna; con `--superficie` al 92 % daba 2,96 (oscuro) y 2,89 (claro), y el re-apuntado de este mismo bloque lo lleva a 3,25 / 3,23.
  - **No comprobado**: tema claro contra capturas de referencia (solo cÃ¡lculo de contraste), Safari/iOS/Firefox, telÃ©fono real, safe-area real, lector de pantalla y la API real (no arrancada; los estados del arnÃ©s son sintÃ©ticos). Capturas comparadas a 1280Ã—720 y 390Ã—844, no a los seis tamaÃ±os de Â§11 (corresponde a los bloques de layout).

- **Barra en la celda del globo, corte 480 y pestaÃ±as de 44 px (2026-12-01)** (rama `rediseno-desde-cero`, sin tocar la API):
  - **Corte 480 px**: `layout.css` y `modales.css` usan `@media (width < 480px)` y `cuenta.js` una Ãºnica `CONSULTA_SOLO_ICONO = '(width < 480px)'` para `soloIcono()` y el listener de `matchMedia`. Se descarta `max-width: 479px`: con anchos fraccionarios (479,1 px) CSS y JS quedaban desfasados. Sintaxis de rangos de Media Queries Nivel 4: Chrome/Edge 104+, Firefox 63+, Safari/iOS 16.4+ (caniuse Â«Media Queries: Range SyntaxÂ», 96,02 % global, https://caniuse.com/css-media-range-syntax); no hace falta fallback porque el proyecto ya exige `:has()` y `color-mix()`. MDN: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries. Medido con Edge headless (dpr 1): 478/479 â†’ mÃ³vil (nombre oculto, botÃ³n 44 px), 480 â†’ escritorio (nombre visible, 122,02 px). No se pudo emular un ancho fraccionario por CDP (solo enteros), pero la condiciÃ³n es la misma en CSS y JS.
  - **Barra en la cuadrÃ­cula**: `#barra-superior` deja de ser `position: fixed` y pasa a `grid-area: globo; align-self: start; position: relative` (el `relative` ancla el menÃº de cuenta mÃ³vil, que usa `.cuenta { position: static }`). Su ancho lo limita la columna del globo; conserva `z-index` y `pointer-events: none` con los controles en `auto`. Se evaluÃ³ la alternativa `:has(#sidebar:not(.hidden)) { right: var(--ancho-panel) }` y se descartÃ³: sin `:has()` el solape vuelve en 768â€“~860 px (medido 1 256,85 pxÂ² a 768 y 554,85 pxÂ² a 820 con la barra fija); la celda no depende de `:has` ni de nÃºmeros mÃ¡gicos. **Trade-off**: la barra ya no es `fixed`; el `body` no scrollea (solo panel/hoja), por eso no se mueve. Si el body pasara a scrollear habrÃ­a que revisarlo (`sticky`/`fixed`).
  - **Ancho del panel por variable**: `body` define `--ancho-panel: 0px`; `320px` en paisaje corto y `380px` en `@media (min-width: 768px)`. `#sidebar` usa `width: var(--ancho-panel)` en ambos casos, asÃ­ la columna (`auto`) y el panel no pueden desalinearse. En 844Ã—390 gana el bloque de escritorio (380 px) porque va despuÃ©s; es el comportamiento previo. En 640Ã—360 el panel mide 320 px.
  - **PestaÃ±as de 44 px**: `.tab-btn { min-height: 44px }` y `nav.segmentado { padding: 1px 3px }` mantienen el interruptor exterior en 48 px (antes 40 + 3). Anillo de foco `:focus-visible` (outline 2 px + offset 2 px + box-shadow 2 px) sin recorte: `nav.segmentado` y `#barra-superior` tienen `overflow: visible` en toda la cadena; el anillo sobresale 2 px de la pÃ­ldora sobre el canvas y se ve (captura CDP con Tab).
  - **RegresiÃ³n encontrada y corregida**: al pasar la barra a la celda del globo, la cuadrÃ­cula de escritorio `1fr auto 1fr` centraba las pestaÃ±as respecto de la barra (388â€“440 px) y las dejaba **debajo** del botÃ³n de cuenta (solape real, el hit-test devolvÃ­a `cuenta-nombre`; a 768/820 no se veÃ­an). Se eliminÃ³ esa cuadrÃ­cula: el flex base las coloca tras los controles con `margin-left: auto` y las baja a una segunda fila si no caben.
  - **Mediciones** (Edge headless, dpr 1, panel abierto y reproductor de radio visible; barra de 64 px salvo wrap; sin solapes con tÃ­tulo, X ni reproductor; `scrollWidth == innerWidth`; la barra termina justo en el borde del panel):
    | Viewport | Barra | Wrap | Solapes barraâ†”tÃ­tulo/X/reproductor | PestaÃ±as |
    | --- | --- | --- | --- | --- |
    | 768Ã—800 | 388Ã—64 | no | 0 | 127,09Ã—48 |
    | 820Ã—800 | 440Ã—64 | no | 0 | Ã­dem |
    | 900Ã—800 | 520Ã—64 | no | 0 | Ã­dem |
    | 1024Ã—800 | 644Ã—64 | no | 0 | Ã­dem |
    | 1280Ã—800 | 900Ã—64 | no | 0 | Ã­dem |
    | 844Ã—390 | 464Ã—64 | no | 0 | Ã­dem |
    | 640Ã—360 | 320Ã—116 | sÃ­ (2 filas) | 0 | Ã­dem |
    Las pestaÃ±as miden 44 px de alto y el interruptor 48; el foco de teclado no se recorta. A 320/360 la barra no hace wrap (globo a pantalla completa; 12,9 px de holgura real en el grupo de controles) y el hueco de la barra devuelve el canvas del globo. MenÃº de cuenta a 320: 296 px en x=12, dentro del viewport, `aria-expanded` true/false, Escape cierra y devuelve el foco.
  - **Comprobador**: a 320/360 `0` desbordes y `0` controles <44 px; a 768 solo el falso positivo conocido `div.volumen-control scroll-horizontal (53 > 44)`. Los pares `#barra-superior â‡„ #globe/canvas` son intencionados (la barra se superpone al globo con `pointer-events: none`); ya no aparece ningÃºn par barraâ†”panel. Queda el solape de caja `hoja-cerrar â‡„ country-name` (la X comparte fila con el tÃ­tulo; el texto termina antes), preexistente.
  - **No comprobado**: anchos fraccionarios reales (CDP solo acepta enteros), Safari/iOS/Firefox, telÃ©fono real, escalado de texto del sistema, notch/safe-area reales, lector de pantalla, login real contra la API (sesiÃ³n simulada con `escribirEstado`) y el comportamiento si el `body` llegara a scrollear (la barra ya no es `fixed`). Captura y mediciÃ³n por CDP (`Page.captureScreenshot`), no por `browser.screenshot`.
- **Cuenta accesible en telÃ©fonos estrechos y barra a prueba de solapes (2026-11-30)** (rama `rediseno-desde-cero`, sin tocar la API): el diagnÃ³stico a 320/360/390/479/480 mostrÃ³ que el botÃ³n de cuenta no se eliminaba por CSS, sino que quedaba **tapado** por el interruptor Radio/TV cuando la fila se apretaba (los botones de icono se comprimÃ­an a ~25 px y la cuenta acababa debajo del interruptor, con 15â€“44 px de solape al ensanchar este Ãºltimo). Cambios:
  - `#barra-superior` usa `flex-wrap: wrap` y `#controles-izquierda > * { flex: 0 0 auto }`: tema, favoritos y cuenta conservan 44 px; si Radio/TV no cabe, pasa a una segunda fila flotante alineada a la derecha (`#toolbar { margin-left: auto }`). El globo no se mueve porque la barra es `fixed`.
  - Por debajo de 480 px la cuenta es solo icono (44Ã—44) con `aria-label` "Cuenta" sin sesiÃ³n y "Cuenta de <nombre>" con sesiÃ³n; desde 480 se mantiene icono + nombre. Con sesiÃ³n, el nombre se muestra como texto en el menÃº (`#menu-cuenta-nombre`, solo <480 y `[hidden]` sin sesiÃ³n), con el mismo corte que `.cuenta-nombre` para no duplicarlo en el borde 479/480.
  - El menÃº, por debajo de 480, se ancla a la barra a ancho completo (`#cuenta { position: static }` en `modales.css`, porque el `relative` del mismo archivo pisaba la regla de `layout.css`), con `left/right: max(12px, env(safe-area-inset-*))`, `max-height` que descuenta la safe-area y scroll interno. Conserva `aria-haspopup`, `aria-expanded`, cierre con Escape (foco al botÃ³n) y clic fuera.
  - **Verificado** (Chromium, iframes a 320/360/390/479/480/768/1280 en vertical y horizontal corto, sesiones sin sesiÃ³n/user/admin): cuenta 44Ã—44 en todos los anchos; menÃº dentro del viewport (a 320 mide 296 px en x=12; a 320Ã—240 scrollea internamente); `aria-expanded` true/false, Escape y clic fuera cierran y el foco vuelve; `#globe` â‰¥ mÃ­nimo (200 px); sin scroll horizontal (`scrollWidth == width`); wrap forzado a 320/360 en dos filas sin solape. Acciones a 320: avatar â†’ modal con "Iniciar sesiÃ³n"/"Crear cuenta"; corazÃ³n â†’ "Mis favoritos" (+ modal sin sesiÃ³n); menÃº â†’ "Salir" deja `usuarioActual` en null y la etiqueta "Cuenta"; menÃº admin â†’ "Bloqueos" abre el panel.
  - **Comprobador de solapes**: solo marca (a) `circle â‡„ path` del icono del sol (solape intencionado del dibujo), (b) `#cuenta scroll-horizontal` cuando el menÃº (160 px) es mÃ¡s ancho que el botÃ³n (96â€“152 px), que es un popup absoluto que no recorta y queda dentro del viewport, y (c) las pestaÃ±as Radio/TV de 40 px, ya existentes. No hay solapes entre controles ni con Radio/TV.
  - **No comprobado**: telÃ©fono real y escalado de texto del sistema, notch/safe-area reales, lector de pantalla, Safari/iOS/Firefox, captura de pantalla (sigue fallando) y login real contra la API (sin credenciales): user/admin se simulan con `escribirEstado('usuarioActual', â€¦)` + `actualizarBotonCuenta()`.
- **Volumen compartido de radio y TV con barra vertical (2026-11-30)** (rama `rediseno-desde-cero`, sin tocar la API): nuevo `front/src/control-volumen.js`, usado por ambos reproductores, con un Ãºnico valor (`estado.volumenRecordado` + `localStorage`) y un icono de altavoz de 3 estados (`mudo`, `bajo`, `alto`) en `iconos.js`.
  - **Apertura y cierre**: el popover solo se abre con puntero fino (`(hover: hover) and (pointer: fine)`, con listener de `change`). El estado vive SOLO en `data-abierto`; el CSS no abre con `:hover` ni `:focus-within`. Abre con `mouseenter`/`focusin`; cierra a los 200 ms de salir, con Escape (`stopPropagation` y foco de vuelta al botÃ³n) y con `pointerdown` fuera. Un arrastre activo bloquea el cierre (`pointerdown`; se limpia en `pointerup`, `pointercancel` y `lostpointercapture`); al soltar fuera se programa el cierre. El foco de teclado en la barra la mantiene abierta; el foco de puntero no (`:focus-visible`).
  - **Silencio**: interruptor con `aria-pressed` y `aria-label` "Silenciar"/"Activar sonido", sin `aria-expanded` ni `aria-controls`. Con volumen 0, activar sonido restaura el Ãºltimo valor > 0 de la sesiÃ³n (o 0.7). Ese "Ãºltimo audible" se actualiza en `change` (valor asentado), no en cada `input`, para no restaurar un 0.06 intermedio de un arrastre a 0.
  - **Barra**: 44Ã—120 px, `writing-mode: vertical-lr; direction: rtl` (mÃ­nimo abajo, mÃ¡ximo arriba), relleno con degradado `to top` y thumb de 24 px con anillo del color del popover; padding de 8 px para el anillo de foco y puente invisible de 8 px. El thumb se centra sobre la lÃ­nea con `margin-block-start: calc((44px - 24px) / 2)` (medidas en variables `--volumen-ancho/alto/thumb`): en WebKit el thumb parte del borde de bloque de la pista, que con `vertical-lr` es la **izquierda**, y sin ese margen quedaba ~10 px desplazado. Firefox centra el thumb solo, asÃ­ que `::-moz-range-thumb` no lleva margen. Se oculta con `(hover: none)` y con `html[data-volumen="no"]`; la detecciÃ³n comprueba que `.volume` se pueda asignar (iOS lo ignora) y que el range vertical mida alto > ancho (si no, slider oculto y queda solo el botÃ³n). Reglas `forced-colors` con colores del sistema.
  - **Ciclo de vida**: al minimizar, detener o cerrar el reproductor se cierra la barra y se limpian sus temporizadores; en pantalla completa de TV la barra abierta evita el auto-ocultado de controles.
  - **Soporte vertical**: Chrome/Edge 124+, Firefox 120+ y Safari/iOS 17.4+; Chrome 119â€“123 tiene soporte parcial (sin `direction`). Fuente: MDN Â«Creating vertical form controlsÂ» y https://caniuse.com/wf-vertical-form-controls (WebKit 17.4 tambiÃ©n lo documenta).
  - **Verificado** (Chromium de escritorio, 1000Ã—700): detecciÃ³n `data-volumen="si"`, popover 61Ã—137 con padding 8, slider 44Ã—120 y `elementFromPoint` devuelve el slider en 5 alturas; arrastre arribaâ†’1 y abajoâ†’0 (6 `input` + 1 `change`); cierre a los ~220 ms; Escape cierra la barra sin cerrar el reproductor; `pointerdown` fuera cierra; arrastrar con el puntero fuera no cierra hasta soltar; Tab llega al slider y ArrowDown/Home/End dan 0.69/0/1; restaurar desde 0 â†’ 0.7; minimizar cierra y oculta; el slider de TV sincroniza con el de radio y viceversa; `aria-pressed`, `aria-label` y `data-nivel` acompaÃ±an al estado.
  - **Contraste** (`comprobar-contraste.mjs`): borde del popover/negro 4.49:1, borde/fondo 3.89:1, foco/popover 12.98:1, thumb/anillo 16.37:1, anillo/pista llena 12.98:1, anillo/pista vacÃ­a 3.89:1 y thumb/pista vacÃ­a 4.21:1. El contacto directo thumb/pista llena es 1.26:1 y queda como INFO porque el anillo de 2 px los separa.
  - **No comprobado**: Safari/iOS/Firefox reales, tÃ¡ctil/hover real, lectores de pantalla, `forced-colors` real y el aspecto visual del thumb/relleno (la captura falla: "Screenshot needs a visible tab"); la transiciÃ³n de opacidad no avanza con la pestaÃ±a oculta, asÃ­ que el fundido no se pudo medir (el estado `data-abierto` sÃ­). El centrado del thumb tras la correcciÃ³n se razonÃ³ por CSS (Chromium coloca el thumb en el borde de bloque; el margen de 10 px lo centra en 44 px) pero **no se pudo volver a capturar** en pantalla: la captura siguiÃ³ fallando en todas las pestaÃ±as nuevas. `getComputedStyle(el, '::-webkit-slider-thumb')` devuelve el estilo del input, no del thumb, asÃ­ que tampoco sirve para medirlo.
- **Favoritos: respuesta tardÃ­a ya no reabre el panel (2026-11-29)**: al pulsar el corazÃ³n varias veces seguidas, la respuesta de `/favorites` podÃ­a llegar despuÃ©s de cerrar la vista y `renderFavoritosPanel` volvÃ­a a llamar a `mostrarHoja()`, dejando el panel abierto con el corazÃ³n desmarcado. Ahora el panel se niega a pintarse si `vistaFavoritos` ya es `false`, asÃ­ que el estado del botÃ³n y la visibilidad del panel no se desincronizan. Probado con `fetch` retrasado 600 ms: abrirâ†’cerrar queda cerrado tras la respuesta; 5 clics rÃ¡pidos acaban abiertos y 6 vuelven al estado inicial.
- **CorazÃ³n de favoritos como interruptor (2026-11-29)**: el botÃ³n del corazÃ³n de la barra abre "Mis favoritos" y un segundo clic sale de esa vista (oculta la hoja y desmarca el botÃ³n), en vez de no hacer nada; el tercer clic vuelve a abrirla. Cerrar la hoja con su X tambiÃ©n desmarca la vista, de modo que el corazÃ³n no queda activo con el panel cerrado y el siguiente clic siempre reabre la lista. Comprobado el ciclo abrir â†’ cerrar â†’ abrir â†’ X â†’ abrir y que `aria-pressed` y la clase `activo` acompaÃ±an al estado.
- **X del panel alineada con el tÃ­tulo (2026-11-29)**: la X de la hoja deja de ocupar una fila propia y comparte fila con `#country-info` (`grid-area: contenido`, `justify-self: end`, `align-self: start`), de modo que su centro coincide con el del tÃ­tulo (~1 px de diferencia) en radio y TV, en mÃ³vil y en escritorio, y el contenido empieza arriba en vez de quedar empujado 44 px. `#country-name` reserva 52 px a la derecha para envolver antes de la X (probado con un tÃ­tulo de dos lÃ­neas sin solape). Cuando la hoja se pliega (manual o por TV expandida con `:has()`), la X vuelve a la fila del asa: sigue visible y la hoja mide 64 px.
- **Iconos por defecto de radio y TV (2026-11-28)**: cuando una emisora o un canal no tienen logo, `iconoLogo()` dibuja ahora un objeto reconocible en vez de las formas abstractas anteriores: un **televisor** (pantalla redondeada, antena en V y base) para TV y una **radio** (cuerpo, antena, dial y rejilla del altavoz) para radio. Siguen siendo SVG con `currentColor`, sin emoji ni `innerHTML` (24 px en la lista, 22 px en el reproductor), asÃ­ que heredan el color del tema y no dependen de la API.
- **Correcciones mÃ³viles del reproductor de TV (2026-11-28)** (rama `rediseno-desde-cero`, sin tocar la API): la barra superior pasa a **una sola fila** (`#barra-superior` con `flex-direction: row`): los iconos quedan a la izquierda y las pestaÃ±as Radio/TV a la derecha, con `#controles-izquierda` en `flex: 1 1 auto`. Por debajo de 479 px se oculta el texto de la cuenta (el avatar y su `aria-label` se conservan) y por debajo de 319 px solo se reduce el margen lateral, de modo que no hay solapes ni scroll horizontal (medido a 390Ã—844 y 320Ã—700). La **X de la TV** deja de ocupar una columna del grid y flota en la esquina superior derecha del vÃ­deo: vÃ­deo y X se agrupan en `.tv-marco` (16:9, ancho `min(100%, 32dvh Ã— 16/9)`), asÃ­ la X queda a 8 px de las esquinas reales de la pantalla aunque el vÃ­deo no llene el ancho del dock (escritorio o mÃ³vil apaisado). En minimizado el marco usa `display: contents` y sus hijos vuelven a ser celdas del dock (miniatura 96Ã—54 y X en su columna de 44 px). En pantalla completa el marco ocupa todo el viewport y la X conserva `safe-area-inset-*`; el marco no lleva `z-index` para que la X no quede atrapada en un contexto de apilamiento por debajo de info/controles. La **hoja de canales** ya no muestra una tarjeta cortada al plegarse con la TV abierta: ademÃ¡s de `max-height: 64px` se oculta `#country-info`, quedando solo el asa y la X (probado con la hoja desplazada antes de abrir la TV). Se aÃ±adieron `title` a Detener, Pantalla completa, Cerrar y Minimizar para aclarar los iconos. `node --check`, `npx eslint main.js src` y `npm run build` correctos (CSS 21,31 kB; JS 2.032,85 kB; hls 579,11 kB).
- **RediseÃ±o desde cero del layout y CSS del front (2026-11-24)** (rama `rediseno-desde-cero`, sin tocar la API): se sustituyÃ³ por completo `main.css` por cinco hojas importadas desde `main.js` (`src/styles/{tokens,layout,componentes,reproductor,modales}.css`) y se reorganizÃ³ el layout en **CSS Grid con elementos en flujo normal**, eliminando los solapamientos por construcciÃ³n. Solo quedan `position: fixed/absolute` para modales y su fondo, el menÃº de la cuenta (anclado a su botÃ³n) y los avisos (toasts), con `z-index` en variables (`--z-globo 0, --z-ui 10, --z-menu 20, --z-modal 30, --z-aviso 40`). `body` es la cuadrÃ­cula: mÃ³vil una columna (globo `minmax(max(200px,30dvh),1fr)` / hoja `max-height:45dvh` / reproductor); escritorio `>=768px` columnas globo + panel (380px) con el reproductor como dock bajo el globo; paisaje corto pasa el panel a columna lateral. La **barra superior flota sobre el globo** (`position: fixed`, transparente, `pointer-events: none` salvo los controles) para que los botones queden sobre el planeta sin una barra sÃ³lida. Se eliminÃ³ la maquinaria de medidas (`--altura-barra`, `--altura-reproductor`, el `ResizeObserver` de `hoja.js`); el de `globo.js` (redimensionar el canvas) se conserva. Iconos en `src/iconos.js` con `createElementNS` + `currentColor` (corazÃ³n, pausa/play, detener, pantalla completa, X, minimizar, altavoz, logo TV/radio), sustituyendo todos los emojis/glifos (`â¸ â–¶ â¹ â›¶ â– Ã— â™¥ â™¡ ðŸ“» ðŸ“º`). Prioridad en telÃ©fono por CSS `:has()` (TV expandida â†’ hoja se pliega a su asa) y por JS en `hoja.js` (al expandir la hoja, la TV se minimiza). Reproductor como tarjeta oscura fija con controles en cuadrÃ­cula y estado minimizado como fila delgada con el `<video>` de TV vivo como miniatura de 96px. **Bug corregido**: el botÃ³n "Bloquear" se veÃ­a sin sesiÃ³n de admin; ahora `body:not(.es-admin) .btn-bloquear { display:none !important }` y `[hidden]{display:none!important}`, y `es-admin` solo se activa con `usuarioActual.role === "admin"` (de `/auth/me` o login), retirÃ¡ndose al cerrar sesiÃ³n, ante 401 y al cambiar de usuario. **Contraste verificado con script** (`tools/comprobar-contraste.mjs`): todos los pares pasan; el borde oscuro se subiÃ³ a `#70747E` (3.51:1 sobre superficie, con margen) y el foco usa doble anillo (`--foco` + `--foco-alt`) para ser visible sobre negro y blanco. **Comprobador de solapes** en `tools/comprobar-layout.js` (consola, sin dependencias): lista pares solapados, scroll horizontal/salidas de pantalla, controles <44px, el tamaÃ±o real de `#globe` y textos cortados. Cada bloque con `npx eslint main.js src`, `node --check` y `npm run build` correctos; commits locales sin push. Queda la verificaciÃ³n visual en navegador (el aspecto lo revisa el usuario).

- **Pantalla completa de TV en mÃ³vil (2026-11-27)**: el botÃ³n pide `requestFullscreen` sobre `#tv-player` (o `webkitRequestFullscreen`); en iPhone se conserva `video.webkitEnterFullscreen()`, sin bloqueos de orientaciÃ³n ni giros CSS. Tras resolver la peticiÃ³n se intenta una sola vez `screen.orientation.lock('landscape')` con un marcador que evita repetirlo desde `fullscreenchange`; no se pide si el vÃ­deo ya es vertical (`videoHeight > videoWidth`). Al salir se libera con `screen.orientation.unlock()` desde `fullscreenchange` (cubre el gesto de atrÃ¡s de Android y Escape) y tambiÃ©n desde `detenerTv()`. En `:fullscreen` y `:-webkit-full-screen` (reglas separadas) el contenedor usa `100% Ã— 100%` (el elemento ya mide el viewport, no `100vw Ã— 100dvh`), el vÃ­deo llena el Ã¡rea con `object-fit: contain` y fondo negro, y la info/controles/X se superponen con overlay negro al 88 % + `safe-area-inset-*`. La info, los controles y la X se auto-ocultan a los ~3 s reproduciendo; un toque en el vÃ­deo los alterna, en pausa o con foco de teclado (`:focus-visible`) permanecen, y la transiciÃ³n la anula `prefers-reduced-motion`. Contraste verificado con `comprobar-contraste.mjs`: icono 14.83:1 y borde 3.52:1 sobre el overlay al 88 % compuesto sobre blanco.
- **Acciones de tarjeta en una sola fila (2026-11-27)**: corazÃ³n y candado pasaron de columna a fila (`.emisora-acciones` con `flex-direction: row` y `gap` de 8 px). AsÃ­ la tarjeta no crece de alto y los dos botones de 44Ã—44 quedan alineados. En 320 px el contenido usa `minmax(0,1fr)` y el nombre se recorta/ajusta sin desbordar ni provocar scroll horizontal; los objetivos tÃ¡ctiles se mantienen en 44 px.
- **BotÃ³n de tema con un solo icono (2026-11-26)**: el botÃ³n mostraba a la vez el sol y la luna (SVG duplicados en `index.html`, sin regla que los alternara). Ahora `layout.css` oculta el que no corresponde: en tema claro se ve la **luna** (acciÃ³n: pasar a oscuro) y en oscuro el **sol** (acciÃ³n: pasar a claro). Se mantienen ambos SVG en el HTML para que el `<head>` fije el tema antes de pintar sin parpadeo; `tema.js` ya actualiza el `aria-label`.
- **BotÃ³n "Bloquear" cuadrado y alineado con el corazÃ³n (2026-11-26)**: en las tarjetas de radio y TV la acciÃ³n de administraciÃ³n era una pÃ­ldora con texto ("Bloquear") de ancho variable, descuadrada respecto al corazÃ³n de 44Ã—44. Ahora es un botÃ³n cuadrado de 44Ã—44 con icono de candado (`iconoBloquear` en `src/iconos.js`, SVG `currentColor`), mismo radio `--radio-s` y misma separaciÃ³n de 8 px; conserva `aria-label` ("Bloquear <nombre>") y `title`, y sigue oculto fuera de `es-admin`. En mÃ³vil no cambia el layout: la columna de acciones mide 44 px y el objetivo tÃ¡ctil sigue siendo â‰¥44 px.
- **RediseÃ±o visual del front (2026-11-20)**: sistema de diseÃ±o con tokens CSS (`:root`) y **tema claro/oscuro** mediante `html[data-theme]` + `color-scheme`; sin elecciÃ³n sigue `prefers-color-scheme` y reacciona a sus cambios, con elecciÃ³n se guarda en `localStorage` (try/catch). Script mÃ­nimo en el `<head>` fija el tema antes de pintar (anotado por si se adopta CSP); el globo y el cielo no cambian. Barra superior reestructurada: grupo de iconos a la izquierda (tema, favoritos, cuenta con menÃº que incluye "Bloqueos" solo para admins) y control segmentado Radio/TV centrado en pÃ­ldora; el botÃ³n "Admin" suelto se eliminÃ³. `--altura-barra` ahora mide `#barra-superior`. Tarjetas con radio 16, logo 48, pÃ­ldoras de categorÃ­a/estado, corazÃ³n 44 px e indicador "sonando" solo CSS; reproductores como tarjeta oscura fija con botÃ³n de reproducir en acento; modales con radio 24 y campos 16 px; esqueletos de carga solo CSS; `forced-colors` con bordes visibles. TipografÃ­a **Nunito** (variable, OFL) autoalojada en `front/public/fonts/` como subconjunto latino woff2 (39 128 bytes), con `font-display: swap`. Contraste verificado (tabla en el resumen de la tarea): todos los pares â‰¥4.5:1; el borde pasÃ³ de `rgba(255,255,255,.10)` a `#666A74` (oscuro) / `#E3E3DC` a `#84847C` (claro) para cumplir 3:1.
- **Reproductor no estorba a la lista (mÃ³vil) (2026-11-19)**: se aÃ±adiÃ³ botÃ³n **X** (`Cerrar reproductor`, 44 px, en esquina) y **Minimizar** a los reproductores, con estado `minimizado` Ãºnico y compartido entre radio y TV (`estado.reproductorMinimizado`), conservado al cambiar de canal/emisora y al alternar radioâ†”TV, reseteado solo con la X. TV minimizada = miniatura 140Ã—16:9 con el `<video>` vivo (solo CSS + clase `minimizado`, sin destruir el elemento ni disparar `pause`/`emptied`); radio minimizada = barra delgada (nombre + pausa + minimizar + X). "Detener" (`â¹`) se oculta en mÃ³vil (redundante con la X) y se conserva en escritorio. `reproductor-ui.js` centraliza X/minimizar y el cierre por Escape (solo si el foco estÃ¡ dentro, sin modal y sin pantalla completa). La hoja reserva un margen inferior real (`--altura-reproductor`) y descuenta la barra superior (`--altura-barra`), medidas por `ResizeObserver` con `requestAnimationFrame` en `hoja.js` (observa solo reproductores y barra, nunca la hoja); `max-height: min(55dvh, 100dvh - barra - reproductor)` y pliegue automÃ¡tico si el espacio baja de ~120 px. Se eliminÃ³ el `:has()`/`@supports` del margen (quedÃ³ sin uso).
- **DiseÃ±o responsivo del front (2026-11-18)**: `front/main.css` reordenado mobile-first (base = mÃ³vil, `@media (min-width: 768px)` para escritorio). `100dvh` con `100vh` de respaldo y `env(safe-area-inset-*)`; `viewport-fit=cover` + `interactive-widget=resizes-content` en el viewport. Barra superior con `flex-wrap` y objetivos tÃ¡ctiles de 44 px; el globo se redimensiona con un `ResizeObserver` + `orientationchange` (`globe.width()/height()`, confirmados en `globe.gl.d.ts`). El panel es una hoja inferior (bottom sheet) con asa plegable y botÃ³n de cerrar (`src/hoja.js`), que se abre con cualquier contenido; en paisaje corto (`orientation: landscape` + `max-height: 500px`) vuelve a columna lateral y la TV se limita a ~45dvh. Reproductores como barra inferior ancho completo (TV 16:9). Pantalla completa con respaldo a `video.webkitEnterFullscreen()` en iOS. Modales casi a pantalla completa con inputs de 16 px y envÃ­o sticky. `prefers-reduced-motion` y `:has()` con respaldo por variable CSS.
- **Atlas â€” descartado (2026-11-18)**: se eliminÃ³ el mÃ³dulo de atlas (endpoint `/api/countries/{code}/atlas`, `AtlasController`, `CountryResource` y `RestCountriesService`). El proyecto queda con dos mÃ³dulos: radio y TV.
- **VerificaciÃ³n de streams caÃ­dos (TV) â€” hecho (2026-11-18)**:
  - MigraciÃ³n `stream_checks` y modelo `StreamCheck`: `item_id`, `stream_url` (Ãºnico par), `is_alive`, `consecutive_failures`, `http_status`, `error`, `checked_at`, `last_ok_at`; Ã­ndice en `checked_at`. Migrada en desarrollo y en `explorador_planet_test`.
  - `IptvOrgService::allStreamPairs()`: pares `(item_id, streamUrl, country)` de todos los paÃ­ses con una sola descarga y cachÃ© propia de 6 h (`iptv:tv:pairs`). Reutiliza los mismos filtros que `channelsByCountry`. Pico medido: 9 807 pares, 102 MiB con `memory_limit=128M` (sin necesidad de trocear).
  - `StreamUrlGuard`: solo `http/https`; rechaza `localhost`/`*.localhost`, IPs numÃ©ricas y hexadecimales, privadas/reservadas (127/8, 10/8, 172.16/12, 192.168/16, 169.254/16, 0/8, 100.64/10, reservadas, multicast), `::`, `::1`, `fc00::/7`, `fe80::/10`, `2001:db8::/32`, `ff00::/8`, IPv4-mapeada y NAT64, y URLs con `user:pass@`. Resuelve el hostname (A + AAAA) y devuelve la IP para fijarla con `CURLOPT_RESOLVE` (anti DNS-rebinding).
  - `StreamChecker`: lotes con `Http::pool` (concurrencia 10 por defecto), timeout 8 s, UA propio, mÃ¡x. 3 redirecciones manuales (cada `Location` validada), lectura de solo 4 KB (corte con `progress`), vivo = 200 + cuerpo `#EXTM3U` (ignorando BOM/espacios). Errores con cÃ³digos cortos. Freno de red: lote â‰¥20 con >90 % de fallos â†’ una peticiÃ³n de referencia; si no responde, descarta el lote y avisa `posible fallo de red o certificados`. Tope interno de 40 min.
  - Comando `streams:check {--limit=800} {--country=} {--concurrency=10}`: nunca comprobados primero, luego mÃ¡s antiguos, mezclando paÃ­ses en bloques de ~100; un upsert por lote.
  - `DeadStreamFilter`: oculta un canal solo si hay fila con `is_alive=false` para el par exacto `(item_id, streamUrl)`; una consulta por peticiÃ³n. Aplicado en `TvController` para `/tv` y `/tv/adult` despuÃ©s de `BlockedItemFilter`.
  - Scheduler en `routes/console.php`: `Schedule::command('streams:check --limit=800')->hourly()->withoutOverlapping(50)`.
  - Suite: 83 tests y 293 aserciones en verde (siempre contra `explorador_planet_test`).
  - **`->timeout()` NO existe** en los eventos del scheduler de Laravel 13.39 (verificado en `vendor/.../Console/Scheduling`); se confÃ­a en el tope interno de 40 min y en el mutex de `withoutOverlapping(50)`.
- **Radio â€” hecho**: endpoints, integraciÃ³n con Radio Browser, cachÃ© de 6 h y filtro de bloqueos.
- **TV â€” hecho**: endpoints regular y adulto, integraciÃ³n con iptv-org, cachÃ© de 6 h y filtro de bloqueos.
- **Usuarios â€” hecho**: registro, login, logout, `/me`, Sanctum, expiraciÃ³n de tokens y rate limits.
- **Favoritos â€” hecho**: alta, listado, borrado, lÃ­mite de 200 y ocultaciÃ³n de bloqueados.
- **Administrador â€” hecho**: `admin:create`, middleware `admin` y administrador real creado.
- **Bloqueos â€” hecho**: CRUD administrativo, resource y filtrado en favoritos, TV y radio.
- Estructura base de documentaciÃ³n del proyecto.
- `README.md` con la descripciÃ³n del proyecto.
- `AGENTS.md` en la raÃ­z con contexto, flujo de datos, estructura y reglas de trabajo.
- `AGENTS.md` locales en `api/` y `front/`.
- `.gitignore` inicial para el entorno Laravel + front.
- Proyecto Laravel 13.39 limpio instalado en `api/` (PHP 8.4), en modo API: solo `routes/api.php`, sin rutas web, vistas ni assets de frontend.
- `api/.env.example` configurado para MySQL (base `explorador_planet`). Sin migraciones ejecutadas ni tablas propias.
- Servidor de desarrollo levantado con `php artisan serve`; `/up` responde 200.
- Endpoints de ejemplo: `GET /api/countries/{code}/radio` y `/tv`.
- Un controlador por mÃ³dulo (`RadioController`, `TvController`); TV y radio usan datos reales.
- API Resources: `RadioStationResource` y `TvChannelResource`.
- Services: `RadioBrowserService` y `IptvOrgService` implementados.
- CORS habilitado en `config/cors.php` para `api/*`.
- ValidaciÃ³n de `{code}`: exactamente 2 letras; si no, `422` con mensaje claro en espaÃ±ol.
- Pruebas con curl de los endpoints (MX y cÃ³digos invÃ¡lidos). En esa fecha aÃºn no habÃ­a migraciones ni modelos.
- MÃ³dulo de radio conectado a Radio Browser: `RadioBrowserService` consulta `/json/stations/bycountrycodeexact/{code}` con `hidebroken=true`, `order=votes`, `reverse=true` y `limit=50`.
- `RadioBrowserService` usa un User-Agent propio, timeout de conexiÃ³n y respuesta de 5 s, y rotaciÃ³n de servidores (descubrimiento por DNS de `all.api.radio-browser.info` y respaldo `de1`/`de2`, en orden aleatorio).
- NormalizaciÃ³n de emisoras: `stationuuid`â†’`id`, `name` con `trim`, `countrycode`â†’`country`, `url_resolved`â†’`streamUrl`, `favicon`â†’`logo` y `tags` separadas por coma, sin duplicados y con mÃ¡ximo de 5.
- CachÃ© de radio de 6 horas por paÃ­s en el store `file`, con clave `radio-browser:stations:{CODE}`. TambiÃ©n se cachea el resultado vacÃ­o para no repetir consultas.
- `RadioController` ya no usa mocks: si todos los servidores fallan responde `502` con `message` y `error: radio_browser_unavailable`; si el paÃ­s no tiene emisoras responde `200` con `data: []`.
- Mocks de radio eliminados.
- Pruebas con curl del mÃ³dulo de radio: PE y CO devuelven 50 emisoras; BV, TK y ZZ devuelven `200` con `data: []`; MEX y 1 devuelven `422`; fallo simulado de todos los servidores devuelve `502` y la recuperaciÃ³n posterior vuelve a `200`. CachÃ© verificada con expiraciÃ³n de ~6 h.
- MÃ³dulo de TV conectado a iptv-org: `IptvOrgService` descarga `channels.json`, `streams.json`, `blocklist.json` y `logos.json` con timeout de 30 s, procesando un archivo cada vez y liberando cada array con `unset` antes de cargar el siguiente.
- Filtros de TV: excluye canales cerrados (`closed`), canales del blocklist, streams con `referrer` o `user_agent`, y separa adultos. Prefiere HTTPS sin descartar HTTP y elige el mejor stream por calidad.
- TV normalizada al contrato con `id`, `name`, `country`, `streamUrl`, `logo`, `category`, `source` (`iptv-org`) y `secure` (booleano segÃºn HTTPS).
- Logos tomados de `logos.json`: se prefiere `in_use: true`, `feed: null` y mayor Ã¡rea.
- CategorÃ­a: primera distinta de `general`; si todas son `general`, se usa `general`.
- Endpoint `/api/countries/{code}/tv` devuelve solo canales no adultos; `/api/countries/{code}/tv/adult` devuelve los adultos. Ambos comparten contrato.
- CachÃ© de TV de 6 h por paÃ­s en el store `file`, con claves `iptv:tv:{CODE}` e `iptv:tv:adult:{CODE}`. Los fallos no se cachean.
- Si falla la descarga de iptv-org, la API responde `502` con `message` y `error: iptv_org_unavailable`.
- Pruebas de TV: MX 172 canales, ES 216, CO 122, ZZ vacÃ­o, MEX `422` y MX adulto vacÃ­o. Primera llamada a MX 13,61 s y segunda 0,33 s (cachÃ©).
- Pico de memoria medido al construir la lista de TV: `98.566.144` bytes (94,0 MiB) con `memory_get_peak_usage(true)`.
- Fallo simulado de descarga de iptv-org: la API responde `502` con `iptv_org_unavailable` y no deja nada en cachÃ©.
- Tres streams HTTPS de MX verificados con `curl -I`: 8NTV (200), AcustikTV (200) y AlcanceTV (200); 15TV fallÃ³ con HTTP 000 y se descartÃ³ de la muestra.
- **Etapa 1 completada**: Sanctum `v4.3.3` instalado con Composer; `HasApiTokens` aÃ±adido a `User`.
- `symfony/mime` actualizado de `v8.1.7` a `v8.1.10` (y `symfony/polyfill-mbstring` de `v1.43.0` a `v1.43.3`) para corregir el advisory CVE-2026-45070. `composer audit` ya no reporta vulnerabilidades.
- `config/sanctum.php` publicado con `expiration = 43200` minutos (30 dÃ­as). La expiraciÃ³n se aplica al autenticar; en la etapa 3 los tokens se crearÃ¡n ademÃ¡s con `expires_at` explÃ­cito a 30 dÃ­as.
- CORS actualizado a `GET, POST, DELETE, OPTIONS` para `api/*`.
- **Etapa 2 completada**: migraciones `add_role_to_users_table`, `create_favorites_table`, `create_blocked_items_table` y `create_personal_access_tokens_table`.
- Modelos `Favorite` y `BlockedItem`; `User` con `isAdmin()`, `favorites()` y `blockedItems()`.
- `role` es `varchar(16)` con valor por defecto `user`; sigue fuera de `$fillable` para impedir asignaciÃ³n masiva.
- `favorites` tiene FK `user_id` con `cascadeOnDelete` y Ãºnico `(user_id, type, item_id)`.
- `blocked_items` tiene FK nullable `blocked_by` con `set null` y Ãºnico `(type, item_id)`.
- `Favorite::MAX_PER_USER = 200`.
- Migraciones ejecutadas en MySQL (`explorador_planet_db`): usuarios, cache, jobs, tokens, rol, favoritos y bloqueos.
- VerificaciÃ³n transaccional: el rol por defecto es `user`; un token de prueba nace con `expires_at` a 30 dÃ­as; tras el rollback no quedaron usuarios de prueba.
- **Etapa 3 completada**: endpoints `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` y `GET /api/auth/me`.
- `RegisterRequest` valida nombre, email Ãºnico y contraseÃ±a de mÃ­nimo 8 caracteres con mayÃºsculas, minÃºsculas, nÃºmeros y confirmaciÃ³n; rechaza cualquier presencia de `role` con `422`.
- `LoginRequest` normaliza el email; las credenciales incorrectas devuelven `422` con el mensaje genÃ©rico `Credenciales incorrectas.`, sin revelar si el email existe.
- Los emails se normalizan a minÃºsculas en `prepareForValidation()` de ambos FormRequests.
- Rate limits nombrados en `AppServiceProvider`: `login` 5/min por email + IP y `register` 5/min por IP; al excederse responden `429` en JSON.
- `AuthController` crea cada token con `expires_at` explÃ­cito de 30 dÃ­as; `logout` revoca solo el token actual y responde `204`; `me` devuelve el usuario autenticado.
- `UserResource` expone Ãºnicamente `id`, `name`, `email` y `role`; nunca `password` ni tokens.
- `bootstrap/app.php` anula la redirecciÃ³n de invitados a `route('login')`, de modo que un `/api/*` sin token responde `401` JSON en lugar de `500`.
- Pruebas con curl: registro `201`, `role=admin` `422`, email duplicado `422`, contraseÃ±a dÃ©bil `422`, login `200`, contraseÃ±a incorrecta `422`, intentos 1-5 `422` y el sexto `429`, `/me` con token `200`, `/me` sin token `401`, ruta inexistente `404` JSON, logout `204` y `/me` con token revocado `401`.
- VerificaciÃ³n en MySQL del usuario de prueba: `role=user`, email almacenado en minÃºsculas, contraseÃ±a bcrypt (no texto plano), `password_check=true` y token con `expires_at=2026-12-01 05:07:07` (~30 dÃ­as).
- Limpieza final: 1 usuario de prueba eliminado, 0 usuarios y 0 tokens de prueba restantes.
- **Comentarios**: el cÃ³digo de las etapas 1-3 quedÃ³ comentado en espaÃ±ol (auth, modelos, migraciones, limitadores, rutas y bootstrap). La convenciÃ³n queda registrada en `AGENTS.md`.
- **Etapa 4 completada**: `config/admin.php` lee `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`; `.env.example` incluye las tres variables vacÃ­as.
- Comando `admin:create`: comprueba que las variables existan, valida email y contraseÃ±a (mÃ­nimo 8, mayÃºsculas, minÃºsculas y nÃºmeros), crea el usuario o actualiza el existente por email, asigna `role=admin` y nunca imprime la contraseÃ±a.
- Middleware `admin` (`EnsureUserIsAdmin`) registrado como alias en `bootstrap/app.php`; si el usuario autenticado no es admin responde `403` JSON con `{"message":"Solo administradores."}`.
- `phpunit.xml` ya no usa SQLite. En la etapa 4b se fijÃ³ `DB_CONNECTION=mysql` y `DB_DATABASE=explorador_planet_test`; el resto de credenciales sale de `.env`. `AdminMiddlewareTest` usa `DatabaseTransactions` y define una ruta temporal dentro del test, sin aÃ±adir rutas de prueba a `routes/api.php`.
- `php artisan test`: 5 tests y 8 aserciones aprobadas en la etapa 4. En 4b la suite quedÃ³ en 6 tests y 9 aserciones, incluida una comprobaciÃ³n de que la base activa es `explorador_planet_test`.
- Prueba con curl de la etapa 4: `admin:create` creÃ³ y luego actualizÃ³ `admin@example.com`; login `200`; `/api/auth/me` devolviÃ³ `role=admin`; el registro pÃºblico con `role=admin` siguiÃ³ devolviendo `422`. Ese usuario de prueba se eliminÃ³ en 4b.
- VerificaciÃ³n MySQL de la etapa 4: `id=5`, `role=admin`, `password_plaintext=false`, `password_algo=bcrypt`, `password_hash_length=60`, `password_check=true`, `users_total=1` (usuario de prueba ya eliminado).
- El `.env` local conserva temporalmente `ADMIN_PASSWORD`; debe eliminarse despuÃ©s de crear el administrador real.
- **Etapa 4b completada**: se ejecutÃ³ `php artisan admin:create` con los datos reales del `.env` y se creÃ³ el administrador real (email distinto de `example.com`). El primer intento fallÃ³ porque la contraseÃ±a no cumplÃ­a mayÃºsculas/minÃºsculas; se corrigiÃ³ en `.env` y el segundo intento fue correcto.
- Se eliminÃ³ `admin@example.com` y sus 2 tokens. VerificaciÃ³n final en MySQL: `admin_count=1`, `admin_example_count=0`, `users_total=1`; el Ãºnico admin tiene `role=admin` y email real del `.env`.
- Los tests se aislaron en MySQL `explorador_planet_test`: se creÃ³ la base, se aplicaron 7 migraciones (`migrate_exit=0`) y `php artisan test` pasÃ³ con 6 tests y 9 aserciones.
- La cuenta de usuarios de `explorador_planet_db` se mantuvo en 1 antes y despuÃ©s de las migraciones y tests; la suite no tocÃ³ producciÃ³n.
- Se aÃ±adiÃ³ a `AdminMiddlewareTest` la comprobaciÃ³n `DB::connection()->getDatabaseName() === 'explorador_planet_test'`.
- Los scripts temporales de creaciÃ³n/migraciÃ³n/verificaciÃ³n se eliminaron despuÃ©s de usarlos.
- **Etapa 5 completada**: endpoints `GET`, `POST` y `DELETE /api/favorites` con `auth:sanctum`; listado del usuario autenticado, mÃ¡s recientes primero, ocultando los `(type, itemId)` presentes en `blocked_items`.
- `FavoriteController` crea favoritos mediante la relaciÃ³n del usuario autenticado, nunca acepta `user_id` del body y responde `201`; `DELETE` responde `204` y usa el mismo `404` para favorito ajeno o inexistente.
- `StoreFavoriteRequest` valida `type` tv/radio, `itemId`/`name` de mÃ¡ximo 255, `country` de 2 letras normalizado a mayÃºsculas y `streamUrl`/`logo` solo con esquemas `http`/`https`; rechaza con `422` duplicados, lÃ­mite de 200 e items bloqueados.
- `FavoriteResource` expone `id`, `type`, `itemId`, `name`, `country`, `streamUrl` y `logo`.
- `FavoriteTest` cubre alta, listado, duplicado, lÃ­mite de 200, `javascript:`, item bloqueado, favorito oculto, borrado propio, borrado ajeno/inexistente y 401. La suite quedÃ³ en 17 tests.
- **Etapa 6 completada**: endpoints `GET`, `POST` y `DELETE /api/admin/blocked` bajo `auth:sanctum` + `admin`, con `whereNumber('id')` en el borrado; listado mÃ¡s recientes primero, alta `201`, borrado `204` y `404` JSON para id inexistente.
- `AdminBlockedItemController` asigna `blocked_by` desde el administrador autenticado mediante `blockedItems()`, nunca desde el body.
- `StoreBlockedItemRequest` valida `type` tv/radio, `itemId` de mÃ¡ximo 255 y `reason` obligatorio de mÃ¡ximo 255; un duplicado de `(type, itemId)` responde `422` con mensaje en espaÃ±ol.
- `BlockedItemResource` expone `id`, `type`, `itemId`, `reason`, `blockedBy`, `createdAt` y `updatedAt` en camelCase; las fechas se serializan en ISO 8601.
- `AdminBlockedItemTest` cubre 401 sin token, 403 con usuario normal, alta, listado, duplicado, type invÃ¡lido, reason vacÃ­o, borrado y borrado inexistente. `php artisan test`: 27 tests y 111 aserciones aprobadas.
- **Etapa 7 completada**: `BlockedItemFilter` (`app/Support/BlockedItemFilter.php`) elimina de una lista normalizada los ids presentes en `blocked_items` para un tipo dado, con una sola consulta `whereIn` por peticiÃ³n.
- `TvController` aplica el filtro de tipo `tv` a `/tv` y `/tv/adult`; `RadioController` aplica el filtro de tipo `radio` sobre el id de la emisora. En ambos casos se ejecuta despuÃ©s de leer la cachÃ© y antes de construir el Resource.
- No se modificaron `IptvOrgService`, `RadioBrowserService`, sus cachÃ©s, el formato JSON ni los cÃ³digos HTTP existentes. Si falla la consulta a `blocked_items`, la excepciÃ³n se propaga y el endpoint responde error en lugar de servir contenido sin filtrar.
- `BlockedContentFilterTest` simula iptv-org y Radio Browser con `Http::fake`, aÃ­sla la cachÃ© de archivo y cubre TV, TV adulto, radio, desbloqueo, bloqueo de radio que no afecta a TV, cachÃ© caliente y una sola consulta a `blocked_items`. Resultado: 7 tests y 29 aserciones.
- Prueba real con curl sobre `/api/countries/MX/tv`: 172 canales antes, 171 con `15TV.mx` bloqueado y 172 tras desbloquear. Se usÃ³ un token temporal de admin, se eliminÃ³ el bloqueo y el token, y se retiraron los scripts temporales.
- Suite completa tras la etapa 7: 34 tests y 140 aserciones aprobadas.
- **Etapa 8 completada**: `php artisan test` pasÃ³ con 34 tests y 140 aserciones; `php artisan route:list` muestra 18 rutas y ninguna ruta de prueba. Las rutas ajenas a la aplicaciÃ³n son las de framework: `GET /up`, `GET /sanctum/csrf-cookie` y `GET/PUT /storage/{path}`.
- `api/.env.example` y `api/AGENTS.md` quedaron revisados con las variables y los pasos de instalaciÃ³n desde cero, incluida la creaciÃ³n de `explorador_planet` y `explorador_planet_test` y la migraciÃ³n de la base de test.
- **DocumentaciÃ³n final**: `api/README.md` reescrito en espaÃ±ol con puesta en marcha, comprobaciones, tests, endpoints, formatos de respuesta, funcionamiento interno, pendientes y problemas comunes; `README.md` de la raÃ­z actualizado como presentaciÃ³n del proyecto.

## En curso

- Servidor de desarrollo `php artisan serve` activo en http://127.0.0.1:8000 (health check en `/up`).
- Etapas 1-8 completadas. Backend cerrado; el trabajo restante estÃ¡ en `Pendiente`.

## Hecho

- **Radio â€” hecho**: endpoints, integraciÃ³n con Radio Browser, cachÃ© de 6 h y filtro de bloqueos.
- **TV â€” hecho**: endpoints regular y adulto, integraciÃ³n con iptv-org, cachÃ© de 6 h y filtro de bloqueos.
- **Usuarios â€” hecho**: registro, login, logout, `/me`, Sanctum, expiraciÃ³n de tokens y rate limits.
- **Favoritos â€” hecho**: alta, listado, borrado, lÃ­mite de 200 y ocultaciÃ³n de bloqueados.
- **Administrador â€” hecho**: `admin:create`, middleware `admin` y administrador real creado.
- **Bloqueos â€” hecho**: CRUD administrativo, resource y filtrado en favoritos, TV y radio.
- Estructura base de documentaciÃ³n del proyecto.
- `README.md` con la descripciÃ³n del proyecto.
- `AGENTS.md` en la raÃ­z con contexto, flujo de datos, estructura y reglas de trabajo.
- `AGENTS.md` locales en `api/` y `front/`.
- `.gitignore` inicial para el entorno Laravel + front.
- Proyecto Laravel 13.39 limpio instalado en `api/` (PHP 8.4), en modo API: solo `routes/api.php`, sin rutas web, vistas ni assets de frontend.
- `api/.env.example` configurado para MySQL (base `explorador_planet`). Sin migraciones ejecutadas ni tablas propias.
- Servidor de desarrollo levantado con `php artisan serve`; `/up` responde 200.
- Endpoints de ejemplo: `GET /api/countries/{code}/radio` y `/tv`.
- Un controlador por mÃ³dulo (`RadioController`, `TvController`); TV y radio usan datos reales.
- API Resources: `RadioStationResource` y `TvChannelResource`.
- Services: `RadioBrowserService` e `IptvOrgService` implementados.
- CORS habilitado en `config/cors.php` para `api/*`.
- ValidaciÃ³n de `{code}`: exactamente 2 letras; si no, `422` con mensaje claro en espaÃ±ol.
- Pruebas con curl de los endpoints (MX y cÃ³digos invÃ¡lidos).
- MÃ³dulo de radio conectado a Radio Browser: `RadioBrowserService` consulta `/json/stations/bycountrycodeexact/{code}` con `hidebroken=true`, `order=votes`, `reverse=true` y `limit=50`.
- `RadioBrowserService` usa un User-Agent propio, timeout de conexiÃ³n y respuesta de 5 s, y rotaciÃ³n de servidores (descubrimiento por DNS de `all.api.radio-browser.info` y respaldo `de1`/`de2`, en orden aleatorio).
- NormalizaciÃ³n de emisoras: `stationuuid`â†’`id`, `name` con `trim`, `countrycode`â†’`country`, `url_resolved`â†’`streamUrl`, `favicon`â†’`logo` y `tags` separadas por coma, sin duplicados y con mÃ¡ximo de 5.
- CachÃ© de radio de 6 horas por paÃ­s en el store `file`, con clave `radio-browser:stations:{CODE}`. TambiÃ©n se cachea el resultado vacÃ­o para no repetir consultas.
- `RadioController` ya no usa mocks: si todos los servidores fallan responde `502` con `message` y `error: radio_browser_unavailable`; si el paÃ­s no tiene emisoras responde `200` con `data: []`.
- Mocks de radio eliminados.
- Pruebas con curl del mÃ³dulo de radio: PE y CO devuelven 50 emisoras; BV, TK y ZZ devuelven `200` con `data: []`; MEX y 1 devuelven `422`; fallo simulado de todos los servidores devuelve `502` y la recuperaciÃ³n posterior vuelve a `200`. CachÃ© verificada con expiraciÃ³n de ~6 h.
- MÃ³dulo de TV conectado a iptv-org: `IptvOrgService` descarga `channels.json`, `streams.json`, `blocklist.json` y `logos.json` con timeout de 30 s, procesando un archivo cada vez y liberando cada array con `unset` antes de cargar el siguiente.
- Filtros de TV: excluye canales cerrados (`closed`), canales del blocklist, streams con `referrer` o `user_agent`, y separa adultos. Prefiere HTTPS sin descartar HTTP y elige el mejor stream por calidad.
- TV normalizada al contrato con `id`, `name`, `country`, `streamUrl`, `logo`, `category`, `source` (`iptv-org`) y `secure` (booleano segÃºn HTTPS).
- Logos tomados de `logos.json`: se prefiere `in_use: true`, `feed: null` y mayor Ã¡rea.
- CategorÃ­a: primera distinta de `general`; si todas son `general`, se usa `general`.
- Endpoint `/api/countries/{code}/tv` devuelve solo canales no adultos; `/api/countries/{code}/tv/adult` devuelve los adultos. Ambos comparten contrato.
- CachÃ© de TV de 6 h por paÃ­s en el store `file`, con claves `iptv:tv:{CODE}` e `iptv:tv:adult:{CODE}`. Los fallos no se cachean.
- Si falla la descarga de iptv-org, la API responde `502` con `message` y `error: iptv_org_unavailable`.
- Pruebas de TV: MX 172 canales, ES 216, CO 122, ZZ vacÃ­o, MEX `422` y MX adulto vacÃ­o. Primera llamada a MX 13,61 s y segunda 0,33 s (cachÃ©).
- Pico de memoria medido al construir la lista de TV: `98.566.144` bytes (94,0 MiB) con `memory_get_peak_usage(true)`.
- Fallo simulado de descarga de iptv-org: la API responde `502` con `iptv_org_unavailable` y no deja nada en cachÃ©.
- Tres streams HTTPS de MX verificados con `curl -I`: 8NTV (200), AcustikTV (200) y AlcanceTV (200); 15TV fallÃ³ con HTTP 000 y se descartÃ³ de la muestra.
- **Etapa 1 completada**: Sanctum `v4.3.3` instalado con Composer; `HasApiTokens` aÃ±adido a `User`.
- `symfony/mime` actualizado de `v8.1.7` a `v8.1.10` (y `symfony/polyfill-mbstring` de `v1.43.0` a `v1.43.3`) para corregir el advisory CVE-2026-45070. `composer audit` ya no reporta vulnerabilidades.
- `config/sanctum.php` publicado con `expiration = 43200` minutos (30 dÃ­as). La expiraciÃ³n se aplica al autenticar; en la etapa 3 los tokens se crearÃ¡n ademÃ¡s con `expires_at` explÃ­cito a 30 dÃ­as.
- CORS actualizado a `GET, POST, DELETE, OPTIONS` para `api/*`.
- **Etapa 2 completada**: migraciones `add_role_to_users_table`, `create_favorites_table`, `create_blocked_items_table` y `create_personal_access_tokens_table`.
- Modelos `Favorite` y `BlockedItem`; `User` con `isAdmin()`, `favorites()` y `blockedItems()`.
- `role` es `varchar(16)` con valor por defecto `user`; sigue fuera de `$fillable` para impedir asignaciÃ³n masiva.
- `favorites` tiene FK `user_id` con `cascadeOnDelete` y Ãºnico `(user_id, type, item_id)`.
- `blocked_items` tiene FK nullable `blocked_by` con `set null` y Ãºnico `(type, item_id)`.
- `Favorite::MAX_PER_USER = 200`.
- Migraciones ejecutadas en MySQL (`explorador_planet_db`): usuarios, cache, jobs, tokens, rol, favoritos y bloqueos.
- VerificaciÃ³n transaccional: el rol por defecto es `user`; un token de prueba nace con `expires_at` a 30 dÃ­as; tras el rollback no quedaron usuarios de prueba.
- **Etapa 3 completada**: endpoints `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` y `GET /api/auth/me`.
- `RegisterRequest` valida nombre, email Ãºnico y contraseÃ±a de mÃ­nimo 8 caracteres con mayÃºsculas, minÃºsculas, nÃºmeros y confirmaciÃ³n; rechaza cualquier presencia de `role` con `422`.
- `LoginRequest` normaliza el email; las credenciales incorrectas devuelven `422` con el mensaje genÃ©rico `Credenciales incorrectas.`, sin revelar si el email existe.
- Los emails se normalizan a minÃºsculas en `prepareForValidation()` de ambos FormRequests.
- Rate limits nombrados en `AppServiceProvider`: `login` 5/min por email + IP y `register` 5/min por IP; al excederse responden `429` en JSON.
- `AuthController` crea cada token con `expires_at` explÃ­cito de 30 dÃ­as; `logout` revoca solo el token actual y responde `204`; `me` devuelve el usuario autenticado.
- `UserResource` expone Ãºnicamente `id`, `name`, `email` y `role`; nunca `password` ni tokens.
- `bootstrap/app.php` anula la redirecciÃ³n de invitados a `route('login')`, de modo que un `/api/*` sin token responde `401` JSON en lugar de `500`.
- Pruebas con curl: registro `201`, `role=admin` `422`, email duplicado `422`, contraseÃ±a dÃ©bil `422`, login `200`, contraseÃ±a incorrecta `422`, intentos 1-5 `422` y el sexto `429`, `/me` con token `200`, `/me` sin token `401`, ruta inexistente `404` JSON, logout `204` y `/me` con token revocado `401`.
- VerificaciÃ³n en MySQL del usuario de prueba: `role=user`, email almacenado en minÃºsculas, contraseÃ±a bcrypt (no texto plano), `password_check=true` y token con `expires_at=2026-12-01 05:07:07` (~30 dÃ­as).
- **Limpieza final**: 1 usuario de prueba eliminado, 0 usuarios y 0 tokens de prueba restantes.
- **Etapa 4 completada**: `config/admin.php` lee `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`; `.env.example` incluye las tres variables vacÃ­as.
- Comando `admin:create`: comprueba que las variables existan, valida email y contraseÃ±a (mÃ­nimo 8, mayÃºsculas, minÃºsculas y nÃºmeros), crea el usuario o actualiza el existente por email, asigna `role=admin` y nunca imprime la contraseÃ±a.
- Middleware `admin` (`EnsureUserIsAdmin`) registrado como alias en `bootstrap/app.php`; si el usuario autenticado no es admin responde `403` JSON con `{"message":"Solo administradores."}`.
- `phpunit.xml` ya no usa SQLite. En la etapa 4b se fijÃ³ `DB_CONNECTION=mysql` y `DB_DATABASE=explorador_planet_test`; el resto de credenciales sale de `.env`. `AdminMiddlewareTest` usa `DatabaseTransactions` y define una ruta temporal dentro del test, sin aÃ±adir rutas de prueba a `routes/api.php`.
- `php artisan test`: 5 tests y 8 aserciones aprobadas en la etapa 4. En 4b la suite quedÃ³ en 6 tests y 9 aserciones, incluida una comprobaciÃ³n de que la base activa es `explorador_planet_test`.
- Prueba con curl de la etapa 4: `admin:create` creÃ³ y luego actualizÃ³ `admin@example.com`; login `200`; `/api/auth/me` devolviÃ³ `role=admin`; el registro pÃºblico con `role=admin` siguiÃ³ devolviendo `422`. Ese usuario de prueba se eliminÃ³ en 4b.
- VerificaciÃ³n MySQL de la etapa 4: `id=5`, `role=admin`, `password_plaintext=false`, `password_algo=bcrypt`, `password_hash_length=60`, `password_check=true`, `users_total=1` (usuario de prueba ya eliminado).
- **Etapa 4b completada**: se ejecutÃ³ `php artisan admin:create` con los datos reales del `.env` y se creÃ³ el administrador real (email distinto de `example.com`). El primer intento fallÃ³ porque la contraseÃ±a no cumplÃ­a mayÃºsculas/minÃºsculas; se corrigiÃ³ en `.env` y el segundo intento fue correcto.
- Se eliminÃ³ `admin@example.com` y sus 2 tokens. VerificaciÃ³n final en MySQL: `admin_count=1`, `admin_example_count=0`, `users_total=1`; el Ãºnico admin tiene `role=admin` y email real del `.env`.
- Los scripts temporales de creaciÃ³n/migraciÃ³n/verificaciÃ³n se eliminaron despuÃ©s de usarlos.
- **Etapa 5 completada**: endpoints `GET`, `POST` y `DELETE /api/favorites` con `auth:sanctum`; listado del usuario autenticado, mÃ¡s recientes primero, ocultando los `(type, itemId)` presentes en `blocked_items`.
- `FavoriteController` crea favoritos mediante la relaciÃ³n del usuario autenticado, nunca acepta `user_id` del body y responde `201`; `DELETE` responde `204` y usa el mismo `404` para favorito ajeno o inexistente.
- `StoreFavoriteRequest` valida `type` tv/radio, `itemId`/`name` de mÃ¡ximo 255, `country` de 2 letras normalizado a mayÃºsculas y `streamUrl`/`logo` solo con esquemas `http`/`https`; rechaza con `422` duplicados, lÃ­mite de 200 e items bloqueados.
- `FavoriteResource` expone `id`, `type`, `itemId`, `name`, `country`, `streamUrl` y `logo`.
- `FavoriteTest` cubre alta, listado, duplicado, lÃ­mite de 200, `javascript:`, item bloqueado, favorito oculto, borrado propio, borrado ajeno/inexistente y 401. La suite quedÃ³ en 17 tests.
- **Etapa 6 completada**: endpoints `GET`, `POST` y `DELETE /api/admin/blocked` bajo `auth:sanctum` + `admin`, con `whereNumber('id')` en el borrado; listado mÃ¡s recientes primero, alta `201`, borrado `204` y `404` JSON para id inexistente.
- `AdminBlockedItemController` asigna `blocked_by` desde el administrador autenticado mediante `blockedItems()`, nunca desde el body.
- `StoreBlockedItemRequest` valida `type` tv/radio, `itemId` de mÃ¡ximo 255 y `reason` obligatorio de mÃ¡ximo 255; un duplicado de `(type, itemId)` responde `422` con mensaje en espaÃ±ol.
- `BlockedItemResource` expone `id`, `type`, `itemId`, `reason`, `blockedBy`, `createdAt` y `updatedAt` en camelCase; las fechas se serializan en ISO 8601.
- `AdminBlockedItemTest` cubre 401 sin token, 403 con usuario normal, alta, listado, duplicado, type invÃ¡lido, reason vacÃ­o, borrado y borrado inexistente. `php artisan test`: 27 tests y 111 aserciones aprobadas.
- **Etapa 7 completada**: `BlockedItemFilter` (`app/Support/BlockedItemFilter.php`) elimina de una lista normalizada los ids presentes en `blocked_items` para un tipo dado, con una sola consulta `whereIn` por peticiÃ³n.
- `TvController` aplica el filtro de tipo `tv` a `/tv` y `/tv/adult`; `RadioController` aplica el filtro de tipo `radio` sobre el id de la emisora. En ambos casos se ejecuta despuÃ©s de leer la cachÃ© y antes de construir el Resource.
- No se modificaron `IptvOrgService`, `RadioBrowserService`, sus cachÃ©s, el formato JSON ni los cÃ³digos HTTP existentes. Si falla la consulta a `blocked_items`, la excepciÃ³n se propaga y el endpoint responde error en lugar de servir contenido sin filtrar.
- `BlockedContentFilterTest` simula iptv-org y Radio Browser con `Http::fake`, aÃ­sla la cachÃ© de archivo y cubre TV, TV adulto, radio, desbloqueo, bloqueo de radio que no afecta a TV, cachÃ© caliente y una sola consulta a `blocked_items`. Resultado: 7 tests y 29 aserciones.
- Prueba real con curl sobre `/api/countries/MX/tv`: 172 canales antes, 171 con `15TV.mx` bloqueado y 172 tras desbloquear. Se usÃ³ un token temporal de admin, se eliminÃ³ el bloqueo y el token, y se retiraron los scripts temporales.
- Suite completa tras la etapa 7: 34 tests y 140 aserciones aprobadas.
- **Etapa 8 completada**: `php artisan test` pasÃ³ con 34 tests y 140 aserciones; `php artisan route:list` muestra 18 rutas y ninguna ruta de prueba. Las rutas ajenas a la aplicaciÃ³n son las de framework: `GET /up`, `GET /sanctum/csrf-cookie` y `GET/PUT /storage/{path}`.
- `api/.env.example` y `api/AGENTS.md` quedaron revisados con las variables y los pasos de instalaciÃ³n desde cero, incluida la creaciÃ³n de `explorador_planet` y `explorador_planet_test` y la migraciÃ³n de la base de test.
- **DocumentaciÃ³n final**: `api/README.md` reescrito en espaÃ±ol con puesta en marcha, comprobaciones, tests, endpoints, formatos de respuesta, funcionamiento interno, pendientes y problemas comunes; `README.md` de la raÃ­z actualizado como presentaciÃ³n del proyecto.

## En curso

- **Frontend**: construir el globo 3D y la interfaz en `front/`.
- **Comando de precalentamiento de cachÃ© de TV**: precalcular la cachÃ© por paÃ­s; la primera consulta de cada paÃ­s tarda unos 6 s.
- **Antes de publicar**:
  - `APP_DEBUG=false`.
  - CORS limitado al dominio del front.
  - Ajustar la memoria de PHP: el pico de TV es 94 MiB.
  - Resolver los streams `http://` en un front HTTPS.
  - Implementar recuperaciÃ³n de contraseÃ±a.
  - Publicar polÃ­tica de privacidad.
  - Decidir la monetizaciÃ³n de TV.

## Hecho

- **Frontend**: construir el globo 3D y la interfaz en `front/`.
  - âœ… Vite 5 + JavaScript vanilla (sin framework) configurado
  - âœ… globe.gl integrado con GeoJSON de Natural Earth 110m
  - âœ… Datos GeoJSON guardados en `front/public/countries/ne_110m_admin_0_countries.geojson` (488 KB, 177 features)
  - âœ… **LÃ³gica de cÃ³digos ISO-2 corregida** (sin campos `_EH`, usa `ISO_A2` â†’ `WB_A2` â†’ excepciones):
    1. Si `ISO_A2` tiene 2 letras y no es "-99", Ãºsalo
    2. Si no, si `WB_A2` (World Bank) tiene 2 letras y no es "-99", Ãºsalo
    3. Si no, busca en excepciones manuales: `{ "Norway": "NO" }`
    4. Si no hay nada, devuelve vacÃ­o
  - âœ… PaÃ­ses clicables: al hacer clic, se muestra nombre y cÃ³digo ISO-2 en panel lateral
  - âœ… PaÃ­s sin cÃ³digo ISO muestra: "Este territorio no tiene cÃ³digo de paÃ­s"
  - âœ… **Barra Radio/TV conectada**: pestaÃ±as arriba, carga de emisoras desde API, secciÃ³n "Reproduciendo", detener audio
  - âœ… Variables de entorno: `VITE_API_URL` leÃ­da con `import.meta.env`, nunca escrita en cÃ³digo
  - âœ… `.env` y `.env.example` creados en `front/`
  - âœ… `front/.env` y `front/node_modules` en `.gitignore` (archivo raÃ­z)
  - âœ… `front/AGENTS.md` actualizado con stack, puesta en marcha y reglas
  - âœ… `PROGRESS.md` actualizado con estado completo
  - âœ… `npm run build` exitoso (64ms, genera `dist/` con index.html, assets y countries/geojson)
  - âœ… Estructura de archivos correcta: index.html, main.js, main.css, .env, .env.example
- **Frontend â€” aspecto de planeta y movimiento suave (2026-11-11)**:
  - âœ… Texturas locales en `front/public/textures/` (copiadas de `node_modules/three-globe/example/img/`): `earth-blue-marble.jpg` (1.39 MiB) para `globeImageUrl`, `earth-topology.png` (369 KiB) para `bumpImageUrl`, `night-sky.png` (883 KiB) para `backgroundImageUrl`. Total â‰ˆ 2.6 MiB; no se copiÃ³ `clouds.png`.
  - âœ… AtmÃ³sfera: `showAtmosphere(true)`, `atmosphereColor('lightskyblue')`, `atmosphereAltitude(0.1)`.
  - âœ… PaÃ­ses: `polygonCapColor` casi transparente (alfa 0.10 base / 0.18 hover / 0.35 seleccionado), `polygonSideColor('rgba(0,0,0,0)')`, `polygonStrokeColor('rgba(160,190,255,0.25)')`, `polygonAltitude` 0.005/0.02/0.03 y `polygonsTransitionDuration(300)`.
  - âœ… Hover con `onPolygonHover` guardando el paÃ­s en `hoveredFeature` (no existe `polygonStrokeWidth`).
  - âœ… CÃ¡mara: `pointOfView({ lat, lng, altitude: 1.6 }, 1000)` al hacer clic; centro calculado con funciÃ³n propia sobre las coordenadas, corrigiendo antimeridiano.
  - âœ… Controles (`controls()` = OrbitControls): `enableDamping`, `dampingFactor = 0.08`, `minDistance = 150`, `maxDistance = 500`, `autoRotate = true`, `autoRotateSpeed = 0.3`; la rotaciÃ³n se pausa en el evento `'start'` y se reanuda 3 s despuÃ©s de `'end'`.
  - âœ… `renderer().setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
  - âœ… `npm run build` exitoso (1.06s); las tres texturas se copian a `dist/textures/`.
  - âš ï¸ Pendiente de verificaciÃ³n visual en navegador (aspecto y fluidez): no se pudo comprobar aquÃ­.
- **Frontend â€” mini reproductor de radio fijo (2026-11-11)**:
  - âœ… SecciÃ³n `.reproduciendo` eliminada por completo (markup y CSS); con ella desaparece el bug de `reproducingDiv` sin definir.
  - âœ… Mini reproductor fijo abajo a la izquierda, construido con `createElement`/`textContent`, visible aunque cambie el paÃ­s o el panel; se oculta al detener o al cambiar a TV.
  - âœ… Controles: pausar/reanudar, silenciar (`aria-pressed`), volumen (`input range`) y detener (`pause()` + `removeAttribute('src')` + `load()`), con `aria-label` dinÃ¡micos y `:focus-visible`.
  - âœ… Estados "Conectando...", "Reproduciendo" y "Esta emisora no responde". Los rechazos de `play()` con `AbortError` se ignoran; otros rechazos y el evento `error` del `<audio>` muestran el estado de error.
  - âœ… Volumen persistido en `localStorage` (clave `explorador-planet:volumen`) dentro de `try/catch`; al leerlo se valida que sea un nÃºmero entre 0 y 1 y, si no, se usa 0.7.
  - âœ… Logos reales con `<img loading="lazy" alt="">` solo si la URL empieza por `http://` o `https://`; si falta o falla la carga, se muestra ðŸ“».
  - âœ… Lista de emisoras como tarjetas (`.emisora`) con hover y marca `.activa` en la que suena; el `<p id="country-code">` se conserva para que el panel siga actualizÃ¡ndose sin errores.
  - âœ… `npm run build` exitoso (559 ms; CSS 3.37 kB, JS 1.985,45 kB). Solo el aviso conocido de chunk >500 kB.
  - âš ï¸ Sin verificar en navegador: reproducciÃ³n real de streams, persistencia del volumen entre recargas, aspecto del hover/foco y comportamiento con logos caÃ­dos.
- **Frontend â€” pestaÃ±a TV y reproductor fijo (2026-11-12)**:
  - âœ… `hls.js@1.7.4` instalado como Ãºnica dependencia nueva y cargado con `import('hls.js')` dinÃ¡mico (Vite genera un chunk aparte de 579,11 kB).
  - âœ… `cargarTv(iso2)` con `AbortController` propio; consume el contrato TV `{ data: [{ name, streamUrl, logo, category, secure }] }`.
  - âœ… Panel TV con estados "Cargando...", "Sin canales para este paÃ­s", error mostrando la URL intentada y "Este territorio no tiene cÃ³digo de paÃ­s"; tarjetas con logo real (respaldo ðŸ“º), nombre, categorÃ­a y aviso "Enlace no seguro" si `secure === false`.
  - âœ… Reproductor de TV fijo abajo a la izquierda (360 px, mÃ¡x. 90vw), separado del de radio, con `<video>`, pausar/reanudar, silenciar, volumen compartido con radio, pantalla completa del contenedor y detener.
  - âœ… Orden de reproducciÃ³n: hls.js si `Hls.isSupported()`, si no HLS nativo con `canPlayType('application/vnd.apple.mpegurl')`, si no estado de error. Mensaje: "Este canal no responde o no permite reproducirse desde el navegador".
  - âœ… Errores fatales de hls.js muestran el error y llaman a `destroy()`; cambiar de canal o detener tambiÃ©n destruyen la instancia anterior. `AbortError` y respuestas de peticiones viejas se ignoran.
  - âœ… Radio y TV mutuamente excluyentes; cambiar de pestaÃ±a detiene lo que estÃ© sonando. El clic de paÃ­s respeta la pestaÃ±a activa.
  - âœ… `npm run build` exitoso (1.01 s; hls.js separado en su propio chunk). Solo el aviso conocido de chunks >500 kB.
  - âš ï¸ Sin verificar en navegador: reproducciÃ³n real de streams HLS, ruta nativa en Safari/iOS, pantalla completa, aviso `secure`, CORS y contenido mixto HTTP/HTTPS.
- **Frontend â€” cuentas y favoritos (2026-11-13)**:
  - âœ… Botones "Mis favoritos" y "Entrar" en la barra. Con sesiÃ³n, el botÃ³n muestra el nombre y un menÃº con "Salir"; sin sesiÃ³n abre el modal.
  - âœ… Modal de login/registro construido con `createElement`/`textContent`, con `role="dialog"`, `aria-modal="true"`, cierre con Escape, foco inicial y retorno al botÃ³n de origen, `autocomplete` correcto y contraseÃ±as vaciadas tras cada intento.
  - âœ… Errores 422 bajo cada campo; mensaje fijo para 429 ("Demasiados intentos, espera un minuto") y mensaje distinto para fallo de red. El botÃ³n de enviar se deshabilita mientras dura la peticiÃ³n.
  - âœ… Token en `localStorage` (clave `explorador-planet:token`) dentro de `try/catch`; `GET /auth/me` al arrancar con 401 silencioso; 401 durante el uso cierra la sesiÃ³n local y muestra "Tu sesiÃ³n terminÃ³, vuelve a entrar".
  - âœ… `POST /auth/logout` y limpieza local en `finally`; las peticiones de favoritos en curso se invalidan con un contador de sesiÃ³n y un `AbortController` para la lista.
  - âœ… Corazones con `aria-label` y `aria-pressed` en tarjetas de radio y TV. Sin sesiÃ³n abren el modal; con sesiÃ³n usan `POST /favorites` o `DELETE /favorites/{id}`.
  - âœ… El `country` sale del item (con respaldo en el paÃ­s seleccionado) y se valida como 2 letras mayÃºsculas antes de enviarlo. Los errores `errors.itemId` y `errors.favorite` se muestran al usuario.
  - âœ… Al marcar/quitar solo se actualiza el botÃ³n y el mapa en memoria (`type:itemId` -> favorito); no se re-renderiza la lista.
  - âœ… SecciÃ³n "Mis favoritos" en el panel con estados de cargando, vacÃ­o, error y lista; cada tarjeta reproduce con el reproductor de su tipo e incluye corazÃ³n para quitarla.
  - âœ… `node --check front/main.js` correcto. `npm run build` exitoso (1.72 s; CSS 8.50 kB, JS 2.010,13 kB, hls.js en chunk aparte). Solo el aviso conocido de chunks >500 kB.
  - âœ… Prueba de humo en navegador con API simulada: modal, 422, 429, fallo de red, login, carga de favoritos, alta/baja de corazÃ³n, lista de favoritos y logout.
  - âš ï¸ Sin verificar contra la API real: login/registro con MySQL, lÃ­mites 429 reales, 401 reales, CORS y reproducciÃ³n de streams guardados como favoritos.
- **Frontend â€” refactor modular (2026-11-16)**:
  - âœ… `front/main.js` dividido en mÃ³dulos ES dentro de `front/src/` sin cambiar el comportamiento visible. `main.js` queda como punto de entrada con imports e `init()`.
  - âœ… MÃ³dulos: `estado`, `registro`, `utils`, `paises`, `api`, `radio`, `tv`, `panel`, `favoritos`, `auth`, `modal-auth`, `cuenta`, `globo`, `toolbar`, `reproductor-radio` y `reproductor-tv`.
  - âœ… El estado compartido se lee y escribe con `leerEstado`/`escribirEstado`; el Map de favoritos se expone con `mapaFavoritos()` y solo se muta, nunca se reasigna.
  - âœ… Sin efectos secundarios al importar: los mÃ³dulos no crean DOM, no registran eventos y no leen `localStorage`; todo ocurre en funciones que llama `init()` en el orden original.
  - âœ… Ciclos rotos con `src/registro.js`: radio y TV se detienen mutuamente sin importarse, y auth notifica los cambios de sesiÃ³n a cuenta. El 401 de `api.js` se inyecta con `configurarManejador401` y el modal de favoritos con `configurarAperturaAuth`.
  - âœ… Se eliminÃ³ el Ãºnico `console.log('Modo cambiado a:', tab)`; no se cambiÃ³ ningÃºn id de `index.html` ni clase de `main.css`.
  - âœ… Se aÃ±adiÃ³ `eslint@10.14.0` (versiÃ³n publicada el 2026-10-30, mÃ¡s de 14 dÃ­as antes) como devDependency fijada, con `front/eslint.config.js` limitado a `no-undef` y `no-unused-vars` para navegador y mÃ³dulos ES. Un build exitoso no detecta variables sin definir; eslint sÃ­.
  - âœ… Tras cada paso: `node --check`, `npx eslint main.js src` y `npm run build` correctos, con solo el aviso conocido de chunks >500 kB. Commits locales por paso, sin push.
  - âš ï¸ Sin verificar en navegador ni contra la API real despuÃ©s del refactor: clics, reproducciÃ³n, cuentas, favoritos y modal.
- **Frontend â€” panel de administrador (2026-11-17)**:
  - âœ… Nuevo mÃ³dulo `front/src/admin.js` (botÃ³n "Admin", botÃ³n "Bloquear" por tarjeta y formulario de bloqueo) y `front/src/admin-bloqueos.js` (panel "Bloqueos"), separados para no superar ~500 lÃ­neas por archivo y sin dependencias circulares (`admin.js` â†’ `admin-bloqueos.js`; ninguno importa `admin.js`).
  - âœ… El botÃ³n "Admin" se crea desde JS en la barra (antes del menÃº de cuenta) solo si `usuarioActual.role === "admin"` (rol de `/auth/me` o del login, nunca de localStorage) y se retira al cerrar sesiÃ³n o cambiar de usuario.
  - âœ… Visibilidad de los botones "Bloquear": la clase `es-admin` en `<body>` se activa/desactiva en cada cambio de sesiÃ³n (`alCambiarSesion`), asÃ­ las tarjetas ya dibujadas muestran u ocultan su botÃ³n sin reconstruirse.
  - âœ… BotÃ³n "Bloquear" en cada tarjeta de radio y TV (texto literal, `aria-label="Bloquear {nombre}"`), mismo patrÃ³n que el corazÃ³n y con `preventDefault`/`stopPropagation` para no reproducir.
  - âœ… Formulario en modal (`role="dialog"`, `aria-modal`, foco inicial, Escape, trampa de foco) con motivo obligatorio y `maxlength=255`. Un solo modal: no se abre si el de auth estÃ¡ visible. Al cerrar, el foco vuelve al botÃ³n que lo abriÃ³.
  - âœ… `POST /admin/blocked` con `type` e `itemId` de la tarjeta. 422 bajo el campo (`errors.reason` o `errors.itemId`, incluido el duplicado "Este contenido ya estÃ¡ bloqueado."), 403 como "No tienes permisos de administrador" sin cerrar sesiÃ³n, 401 lo maneja `api.js` como el resto.
  - âœ… Al bloquear: se quita la tarjeta, se detiene el reproductor solo si la URL en curso coincide con la de la tarjeta (getters `urlRadioSonando`/`urlTvSonando`) y se borra del `Map` local de favoritos.
  - âœ… Panel "Bloqueos" en el sidebar (como "Mis favoritos") con estados de cargando, vacÃ­o y error; filas con tipo, `itemId`, motivo y fecha legible (`toLocaleString`, sin librerÃ­as) y botÃ³n "Desbloquear" con `window.confirm` que hace `DELETE` y quita la fila.
  - âœ… Doble envÃ­o bloqueado (botones deshabilitados durante la peticiÃ³n); respuestas atrasadas ignoradas con `AbortController` + contador y comprobaciÃ³n de que el panel sigue visible.
  - âœ… Todo con `createElement`/`textContent` (sin `innerHTML` con datos de la API), sin dependencias nuevas y con estilos nuevos coherentes (fondo oscuro, tarjetas translÃºcidas, acento dorado).
  - âœ… Tras cada paso: `node --check` de lo tocado, `npx eslint main.js src` y `npm run build` correctos (141 mÃ³dulos; CSS 11,82 kB). Solo el aviso conocido de chunks >500 kB. Tres commits locales, sin push.
  - âš ï¸ Sin verificar en navegador ni contra la API real: flujo completo con token de admin, 422/403/401 reales, desbloqueo y parada del reproductor.
- **Entorno â€” Skills de OpenCode instaladas (2026-11-11)**: se instalaron de forma global (usuario, no por proyecto) las Skills `frontend-design` (oficial de Anthropic, `anthropics/skills`) y `frontend-design-systems` (`composio-community/opencode-skills`), mediante el CLI `skills` con `-g -a opencode`. Quedan en `~\.agents\skills\`, que OpenCode detecta automÃ¡ticamente, asÃ­ que estarÃ¡n disponibles en cualquier proyecto. No se modificÃ³ ninguna configuraciÃ³n existente del repositorio. Relevantes para el trabajo pendiente del frontend (`front/`).

## En curso

- **Frontend**: globo con aspecto de planeta, mÃ³dulos Radio y TV conectados, cuentas y favoritos integrados, con reproductores fijos separados
- **Verificar en navegador**: texturas, atmÃ³sfera, hover, vuelo de cÃ¡mara, damping y rotaciÃ³n deben verse en http://localhost:5173 al correr `npm run dev`
  - NOTA: `npm run build` confirma que los archivos son vÃ¡lidos, pero el aspecto y la fluidez requieren revisiÃ³n visual
  - Para probar: correr `npm run dev` en `front/` y visitar http://localhost:5173

## Pendiente

- **Bloque 7 â€” sombras**: las sombras siguen literales en `rgba()` (`componentes.css`, `modales.css` y `reproductor.css`, incluido el scrim de `modales.css`); tokenizarlas o justificar sus valores en ese bloque (deuda anotada en el bloque 0, decisiÃ³n D6).
- **Bloques 3-11 del rediseÃ±o**: seguir `docs/diseno/DISENO.md` Â§12, un commit local por bloque y parada tras cada uno (bloques 0, 1 y 2 hechos; siguiente: 3, reproductor y C1).
- **Probar clics en el globo, reproducciÃ³n de audio/video y controles de ambos reproductores** en navegador real
- **Probar cuentas y favoritos contra la API real**: login/registro, 422 por campo, 429, 401 de sesiÃ³n caducada, lÃ­mite de 200 y CORS
- **Probar favoritos de radio y TV**: alta/baja del corazÃ³n, lista "Mis favoritos" y reproducciÃ³n desde esa secciÃ³n
- **Probar canales HLS** en Chrome/Firefox (hls.js) y Safari/iOS (ruta nativa), incluida la pantalla completa
- **Probar persistencia del volumen** entre recargas y el fallback ðŸ“»/ðŸ“º cuando un logo no carga
- **Probar el panel de administrador en navegador y con la API real**: botÃ³n solo con rol admin, bloqueo (201/422 duplicado/403), panel "Bloqueos", desbloqueo y parada del reproductor si el contenido bloqueado estaba sonando
- **Decidir el control de volumen del reproductor**: slider robusto solo o slider + botones âˆ’/+ (hoy solo hay slider)
- **Probar en dispositivo real**: giro a paisaje al entrar en pantalla completa (Android), `webkitEnterFullscreen` (iPhone) y respeto de `safe-area-inset-*`
- **Valorar el botÃ³n +18** en una etapa posterior (hoy no existe)
- **RevisiÃ³n visual**: texturas, atmÃ³sfera, hover de paÃ­ses, vuelo de cÃ¡mara y lÃ­mites de zoom
- **LÃ­mite conocido**: algunos streams HTTP pueden ser bloqueados como contenido mixto si el front se sirve por HTTPS

## Decisiones y problemas

### Decisiones

- El proyecto se separa en `api/` (Laravel) y `front/` (globo 3D) como partes independientes del repositorio.
- La api es **solo API**: no sirve vistas ni assets del front.
- Todo dato externo pasa por la api antes de llegar al front. El front no consume fuentes externas directamente.
- La documentaciÃ³n se escribe en espaÃ±ol.
- `api/` usa Laravel 13 en modo API puro: rutas solo en `routes/api.php`, sin `routes/web.php`, vistas ni assets. Sanctum instalado para tokens Bearer; sin Breeze ni Jetstream.
- MySQL es la base de datos del proyecto. La base local `explorador_planet_db` ya tiene las migraciones ejecutadas; las credenciales viven en `api/.env` y no se versionan.
- CachÃ© y sesiones usan el driver `file`, y las colas `sync`. Las migraciones propias ya existen y se ejecutaron.
- Se conservan las migraciones por defecto de Laravel (users, cache, jobs) y se aÃ±adieron las de Sanctum, rol, favoritos y bloqueos.
- El health check nativo de Laravel en `/up` se usa para verificar que el servicio estÃ¡ vivo.
- Los endpoints de mÃ³dulos son `GET /api/countries/{code}/radio` y `/tv`, con un controlador invocable por mÃ³dulo.
- El cÃ³digo de paÃ­s se normaliza a mayÃºsculas y debe ser exactamente 2 letras ASCII; si no, la api responde `422` con `message` y `errors.code`.
- Las respuestas usan API Resources y van envueltas en `data` (lista para TV y radio).
- CORS permite `GET`, `POST`, `DELETE` y `OPTIONS` desde cualquier origen para `api/*`.
- Radio Browser es la fuente del mÃ³dulo de radio. Se consulta el endpoint por cÃ³digo de paÃ­s exacto y se piden solo emisoras no rotas, ordenadas por votos descendente y con un mÃ¡ximo de 50.
- El servicio de radio se identifica con un User-Agent propio (`ExploradorPlanet/1.0`) y aplica un timeout de 5 s por intento de servidor.
- La rotaciÃ³n de servidores de radio combina descubrimiento DNS y servidores de respaldo, en orden aleatorio, y prueba el siguiente servidor ante error HTTP, respuesta no vÃ¡lida o excepciÃ³n.
- La respuesta de Radio Browser se normaliza al contrato de radio antes de cachearse, de modo que el front no depende del formato externo.
- Las etiquetas de radio se separan por coma, se recortan, se deduplican y se limitan a 5; los campos de texto se recortan y los ausentes se devuelven como cadena vacÃ­a.
- La cachÃ© de radio es de 6 h por paÃ­s en el store `file`; se cachean tambiÃ©n los resultados vacÃ­os. Un fallo total de la fuente no se cachea.
- Si todos los servidores de radio fallan, la api responde `502` con un JSON claro; si el paÃ­s no tiene emisoras, responde `200` con `data: []`. Los fallos de cada servidor se registran con `Log::warning`.
- iptv-org es la fuente del mÃ³dulo de TV: `channels.json` aporta canal, paÃ­s, categorÃ­as, `is_nsfw` y `closed`; `streams.json` aporta URL, calidad, `referrer` y `user_agent`; `blocklist.json` aporta canales bloqueados; `logos.json` aporta los logos.
- La fuente **no tiene un campo `isOfficial`** (ni en canales ni en streams). No se deriva ni se inventa: se aÃ±ade `source: "iptv-org"` como trazabilidad de origen, no como garantÃ­a de autorizaciÃ³n.
- El contrato de TV aÃ±ade `source` y `secure`; `secure` es `true` si `streamUrl` empieza por `https://`.
- Procesar iptv-org un archivo a la vez y liberar cada array con `unset` mantiene el pico de memoria en 94,0 MiB, dentro del lÃ­mite de 128 MB.
- La cachÃ© de TV es de 6 h por paÃ­s, separada para adultos y no adultos, y se construye una sola vez por TTL; los fallos de descarga no se cachean.
- Si iptv-org falla, la api responde `502` con `iptv_org_unavailable`; un paÃ­s sin canales responde `200` con `data: []`.
- El endpoint `/tv/adult` existe y estÃ¡ separado de `/tv`, pero **casi siempre devolverÃ¡ `data: []`**: solo hay 2 canales NSFW con stream en todo el dataset de iptv-org y ninguno estÃ¡ en MX, ES o CO.
- **VerificaciÃ³n de streams**: el comando `streams:check` no usa `->timeout()` porque los eventos del scheduler de Laravel 13.39 no exponen ese mÃ©todo; se apoya en un tope interno de 40 minutos y en el mutex de `withoutOverlapping(50)`.
- **Geobloqueo (decisiÃ³n pendiente)**: el resultado de `streams:check` depende del paÃ­s desde donde se ejecuta el servidor. Un stream etiquetado `Geo-blocked` puede responder desde una regiÃ³n y fallar desde otra. Antes de publicar hay que decidir si el servidor se ubica en una regiÃ³n representativa o si esos streams se tratan aparte. No se implementa ahora.
- La autenticaciÃ³n usarÃ¡ Sanctum con tokens Bearer; no habrÃ¡ autenticaciÃ³n por cookies ni CSRF de SPA.
- Los tokens de Sanctum expiran a los 30 dÃ­as. La configuraciÃ³n central es `sanctum.expiration = 43200`; ademÃ¡s, cada token creado en la etapa 3 recibe `expires_at` explÃ­cito de 30 dÃ­as.
- Las rutas `POST /auth/register` y `POST /auth/login` son pÃºblicas; `POST /auth/logout` y `GET /auth/me` usan `auth:sanctum`.
- Las respuestas de registro y login usan `{"data":{"user":{...},"token":"..."}}`; `/me` usa `{"data":{...}}` y logout responde `204` sin cuerpo.
- La contraseÃ±a se valida con mÃ­nimo 8 caracteres, mayÃºsculas, minÃºsculas, nÃºmeros y confirmaciÃ³n. El registro rechaza cualquier presencia de `role` mediante la regla `missing`, y `role` sigue fuera de `$fillable`.
- Los emails se normalizan a minÃºsculas antes de validar y guardar. El login invÃ¡lido responde `422` con un mensaje genÃ©rico para no filtrar la existencia del email.
- Los rate limits se registran como limitadores nombrados: `login` 5/min por email + IP y `register` 5/min por IP. El sexto intento devuelve `429` JSON.
- Todos los errores de `/api/*` se renderizan como JSON. `bootstrap/app.php` anula la redirecciÃ³n de invitados y `shouldRenderJsonWhen` cubre `401`, `404`, `429` y el resto de errores de la API.
- `UserResource` es la Ãºnica representaciÃ³n pÃºblica del usuario y expone solo `id`, `name`, `email` y `role`.
- Las credenciales del administrador inicial viven solo en `config/admin.php` leyendo `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`; no hay valores por defecto.
- `admin:create` es idempotente: si el email existe actualiza nombre, contraseÃ±a y rol; si no, crea el usuario. El rol se asigna directamente porque no es fillable, y el comando nunca imprime la contraseÃ±a.
- El middleware `admin` se registra como alias en `bootstrap/app.php` y se usa despuÃ©s de `auth:sanctum`; un usuario autenticado sin rol admin recibe `403` con `{"message":"Solo administradores."}`.
- `phpunit.xml` usa MySQL con `DB_DATABASE=explorador_planet_test`; las demÃ¡s credenciales salen de `.env`. Los tests que tocan la base usan `DatabaseTransactions` y una comprobaciÃ³n explÃ­cita de que la base activa es la de test.
- El test del middleware define su ruta temporal dentro del test; `routes/api.php` no contiene rutas de prueba.
- `.env.example` incluye `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` vacÃ­as. `ADMIN_PASSWORD` no debe conservarse en el `.env` local despuÃ©s de crear el administrador.
- Todo el cÃ³digo nuevo o modificado lleva comentarios en espaÃ±ol sobre intenciÃ³n, seguridad e invariantes; la regla estÃ¡ en `AGENTS.md`.
- El JSON nuevo usarÃ¡ `camelCase` para mantener consistencia con TV y radio: `itemId`, `streamUrl`, `blockedBy`, `createdAt`. En la base se usan columnas `snake_case`.
- En favoritos, `streamUrl` y `logo` solo aceptan esquemas `http` y `https`; la validaciÃ³n se implementÃ³ en la etapa 5.
- Los DELETE de favoritos y bloqueos usan el `id` numÃ©rico; si el recurso no pertenece al usuario, se responde `404`.
- Un favorito bloqueado se rechaza al crearlo con `422` y se oculta del listado. Los favoritos ocultos siguen contando para el lÃ­mite de 200.
- Los favoritos se listan con `latest('id')` y se ocultan con `whereNotExists` contra `blocked_items`; el registro oculto sigue existiendo en `favorites`.
- `user_id` de un favorito y `blocked_by` de un bloqueo se asignan desde el usuario autenticado mediante relaciones; el body no puede sobrescribirlos.
- Los bloqueos se listan con `latest('id')`; `BlockedItemResource` expone `blockedBy` como id del admin y las fechas en ISO 8601.
- Las rutas `/api/admin/blocked` usan `auth:sanctum` + `admin`; el middleware responde 401/403 antes de llegar a la validaciÃ³n o al controlador.
- El filtrado de bloqueos se aplica despuÃ©s de leer la cachÃ©, en `TvController` y `RadioController`, mediante `BlockedItemFilter`; si la base falla, TV y radio responden error y no sirven contenido sin comprobar bloqueos.
- `BlockedItemFilter` hace una sola consulta a `blocked_items` por peticiÃ³n (`type` + `whereIn` sobre los ids) y conserva el orden y el formato de la lista original.
- No se usarÃ¡ SQLite: la base de datos del proyecto es MySQL.
- `symfony/mime` se actualizÃ³ a `v8.1.10` por el advisory CVE-2026-45070; no se desactivÃ³ la auditorÃ­a de Composer.

## Decisiones y problemas

### Decisiones

- El proyecto se separa en `api/` (Laravel) y `front/` (globo 3D) como partes independientes del repositorio.
- La api es **solo API**: no sirve vistas ni assets del front.
- Todo dato externo pasa por la api antes de llegar al front. El front no consume fuentes externas directamente.
- La api normaliza las respuestas para que el front dependa de un contrato propio y no del formato de cada fuente.
- La documentaciÃ³n se escribe en espaÃ±ol.
- `api/` usa Laravel 13 en modo API puro: rutas solo en `routes/api.php`, sin `routes/web.php`, vistas ni assets. Sanctum instalado para tokens Bearer; sin Breeze ni Jetstream.
- MySQL es la base de datos del proyecto. La base local `explorador_planet_db` ya tiene las migraciones ejecutadas; las credenciales viven en `api/.env` y no se versionan.
- CachÃ© y sesiones usan el driver `file`, y las colas `sync`. Las migraciones propias ya existen y se ejecutaron.
- Se conservan las migraciones por defecto de Laravel (users, cache, jobs) y se aÃ±adieron las de Sanctum, rol, favoritos y bloqueos.
- El health check nativo de Laravel en `/up` se usa para verificar que el servicio estÃ¡ vivo.
- Los endpoints de mÃ³dulos son `GET /api/countries/{code}/radio` y `/tv`, con un controlador invocable por mÃ³dulo.
- El cÃ³digo de paÃ­s se normaliza a mayÃºsculas y debe ser exactamente 2 letras ASCII; si no, la api responde `422` con `message` y `errors.code`.
- Las respuestas usan API Resources y van envueltas en `data` (lista para TV y radio).
- CORS permite `GET`, `POST`, `DELETE` y `OPTIONS` desde cualquier origen para `api/*`.
- Radio Browser es la fuente del mÃ³dulo de radio. Se consulta el endpoint por cÃ³digo de paÃ­s exacto y se piden solo emisoras no rotas, ordenadas por votos descendente y con un mÃ¡ximo de 50.
- El servicio de radio se identifica con un User-Agent propio (`ExploradorPlanet/1.0`) y aplica un timeout de 5 s por intento de servidor.
- La rotaciÃ³n de servidores de radio combina descubrimiento DNS y servidores de respaldo, en orden aleatorio, y prueba el siguiente servidor ante error HTTP, respuesta no vÃ¡lida o excepciÃ³n.
- La respuesta de Radio Browser se normaliza al contrato de radio antes de cachearse, de modo que el front no depende del formato externo.
- Las etiquetas de radio se separan por coma, se recortan, se deduplican y se limitan a 5; los campos de texto se recortan y los ausentes se devuelven como cadena vacÃ­a.
- La cachÃ© de radio es de 6 h por paÃ­s en el store `file`; se cachean tambiÃ©n los resultados vacÃ­os. Un fallo total de la fuente no se cachea.
- Si todos los servidores de radio fallan, la api responde `502` con un JSON claro; si el paÃ­s no tiene emisoras, responde `200` con `data: []`. Los fallos de cada servidor se registran con `Log::warning`.
- iptv-org es la fuente del mÃ³dulo de TV: `channels.json` aporta canal, paÃ­s, categorÃ­as, `is_nsfw` y `closed`; `streams.json` aporta URL, calidad, `referrer` y `user_agent`; `blocklist.json` aporta canales bloqueados; `logos.json` aporta los logos.
- La fuente **no tiene un campo `isOfficial`** (ni en canales ni en streams). No se deriva ni se inventa: se aÃ±ade `source: "iptv-org"` como trazabilidad de origen, no como garantÃ­a de autorizaciÃ³n.
- El contrato de TV aÃ±ade `source` y `secure`; `secure` es `true` si `streamUrl` empieza por `https://`.
- Procesar iptv-org un archivo a la vez y liberar cada array con `unset` mantiene el pico de memoria en 94,0 MiB, dentro del lÃ­mite de 128 MB.
- La cachÃ© de TV es de 6 h por paÃ­s, separada para adultos y no adultos, y se construye una sola vez por TTL; los fallos de descarga no se cachean.
- Si iptv-org falla, la api responde `502` con `iptv_org_unavailable`; un paÃ­s sin canales responde `200` con `data: []`.
- El endpoint `/tv/adult` existe y estÃ¡ separado de `/tv`, pero **casi siempre devolverÃ¡ `data: []`**: solo hay 2 canales NSFW con stream en todo el dataset de iptv-org y ninguno estÃ¡ en MX, ES o CO.
- **VerificaciÃ³n de streams**: el comando `streams:check` no usa `->timeout()` porque los eventos del scheduler de Laravel 13.39 no exponen ese mÃ©todo; se apoya en un tope interno de 40 minutos y en el mutex de `withoutOverlapping(50)`.
- **Geobloqueo (decisiÃ³n pendiente)**: el resultado de `streams:check` depende del paÃ­s desde donde se ejecuta el servidor. Un stream etiquetado `Geo-blocked` puede responder desde una regiÃ³n y fallar desde otra. Antes de publicar hay que decidir si el servidor se ubica en una regiÃ³n representativa o si esos streams se tratan aparte. No se implementa ahora.
- La autenticaciÃ³n usarÃ¡ Sanctum con tokens Bearer; no habrÃ¡ autenticaciÃ³n por cookies ni CSRF de SPA.
- Los tokens de Sanctum expiran a los 30 dÃ­as. La configuraciÃ³n central es `sanctum.expiration = 43200`; ademÃ¡s, cada token creado en la etapa 3 recibe `expires_at` explÃ­cito de 30 dÃ­as.
- Las rutas `POST /auth/register` y `POST /auth/login` son pÃºblicas; `POST /auth/logout` y `GET /auth/me` usan `auth:sanctum`.
- Las respuestas de registro y login usan `{"data":{"user":{...},"token":"..."}}`; `/me` usa `{"data":{...}}` y logout responde `204` sin cuerpo.
- La contraseÃ±a se valida con mÃ­nimo 8 caracteres, mayÃºsculas, minÃºsculas, nÃºmeros y confirmaciÃ³n. El registro rechaza cualquier presencia de `role` mediante la regla `missing`, y `role` sigue fuera de `$fillable`.
- Los emails se normalizan a minÃºsculas antes de validar y guardar. El login invÃ¡lido responde `422` con un mensaje genÃ©rico para no filtrar la existencia del email.
- Los rate limits se registran como limitadores nombrados: `login` 5/min por email + IP y `register` 5/min por IP. El sexto intento devuelve `429` JSON.
- Todos los errores de `/api/*` se renderizan como JSON. `bootstrap/app.php` anula la redirecciÃ³n de invitados y `shouldRenderJsonWhen` cubre `401`, `404`, `429` y el resto de errores de la API.
- `UserResource` es la Ãºnica representaciÃ³n pÃºblica del usuario y expone solo `id`, `name`, `email` y `role`.
- Las credenciales del administrador inicial viven solo en `config/admin.php` leyendo `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`; no hay valores por defecto.
- `admin:create` es idempotente: si el email existe actualiza nombre, contraseÃ±a y rol; si no, crea el usuario. El rol se asigna directamente porque no es fillable, y el comando nunca imprime la contraseÃ±a.
- El middleware `admin` se registra como alias en `bootstrap/app.php` y se usa despuÃ©s de `auth:sanctum`; un usuario autenticado sin rol admin recibe `403` con `{"message":"Solo administradores."}`.
- `phpunit.xml` usa MySQL con `DB_DATABASE=explorador_planet_test`; las demÃ¡s credenciales salen de `.env`. Los tests que tocan la base usan `DatabaseTransactions` y una comprobaciÃ³n explÃ­cita de que la base activa es la de test.
- El test del middleware define su ruta temporal dentro del test; `routes/api.php` no contiene rutas de prueba.
- `.env.example` incluye `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` vacÃ­as. `ADMIN_PASSWORD` no debe conservarse en el `.env` local despuÃ©s de crear el administrador.
- Todo el cÃ³digo nuevo o modificado lleva comentarios en espaÃ±ol sobre intenciÃ³n, seguridad e invariantes; la regla estÃ¡ en `AGENTS.md`.
- El JSON nuevo usarÃ¡ `camelCase` para mantener consistencia con TV y radio: `itemId`, `streamUrl`, `blockedBy`, `createdAt`. En la base se usan columnas `snake_case`.
- En favoritos, `streamUrl` y `logo` solo aceptan esquemas `http` y `https`; la validaciÃ³n se implementÃ³ en la etapa 5.
- Los DELETE de favoritos y bloqueos usan el `id` numÃ©rico; si el recurso no pertenece al usuario, se responde `404`.
- Un favorito bloqueado se rechaza al crearlo con `422` y se oculta del listado. Los favoritos ocultos siguen contando para el lÃ­mite de 200.
- Los favoritos se listan con `latest('id')` y se ocultan con `whereNotExists` contra `blocked_items`; el registro oculto sigue existiendo en `favorites`.
- `user_id` de un favorito y `blocked_by` de un bloqueo se asignan desde el usuario autenticado mediante relaciones; el body no puede sobrescribirlos.
- Los bloqueos se listan con `latest('id')`; `BlockedItemResource` expone `blockedBy` como id del admin y las fechas en ISO 8601.
- Las rutas `/api/admin/blocked` usan `auth:sanctum` + `admin`; el middleware responde 401/403 antes de llegar a la validaciÃ³n o al controlador.
- El filtrado de bloqueos se aplica despuÃ©s de leer la cachÃ©, en `TvController` y `RadioController`, mediante `BlockedItemFilter`; si la base falla, TV y radio responden error y no sirven contenido sin comprobar bloqueos.
- `BlockedItemFilter` hace una sola consulta a `blocked_items` por peticiÃ³n (`type` + `whereIn` sobre los ids) y conserva el orden y el formato de la lista original.
- No se usarÃ¡ SQLite: la base de datos del proyecto es MySQL.
- `symfony/mime` se actualizÃ³ a `v8.1.10` por el advisory CVE-2026-45070; no se desactivÃ³ la auditorÃ­a de Composer.
- Frontend TV: `hls.js` es la Ãºnica dependencia nueva y se carga con `import()` dinÃ¡mico para no aumentar la carga inicial. Se prefiere hls.js cuando `Hls.isSupported()`; si no, se usa HLS nativo vÃ­a `canPlayType('application/vnd.apple.mpegurl')`.
- Frontend: radio y TV son mutuamente excluyentes y comparten el volumen persistido en `explorador-planet:volumen`. El reproductor de TV ocupa el mismo hueco fijo abajo a la izquierda y pide pantalla completa sobre su contenedor para mantener los controles visibles.
- No se aÃ±ade botÃ³n +18 en esta etapa: el endpoint `/tv` ya excluye el contenido adulto.
- Frontend: el token de Sanctum se guarda en `localStorage` con la clave `explorador-planet:token` dentro de `try/catch`; la sesiÃ³n se valida con `GET /auth/me` y un 401 al arrancar se trata en silencio.
- Frontend: los 401 posteriores al arranque cierran la sesiÃ³n local y muestran el aviso "Tu sesiÃ³n terminÃ³, vuelve a entrar". `logout` limpia el estado local en `finally` aunque falle la peticiÃ³n.
- Frontend: los favoritos se guardan en un `Map` con clave `type:itemId` y valor el favorito de la API (incluye su `id`). Marcar/quitar actualiza solo el corazÃ³n afectado; no se re-renderiza la lista.
- Frontend: el `country` del favorito se toma del item y, si no es vÃ¡lido, del paÃ­s seleccionado; antes de enviarlo se exige exactamente 2 letras mayÃºsculas.
- Frontend: "Mis favoritos" es una acciÃ³n del panel, no una tercera pestaÃ±a de mÃ³dulo. Las tarjetas reproducen con el reproductor de radio o TV segÃºn su tipo, aunque la pestaÃ±a activa sea otra.
- Frontend: el modal se construye con `createElement`, bloquea el globo con una capa fija, atrapa el foco mientras estÃ¡ abierto y lo devuelve al botÃ³n que lo abriÃ³.
- Frontend (admin): la visibilidad de la administraciÃ³n se resuelve con la clase `es-admin` en `<body>`; los botones "Bloquear" se crean siempre en las tarjetas y el CSS los muestra u oculta, de modo que las listas ya pintadas se actualizan al cambiar de sesiÃ³n sin re-renderizarse. El botÃ³n "Admin" sÃ­ se crea/retira con el rol.
- Frontend (admin): el panel se separa en `admin.js` (botÃ³n, tarjeta y formulario) y `admin-bloqueos.js` (listado y desbloqueo) para respetar el lÃ­mite de ~500 lÃ­neas por archivo. El sentido de dependencia es `admin.js` â†’ `admin-bloqueos.js`; el segundo no importa al primero.
- Frontend (admin): al bloquear se detiene el reproductor solo si la URL que estÃ¡ sonando coincide con la `streamUrl` de esa tarjeta (los reproductores no exponen el `id`), y se borra el favorito local del `Map`; la API ya oculta los bloqueados en la siguiente carga.
- Frontend (admin): un 403 nunca cierra la sesiÃ³n; se muestra "No tienes permisos de administrador". El 401 se delega en `api.js`, que cierra la sesiÃ³n local y avisa como en el resto de la app.
- RediseÃ±o (bloque 0): `borde-decorativo` es solo para contornos de tarjetas, panel, diÃ¡logo, menÃº y aviso (1,19:1); cualquier campo, botÃ³n, pÃ­ldora o control flotante usa `borde-control` (â‰¥3:1). No hay un tercer token de borde.
- RediseÃ±o (bloque 0): los controles flotantes son `superficie-baja` al 92 %; el borde se verifica contra el peor extremo del globo (3,25 oscuro sobre hielo / 3,23 claro sobre espacio). Si cambia la opacidad, hay que recalcular.
- RediseÃ±o (bloque 0): el dorado nunca se pinta directo sobre el globo (invariante de `DISENO.md` Â§1); por eso el par dorado/hielo queda excluido de la tabla de contraste y el foco usa doble anillo fijo (interior `#111318`, exterior `#FFD700`) en ambos temas.

### Problemas abiertos

- El `.env` local puede conservar `ADMIN_PASSWORD`; si sigue ahÃ­, debe eliminarse.
- La extensiÃ³n PHP `intl` no estÃ¡ instalada: `php artisan db:show` falla al formatear la lista de tablas. `migrate` y `php artisan db:table --json` funcionan; no afecta a la base.
- iptv-org no expone `isOfficial`; no se puede filtrar por origen autorizado sin una lista blanca propia.
- El endpoint `/tv/adult` estÃ¡ implementado, pero su utilidad prÃ¡ctica es casi nula con los datos actuales (2 canales NSFW con stream en todo el mundo).
- No hay reintentos ante fallos de Radio Browser; la cachÃ© de 6 h y la rotaciÃ³n de servidores son la Ãºnica mitigaciÃ³n.

### Refactor del front (2026-11-16)

- El front se organiza en mÃ³dulos ES bajo `front/src/`; `front/main.js` solo importa y llama a `init()`. El estado compartido vive en `src/estado.js` y los ciclos se rompen con callbacks en `src/registro.js` o con funciones inyectadas (`configurarManejador401`, `configurarAperturaAuth`).
- Se aÃ±adiÃ³ eslint solo como herramienta de desarrollo, fijado en `10.14.0` y con dos reglas (`no-undef`, `no-unused-vars`). No se aÃ±adieron reglas de estilo ni se usÃ³ para reformatear el cÃ³digo. Motivo: un build exitoso no detecta variables sin definir; eslint sÃ­.
- Sin efectos secundarios al importar: ningÃºn mÃ³dulo crea DOM, registra eventos ni toca `localStorage` al cargarse. Todo ocurre en funciones que llama `init()`, en el mismo orden que el `main.js` original.
- El Map de favoritos solo se muta (`mapaFavoritos()`), nunca se reasigna con `escribirEstado`, porque las peticiones en curso dependen de esa instancia.
