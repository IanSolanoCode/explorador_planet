// Favoritos: corazones, lista del panel y peticiones a la API.
// No importa panel.js ni modal-auth.js: el panel reconstruye la lista al
// cambiar de modo y el modal se inyecta con configurarAperturaAuth().

import { escribirEstado, leerEstado, mapaFavoritos } from './estado.js';
import { normalizarCountry, paisSeleccionadoIso2 } from './paises.js';
import { API_BASE } from './utils.js';
import { mostrarAviso, peticionApi } from './api.js';
import { expandirHoja } from './hoja.js';
import { volverAlPanel, registrarCorazonFavorito } from './registro.js';
import { limpiarPanel, mostrarCabecera, mostrarEstado, mostrarNota } from './panel-ui.js';
import { marcarEmisoraActiva } from './reproductor-radio.js';
import { marcarCanalActivo } from './reproductor-tv.js';
import { iconoCorazon } from './iconos.js';
import {
  TEXTO_TODO_VACIO,
  crearMensajeVacio,
  crearSeccionFavoritos,
  quitarTarjetaDelPanel,
} from './favoritos-ui.js';

let controladorFavoritos = null;
// Asocia cada corazón con su item y su variante de etiqueta para poder
// actualizarlo sin re-renderizar listas: { item, generico }.
const itemsBotonFavorito = new WeakMap();

// Invalida las mutaciones pendientes de un render anterior: una respuesta
// lenta solo puede repintar la vista en la que se lanzó (§5.7).
let generacionFavoritos = 0;

// Clave estable `${type}:${itemId}` usada en el Map de favoritos.
function claveFavorito(tipo, itemId) {
  return `${tipo}:${itemId != null ? String(itemId) : ''}`;
}

// La apertura del modal se configura desde init() (main.js).
let abrirModal = null;

export function configurarAperturaAuth(fn) {
  abrirModal = fn;
}

function marcarVistaFavoritos(activa) {
  escribirEstado('vistaFavoritos', !!activa);
  const boton = document.getElementById('btn-favoritos');
  if (!boton) return;
  boton.classList.toggle('activo', leerEstado('vistaFavoritos'));
  boton.setAttribute('aria-pressed', leerEstado('vistaFavoritos') ? 'true' : 'false');
}

function setupFavoritos() {
  const boton = document.getElementById('btn-favoritos');
  if (boton) boton.addEventListener('click', mostrarFavoritos);
  // Los reproductores piden por el registro el corazón genérico del dock; así
  // ningún reproductor importa este módulo (evita el ciclo con boton-reproducir).
  registrarCorazonFavorito((item) => crearBotonFavorito(item, { generico: true }));
  // La X de la hoja la gestiona hoja.js/globo.js: al salir de la vista, el
  // corazón vuelve a quedar desmarcado y el siguiente clic reabre la lista.
  marcarVistaFavoritos(false);
}

// Invalida respuestas de favoritos en curso. Se usa al cerrar sesión para que
// una petición lenta no vuelva a pintar corazones de una sesión ya cerrada.
function invalidarPeticionesFavoritos() {
  escribirEstado('versionSesion', leerEstado('versionSesion') + 1);
  escribirEstado('peticionFavoritosActual', leerEstado('peticionFavoritosActual') + 1);
  if (controladorFavoritos) {
    controladorFavoritos.abort();
    controladorFavoritos = null;
  }
}

function convertirFavoritoAItem(favorito) {
  if (!favorito) return null;
  if (favorito.type !== 'tv' && favorito.type !== 'radio') return null;
  if (favorito.itemId == null) return null;

  return {
    // `id` de la fila de la API: lo necesita DELETE /favorites/{id}. Antes se
    // descartaba y el corazón solo podía borrar desde el mapa.
    favoritoId: favorito.id,
    type: favorito.type,
    itemId: String(favorito.itemId),
    name: favorito.name || 'Sin nombre',
    // `country` conserva el respaldo del país abierto para reutilizar el item
    // en el corazón; `pais` es el valor real que se pinta como chip (§5.7).
    country: normalizarCountry(favorito.country, paisSeleccionadoIso2()),
    pais: normalizarCountry(favorito.country),
    streamUrl: favorito.streamUrl || '',
    logo: favorito.logo || '',
  };
}

