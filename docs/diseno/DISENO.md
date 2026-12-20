# DISENO.md — Especificación de diseño de Explorador Planet

Fuente: las 16 capturas de `docs/diseno/` (8 pantallas × escritorio y móvil; solo pestaña TV; solo tema oscuro) y `docs/diseno/design.md` (tokens de Stitch).
Estado: **borrador para aprobar**. Los valores marcados "(aprox.)" están medidos a ojo sobre las capturas; los de contraste están calculados a mano y el agente debe recalcularlos con `front/tools/comprobar-contraste.mjs`.

## 0. Reglas para el agente

1. Esta especificación manda sobre las capturas, sobre `design.md` y sobre los HTML de `docs/diseno/stitch-html/` (solo referencia visual: no copiar su código, ni Tailwind, ni fuentes o recursos de internet).
2. **Si algo no está aquí, pregunta; no lo inventes.**
3. Los cuadros "Variante ..." de las capturas son anotaciones de Stitch, **no son interfaz**.
4. El globo de las capturas es una imagen estática (su país resaltado y la etiqueta "México" no coinciden). Se ignora: el globo real es el de globe.gl y no cambia.
5. Los cambios de comportamiento de la sección 7 van en bloques aparte y se aprueban uno a uno.
6. Antes de renombrar o mover un id o una clase que use el JS, búscala con `Select-String` y actualiza todos sus usos.
7. Sin librerías nuevas, sin fuentes ni recursos externos, sin `innerHTML` con datos de la API. Íconos SVG estáticos con `currentColor`.
8. Trabaja por bloques (sección 12), un commit local por bloque, y compara cada bloque con la captura correspondiente a 1280×720 y 390×844.

## 1. Principios

- El globo es el protagonista y nunca baja de su altura mínima (sección 3).
- Todo en flujo de CSS Grid. Solo flota lo que está en la lista cerrada de la sección 6.
- **Un solo punto de quiebre: 768 px.**
- Espacios en múltiplos de 8 (4 para microespacios). Zonas táctiles ≥ 44×44 px.
- Radios: 16 tarjetas y controles internos; 24 paneles, dock, hoja y modales; píldora para botones de icono, chips y segmentados.
- Contraste: texto ≥ 4.5:1; íconos, bordes de controles y anillos de foco ≥ 3:1, **también contra el peor fondo del globo** (negro del espacio y blanco del hielo).
- **Invariante del acento:** el dorado nunca se pinta directamente sobre el globo. Todo ícono o trazo dorado va sobre una superficie propia ≥ 90 % opaca (botón, chip, tarjeta o dock). Por eso el par `#FFD700` sobre el blanco del hielo (1.40:1) queda **excluido** de la tabla de contraste: no existe en la interfaz.
- Un estado nunca depende solo del color: cambia también la forma, el texto o el ícono.
- `prefers-reduced-motion` respetado.

## 2. Pantallas de referencia

| Captura (escritorio / móvil) | Muestra | Notas |
|---|---|---|
| 01-inicio | Sin país elegido | Panel o hoja con "Elige un país" + aviso "Toca un país" sobre el globo |
| 02-pais | País elegido con 5 tarjetas | Tarjetas **sin corazón** |
| 03-tv | TV reproduciendo, expandido | Corazón en el reproductor; volumen vertical (solo escritorio) |
| 04-minimizado | Reproductor minimizado | Franja delgada **sin corazón** |
| 05-menu-cuenta | Menú de cuenta con sesión de admin | La variante "sin sesión" es anotación |
| 06-entrar | Modal de entrar y crear cuenta | Muestra la pestaña "Crear cuenta" con un error |
| 07-favoritos | Mis favoritos en dos secciones | "Quitar" bajo cada tarjeta |
| 08-bloqueos | Formulario + lista de bloqueos | La "Variante lista de canales" muestra el botón "Bloquear" |

**Radio no está diseñada en Stitch.** Se deriva de TV (sección 8).

## 3. Layout

### 3.1 Escritorio (≥ 768 px)

```
+------------------------------------------+-----------+
| [tema][fav][cuenta]     ( Radio | TV )   | México  X |
|                                          | chip MX   |
|                 GLOBO                    | [tarjeta] |
|          (celda de 1fr completa)         | [tarjeta] |
|                                          | [tarjeta] |
| [ dock del reproductor, sobre el globo ] | (scroll)  |
+------------------------------------------+-----------+
```

- Cuadrícula: `columns: minmax(0,1fr) var(--ancho-panel)`. `--ancho-panel`: **380 px**; **320 px** en apaisado corto (`orientation: landscape` y `max-height: 500px`).
- El panel va pegado a los bordes derecho, superior e inferior, con esquinas izquierdas de 24 px, alto completo y scroll interno.
- La barra, el aviso "Toca un país" y el dock se **superponen al globo colocándose en su misma celda de la cuadrícula** (sin `position: fixed/absolute`). El globo ocupa toda la celda.
- Márgenes de los controles flotantes: 24 px (el dock: 16 px).

