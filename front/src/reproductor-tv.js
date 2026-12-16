// Reproductor de TV fijo.
// Mantiene su propio <video>, carga hls.js bajo demanda y conserva sus
// referencias al DOM. Detiene la radio mediante el registro compartido.

import { escribirEstado, leerEstado } from './estado.js';
import { detenerRegistrado, registrarDetenedor } from './registro.js';
import { ajustarVolumenAudio } from './reproductor-radio.js';
import {
  crearBotonCerrar,
  crearBotonMinimizar,
  aplicarMinimizado,
  alternarMinimizado,
  actualizarCorazonReproductor,
} from './reproductor-ui.js';
import { crearControlVolumen } from './control-volumen.js';
import { iconoPausa, iconoPlay, iconoPantallaCompleta, iconoLogo } from './iconos.js';

// TV: estado independiente del reproductor de radio.
let videoActual = null;
let hlsActual = null;
// Item que suena ahora, con la forma que usa el corazón del reproductor:
// { type, itemId, name, country, streamUrl, logo }.
let canalActual = null;
let reproductorTvEls = null;
let intentoTv = 0; // invalida arranques asíncronos antiguos (import de hls.js)
let HlsClase = null; // módulo hls.js cargado bajo demanda

// Pantalla completa: el auto-ocultado de controles y el bloqueo de orientación
// se piden una sola vez por entrada. El temporizador se cancela al pausar,
// salir de pantalla completa o cerrar el reproductor.
const RETARDO_OCULTAR_CONTROLES = 3000;
let temporizadorControles = null;
let orientacionSolicitada = false;

function setEstadoTv(estado) {
  if (!reproductorTvEls) return;
  const textos = {
    conectando: 'Conectando...',
    reproduciendo: 'Reproduciendo',
    error: 'Este canal no responde o no permite reproducirse desde el navegador',
  };
  reproductorTvEls.estado.textContent = textos[estado] || '';
  reproductorTvEls.contenedor.dataset.estado = estado;
}

function actualizarBotonPausaTv() {
  if (!reproductorTvEls) return;
  const pausado = !videoActual || videoActual.paused;
  reproductorTvEls.btnPausa.textContent = '';
  reproductorTvEls.btnPausa.appendChild(pausado ? iconoPlay(20) : iconoPausa(20));
  reproductorTvEls.btnPausa.setAttribute('aria-label', pausado ? 'Reanudar' : 'Pausar');
}

function actualizarBotonSilencioTv() {
  if (!reproductorTvEls) return;
  reproductorTvEls.controlVolumen.actualizarEstado({
    mudo: !!(videoActual && videoActual.muted),
    volumen: videoActual ? videoActual.volume : leerEstado('volumenRecordado'),
  });
}

// Cierra la barra de volumen y limpia sus temporizadores.
function cerrarVolumenTv() {
  if (reproductorTvEls) reproductorTvEls.controlVolumen.cerrar();
}

// Pinta el botón de reproducción de una tarjeta de TV (§5.4, C2): la tarjeta
// que se está reproduciendo muestra pausa (o play si está en pausa).
function pintarBotonTarjeta(boton, activo) {
  if (!boton) return;
  const pausado = !videoActual || videoActual.paused;
  const nombre = boton.dataset.nombre || 'contenido';
  boton.textContent = '';
  boton.appendChild(activo && !pausado ? iconoPausa(20) : iconoPlay(20));
  boton.setAttribute('aria-current', activo ? 'true' : 'false');
  boton.setAttribute('aria-label', activo
    ? `${pausado ? 'Reanudar' : 'Pausar'} ${nombre}`
    : `Reproducir ${nombre}`);
}

// Marca en la lista el canal que está sonando (por URL del stream). Incluye
// las tarjetas de TV de "Mis favoritos", que comparten la clase `.canal`.
function marcarCanalActivo() {
  document.querySelectorAll('.emisoras .emisora.canal').forEach((li) => {
    const activo = !!(canalActual && li.dataset.url === canalActual.streamUrl);
    li.classList.toggle('activa', activo);
    pintarBotonTarjeta(li.querySelector('.btn-reproducir'), activo);
  });
}

