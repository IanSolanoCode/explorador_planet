// Mini reproductor de radio fijo.
// Mantiene su propio <audio> y sus referencias al DOM. Detiene la TV a través
// del registro compartido para no importar el módulo de TV.

import { leerEstado } from './estado.js';
import { crearLogoEmisora } from './utils.js';
import { detenerRegistrado, registrarDetenedor } from './registro.js';
import {
  crearBotonCerrar,
  crearBotonMinimizar,
  aplicarMinimizado,
  alternarMinimizado,
  actualizarCorazonReproductor,
} from './reproductor-ui.js';
import { crearControlVolumen } from './control-volumen.js';
import { iconoPausa, iconoPlay } from './iconos.js';

let audioActual = null;
// Item que suena ahora, con la forma que usa el corazón del reproductor:
// { type, itemId, name, country, streamUrl, logo }.
let emisoraActual = null;
let reproductorEls = null; // referencias al mini reproductor fijo

// Construye una sola vez el reproductor fijo y guarda sus referencias.
function crearReproductor() {
  if (reproductorEls) return;

  const contenedor = document.createElement('section');
  contenedor.id = 'radio-player';
  contenedor.className = 'reproductor reproductor--radio';
  contenedor.hidden = true; // Oculto hasta que haya una emisora.
  contenedor.setAttribute('aria-label', 'Reproductor de radio');

  // Media: la ficha de logo de 72 px ocupa el lugar del vídeo de la TV (§5.5).
  const media = document.createElement('div');
  media.className = 'reproductor-media';
  const logo = crearLogoEmisora('', 'reproductor-logo');
  media.appendChild(logo);

  const info = document.createElement('div');
  info.className = 'reproductor-info';

  const nombre = document.createElement('span');
  nombre.className = 'reproductor-nombre';

  const estado = document.createElement('span');
  estado.className = 'reproductor-estado';
  estado.setAttribute('aria-live', 'polite');

  // Controles de reproducción: corazón (C1), pausa y volumen.
  const controles = document.createElement('div');
  controles.className = 'reproductor-controles';

  const btnPausa = document.createElement('button');
  btnPausa.type = 'button';
  btnPausa.className = 'btn-control reproductor-pausa';
  btnPausa.setAttribute('aria-label', 'Pausar');
  btnPausa.appendChild(iconoPausa(20));
  btnPausa.addEventListener('click', alternarPausa);

  // Volumen compartido (radio/TV). El control se encarga de persistir el
  // valor, sincronizar los sliders y el icono de 3 estados.
  const controlVolumen = crearControlVolumen({
    id: 'volumen-radio',
    alCambiarVolumen: (valor) => {
      if (audioActual) audioActual.volume = valor;
    },
    alCambiarMudo: (mudo) => {
      if (audioActual) audioActual.muted = mudo;
    },
  });

  // Minimizar y cerrar: se crean aquí para compartir el estado minimizado.
  const btnMinimizar = crearBotonMinimizar(() => alternarMinimizado(contenedor, btnMinimizar));
  const btnCerrar = crearBotonCerrar(detenerAudio);

  // Acciones del dock, a la derecha de los controles (§5.5). La X ya cierra,
  // así que no hay botón "Detener" separado.
  const acciones = document.createElement('div');
  acciones.className = 'reproductor-acciones';
  acciones.appendChild(btnMinimizar);
  acciones.appendChild(btnCerrar);

  // La barra agrupa controles y acciones. En el dock ancho (≥1024) el CSS la
  // disuelve con `display: contents` para que sus hijos entren en la rejilla
  // horizontal de §5.5; en móvil es una sola fila flexible.
  const barra = document.createElement('div');
  barra.className = 'reproductor-barra';
  barra.appendChild(controles);
  barra.appendChild(acciones);

  info.appendChild(nombre);
  info.appendChild(estado);
  controles.appendChild(btnPausa);
  controles.appendChild(controlVolumen.envoltorio);
  contenedor.appendChild(media);
  contenedor.appendChild(info);
  contenedor.appendChild(barra);
  document.body.appendChild(contenedor);

  reproductorEls = {
    contenedor,
    media,
    logo,
    nombre,
    estado,
    controles,
    btnPausa,
    controlVolumen,
    btnMinimizar,
    btnCerrar,
  };
  // La TV se detiene mediante este registro, sin importar su módulo.
  registrarDetenedor('radio', detenerAudio);

  aplicarMinimizado(contenedor, btnMinimizar, cerrarVolumen);
}