### 3.2 Móvil (< 768 px)

```
+----------------------------+
| [tema][fav][cuenta] (R|TV) |   <- barra flotante sobre el globo
|                            |
|           GLOBO            |
|     (altura mínima 30dvh)  |
+----------------------------+
| ==== asa              X    |   <- hoja inferior (máx. 45dvh)
| México  MX                 |
| [tarjeta] (scroll interno) |
+----------------------------+
| reproductor (expandido o   |   <- fila propia bajo la hoja
| minimizado)                |
+----------------------------+
```

- Filas: `minmax(30dvh, 1fr) minmax(0, auto) auto` (globo / hoja / reproductor). La hoja usa `max-height: 45dvh` y `overflow: auto`: cede altura antes de que el globo baje de 30dvh. **El agente debe comprobar con el comprobador de solapes la altura real del globo** a 320×568, 360×640 y 390×844 con el video expandido.
- Con el reproductor expandido, la lista de la hoja se reduce a lo que quepa (mínimo: cabecera y una tarjeta).
- El video móvil: 16:9 de ancho completo, con `max-height: 28dvh` y `object-fit: contain`.
- La hoja está **siempre visible**: sin país muestra el estado vacío compacto.
- Márgenes de la barra: 16 px (12 px por debajo de 360 px). Respeta `env(safe-area-inset-*)`.
- Barra: `display: flex; flex-wrap: wrap; justify-content: space-between`. Los tres botones a la izquierda y la píldora a la derecha; si no caben (≈ 320 px), la píldora baja a una segunda fila centrada.

### 3.3 Barra en escritorio

Cuadrícula `grid-template-columns: minmax(max-content,1fr) auto minmax(0,1fr)`: la píldora queda centrada sobre el globo cuando hay sitio y pegada tras los botones cuando no. Sin números mágicos ni media queries extra.

### 3.4 Medidas

| Elemento | Valor |
|---|---|
| Botón de icono | 44×44, circular, icono de 20 |
| Píldora Radio\|TV | alto exterior 48; cada opción ≥ 44 de alto |
| Tarjeta | padding 12, gap 12, ficha de logo 48 (radio 12), separación entre tarjetas 8 |
| Cabecera del panel | padding 16 (móvil) / 24 (escritorio); título 28 (escritorio) o 22 (móvil); chip de país |
| Dock expandido (escritorio) | margen 16, padding 16, radio 24; video 16:9 de ancho `clamp(240px, 26vw, 384px)` (**decisión mía**: el diseño dibuja ~240×135, demasiado pequeño para ver TV) |
| Dock minimizado | alto 64, ancho de la celda del globo menos 32 |
| Hoja móvil | esquinas superiores 24; asa de 40×4 con zona táctil de 44 de alto |
| Modal | ancho máx. 440 (escritorio) / 100% − 32 (móvil); padding 24; radio 24 |
| Menú de cuenta | ancho 224 (escritorio) / 100% − 24 (móvil); ítems de 44 de alto; radio 16 |

## 4. Tokens

Tomados de `design.md`, con los ajustes de contraste marcados. Los nombres entre paréntesis son los de Stitch; el agente debe mapearlos a los que ya existen en `front/src/styles/tokens.css` y decir cuáles faltan o cambian.

| Token | Oscuro | Claro | Uso |
|---|---|---|---|
| fondo (surface) | `#111318` | `#F5F7FA` | fondo base, campos de texto |
| superficie-baja (container-low) | `#161922` | `#FFFFFF` | panel, hoja, dock, controles flotantes |
| superficie (container) | `#1C202B` | `#F0F2F7` | tarjetas, modales, menús |
| superficie-alta (container-high) | `#252A38` | `#E4E8F0` | botones secundarios, chips, píldora |
| texto | `#F3F4F6` | `#111318` | |
| texto-2 (on-surface-variant) | `#B8C0D0` | `#4A5264` | secundario, etiquetas, fechas, estado |
| borde-decorativo (outline-variant) | `#282D3D` | `#DCE1EC` | **solo** contorno de tarjetas |
| **borde-control** (ajuste) | `#707A8A` | `#7A8294` | campos, botones, píldora, controles flotantes |
| acento | `#FFD700` | `#FFD700` | **solo relleno**, con texto `#111111` |
| **acento-icono** (ajuste) | `#FFD700` | `#8A6D00` | íconos y trazos dorados sobre fondo |
| error | `#FF5449` | `#BA1A1A` | errores, "Bloquear" |
| scrim | `rgba(0,0,0,.6)` | `rgba(0,0,0,.6)` | fondo de modales |