function alternarPausaTv() {
  if (!videoActual || !canalActual) return;
  if (videoActual.paused) {
    setEstadoTv('conectando');
    intentarReproducirVideo(videoActual);
  } else {
    videoActual.pause();
  }
  actualizarBotonPausaTv();
}

// --- Pantalla completa: orientación, auto-ocultado y salida ---
// Cubre tanto la API estándar como la prefijada de Safari antiguo.
function pantallaCompletaActiva(contenedor) {
  return (
    document.fullscreenElement === contenedor ||
    document.webkitFullscreenElement === contenedor
  );
}

// Pide el bloqueo horizontal una sola vez por entrada. La promesa puede
// rechazarse (escritorio, permisos, iOS): se ignora. Si el vídeo ya es
// vertical, girar la pantalla no aporta nada y no se pide.
function bloquearOrientacionHorizontal() {
  if (orientacionSolicitada) return;
  orientacionSolicitada = true;

  if (videoActual && videoActual.videoHeight > videoActual.videoWidth) return;

  try {
    const orientacion = window.screen && window.screen.orientation;
    if (!orientacion || typeof orientacion.lock !== 'function') return;
    const intento = orientacion.lock('landscape');
    if (intento && typeof intento.catch === 'function') intento.catch(() => {});
  } catch {
    // Navegador sin soporte: la pantalla completa sigue funcionando.
  }
}

// El evento fullscreenchange cubre el gesto de atrás de Android y Escape.
function liberarOrientacionHorizontal() {
  orientacionSolicitada = false;
  try {
    const orientacion = window.screen && window.screen.orientation;
    if (orientacion && typeof orientacion.unlock === 'function') orientacion.unlock();
  } catch {
    // Sin soporte: no hay bloqueo que liberar.
  }
}

function limpiarTemporizadorControles() {
  if (temporizadorControles !== null) {
    clearTimeout(temporizadorControles);
    temporizadorControles = null;
  }
}

// Solo el foco de teclado mantiene los controles visibles. `:focus-visible`
// evita que un clic con puntero los deje fijos para siempre.
function focoTecladoDentro(contenedor) {
  const activo = document.activeElement;
  if (!activo || activo === document.body || !contenedor.contains(activo)) return false;
  try {
    return activo.matches(':focus-visible');
  } catch {
    return true;
  }
}

function ocultarControlesPantallaCompleta() {
  temporizadorControles = null;
  if (!reproductorTvEls) return;
  const { contenedor } = reproductorTvEls;
  if (!pantallaCompletaActiva(contenedor)) return;
  if (!videoActual || videoActual.paused) return;
  if (focoTecladoDentro(contenedor)) return;
  // La barra de volumen abierta cuenta como uso activo: se reprograma el
  // ocultado en vez de esconder los controles bajo el puntero.
  if (contenedor.querySelector('.volumen-control[data-abierto="true"]')) {
    programarOcultadoControles();
    return;
  }
  contenedor.classList.add('controles-ocultos');
}

function programarOcultadoControles() {
  limpiarTemporizadorControles();
  if (!reproductorTvEls) return;
  const { contenedor } = reproductorTvEls;
  if (!pantallaCompletaActiva(contenedor)) return;
  if (!videoActual || videoActual.paused) return;
  temporizadorControles = setTimeout(ocultarControlesPantallaCompleta, RETARDO_OCULTAR_CONTROLES);
}

function mostrarControlesPantallaCompleta() {
  if (!reproductorTvEls) return;
  reproductorTvEls.contenedor.classList.remove('controles-ocultos');
  programarOcultadoControles();
}