async function cargarFavoritos({ renderPanel = false } = {}) {
  if (!leerEstado('usuarioActual') || !leerEstado('token')) {
    if (renderPanel || leerEstado('vistaFavoritos')) renderFavoritosPanel({ sinSesion: true });
    return;
  }

  if (controladorFavoritos) controladorFavoritos.abort();
  controladorFavoritos = new AbortController();
  const controlador = controladorFavoritos;
  const version = leerEstado('versionSesion');
  const peticion = leerEstado('peticionFavoritosActual') + 1;
  escribirEstado('peticionFavoritosActual', peticion);

  let res;
  try {
    res = await peticionApi('/favorites', { signal: controlador.signal });
  } finally {
    if (controladorFavoritos === controlador) controladorFavoritos = null;
  }

  // Una respuesta vieja o de otra sesión no debe tocar el estado actual.
  if (res.abortado || peticion !== leerEstado('peticionFavoritosActual') || version !== leerEstado('versionSesion') || !leerEstado('usuarioActual')) {
    return;
  }

  if (!res.ok) {
    if (renderPanel || leerEstado('vistaFavoritos')) {
      // §5.3/§5.7: el error conserva la URL intentada.
      renderFavoritosPanel({ error: true, url: `${API_BASE}/favorites` });
    }
    return;
  }

  const lista = res.data && Array.isArray(res.data.data) ? res.data.data : [];
  mapaFavoritos().clear();
  lista.forEach((favorito) => {
    if (!favorito || (favorito.type !== 'tv' && favorito.type !== 'radio')) return;
    if (favorito.id == null || favorito.itemId == null) return;
    mapaFavoritos().set(claveFavorito(favorito.type, String(favorito.itemId)), favorito);
  });

  actualizarCorazonesVisibles();
  if (renderPanel || leerEstado('vistaFavoritos')) {
    renderFavoritosPanel({ lista: Array.from(mapaFavoritos().values()) });
  }
}

function actualizarBotonFavorito(boton, item, generico = false) {
  if (!boton || !item || item.itemId == null) return;

  const activo = Boolean(
    leerEstado('usuarioActual') && mapaFavoritos().has(claveFavorito(item.type, String(item.itemId)))
  );
  const nombre = item.name || 'este contenido';
  // Icono SVG (corazón relleno/contorno) con currentColor, sin glifos de texto.
  boton.textContent = '';
  boton.appendChild(iconoCorazon(activo, 20));
  boton.classList.toggle('activo', activo);
  boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
  // El corazón del reproductor usa una etiqueta genérica (sin el nombre) y
  // exacta, porque el nombre ya está al lado en el dock (§5.5, C1).
  if (generico) {
    boton.setAttribute('aria-label', activo ? 'Quitar de favoritos' : 'Añadir a favoritos');
    boton.title = activo ? 'Quitar de favoritos' : 'Añadir a favoritos';
    return;
  }
  boton.setAttribute('aria-label', activo ? `Quitar ${nombre} de favoritos` : `Añadir ${nombre} a favoritos`);
  boton.title = activo ? 'Quitar de favoritos' : 'Añadir a favoritos';
}

function crearBotonFavorito(item, { generico = false } = {}) {
  if (!item || item.itemId == null || item.itemId === '') return null;

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'btn-favorito';
  itemsBotonFavorito.set(boton, { item, generico });

  boton.addEventListener('click', (evento) => {
    evento.preventDefault();
    evento.stopPropagation();
    alternarFavorito(item, boton);
  });

  actualizarBotonFavorito(boton, item, generico);
  return boton;
}

function actualizarCorazonesVisibles() {
  document.querySelectorAll('.btn-favorito').forEach((boton) => {
    const datos = itemsBotonFavorito.get(boton);
    if (datos) actualizarBotonFavorito(boton, datos.item, datos.generico);
  });
}