Notas:
- `borde-decorativo` (`#282D3D`) da **1.19:1** sobre `superficie`: **solo** contorno de tarjetas, nunca un control. El `outline` de Stitch (`#343B4E`, ≈ 1.5:1) tampoco sirve para campos, botones ni controles flotantes.
- `borde-control` oscuro es **`#707A8A`** (no `#6B7280`): con `#6B7280` el borde de la píldora sobre `superficie-alta` daba 2.96:1 y el del botón flotante sobre el hielo al 92 % daba 2.92:1. Con `#707A8A`: 3.30:1 y 3.25:1.
- Chips: fondo superficie-alta, texto `#E5E7EB` (claro: `#1F2430`).
- Avisos y estados (advertencia, error, ok): reutilizar los tokens que ya existen y pasan 4.5:1.
- Placeholders: `#8A8E99` (oscuro, 5.67:1 sobre el campo) y `#666C78` (claro, 4.91:1), con regla global `::placeholder`.
- **Reproductor oscuro en los dos temas (confirmado)**: usa tokens propios oscuros aunque el tema sea claro.
- **Anillo de foco de dos tonos** para ser visible sobre cualquier fondo: 2 px de `#111318` pegado al control y 2 px de `#FFD700` por fuera. Los dos valores son fijos en ambos temas (no se invierten).
- El dorado nunca va directo sobre el globo (ver la invariante de la sección 1).

Tipografía: **Nunito** (ya autoalojada). Escala: 28/34 peso 800 (títulos de panel en escritorio); 22/28 peso 700 (títulos móvil y estados vacíos); 16/22 peso 700 (nombres); 14/20 peso 500 (cuerpo); 14/20 peso 700 (etiquetas de botón); 12/16 peso 700 (chips y etiquetas secundarias). Campos de texto: 16 px.
Identificadores técnicos (Bloqueos): pila de **monoespaciada del sistema** (`ui-monospace, "Cascadia Mono", Consolas, monospace`) 12/16 peso 600. **No se añade Source Code Pro** (peso extra sin necesidad).

Movimiento: 120 ms `ease-out` (cambios de estado), 220 ms `cubic-bezier(0.2,0,0,1)` (entrada), 160 ms `cubic-bezier(0.3,0,1,1)` (salida). Solo `transform`, `opacity` y color. Con `prefers-reduced-motion: reduce`: sin transiciones.

Escala de z-index: globo 0 · interfaz, hoja y dock 10 · menú y popover de volumen 20 · modal 30 · aviso 40.

## 5. Componentes

### 5.1 Barra superior
- **Grupo izquierdo (3 botones de icono, cada uno con su superficie casi opaca ≥ 90 % y borde-control; sin banda de fondo):**
  1. Tema: muestra el modo actual (luna en oscuro, sol en claro). `aria-label` describe la acción ("Cambiar a modo claro").
  2. Favoritos: corazón. Con la vista "Mis favoritos" abierta, relleno acento con icono `#111`. Sin sesión, abre el modal de entrar.
  3. Cuenta: persona, **solo icono en todos los anchos**. Con el menú abierto (o la vista "Bloqueos" abierta), relleno acento. `aria-label`: "Cuenta" / "Cuenta de {nombre}".
- **Píldora segmentada Radio | TV:** dos botones con `aria-pressed`; la activa lleva relleno acento con texto `#111`, la inactiva texto-2 sobre superficie-alta. Borde-control.
- El contenedor de la barra tiene `pointer-events: none` y cada control `pointer-events: auto` (el globo se arrastra por los huecos).

### 5.2 Menú de cuenta
- Con sesión: encabezado con el nombre (con ícono de escudo si es admin), "Mis favoritos" (corazón), "Bloqueos" (**solo admin**; escudo) y "Salir" (flecha de salida). Los ítems llevan íconos de 20 px en `currentColor` y conservan el texto como nombre accesible.
- Encabezado: fila de 44 px con separador de 1 px (`borde-decorativo`); nombre 14/20 en peso 700, con elipsis si es largo y sin ensanchar el menú. No es un ítem del menú: sin `role="menuitem"`, fuera del orden de tabulación y de las flechas; el menú toma su nombre accesible de ese texto con `aria-labelledby`. El escudo es decorativo (`aria-hidden`) y el estado de administrador se anuncia además en texto solo para lectores de pantalla, para no depender del icono.
- Sin sesión: el clic en el botón abre directamente el modal de entrar (**diferencia intencional** con la variante "sin sesión" de las capturas, que añadiría un clic sin necesidad).
- Ancho: 224 px en escritorio y ancho útil −24 px en móvil (<768); ítems de 44 px de alto.
- Se cierra con Escape y clic fuera; devuelve el foco al botón. `aria-haspopup="menu"`, `aria-expanded`.