// Toque sobre el vídeo: alterna la visibilidad de info, controles y X. En
// pausa no se ocultan, para no dejar la pantalla sin salida visible.
function alternarControlesPantallaCompleta() {
  if (!reproductorTvEls) return;
  const { contenedor } = reproductorTvEls;
  if (!pantallaCompletaActiva(contenedor)) return;
  if (!videoActual || videoActual.paused) {
    mostrarControlesPantallaCompleta();
    return;
  }
  if (contenedor.classList.contains('controles-ocultos')) {
    mostrarControlesPantallaCompleta();
  } else {
    limpiarTemporizadorControles();
    contenedor.classList.add('controles-ocultos');
  }
}

function manejarCambioPantallaCompleta() {
  if (!reproductorTvEls) return;
  const { contenedor, btnPantalla } = reproductorTvEls;
  const activa = pantallaCompletaActiva(contenedor);

  btnPantalla.setAttribute(
    'aria-label',
    activa ? 'Salir de pantalla completa' : 'Pantalla completa'
  );

  if (activa) {
    // Si ya se pidió tras resolver requestFullscreen, el marcador lo evita.
    bloquearOrientacionHorizontal();
    contenedor.classList.remove('controles-ocultos');
    programarOcultadoControles();
  } else {
    limpiarTemporizadorControles();
    contenedor.classList.remove('controles-ocultos');
    liberarOrientacionHorizontal();
  }
}

function alternarPantallaCompleta() {
  if (!reproductorTvEls) return;
  const contenedor = reproductorTvEls.contenedor;
  const video = videoActual;

  // Ya en pantalla completa del contenedor: salir.
  if (pantallaCompletaActiva(contenedor)) {
    if (typeof document.exitFullscreen === 'function') document.exitFullscreen();
    else if (typeof document.webkitExitFullscreen === 'function') document.webkitExitFullscreen();
    return;
  }

  // Pantalla completa del contenedor (incluye los controles propios). El
  // bloqueo de orientación se pide después de entrar, una sola vez.
  if (typeof contenedor.requestFullscreen === 'function') {
    const intento = contenedor.requestFullscreen();
    if (intento && typeof intento.then === 'function') {
      intento
        .then(() => {
          bloquearOrientacionHorizontal();
          programarOcultadoControles();
        })
        .catch(() => {});
    }
    return;
  }
  if (typeof contenedor.webkitRequestFullscreen === 'function') {
    contenedor.webkitRequestFullscreen();
    return;
  }

  // iPhone: pantalla completa nativa del <video>, sin bloqueo ni giros CSS.
  if (video && typeof video.webkitEnterFullscreen === 'function') {
    video.webkitEnterFullscreen();
  }
}

// Indica si existe alguna vía de pantalla completa (estándar, prefijada o la
// del <video> de iOS). Si no, el botón se oculta para no ofrecer algo roto.
function soportaPantallaCompleta() {
  const raiz = document.documentElement;
  const videoPrueba = document.createElement('video');
  return (
    typeof raiz.requestFullscreen === 'function' ||
    typeof raiz.webkitRequestFullscreen === 'function' ||
    typeof videoPrueba.webkitEnterFullscreen === 'function'
  );
}

// Carga hls.js bajo demanda: no pesa en la carga inicial de la página.
async function cargarHls() {
  if (!HlsClase) {
    const modulo = await import('hls.js');
    HlsClase = modulo.default || modulo;
  }
  return HlsClase;
}