async function alternarFavorito(item, boton) {
  if (!leerEstado('usuarioActual')) {
    abrirModal('login');
    return;
  }

  if (!item || item.itemId == null || !boton || boton.disabled) return;

  const tipo = item.type === 'tv' || item.type === 'radio' ? item.type : '';
  const nombre = typeof item.name === 'string' ? item.name.trim() : '';
  const itemId = String(item.itemId).trim();
  const country = normalizarCountry(item.country, paisSeleccionadoIso2());
  const streamUrl = typeof item.streamUrl === 'string' ? item.streamUrl : '';

  if (!tipo || !itemId || !nombre || !country || !/^https?:\/\//i.test(streamUrl)) {
    mostrarAviso('No se puede guardar este contenido como favorito.');
    return;
  }

  const clave = claveFavorito(tipo, itemId);
  const favorito = mapaFavoritos().get(clave);
  const version = leerEstado('versionSesion');

  boton.disabled = true;
  try {
    if (favorito) {
      const res = await peticionApi(`/favorites/${encodeURIComponent(favorito.id)}`, {
        method: 'DELETE',
      });

      if (version !== leerEstado('versionSesion') || !leerEstado('usuarioActual')) return;

      if (res.ok || res.status === 404) {
        mapaFavoritos().delete(clave);
        if (res.status === 404) mostrarAviso('El favorito ya no existía.');
      } else if (res.red) {
        mostrarAviso('No se pudo conectar con el servidor. Inténtalo de nuevo.');
      } else {
        mostrarAviso((res.data && res.data.message) || 'No se pudo quitar el favorito.');
      }
      return;
    }

    const body = {
      type: tipo,
      itemId,
      name: nombre,
      country,
      streamUrl,
      logo: typeof item.logo === 'string' && /^https?:\/\//i.test(item.logo) ? item.logo : null,
    };

    const res = await peticionApi('/favorites', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    if (version !== leerEstado('versionSesion') || !leerEstado('usuarioActual')) return;

    if (res.ok) {
      const creado = res.data && res.data.data;
      if (creado && creado.id != null) {
        mapaFavoritos().set(clave, creado);
      } else {
        mostrarAviso('No se pudo confirmar el favorito.');
      }
    } else if (res.red) {
      mostrarAviso('No se pudo conectar con el servidor. Inténtalo de nuevo.');
    } else if (res.status === 422) {
      const errors = (res.data && res.data.errors) || {};
      if (errors.itemId && errors.itemId[0]) {
        // 422 de duplicado: el mapa estaba desfasado y la API ya lo tiene
        // guardado. Se refresca el mapa para que el corazón quede relleno, sin
        // mostrar un error que no lo es.
        await cargarFavoritos();
      } else {
        const mensaje =
          (errors.favorite && errors.favorite[0]) ||
          (res.data && res.data.message) ||
          'No se pudo añadir el favorito.';
        mostrarAviso(mensaje);
      }
    } else {
      mostrarAviso((res.data && res.data.message) || 'No se pudo añadir el favorito.');
    }
  } finally {
    boton.disabled = false;
    // Un solo refresco tras la petición mantiene sincronizados todos los
    // corazones visibles (reproductor y listas), incluso si el item cambió
    // mientras la respuesta viajaba. Si la sesión cambió, cerrarSesionLocal ya
    // los actualizó.
    if (version === leerEstado('versionSesion')) actualizarCorazonesVisibles();
  }
}

// Borra un favorito y sincroniza lista, contadores, mapa y corazón del dock.
// El reproductor NO se detiene: quitar de favoritos no para el audio/vídeo.
async function quitarFavorito(item, li, boton, seccion) {
  if (!leerEstado('usuarioActual') || !leerEstado('vistaFavoritos')) return;
  if (!item || item.favoritoId == null || !boton || boton.disabled) return;

  const generacion = generacionFavoritos;
  const version = leerEstado('versionSesion');
  const clave = claveFavorito(item.type, item.itemId);

  // Deshabilitar antes del await corta también el segundo clic/Enter rápido.
  boton.disabled = true;
  boton.setAttribute('aria-busy', 'true');

  const res = await peticionApi(`/favorites/${encodeURIComponent(item.favoritoId)}`, {
    method: 'DELETE',
  });

  boton.removeAttribute('aria-busy');

  // La sesión cambió mientras viajaba: cerrarSesionLocal ya limpió el estado.
  if (version !== leerEstado('versionSesion')) return;

  // 404 = el favorito ya no existía: mismo efecto que un borrado correcto.
  const eliminado = res.ok || res.status === 404;

  if (eliminado) {
    // El mapa alimenta todos los corazones (dock incluido). Se actualiza aunque
    // la vista haya cambiado para no dejar un corazón relleno de un favorito
    // que la API ya no tiene.
    mapaFavoritos().delete(clave);
    actualizarCorazonesVisibles();
    if (res.status === 404) mostrarAviso('El favorito ya no existía.');
  }

  // Respuesta tardía de una vista anterior: no se repinta el panel.
  if (!leerEstado('vistaFavoritos') || generacion !== generacionFavoritos) return;

  if (eliminado) {
    quitarTarjetaDelPanel(li, seccion);
    return;
  }

  // Error de red o de la API: la tarjeta se queda y se explica el motivo.
  boton.disabled = false;
  if (res.red) {
    mostrarAviso('No se pudo conectar con el servidor. Inténtalo de nuevo.');
  } else {
    mostrarAviso((res.data && res.data.message) || 'No se pudo quitar el favorito.');
  }
}

function renderFavoritosPanel(estado = {}) {
  // Una respuesta lenta puede llegar después de que el usuario salga de la
  // vista (segundo clic en el corazón, X o clic en un país). En ese caso no se
  // reabre el panel: quedaría visible con el corazón desmarcado.
  if (!leerEstado('vistaFavoritos')) return;

  const sidebar = document.getElementById('country-info');
  if (!sidebar) return;

  // Nuevo render: cualquier borrado anterior sigue en el mapa, pero ya no
  // puede tocar las tarjetas nuevas.
  generacionFavoritos += 1;

  // La vista ocupa el panel normal: cabecera propia (sin chip) y contenido.
  limpiarPanel();
  mostrarCabecera('Mis favoritos');
  expandirHoja();

  if (estado.sinSesion) {
    mostrarNota('Inicia sesión para ver tus favoritos.');
    return;
  }

  if (estado.error) {
    // §5.3/§5.7: el error conserva la URL intentada.
    mostrarEstado({
      tipo: 'error',
      titulo: 'No se pudieron cargar tus favoritos, intenta de nuevo',
      url: estado.url || `${API_BASE}/favorites`,
    });
    return;
  }

  const vista = document.createElement('div');
  vista.className = 'favoritos-vista';

  if (estado.cargando) {
    vista.appendChild(crearSeccionFavoritos('tv', [], { cargando: true }));
    vista.appendChild(crearSeccionFavoritos('radio', [], { cargando: true }));
    sidebar.appendChild(vista);
    return;
  }

  // El orden de la API se conserva: reciente primero dentro de cada tipo.
  const fuente = Array.isArray(estado.lista) ? estado.lista : Array.from(mapaFavoritos().values());
  const items = fuente.map(convertirFavoritoAItem).filter(Boolean);

  if (!items.length) {
    // Ambas vacías: solo el mensaje general, sin encabezados (§5.7).
    vista.appendChild(crearMensajeVacio(TEXTO_TODO_VACIO, 'favoritos-vacio favoritos-vacio--todo'));
  } else {
    // El callback conecta el botón "Quitar" con el DELETE de este módulo sin
    // que la vista conozca la API ni el mapa (módulo neutral).
    const opciones = { alQuitar: quitarFavorito };
    const porTipo = { tv: [], radio: [] };
    items.forEach((item) => porTipo[item.type].push(item));
    vista.appendChild(crearSeccionFavoritos('tv', porTipo.tv, opciones));
    vista.appendChild(crearSeccionFavoritos('radio', porTipo.radio, opciones));
  }

  sidebar.appendChild(vista);

  // La tarjeta que suena lleva el borde acento de C2, sea del tipo que sea,
  // aunque la pestaña activa sea la otra.
  marcarEmisoraActiva();
  marcarCanalActivo();
}

function mostrarFavoritos() {
  // El corazón funciona como interruptor: si la vista ya está abierta, un
  // segundo clic vuelve al país elegido (o al estado vacío), igual que la X.
  if (leerEstado('vistaFavoritos')) {
    volverAlPanel();
    return;
  }

  marcarVistaFavoritos(true);

  if (!leerEstado('usuarioActual')) {
    renderFavoritosPanel({ sinSesion: true });
    abrirModal('login');
    return;
  }

  const cargados = Array.from(mapaFavoritos().values());
  renderFavoritosPanel(cargados.length ? { lista: cargados } : { cargando: true });
  cargarFavoritos({ renderPanel: true });
}


export {
  actualizarCorazonesVisibles,
  cargarFavoritos,
  crearBotonFavorito,
  invalidarPeticionesFavoritos,
  marcarVistaFavoritos,
  renderFavoritosPanel,
  setupFavoritos,
};