### 5.3 Panel (escritorio) y hoja (móvil)
- Cabecera: nombre del país (en español, ver 7.C7), chip con el código ISO y botón X de 44 px. En escritorio el chip va **bajo** el título; en móvil, **al lado**. La X **deselecciona el país** y vuelve al estado vacío.
- Móvil: asa de arrastre; pulsarla pliega/expande (queda asa + cabecera).
- Contenido con scroll interno. Un solo scroll por pantalla (el `body` no se desplaza).
- **Estados:**
  - Vacío: círculo de 48 con ícono de globo en acento-icono; título "Elige un país"; texto "para ver sus canales de TV" o "para ver sus emisoras de radio" según la pestaña.
  - Cargando: esqueletos de tarjeta (sin animación con reduced-motion).
  - Sin resultados: "Sin canales para este país" / "Sin emisoras para este país".
  - Error: "No se pudo cargar los canales, intenta de nuevo" (conserva el comportamiento actual de mostrar la URL intentada).
  - Sin código: "Este territorio no tiene código de país".
- Aviso flotante "Toca un país": chip con ícono de mano, sobre el globo, centrado; desaparece al elegir el primer país.

### 5.4 Tarjeta de canal o emisora
- Fila en cuadrícula: `[ficha 48][texto 1fr][acciones]`, radio 16, contorno decorativo.
- Ficha: el logo real (imagen) con `object-fit: contain`; si falta o falla, ícono por defecto (TV o radio).
- Nombre en una línea con elipsis; debajo chips: **TV** = categoría (en español); **Radio** = hasta 2 etiquetas. Si `secure === false`, chip de advertencia "Enlace no seguro".
- Acciones: botón circular de 44 con ▶ ("Reproducir {nombre}"). La tarjeta que suena lleva borde acento de 1 px y su botón pasa a **pausa** con relleno acento (cambia la forma, no solo el color).
- **Sin corazón.** Solo para admin, texto "Bloquear" (error, `aria-label` "Bloquear {nombre}", zona táctil 44) entre el texto y el botón de reproducir; visible únicamente con `body.es-admin`.

### 5.5 Reproductor
Un contenedor por tipo (radio y TV), uno solo visible a la vez. El `<video>` no se mueve ni se recrea al minimizar.

**Expandido, escritorio** (dock sobre el globo, abajo, margen 16):
```
+-------------------------------------------------------------+
| [ VIDEO 16:9 ]  Canal Cultura               [⛶][⌄][X]      |
|                 Reproduciendo                                |
|                 [♥][⏸]                              [🔊]    |
+-------------------------------------------------------------+
```
- Controles: corazón ("Añadir a favoritos"/"Quitar de favoritos", `aria-pressed`; relleno acento-icono si es favorito, contorno si no), pausa/reanudar, volumen (altavoz de 3 estados + popover vertical, 5.6), pantalla completa (**solo TV; no aparece en las capturas pero se conserva**), minimizar, cerrar (X; **tampoco aparece en el dock de escritorio de las capturas, pero es obligatoria**).
- Estado en texto: "Conectando...", "Reproducción en vivo"/"Reproduciendo", o el error ("Este canal no responde o no permite reproducirse desde el navegador" / "Esta emisora no responde"). Mientras conecta, la ficha de video muestra el placeholder "En vivo" de las capturas.

**Expandido, móvil** (fila propia bajo la hoja): video 16:9 de ancho completo menos 32; debajo nombre y estado; fila de controles `[♥][⏸][silenciar]` a la izquierda y `[⛶][⌄][X]` a la derecha. **Sin barra de volumen** (solo silenciar).

**Minimizado** (escritorio y móvil): franja de 64 de alto: ficha 36, nombre con elipsis, pausa (relleno acento), expandir ⌃, cerrar X. **Sin corazón.** El video queda vivo (miniatura de 96 px en TV si cabe; si no, solo audio y nombre).

**Estado compartido:** minimizado o expandido es una sola preferencia para radio y TV; la X la reinicia.

**Radio:** mismo diseño sin video: ficha de logo de 72 en lugar del video, sin botón de pantalla completa.

**Pantalla completa (TV):** conserva el bloqueo de orientación horizontal, el auto-ocultado de controles a los 3 s y la X siempre accesible (ya implementado; no tocar su lógica).

### 5.6 Volumen
- Escritorio (puntero fino con hover): altavoz de 44; el popover vertical (barra de 44×120, relleno acento desde abajo, etiqueta con el porcentaje) ya está implementado y su comportamiento no cambia.
- Táctil: solo el botón de silenciar.

