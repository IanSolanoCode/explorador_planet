// Sincronización tras crear un bloqueo (§5.8): comparte efecto entre el modal
// de la tarjeta (`admin.js`) y el formulario del panel (`admin-bloqueo-form.js`).
// Sin efectos secundarios al importar: solo se ejecutan sus funciones.
//
// Invariantes:
// - Un bloqueo se considera "sonando" si coincide por tipo e identificador con
//   el item del reproductor activo; no se corta otro contenido.
// - La tarjeta se reconoce por `data-tipo` + `data-item-id` (panel y favoritos);
//   además se acepta la referencia directa que pasa el modal de la tarjeta.
// - El mapa de favoritos y los corazones visibles se mantienen coherentes
//   aunque la vista actual no sea la de bloqueos.

import { mapaFavoritos } from './estado.js';
import { detenerRegistrado } from './registro.js';
import { actualizarCorazonesVisibles } from './favoritos.js';
import { actualizarSeccionFavoritos } from './favoritos-ui.js';
import { itemRadioSonando } from './reproductor-radio.js';
import { itemTvSonando } from './reproductor-tv.js';

function normalizarTipo(tipo) {
  return tipo === 'tv' ? 'tv' : 'radio';
}

function normalizarId(itemId) {
  return itemId == null ? '' : String(itemId).trim();
}

// ¿El item bloqueado es exactamente el que está en el reproductor activo?
function esElQueSuena(tipo, itemId) {
  const sonando = tipo === 'tv' ? itemTvSonando() : itemRadioSonando();
  if (!sonando || normalizarTipo(sonando.type) !== tipo) return false;
  const idSonando = normalizarId(sonando.itemId);
  return !!idSonando && idSonando === itemId;
}

// Quita del DOM las tarjetas visibles del contenido bloqueado. Si alguna vive
// en una sección de "Mis favoritos", actualiza su contador y su vacío.
function quitarTarjetasBloqueadas(tipo, itemId, tarjetaReferencia) {
  const seccionesTocadas = new Set();
  const quitar = (elemento) => {
    if (!elemento || !elemento.isConnected) return;
    const seccion = elemento.closest ? elemento.closest('.favoritos-seccion') : null;
    if (seccion) seccionesTocadas.add(seccion);
    elemento.remove();
  };

  if (tarjetaReferencia && tarjetaReferencia.isConnected) quitar(tarjetaReferencia);

  document.querySelectorAll('[data-tipo][data-item-id]').forEach((elemento) => {
    const mismoTipo = normalizarTipo(elemento.dataset.tipo) === tipo;
    const mismoId = normalizarId(elemento.dataset.itemId) === itemId;
    if (mismoTipo && mismoId) quitar(elemento);
  });

  seccionesTocadas.forEach((seccion) => actualizarSeccionFavoritos(seccion));
}

/**
 * Aplica los efectos globales de un bloqueo recién creado (§5.8).
 * @param {Object} item - { type: 'tv'|'radio', itemId } del contenido bloqueado
 * @param {HTMLElement|null} [tarjeta] - tarjeta concreta que abrió el modal
 */
export function sincronizarBloqueo(item, tarjeta = null) {
  if (!item || item.itemId == null) return;

  const tipo = normalizarTipo(item.type);
  const itemId = normalizarId(item.itemId);
  if (!itemId) return;

  // 1) Si está sonando justo ese contenido (mismo tipo e id), se detiene.
  if (esElQueSuena(tipo, itemId)) {
    detenerRegistrado(tipo);
  }

  // 2) Quitar la tarjeta visible (panel del país o, si aplica, favoritos).
  quitarTarjetasBloqueadas(tipo, itemId, tarjeta);

  // 3) Limpiar el favorito local y refrescar corazones (dock y tarjetas).
  mapaFavoritos().delete(`${tipo}:${itemId}`);
  actualizarCorazonesVisibles();
}

// Región aria-live de "Bloqueos" (§5.8). Se vacía antes de escribir para que
// dos anuncios seguidos se vuelvan a leer. Se crea si la página no la trae.
export function anunciarBloqueo(texto) {
  if (!texto) return;

  let region = document.getElementById('bloqueos-anuncio');
  if (!region) {
    const contenedor = document.getElementById('sidebar') || document.body;
    if (!contenedor) return;
    region = document.createElement('p');
    region.id = 'bloqueos-anuncio';
    region.className = 'solo-lectores';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    contenedor.appendChild(region);
  }

  region.textContent = '';
  window.setTimeout(() => {
    if (region.isConnected) region.textContent = texto;
  }, 60);
}
