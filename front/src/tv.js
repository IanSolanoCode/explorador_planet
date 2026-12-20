// Carga de canales de TV para un país.
// Mantiene su propio AbortController para descartar la petición anterior.

import { normalizarCountry } from './paises.js';
import { API_BASE } from './utils.js';

// Mapa de categorías de TV a español.
// Se obtienen los ids REALES de https://iptv-org.github.io/api/categories.json.
// Si el servicio no está disponible, se usa el fallback de channels.json.
// IDs sin traducción se muestran tal cual (string).
// Radio no cambia.
const CATEGORIAS_TV = {
  // Televisión en vivo / live TV
  1: 'Noticias',
  2: 'Deportes',
  3: 'Cultura',
  4: 'Entretenimiento',
  5: 'Cine',
  6: 'Música',
  7: 'Kids',
  8: 'Ficción',
  9: 'Documental',
  10: 'Ciencia',
  // Agrega más categorías según la API iptv-org sea actualizada
  '-1': 'Otros',
};

/**
 * Obtiene el nombre legible de una categoría de TV.
 * @param {number|string} id - ID de categoría (número o string del API)
 * @returns {string} Nombre en español o el ID si no hay coincidencia
 */
function obtenerNombreCategoria(id) {
  if (id === null || id === undefined || id === '') return '';
  const clave = String(id);
  return CATEGORIAS_TV[clave] || id;
}

/**
 * Establece la categoría en un objeto canal, usando el mapa traducido.
 * @param {Object} canal - Objeto canal del API
 * @returns {Object} Canal con categoría traducida o original
 */
function aplicarCategoriaTv(canal) {
  return {
    ...canal,
    categoria: obtenerNombreCategoria(canal.category),
  };
}

let controladorTv = null;

/**
 * Carga los canales de TV de un país.
 * Usa su propio AbortController para descartar la petición anterior.
 * @param {string} iso2 - Código ISO-2 de 2 letras
 * @returns {Promise<Object>} estado de carga, canales normalizados y URL intentada
 */
async function cargarTv(iso2) {
  if (controladorTv) controladorTv.abort();
  controladorTv = new AbortController();

  const url = `${API_BASE}/countries/${iso2}/tv`;

  try {
    const res = await fetch(url, { signal: controladorTv.signal });

    if (!res.ok) {
      return { error: true, url };
    }

    const data = await res.json();

    if (!data || !Array.isArray(data.data)) {
      return { error: false, vacio: true, canales: [], url };
    }

    const canales = data.data
      .filter((canal) => canal && canal.streamUrl)
      .map((canal) => aplicarCategoriaTv({
        id: canal.id != null ? String(canal.id) : '',
        country: normalizarCountry(canal.country, iso2),
        nombre: canal.name || 'Sin nombre',
        streamUrl: canal.streamUrl,
        logo: canal.logo || '',
        secure: canal.secure !== false,
      }));

    return {
      error: false,
      vacio: canales.length === 0,
      canales,
      url,
    };
  } catch (e) {
    if (e.name === 'AbortError') {
      return { cancelled: true };
    }
    console.error('Error cargando TV:', e);
    return { error: true, url };
  }
}


export function cancelarCargaTv() {
  if (controladorTv) controladorTv.abort();
}

export { cargarTv };