### 5.7 Mis favoritos

- **Dos secciones en el mismo scroll:** "Canales de TV (n)" y "Emisoras de radio (n)", con encabezado SIEMPRE visible. Cada sección muestra su contador al cargar datos.
- **Tarjeta igual a 5.4 pero con una segunda fila a la derecha:** botón "Quitar" (corazón relleno + texto "Quitar", 44 de alto, `borde-control`, `aria-label` "Quitar {nombre} de favoritos"). **Se elimina el corazón que quedó en estas tarjetas en el bloque 3.** Reproduce con el reproductor que corresponde a su tipo, aunque la pestaña activa sea otra. La tarjeta que suena lleva el estilo de C2 (borde acento).
- **Datos:** la API guarda nombre, país, enlace y logo; **NO guarda categoría ni etiquetas.** Cada tarjeta muestra como único chip el código del país (por ejemplo "MX"). El vacío de ambas secciones mantiene el encabezado con su contador (0); si ambas están vacías: "Aún no tienes favoritos". Conservar orden de la API (reciente primero). Los contadores cuentan lo que se ve (API omite los bloqueados).
- **Vacíos:** "Aún no tienes canales de TV favoritos" / "Aún no tienes emisoras de radio favoritas". Si ambas están vacías: "Aún no tienes favoritos". El encabezado se conserva aunque la sección esté vacía.
- **Nota visual:** la captura `07-favoritos-escritorio.png` muestra "Quit" con relleno amarillo y ~28 px de alto, pero la decisión textual manda **44 alto y `borde-control`**; seguir el texto y reportar la diferencia.

### 5.8 Bloqueos (solo admin)
- **Panel**: se abre desde el menú de cuenta (solo visible cuando el usuario tiene rol `admin`, controlado por la clase `es-admin` en `<body>`). Sin rol `admin` no se monta ni hace peticiones.
- **Prefijos**: el formulario y la lista del panel usan solo clases e IDs `.panel-bloqueo-*`; el modal de tarjeta usa solo `.modal-bloqueo-*`. Pueden estar abiertos a la vez sin IDs duplicados. `.panel-bloqueo-*` queda reservado al panel y `.modal-bloqueo-*` al modal; no se reutiliza `.bloqueo-form`.
- **Formulario para crear bloqueo** (montado dentro de `.panel-bloqueo.bloqueos-vista`, antes de `#panel-bloqueo-error` y de `.bloqueos-lista`):
  - **"Identificador"** (obligatorio, `maxlength=255`): `#panel-bloqueo-item`, input `type="text"` con `placeholder "Ej. 15TV.mx"`, `.panel-bloqueo-input.panel-bloqueo-input--mono` (monoespaciada del sistema), `trim()` al enviar y `aria-describedby="panel-bloqueo-item-error"`. La validación local impide enviar vacío.
  - **"Tipo"** (obligatorio): `fieldset.panel-bloqueo-tipo` con `legend "Tipo"` y dos radios nativos TV|Radio dentro de `.panel-bloqueo-tipo-opciones`; TV **seleccionado por defecto**. Cada opción es `label.panel-bloqueo-tipo-radio` (zona táctil de 44 px) con `input.panel-bloqueo-tipo-input` recortado a 1 px (`clip-path: inset(50%)`, `opacity: 0`) y `span.panel-bloqueo-tipo-texto` estilizado como segmentado mediante `:checked +` / `:focus-visible +`; el `input` nativo conserva teclado y lector de pantalla. `aria-describedby="panel-bloqueo-tipo-error"`; ante error el fieldset lleva `aria-invalid="true"` y `.panel-bloqueo-tipo-opciones` borde de error.
  - **"Motivo (obligatorio)"** (obligatorio, `maxlength=255`): `#panel-bloqueo-motivo`, `textarea.panel-bloqueo-input`, `trim()` al perder foco y al enviar, `aria-describedby="panel-bloqueo-motivo-error"`. La validación local impide enviar vacío.
  - **Botón "Bloquear"**: `#panel-bloqueo-confirmar`, `input type="submit"` con clase `.panel-bloqueo-confirmar`, ancho completo y 44 px de alto; deshabilitado mientras envía con texto "Bloqueando..." y `aria-busy="true"`. Se ignoran las respuestas tardías si se cambió de vista.
- **Errores**:
  - 422: errores debajo de cada campo correspondiente (`errors.itemId` → `#panel-bloqueo-item-error`, `errors.reason` → `#panel-bloqueo-motivo-error`, `errors.type` → `#panel-bloqueo-tipo-error`), borde en color error, `aria-invalid="true"` en el campo afectado y foco en el primer campo inválido.
  - 403: muestra "No tienes permisos de administrador" en `#panel-bloqueo-error` debajo del formulario, **no cierra la sesión** ni retira el botón Admin de la vista.
  - 401: comportamiento actual (`api.js` cierra sesión y muestra aviso).
  - Fallo de red: aviso global con `mostrarAviso` y el formulario se conserva.
