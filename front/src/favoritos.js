// Favoritos: corazones, lista del panel y peticiones a la API.
// No importa panel.js ni modal-auth.js: el panel reconstruye la lista al
// cambiar de modo y el modal se inyecta con configurarAperturaAuth().

import { escribirEstado, leerEstado, mapaFavoritos } from './estado.js';
import { normalizarCountry, paisSeleccionadoIso2 } from './paises.js';
import { crearLogoEmisora } from './utils.js';
import { mostrarAviso, peticionApi } from './api.js';
import { crearBotonReproducir } from './boton-reproducir.js';
import { expandirHoja } from './hoja.js';
import { volverAlPanel, registrarCorazonFavorito } from './registro.js';
import { limpiarPanel, mostrarCabecera, mostrarNota } from './panel-ui.js';
import { iconoCorazon } from './iconos.js';

let controladorFavoritos = null;
// Asocia cada corazón con su item y su variante de etiqueta para poder
// actualizarlo sin re-renderizar listas: { item, generico }.
const itemsBotonFavorito = new WeakMap();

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
    type: favorito.type,
    itemId: String(favorito.itemId),
    name: favorito.name || 'Sin nombre',
    country: normalizarCountry(favorito.country, paisSeleccionadoIso2()),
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
    if (renderPanel || leerEstado('vistaFavoritos')) renderFavoritosPanel({ error: true });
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

// Tarjeta de favorito con la estructura de §5.4: ficha, texto con chip de tipo
// y acciones. Aquí el corazón se conserva como único modo de quitar un
// favorito; el bloque 4 lo convertirá en "Quitar".
function crearTarjetaFavorito(item) {
  const li = document.createElement('li');
  li.className = item.type === 'tv' ? 'emisora canal favorito-item' : 'emisora favorito-item';
  li.dataset.url = item.streamUrl;

  li.appendChild(crearLogoEmisora(item.logo, 'emisora-ficha', item.type === 'tv' ? 'tv' : 'radio'));

  const texto = document.createElement('div');
  texto.className = 'emisora-texto';

  const nombre = document.createElement('span');
  nombre.className = 'emisora-nombre';
  nombre.textContent = item.name;
  nombre.title = item.name;
  texto.appendChild(nombre);

  const chips = document.createElement('div');
  chips.className = 'emisora-chips';
  const tipo = document.createElement('span');
  tipo.className = 'chip';
  const etiquetaTipo = item.type === 'tv' ? 'TV' : 'Radio';
  tipo.textContent = item.country ? `${etiquetaTipo} · ${item.country}` : etiquetaTipo;
  chips.appendChild(tipo);
  texto.appendChild(chips);

  li.appendChild(texto);

  const acciones = document.createElement('div');
  acciones.className = 'emisora-acciones';

  const boton = crearBotonReproducir(item);
  if (!item.streamUrl) {
    boton.disabled = true;
    boton.title = 'Este favorito no tiene una URL de reproducción';
  }
  acciones.appendChild(boton);

  const corazon = crearBotonFavorito(item);
  if (corazon) acciones.appendChild(corazon);

  li.appendChild(acciones);

  return li;
}

function renderFavoritosPanel(estado = {}) {
  // Una respuesta lenta puede llegar después de que el usuario salga de la
  // vista (segundo clic en el corazón, X o clic en un país). En ese caso no se
  // reabre el panel: quedaría visible con el corazón desmarcado.
  if (!leerEstado('vistaFavoritos')) return;

  const sidebar = document.getElementById('country-info');
  if (!sidebar) return;

  // La vista ocupa el panel normal: cabecera propia (sin chip) y contenido.
  limpiarPanel();
  mostrarCabecera('Mis favoritos');
  expandirHoja();

  if (estado.sinSesion) {
    mostrarNota('Inicia sesión para ver tus favoritos.');
    return;
  }

  if (estado.cargando) {
    mostrarNota('Cargando favoritos...', 'conectando');
    return;
  }

  if (estado.error) {
    mostrarNota('No se pudieron cargar tus favoritos. Inténtalo de nuevo.', 'error');
    return;
  }

  const fuente = Array.isArray(estado.lista) ? estado.lista : Array.from(mapaFavoritos().values());
  const items = fuente.map(convertirFavoritoAItem).filter(Boolean);

  if (!items.length) {
    mostrarNota('Todavía no tienes favoritos.');
    return;
  }

  mostrarNota(`${items.length} favorito${items.length === 1 ? '' : 's'}`);

  const lista = document.createElement('ul');
  lista.className = 'emisoras favoritos';
  items.forEach((item) => lista.appendChild(crearTarjetaFavorito(item)));
  sidebar.appendChild(lista);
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
