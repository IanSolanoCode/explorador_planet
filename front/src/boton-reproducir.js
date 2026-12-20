// Botón circular de reproducción de las tarjetas (§5.4, C2).
// Módulo neutral: solo conoce los dos reproductores; las listas (panel y
// favoritos) lo colocan en su columna de acciones. No crea DOM al importarse.
//
// Comportamiento (C2): si la URL del botón es la que está sonando, alterna
// pausa/reanudar; en cualquier otro caso reproduce ese contenido y detiene lo
// anterior (los reproductores se excluyen entre sí). Desde C1 se propaga el
// item completo para que el reproductor pueda ofrecer su corazón.

import { urlRadioSonando, alternarPausa, reproducirEmisora } from './reproductor-radio.js';
import { urlTvSonando, alternarPausaTv, reproducirCanal } from './reproductor-tv.js';
import { iconoPlay } from './iconos.js';

/**
 * Crea el botón de reproducción de una tarjeta.
 * @param {Object} datos - { type: 'radio'|'tv', itemId, name, country, streamUrl, logo }
 * @returns {HTMLButtonElement}
 */
function crearBotonReproducir(datos = {}) {
  const tipo = datos.type === 'tv' ? 'tv' : 'radio';
  const url = datos.streamUrl || '';
  const nombre = datos.name || '';

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'btn-reproducir';
  // Los reproductores localizan la tarjeta activa por la URL de la lista; el
  // nombre se guarda para restaurar su etiqueta accesible al desmarcarla.
  boton.dataset.nombre = nombre;
  boton.setAttribute('aria-current', 'false');
  boton.setAttribute('aria-label', `Reproducir ${nombre || 'contenido'}`);
  boton.appendChild(iconoPlay(20));

  boton.addEventListener('click', (evento) => {
    // Nunca debe activar otros controles de la tarjeta (bloqueo).
    evento.preventDefault();
    evento.stopPropagation();
    if (!url) return;

    const sonando = tipo === 'tv' ? urlTvSonando() : urlRadioSonando();
    if (sonando && sonando === url) {
      if (tipo === 'tv') alternarPausaTv();
      else alternarPausa();
      return;
    }

    // Se pasa el item completo (incluye itemId y país) para el corazón del
    // reproductor; el reproductor normaliza y guarda lo que necesita.
    if (tipo === 'tv') reproducirCanal(datos);
    else reproducirEmisora(datos);
  });

  return boton;
}

export { crearBotonReproducir };