- **Lista de bloqueos** (`.bloqueos-lista`; `actualizarListaVisible` repinta solo la lista en cada GET para no perder lo escrito en el formulario):
  - Cada `.bloqueo-item` lleva `.bloqueo-info` con `.bloqueo-cabecera` (chip `.panel-bloqueo-chip` TV|Radio + fecha `.bloqueo-fecha` con `Intl.DateTimeFormat('es',{day:'2-digit',month:'2-digit',year:'numeric'})`, ej. "06/12/2026"), `.bloqueo-identificador` en monoespaciada y `.bloqueo-motivo` con `.texto-2` y `overflow-wrap: anywhere`; y `.btn-desbloquear` (44 px, `borde-control`, `aria-label "Desbloquear {id}"`) que usa `window.confirm` ("¿Desbloquear el canal/la emisora \"{id}\"?").
  - Al desbloquear: DELETE, la fila desaparece, el foco pasa a la siguiente `.btn-desbloquear` o a `#panel-bloqueo-item` si no quedan filas, y se anuncia "Contenido desbloqueado" por `#bloqueos-anuncio` (`aria-live="polite"`). Mientras envía, el botón se deshabilita con "Desbloqueando..." y `aria-busy`. Un 404 se trata como "ya no existe": quita la fila, enfoca/anuncia y muestra el aviso "El bloqueo ya no existía.".
  - Estados: cargando (esqueleto `.bloqueos-esqueleto` de 3 filas `aria-hidden="true"`), vacío ("No hay contenido bloqueado") y error con la URL intentada `${API_BASE}/admin/blocked`.
- **Modal de tarjeta** (sección 5.4): prefijo `.modal-bloqueo-*` (`modal-bloqueo` fondo, `modal-bloqueo-form`, IDs `modal-bloqueo-motivo`, `modal-bloqueo-detalle`, `modal-bloqueo-error`, botones `modal-bloqueo-cancelar`/`modal-bloqueo-confirmar`; CSS en `modales.css`). Muestra el detalle `{nombre} · {TV|Radio}`, "Motivo (obligatorio)" y Cancelar/Bloquear; no usa clases ni IDs `panel-bloqueo-*`. El panel no tiene botón Cancelar.
- **Botón "Bloquear" en tarjetas** (sección 5.4):
  - Ubicación: misma fila que el nombre, entre el texto y el botón de reproducir (`§5.4`).
  - Si la columna nombre baja de ~96 px a 320/360 px, el botón pasa a segunda fila a la derecha.
  - **Sin Bloquear** en las tarjetas de "Mis favoritos".
  - Su flujo (modal con motivo) se conserva y comparte la sincronización de éxito con el panel.
- **Sincronización en éxito** (compartida en `src/bloqueo-sync.js`: `sincronizarBloqueo(item, tarjeta)` y `anunciarBloqueo(texto)`):
  - La lista se actualiza con el nuevo bloqueo arriba (si estaba vacía/cargando/error, pasa a lista), el formulario se limpia y vuelve a TV por defecto, el foco vuelve a `#panel-bloqueo-item` y `#bloqueos-anuncio` (`aria-live="polite"`) anuncia "Contenido bloqueado".
  - Si el item bloqueado coincide por tipo e id con el que suena (`itemRadioSonando()`/`itemTvSonando()`), se detiene el reproductor; se quita la tarjeta visible `[data-tipo][data-item-id]` (panel y favoritos la llevan) y se limpia la entrada `tipo:itemId` del `Map` de favoritos y sus corazones.
- **Clases CSS**:
  - Panel (`componentes.css`): `.panel-bloqueo`, `.panel-bloqueo-form`, `.panel-bloqueo-campo`, `.panel-bloqueo-label`, `.panel-bloqueo-input`, `.panel-bloqueo-input--mono`, `.panel-bloqueo-tipo`, `.panel-bloqueo-tipo-opciones`, `.panel-bloqueo-tipo-radio`, `.panel-bloqueo-tipo-input`, `.panel-bloqueo-tipo-texto`, `.panel-bloqueo-error`, `.panel-bloqueo-confirmar`, `.panel-bloqueo-chip`, `.bloqueos-vista`, `.bloqueos-lista`, `.bloqueos-esqueleto`, `.bloqueo-item`, `.bloqueo-info`, `.bloqueo-cabecera`, `.bloqueo-identificador`, `.bloqueo-motivo`, `.bloqueo-fecha`, `.btn-desbloquear`, `.texto-2`.
  - Modal (`modales.css`): `.modal-bloqueo`, `.modal-bloqueo-*`.