function setEstadoReproductor(estado) {
  if (!reproductorEls) return;
  const textos = {
    conectando: 'Conectando...',
    reproduciendo: 'Reproduciendo',
    error: 'Esta emisora no responde',
  };
  reproductorEls.estado.textContent = textos[estado] || '';
  reproductorEls.contenedor.dataset.estado = estado;
}

function actualizarLogoReproductor(urlLogo) {
  if (!reproductorEls) return;
  const nuevo = crearLogoEmisora(urlLogo, 'reproductor-logo');
  // Se busca en el DOM porque el logo anterior pudo ser reemplazado por el
  // emoji tras un error de carga (y ya no estaría enlazado a reproductorEls).
  // El logo vive siempre dentro de `.reproductor-media`.
  const anterior = reproductorEls.media.querySelector('.reproductor-logo');
  if (anterior) {
    anterior.replaceWith(nuevo);
  } else {
    reproductorEls.media.appendChild(nuevo);
  }
  reproductorEls.logo = nuevo;
}

function actualizarBotonPausa() {
  if (!reproductorEls) return;
  const pausado = !audioActual || audioActual.paused;
  reproductorEls.btnPausa.textContent = '';
  reproductorEls.btnPausa.appendChild(pausado ? iconoPlay(20) : iconoPausa(20));
  reproductorEls.btnPausa.setAttribute('aria-label', pausado ? 'Reanudar' : 'Pausar');
}

function actualizarBotonSilencio() {
  if (!reproductorEls) return;
  reproductorEls.controlVolumen.actualizarEstado({
    mudo: !!(audioActual && audioActual.muted),
    volumen: audioActual ? audioActual.volume : leerEstado('volumenRecordado'),
  });
}

// Cierra la barra de volumen y limpia sus temporizadores. Se usa al minimizar
// y al detener el reproductor.
function cerrarVolumen() {
  if (reproductorEls) reproductorEls.controlVolumen.cerrar();
}

// Pinta el botón de reproducción de una tarjeta (§5.4, C2): la tarjeta que
// suena muestra pausa (o play si está en pausa) y la etiqueta accesible acorde.
// El borde acento de la tarjeta lo controla la clase `.activa`, no este botón.
function pintarBotonTarjeta(boton, activa) {
  if (!boton) return;
  const pausada = !audioActual || audioActual.paused;
  const nombre = boton.dataset.nombre || 'contenido';
  boton.textContent = '';
  boton.appendChild(activa && !pausada ? iconoPausa(20) : iconoPlay(20));
  boton.setAttribute('aria-current', activa ? 'true' : 'false');
  boton.setAttribute('aria-label', activa
    ? `${pausada ? 'Reanudar' : 'Pausar'} ${nombre}`
    : `Reproducir ${nombre}`);
}

// Marca en la lista la emisora que está sonando (por URL del stream).
// Recorre radio (panel y favoritos) y deja que la TV marque sus propias fichas.
function marcarEmisoraActiva() {
  document.querySelectorAll('.emisoras .emisora').forEach((li) => {
    if (li.classList.contains('canal')) return; // La TV tiene su marcador.
    const activa = !!(emisoraActual && li.dataset.url === emisoraActual.streamUrl);
    li.classList.toggle('activa', activa);
    pintarBotonTarjeta(li.querySelector('.btn-reproducir'), activa);
  });
}

function alternarPausa() {
  if (!audioActual) return;
  if (audioActual.paused) {
    setEstadoReproductor('conectando');
    const intento = audioActual.play();
    if (intento !== undefined) {
      intento.catch((e) => {
        // AbortError: la reproducción se canceló (cambio de emisora o load()).
        if (e && e.name === 'AbortError') return;
        setEstadoReproductor('error');
        actualizarBotonPausa();
      });
    }
  } else {
    audioActual.pause();
  }
  actualizarBotonPausa();
}

/**
 * Reproduce una emisora en el <audio> del mini reproductor.
 * @param {Object} item - { type:'radio', itemId, name, country, streamUrl, logo }
 *   Se guarda completo para que el corazón del reproductor sepa qué alternar.
 */
