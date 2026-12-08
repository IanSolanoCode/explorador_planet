---
name: "Explorador Planet"
description: "Sistema de diseño oscuro de alto contraste para la aplicación de escritorio Explorador Planet sobre globo terráqueo 3D."
---

## Overview

**Explorador Planet** es una aplicación web de escritorio (1440×900) en español que permite explorar emisoras de radio y canales de televisión en vivo de todo el mundo sobre un globo terráqueo 3D a pantalla completa. La interfaz combina un tema oscuro profundo con superficies casi opacas, bordes visibles y esquinas generosamente redondeadas, manteniendo el foco visual en el planeta. Un único acento dorado (`#FFD700`) actúa como señal de estado activo y acción principal, siempre acompañado de texto oscuro (`#111111`) para garantizar un contraste máximo.

## Colors

La paleta parte de fondos espaciales oscuros neutros (`#111318`, `#181B23`, `#222631`) que se integran con el espacio exterior del globo sin usar negro puro `#000000` en superficies de lectura. El acento dorado (`#FFD700`) se utiliza exclusivamente como relleno de botones principales, opciones activas y bordes de selección activa, nunca como texto sobre fondo claro.

```yaml
colors:
  accent: "#FFD700"
  on-accent: "#111111"
  error: "#FF5449"
  on-error: "#111111"
  error-container: "#410E0B"
  on-error-container: "#FFDAD6"
  success: "#4ADE80"
  on-success: "#111111"
  light:
    surface: "#F5F7FA"
    on-surface: "#111318"
    surface-container-low: "#FFFFFF"
    on-surface-container-low: "#111318"
    surface-container: "#F0F2F7"
    on-surface-container: "#111318"
    surface-container-high: "#E4E8F0"
    on-surface-container-high: "#111318"
    on-surface-variant: "#4A5264"
    outline: "#CBD2E0"
    outline-variant: "#DCE1EC"
    primary: "#FFD700"
    on-primary: "#111111"
    secondary-container: "#E4E8F0"
    on-secondary-container: "#1F2430"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#410002"
  dark:
    surface: "#111318"
    on-surface: "#F3F4F6"
    surface-container-low: "#161922"
    on-surface-container-low: "#F3F4F6"
    surface-container: "#1C202B"
    on-surface-container: "#F3F4F6"
    surface-container-high: "#252A38"
    on-surface-container-high: "#FFFFFF"
    on-surface-variant: "#B8C0D0"
    outline: "#343B4E"
    outline-variant: "#282D3D"
    primary: "#FFD700"
    on-primary: "#111111"
    secondary-container: "#262B38"
    on-secondary-container: "#E5E7EB"
```

## Typography

Se emplea **Nunito** como familia tipográfica redondeada y geométrica para titulares, etiquetas y cuerpo de texto, logrando una lectura amable y clara sobre fondos oscuros. Para identificadores técnicos en bloqueos se usa **Source Code Pro**. Todos los textos de la interfaz se redactan en español.

```yaml
typography:
  headline-lg:
    fontFamily: "Nunito"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Nunito"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Nunito"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Nunito"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Nunito"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Nunito"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Diseño exclusivo de escritorio (1440×900) con el globo terráqueo ocupando el fondo completo sin recortes ni barras superiores de ancho completo. El área izquierda muestra el globo con controles flotantes independientes (arriba a la izquierda los tres botones de icono; arriba centrado sobre el globo la píldora segmentada `Radio | TV`; abajo el reproductor cuando está activo). A la derecha se fija un panel lateral de `380px` de ancho y alto completo. Toda la retícula sigue múltiplos estrictos de `8px`, con botones interactivos de al menos `44px` de alto y ancho.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Los controles flotantes sobre el globo y el panel lateral derecho utilizan superficies casi opacas (`surface-container` y `surface-container-low`) con bordes visibles (`outline` y `outline-variant`) de `1px` para separarse con nitidez del fondo estelar sin recurrir a sombras pesadas ni barras de ancho completo. El reproductor expandido y los modales añaden un oscurecimiento de fondo controlado para centrar la atención.

## Shapes

Esquinas redondeadas consistentes en toda la aplicación: `16px` (`lg`) para tarjetas de canales, fichas de logos y controles internos; `24px` (`xl`) para el panel lateral derecho, el dock del reproductor expandido y las ventanas modales; y forma de píldora (`full`) para la píldora segmentada, los botones de icono flotantes, los chips de país/categoría y los botones principales.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Las transiciones son rápidas y precisas para responder al instante al explorar países y cambiar entre Radio y TV. Solo se animan `transform`, `opacity` y color.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Tono directo, claro y conciso en español. Títulos en formato oración ("Elige un país", "Mis favoritos", "Iniciar sesión"). Etiquetas de acción cortas con verbo en infinitivo o imperativo ("Reproducir", "Bloquear", "Desbloquear", "Quitar", "Entrar", "Salir"). Mensajes de estado breves y orientados a la acción ("Toca un país", "Aún no tienes favoritos", "El correo no es válido").

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