- **No reutilizar**: `.bloqueo-form`, ni mezclar clases/IDs `panel-bloqueo-*` y `modal-bloqueo-*`.

### 5.9 Modal de cuenta

*Nota: las etiquetas del formulario tienen 14 px / peso 700, no 12 px (desviación frente a la versión impresa original).*
- "Tu cuenta" + X de 44. Pestañas "Iniciar sesión" | "Crear cuenta" (segmentado). Campos: Nombre (solo al crear), Correo, Contraseña, Confirmación (solo al crear). Altura de campo 48, radio 12, borde-control, texto 16 px, etiquetas de 12/16 peso 700 sobre el campo.
- Error de campo: borde y mensaje en color error y `aria-describedby`. Mensajes de la API en español (422, 429, fallo de red): conservar los actuales.
- Botón principal: ancho completo, 48 de alto, relleno acento. Se deshabilita mientras envía.
- Accesibilidad ya implementada (foco, Escape, `aria-modal`, `autocomplete`): no tocar.

## 6. Lista cerrada de elementos flotantes y prohibiciones

**Permitido `position: fixed/absolute`:** (1) menú de cuenta (absoluto, anclado a su botón); (2) modales y su scrim (fijo); (3) popover de volumen (absoluto); (4) avisos temporales, si los hay.
**Permitido superponer al globo por celda de cuadrícula (sin `position`):** barra, aviso "Toca un país" y dock de escritorio.

**Prohibido:**
- `position: fixed/absolute` para la barra, el panel, la hoja, el dock o el reproductor móvil.
- Calcular posiciones con JS o con variables medidas (`--altura-barra`, `--altura-reproductor` y similares). Si queda alguna sin uso, se elimina.
- Números mágicos sin token; colores en hexadecimal fuera de los tokens; z-index fuera de la escala; fuentes nuevas.

## 7. Cambios de comportamiento (aprobar uno a uno)

| # | Cambio | Qué toca |
|---|---|---|
| C1 | **Favoritos desde el reproductor:** se quita el corazón de las tarjetas y se añade al reproductor expandido (no al minimizado). El reproductor necesita conocer el item que suena (id, tipo, país, nombre, enlace, logo). | `favoritos.js`, `panel.js`, ambos reproductores |
| C2 | El botón de la tarjeta que suena alterna pausa/reanudar. | `panel.js`, reproductores |
| C3 | "Mis favoritos" en dos secciones (TV/radio) con contador y botón "Quitar". | `favoritos.js` |
| C4 | Bloqueo manual por identificador (formulario en el panel "Bloqueos", sección 5.8). El formulario y la lista usan prefijo `.panel-bloqueo-*` (ID `#panel-bloqueo-item`, `#panel-bloqueo-motivo`, `#panel-bloqueo-confirmar`): Identificador (monoespaciada, obligatorio, max 255), Tipo (fieldset con legend "Tipo" y radios TV|Radio, TV por defecto), Motivo (obligatorio, max 255). El botón "Bloquear" es ancho completo y se deshabilita durante el envío. La sincronización compartida (`bloqueo-sync.js`) detiene el reproductor si coincide por tipo e id, quita la tarjeta visible y limpia el mapa de favoritos; el modal de tarjeta queda con prefijo `.modal-bloqueo-*`. API: `POST /admin/blocked`. | `admin.js`, `admin-bloqueo-form.js`, `admin-bloqueos.js`, `bloqueo-sync.js` |
| C5 | Botón de cuenta solo con icono en todos los anchos; "Mis favoritos" también dentro del menú. | `cuenta.js` |
| C6 | La hoja móvil está siempre visible (estado vacío) en lugar de oculta hasta elegir país. | `hoja.js` |
| C7 | Nombre del país en español con `Intl.DisplayNames(['es'], {type:'region'})` a partir del código ISO (con respaldo al nombre del GeoJSON, **a verificar en tus navegadores**) y categorías de TV en español con un mapa pequeño (news→Noticias, sports→Deportes, culture→Cultura, entertainment→Entretenimiento, movies→Cine, music→Música, ...; los ids sin traducción se muestran tal cual). | `paises.js`, `panel.js` |
| C8 | La X del panel/hoja deselecciona el país. | `panel.js`, `globo.js` |

**Se conserva aunque el diseño no lo muestre:** pantalla completa con bloqueo de orientación, X de cerrar en el dock de escritorio, estados de carga y error, chip "Enlace no seguro", Escape, accesibilidad, `prefers-reduced-motion`, verificación de canales y bloqueos de la API.