// Construye una sola vez el reproductor de TV.
function crearReproductorTv() {
  if (reproductorTvEls) return;

  const contenedor = document.createElement('section');
  contenedor.id = 'tv-player';
  contenedor.className = 'reproductor reproductor--tv';
  contenedor.hidden = true; // Oculto hasta que haya un canal.
  contenedor.setAttribute('aria-label', 'Reproductor de TV');

  const pantalla = document.createElement('div');
  pantalla.className = 'tv-pantalla';

  // Placeholder "En vivo" mientras conecta (§5.5). Es decorativo: el estado
  // real se anuncia por `.reproductor-estado` (aria-live). Se oculta al
  // reproducir y en minimizado.
  const placeholder = document.createElement('div');
  placeholder.className = 'tv-placeholder';
  placeholder.setAttribute('aria-hidden', 'true');
  const iconoPlaceholder = iconoLogo('tv', 24);
  const textoPlaceholder = document.createElement('span');
  textoPlaceholder.textContent = 'En vivo';
  placeholder.appendChild(iconoPlaceholder);
  placeholder.appendChild(textoPlaceholder);

  // Media: el bloque del vídeo (16:9) o, en su caso, el placeholder.
  const media = document.createElement('div');
  media.className = 'reproductor-media';
  media.appendChild(pantalla);
  pantalla.appendChild(placeholder);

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
  btnPausa.addEventListener('click', alternarPausaTv);

  // Volumen compartido con la radio (mismo valor y mismo icono de 3 estados).
  const controlVolumen = crearControlVolumen({
    id: 'volumen-tv',
    alCambiarVolumen: (valor) => {
      if (videoActual) videoActual.volume = valor;
      ajustarVolumenAudio(valor);
    },
    alCambiarMudo: (mudo) => {
      if (videoActual) videoActual.muted = mudo;
    },
    // Al abrir la barra en pantalla completa, los controles no deben
    // auto-ocultarse mientras se usa.
    alAbrir: () => {
      if (reproductorTvEls && pantallaCompletaActiva(reproductorTvEls.contenedor)) {
        mostrarControlesPantallaCompleta();
      }
    },
  });

  const btnPantalla = document.createElement('button');
  btnPantalla.type = 'button';
  btnPantalla.className = 'btn-control reproductor-pantalla';
  btnPantalla.setAttribute('aria-label', 'Pantalla completa');
  btnPantalla.title = 'Pantalla completa';
  btnPantalla.appendChild(iconoPantallaCompleta(20));
  btnPantalla.addEventListener('click', alternarPantallaCompleta);
  // Sin ninguna vía de pantalla completa (algunos navegadores), no se ofrece.
  if (!soportaPantallaCompleta()) btnPantalla.hidden = true;

  // Minimizar y cerrar: comparten la preferencia minimizada con la radio.
  const btnMinimizar = crearBotonMinimizar(() => alternarMinimizado(contenedor, btnMinimizar));
  const btnCerrar = crearBotonCerrar(detenerTv);

  // Acciones del dock, a la derecha (§5.5). La X ya cierra, así que no hay
  // botón "Detener" separado.
  const acciones = document.createElement('div');
  acciones.className = 'reproductor-acciones';
  acciones.appendChild(btnPantalla);
  acciones.appendChild(btnMinimizar);
  acciones.appendChild(btnCerrar);

  // En el dock ancho (≥1024) el CSS disuelve la barra (`display: contents`)
  // para entrar en la rejilla horizontal de §5.5; en móvil es una fila flex.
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

  // Con la miniatura (minimizado), un toque fuera de los botones expande.
  contenedor.addEventListener('click', (evento) => {
    if (!contenedor.classList.contains('minimizado')) return;
    if (evento.target.closest('button')) return;
    escribirEstado('reproductorMinimizado', false);
    aplicarMinimizado(contenedor, btnMinimizar, cerrarVolumenTv);
  });

  // Toque en el vídeo: muestra u oculta info/controles/X en pantalla completa.
  pantalla.addEventListener('click', alternarControlesPantallaCompleta);

  // El foco de teclado y la interacción con los controles reinician el
  // temporizador para que no desaparezcan mientras se usan.
  contenedor.addEventListener('focusin', () => {
    if (!pantallaCompletaActiva(contenedor)) return;
    mostrarControlesPantallaCompleta();
  });
  contenedor.addEventListener('focusout', () => {
    if (!pantallaCompletaActiva(contenedor)) return;
    programarOcultadoControles();
  });
  contenedor.addEventListener('pointerdown', (evento) => {
    if (!pantallaCompletaActiva(contenedor)) return;
    if (evento.target.closest('.reproductor-barra')) {
      mostrarControlesPantallaCompleta();
    }
  });
  // Arrastrar el volumen mantiene los controles visibles mientras se usa.
  contenedor.addEventListener('input', (evento) => {
    if (!pantallaCompletaActiva(contenedor)) return;
    if (evento.target.closest('.reproductor-controles')) mostrarControlesPantallaCompleta();
  });

  // Refleja el estado real de pantalla completa (incluye el prefijado) y
  // libera el bloqueo de orientación al salir con atrás o Escape.
  document.addEventListener('fullscreenchange', manejarCambioPantallaCompleta);
  document.addEventListener('webkitfullscreenchange', manejarCambioPantallaCompleta);

  reproductorTvEls = {
    contenedor,
    media,
    pantalla,
    placeholder,
    nombre,
    estado,
    controles,
    btnPausa,
    controlVolumen,
    btnPantalla,
    btnMinimizar,
    btnCerrar,
  };
  // La radio se detiene mediante este registro, sin importar su módulo.
  registrarDetenedor('tv', detenerTv);

  aplicarMinimizado(contenedor, btnMinimizar, cerrarVolumenTv);
}