function reproducirEmisora(item = {}) {
  crearReproductor();
  detenerRegistrado('tv'); // Solo puede sonar radio o TV, no ambas.

  // Cortar el audio anterior sin ocultar el reproductor.
  if (audioActual) {
    const anterior = audioActual;
    audioActual = null;
    anterior.pause();
    anterior.removeAttribute('src');
    anterior.load();
    if (anterior.parentNode) anterior.parentNode.removeChild(anterior);
  }

  emisoraActual = {
    type: 'radio',
    itemId: item.itemId != null ? String(item.itemId) : null,
    name: item.name || '',
    country: item.country || '',
    streamUrl: item.streamUrl || '',
    logo: item.logo || '',
  };

  reproductorEls.contenedor.hidden = false;
  reproductorEls.nombre.textContent = emisoraActual.name;
  // Hereda la preferencia minimizada compartida (no se resetea al cambiar).
  aplicarMinimizado(reproductorEls.contenedor, reproductorEls.btnMinimizar, cerrarVolumen);
  actualizarLogoReproductor(emisoraActual.logo);
  actualizarCorazonReproductor(reproductorEls.controles, emisoraActual);
  setEstadoReproductor('conectando');
  marcarEmisoraActiva();

  const audio = document.createElement('audio');
  audio.style.display = 'none';
  audio.volume = leerEstado('volumenRecordado');
  audio.muted = false;

  // Solo actualizar la UI si este audio sigue siendo el actual.
  audio.addEventListener('playing', () => {
    if (audio !== audioActual) return;
    setEstadoReproductor('reproduciendo');
    actualizarBotonPausa();
  });

  audio.addEventListener('waiting', () => {
    if (audio !== audioActual) return;
    // Un corte durante la reproducción se muestra como "Conectando...".
    if (!audio.paused) setEstadoReproductor('conectando');
  });

  audio.addEventListener('error', () => {
    if (audio !== audioActual) return;
    setEstadoReproductor('error');
    actualizarBotonPausa();
  });

  audio.addEventListener('play', () => {
    actualizarBotonPausa();
    marcarEmisoraActiva();
  });
  audio.addEventListener('pause', () => {
    actualizarBotonPausa();
    marcarEmisoraActiva();
  });

  audio.src = emisoraActual.streamUrl;
  document.body.appendChild(audio);
  audioActual = audio;

  actualizarBotonSilencio();
  actualizarBotonPausa();

  const intento = audio.play();
  if (intento !== undefined) {
    intento
      .then(() => {
        if (audio !== audioActual) return;
        actualizarBotonPausa();
      })
      .catch((e) => {
        if (audio !== audioActual) return;
        // AbortError: se canceló por cambiar de emisora o por load().
        if (e && e.name === 'AbortError') return;
        setEstadoReproductor('error');
        actualizarBotonPausa();
      });
  }
}

// URL de la emisora que está en reproducción ahora ('' si no hay ninguna).
// Permite a la administración comprobar que el contenido a bloquear es
// justo el que suena antes de detenerlo.
function urlRadioSonando() {
  return emisoraActual ? emisoraActual.streamUrl : '';
}

// Item completo en reproducción (null si no hay radio sonando). El panel de
// bloqueos lo usa para coincidir por tipo e identificador (§5.8).
function itemRadioSonando() {
  return emisoraActual;
}

// El control de volumen de TV comparte el mismo valor con la radio.
function ajustarVolumenAudio(valor) {
  if (audioActual) audioActual.volume = valor;
}

/**
 * Detiene la reproducción, libera el stream y oculta el mini reproductor.
 */
function detenerAudio() {
  // Cierra la barra antes de ocultar el reproductor: no debe quedar abierta ni
  // con temporizadores vivos sobre un dock oculto.
  cerrarVolumen();

  if (audioActual) {
    const audio = audioActual;
    audioActual = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load(); // Liberar recursos del navegador
    if (audio.parentNode) audio.parentNode.removeChild(audio);
  }

  emisoraActual = null;
  marcarEmisoraActiva();

  if (reproductorEls) {
    // El corazón se reconstruye en la próxima reproducción; oculto no se puede
    // pulsar, pero se limpia para no dejar el item anterior en el DOM.
    actualizarCorazonReproductor(reproductorEls.controles, null);
    reproductorEls.contenedor.hidden = true;
    setEstadoReproductor('inactivo');
    // Limpia la clase minimizado (la X ya reseteó la preferencia).
    aplicarMinimizado(reproductorEls.contenedor, reproductorEls.btnMinimizar, cerrarVolumen);
  }
}



// Se registra dentro de crearReproductor(), que llama init().
export {
  crearReproductor,
  reproducirEmisora,
  detenerAudio,
  marcarEmisoraActiva,
  alternarPausa,
  ajustarVolumenAudio,
  urlRadioSonando,
  itemRadioSonando,
};