## 8. Radio (no diseñada)
Mismo panel, mismas tarjetas (hasta 2 etiquetas en lugar de la categoría) y mismo reproductor sin video. Estado vacío: "para ver sus emisoras de radio". Fallback de ficha: ícono de radio.

## 9. Fuera de la primera entrega
- Etiqueta con el nombre del país sobre el globo (el "📍 México" de las capturas): requiere confirmar en `globe.gl.d.ts` si hay un método para etiquetas HTML sobre el globo. Después.
- Íconos distintos por categoría en la ficha (el diseño usa máscaras, noticias, balón, claqueta, nota): opcional.
- Capturas del modo claro (no existen; usa los tokens de la sección 4).

## 10. Contraste (cálculo a mano, aprox.; recalcular con el script)

| Par | Ratio |
|---|---|
| `#F3F4F6` sobre `#1C202B` / `#161922` / `#111318` | ≈ 14.8 / 16.0 / 16.9 |
| `#B8C0D0` sobre `#1C202B` / `#161922` / `#111318` | ≈ 8.9 / 9.6 / 10.2 |
| `#FFD700` sobre `#1C202B` / `#161922` / `#111318` | ≈ 11.6 / 12.5 / 13.3 |
| `#111111` sobre `#FFD700` | ≈ 13.5 |
| `#FF5449` sobre `#1C202B` / `#161922` | ≈ 5.1 / 5.5 |
| `#282D3D` (borde-decorativo) sobre `#1C202B` | **≈ 1.19 (solo tarjetas)** |
| `#707A8A` (borde-control oscuro) sobre `#1C202B` / `#161922` / `#111318` | ≈ 3.75 / 4.05 / 4.28 |
| `#707A8A` contra el hielo (blanco) / el espacio (negro) | ≈ 4.34 / 4.84 |
| `#707A8A` sobre `superficie-alta` (píldora) | ≈ 3.30 |
| `#8A8E99` (placeholder oscuro) sobre el campo `#111318` | ≈ 5.67 |
| `#E5E7EB` (chip oscuro) sobre `#252A38` | ≈ 11.56 |
| `#7A8294` (claro) sobre `#FFFFFF` / `#F0F2F7` | ≈ 3.85 / 3.44 |
| `#666C78` (placeholder claro) sobre el campo `#FFFFFF` | ≈ 4.91 |
| `#1F2430` (chip claro) sobre `#E4E8F0` | ≈ 12.64 |
| `#8A6D00` (claro) sobre `#FFFFFF` / `#F0F2F7` | ≈ 4.9 / 4.4 |
| `#BA1A1A` sobre `#FFFFFF` | ≈ 6.5 |

El `outline` de Stitch (`#343B4E`, ≈ 1.5:1) se descartó para controles; `borde-decorativo` es `#282D3D`.

La tabla autoritativa —todos los pares de la sección 4, los dos temas, los peores fondos del globo, el reproductor y el anillo de foco— es la salida de `front/tools/comprobar-contraste.mjs`. **Único par excluido:** `acento-icono` sobre el blanco del hielo (1.40:1 en oscuro), imposible por la invariante de la sección 1: el dorado siempre va sobre una superficie propia. **No se entrega ningún otro par que falle.**

## 11. Comprobación por tamaño
Con `front/tools/comprobar-layout.js` y una captura (Page.captureScreenshot por CDP) comparada con la de `docs/diseno/`, a: 320×568, 360×640, 390×844, 768×1024, 1280×720, y apaisado 844×390. En cada uno: sin solapes (salvo los permitidos del globo), sin desbordes, sin controles < 44 px, altura del globo ≥ 30dvh en móvil, y estas vistas: sin país, país elegido, TV expandido, minimizado, menú de cuenta, modal, favoritos, bloqueos. Con sesión: sin sesión, usuario y admin (el botón "Bloquear" **no** debe verse sin `es-admin`).

## 12. Bloques de trabajo (un commit local por bloque, DETENERSE tras cada uno)
0. Tokens y tema claro/oscuro alineados con la sección 4, con la tabla de contraste.
1. Barra superior, botones, píldora y menú de cuenta (C5).
2. Panel y hoja, estados vacíos y tarjetas (C2, C6, C8). El corazón sigue en la tarjeta hasta el bloque 3, donde C1 lo lleva al reproductor.
3. Reproductor: dock/hoja, corazón en el reproductor (**C1**), X, pantalla completa, volumen.
4. Mis favoritos en dos secciones (**C3**).
5. Bloqueos: formulario manual (**C4**) y botón "Bloquear" de la tarjeta.
6. Modal de cuenta, esqueletos y estados de error.
7. Nombres en español (**C7**), limpieza de reglas viejas y documentación.
