// Iconos SVG estáticos con currentColor (sin emoji ni glifos de texto).
// Se crean con createElementNS; nunca innerHTML con datos de la API.

function crearSvg(size = 20, viewBox = '0 0 24 24') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg;
}

function trazos(svg, lista) {
  for (const t of lista) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', t.d);
    p.setAttribute('fill', t.fill || 'none');
    if (t.stroke) {
      p.setAttribute('stroke', t.stroke);
      p.setAttribute('stroke-width', String(t.sw || 2));
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
    }
    svg.appendChild(p);
  }
  return svg;
}

// Corazón: relleno cuando está activo, contorno cuando no.
export function iconoCorazon(activo, size = 20) {
  const d = 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
  return activo
    ? trazos(crearSvg(size), [{ d, fill: 'currentColor' }])
    : trazos(crearSvg(size), [{ d, stroke: 'currentColor', sw: 2 }]);
}

// Escudo: estado de administrador en el menú de cuenta. Decorativo en el
// encabezado; en el ítem "Bloqueos" hereda el color del texto.
export function iconoEscudo(size = 20) {
  return trazos(crearSvg(size), [
    { d: 'M12 3l7 3v5.2c0 4.3-2.9 8-7 9.8-4.1-1.8-7-5.5-7-9.8V6l7-3z', stroke: 'currentColor', sw: 2 },
  ]);
}

// Salir: puerta abierta con flecha hacia fuera (ítem "Salir").
export function iconoSalir(size = 20) {
  return trazos(crearSvg(size), [
    { d: 'M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4', stroke: 'currentColor', sw: 2 },
    { d: 'M4 12h10M10 8l4 4-4 4', stroke: 'currentColor', sw: 2 },
  ]);
}

export function iconoPausa(size = 20) {
  return trazos(crearSvg(size), [{ d: 'M7 5h3v14H7zM14 5h3v14h-3z', fill: 'currentColor' }]);
}

export function iconoPlay(size = 20) {
  return trazos(crearSvg(size), [{ d: 'M8 5v14l11-7z', fill: 'currentColor' }]);
}

export function iconoDetener(size = 20) {
  return trazos(crearSvg(size), [{ d: 'M7 7h10v10H7z', fill: 'currentColor' }]);
}

export function iconoPantallaCompleta(size = 20) {
  return trazos(crearSvg(size), [
    { d: 'M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4', stroke: 'currentColor', sw: 2 },
  ]);
}

// Candado: acción "Bloquear" de las tarjetas (solo administración).
export function iconoBloquear(size = 20) {
  return trazos(crearSvg(size), [
    { d: 'M6 11h12v9H6z', stroke: 'currentColor', sw: 2 },
    { d: 'M9 11V8a3 3 0 0 1 6 0v3', stroke: 'currentColor', sw: 2 },
  ]);
}

export function iconoCerrar(size = 20) {
  return trazos(crearSvg(size), [{ d: 'M6 6l12 12M18 6L6 18', stroke: 'currentColor', sw: 2 }]);
}

// Globo terráqueo: estado vacío del panel (§5.3).
export function iconoGlobo(size = 24) {
  return trazos(crearSvg(size), [
    { d: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20', stroke: 'currentColor', sw: 2 },
    { d: 'M2 12h20', stroke: 'currentColor', sw: 2 },
    { d: 'M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20', stroke: 'currentColor', sw: 2 },
  ]);
}

export function iconoMinimizar(size = 20) {
  return trazos(crearSvg(size), [{ d: 'M6 9l6 6 6-6', stroke: 'currentColor', sw: 2 }]);
}

// Altavoz con tres estados: 'mudo' (aspa), 'bajo' (una onda) y 'alto' (dos).
// El cambio de forma, además del aria, permite distinguirlos sin depender solo
// del color (útil en daltonismo y en alto contraste).
export function iconoAltavoz(nivel = 'alto', size = 20) {
  const cuerpo = { d: 'M3 9v6h4l5 5V4L7 9H3z', fill: 'currentColor' };
  let ondas;
  if (nivel === 'mudo') {
    ondas = { d: 'M16 9l5 6M21 9l-5 6', stroke: 'currentColor', sw: 2 };
  } else if (nivel === 'bajo') {
    ondas = { d: 'M15 8.5a4.5 4.5 0 0 1 0 7', stroke: 'currentColor', sw: 2 };
  } else {
    ondas = { d: 'M15 8.5a4.5 4.5 0 0 1 0 7M17.8 6a8 8 0 0 1 0 12', stroke: 'currentColor', sw: 2 };
  }
  return trazos(crearSvg(size), [cuerpo, ondas]);
}

// Logotipo de canal/emisora cuando no hay imagen: 'tv' o 'radio'.
// Se dibujan como objetos reconocibles (televisor con antena y base; radio con
// antena, dial y rejilla) para que se distingan de un vistazo en la lista.
export function iconoLogo(tipo, size = 20) {
  if (tipo === 'tv') {
    return trazos(crearSvg(size), [
      // Pantalla redondeada.
      { d: 'M5 7h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z', stroke: 'currentColor', sw: 2 },
      // Antena en V sobre la pantalla.
      { d: 'M8 3l4 4 4-4', stroke: 'currentColor', sw: 2 },
      // Base.
      { d: 'M9 21h6', stroke: 'currentColor', sw: 2 },
    ]);
  }
  return trazos(crearSvg(size), [
    // Cuerpo.
    { d: 'M4 9h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z', stroke: 'currentColor', sw: 2 },
    // Antena.
    { d: 'M6 9l2-5', stroke: 'currentColor', sw: 2 },
    // Dial.
    { d: 'M7 13a2 2 0 1 0 0 4 2 2 0 1 0 0-4', stroke: 'currentColor', sw: 2 },
    // Rejilla del altavoz.
    { d: 'M13 13h6M13 16h6', stroke: 'currentColor', sw: 2 },
  ]);
}