// Libera hls.js y el <video> actual sin tocar la visibilidad del reproductor.
function limpiarReproductorTv() {
  limpiarTemporizadorControles();
  // Cambiar de canal o cerrar no debe dejar la barra de volumen abierta.
  cerrarVolumenTv();

  if (hlsActual) {
    // destroy() detiene descargas y elimina los listeners internos.
    hlsActual.destroy();
    hlsActual = null;
  }

  if (videoActual) {
    const video = videoActual;
    videoActual = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (video.parentNode) video.parentNode.removeChild(video);
  }

  canalActual = null;
  marcarCanalActivo();
  // El corazón apuntaba al canal anterior; la próxima reproducción lo recrea.
  if (reproductorTvEls) actualizarCorazonReproductor(reproductorTvEls.controles, null);
}

function detenerTv() {
  intentoTv += 1; // Invalida cualquier arranque asíncrono pendiente.

  // No dejar el navegador en pantalla completa sobre un reproductor oculto.
  if (reproductorTvEls && pantallaCompletaActiva(reproductorTvEls.contenedor)) {
    if (typeof document.exitFullscreen === 'function') document.exitFullscreen();
    else if (typeof document.webkitExitFullscreen === 'function') document.webkitExitFullscreen();
  }

  // fullscreenchange también libera; se repite aquí para cubrir el cierre
  // cuando la salida de pantalla completa no llegó a disparar el evento.
  limpiarTemporizadorControles();
  liberarOrientacionHorizontal();

  limpiarReproductorTv();

  if (reproductorTvEls) {
    reproductorTvEls.contenedor.hidden = true;
    reproductorTvEls.contenedor.classList.remove('controles-ocultos');
    setEstadoTv('inactivo');
    // Limpia la clase minimizado (la X ya reseteó la preferencia).
    aplicarMinimizado(reproductorTvEls.contenedor, reproductorTvEls.btnMinimizar, cerrarVolumenTv);
  }
}

function intentarReproducirVideo(video) {
  const intento = video.play();
  if (intento !== undefined) {
    intento.catch((e) => {
      if (video !== videoActual) return;
      // AbortError: pausa o cambio de canal mientras cargaba.
      if (e && e.name === 'AbortError') return;
      setEstadoTv('error');
      actualizarBotonPausaTv();
    });
  }
}

/**
 * Reproduce un canal de TV.
 * Orden: hls.js si está soportado; si no, HLS nativo; si no, error claro.
 * @param {Object} item - { type:'tv', itemId, name, country, streamUrl, logo }
 *   Se guarda completo para que el corazón del reproductor sepa qué alternar.
 */
async function reproducirCanal(item = {}) {
  crearReproductorTv();
  detenerRegistrado('radio'); // Solo un reproductor activo a la vez.

  limpiarReproductorTv();
  const intento = ++intentoTv;

  canalActual = {
    type: 'tv',
    itemId: item.itemId != null ? String(item.itemId) : null,
    name: item.name || '',
    country: item.country || '',
    streamUrl: item.streamUrl || '',
    logo: item.logo || '',
  };
  const streamUrl = canalActual.streamUrl;

  reproductorTvEls.contenedor.hidden = false;
  reproductorTvEls.contenedor.classList.remove('controles-ocultos');
  reproductorTvEls.nombre.textContent = canalActual.name;
  // Hereda la preferencia minimizada compartida (no se resetea al cambiar).
  aplicarMinimizado(reproductorTvEls.contenedor, reproductorTvEls.btnMinimizar);
  actualizarCorazonReproductor(reproductorTvEls.controles, canalActual);
  setEstadoTv('conectando');
  marcarCanalActivo();

  const video = document.createElement('video');
  video.className = 'tv-video';
  video.playsInline = true;
  video.volume = leerEstado('volumenRecordado');
  video.muted = false;
  reproductorTvEls.pantalla.appendChild(video);
  videoActual = video;

  // Solo actualizar la UI si este video sigue siendo el actual.
  video.addEventListener('playing', () => {
    if (video !== videoActual) return;
    setEstadoTv('reproduciendo');
    actualizarBotonPausaTv();
    programarOcultadoControles();
  });

  video.addEventListener('waiting', () => {
    if (video !== videoActual) return;
    if (!video.paused) setEstadoTv('conectando');
  });

  video.addEventListener('error', () => {
    if (video !== videoActual) return;
    setEstadoTv('error');
    actualizarBotonPausaTv();
  });

  video.addEventListener('play', () => {
    actualizarBotonPausaTv();
    marcarCanalActivo();
    programarOcultadoControles();
  });
  video.addEventListener('pause', () => {
    actualizarBotonPausaTv();
    marcarCanalActivo();
    // En pausa los controles quedan siempre visibles.
    limpiarTemporizadorControles();
    if (reproductorTvEls) reproductorTvEls.contenedor.classList.remove('controles-ocultos');
  });

  actualizarBotonSilencioTv();
  actualizarBotonPausaTv();

  let Hls = null;
  try {
    Hls = await cargarHls();
  } catch (e) {
    console.error('No se pudo cargar hls.js:', e);
  }

  // Mientras se cargaba el módulo pudo cambiar el canal, detenerse o cambiarse de pestaña.
  if (intento !== intentoTv) return;

  if (Hls && Hls.isSupported()) {
    const hls = new Hls();
    hlsActual = hls;

    hls.on(Hls.Events.ERROR, (evento, datos) => {
      if (hls !== hlsActual) return;
      if (!datos || !datos.fatal) return; // Los no fatales se recuperan solos.

      // Error irrecuperable (red/media): estado claro y liberar la instancia.
      setEstadoTv('error');
      actualizarBotonPausaTv();
      hls.destroy();
      if (hlsActual === hls) hlsActual = null;
    });

    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      if (hls !== hlsActual) return;
      intentarReproducirVideo(video);
    });

    hls.loadSource(streamUrl);
    hls.attachMedia(video);
    return;
  }

  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = streamUrl;
    intentarReproducirVideo(video);
    return;
  }

  setEstadoTv('error');
}



// URL del canal que está en reproducción ahora ('' si no hay ninguno).
// Permite a la administración comprobar que el contenido a bloquear es
// justo el que suena antes de detenerlo.
function urlTvSonando() {
  return canalActual ? canalActual.streamUrl : '';
}

// Item completo en reproducción (null si no hay TV sonando). El panel de
// bloqueos lo usa para coincidir por tipo e identificador (§5.8).
function itemTvSonando() {
  return canalActual;
}

// Se registra dentro de crearReproductorTv(), que llama init().
export {
  crearReproductorTv,
  reproducirCanal,
  detenerTv,
  marcarCanalActivo,
  alternarPausaTv,
  urlTvSonando,
  itemTvSonando,
};
