// Panel lateral: cabecera del país, estados (§5.3) y listas de radio o TV.
// Reconstruye la lista en cada actualización, así que "Mis favoritos" vuelve
// al panel normal sin que este módulo dependa de favoritos.js.
// La estructura de cabecera/estado vive en panel-ui.js (módulo neutral).

import { leerEstado } from './estado.js';
import { getIso2, getName, normalizarCountry, getNombrePais } from './paises.js';
import { crearLogoEmisora } from './utils.js';
import { crearBotonReproducir } from './boton-reproducir.js';
import { marcarEmisoraActiva } from './reproductor-radio.js';
import { marcarCanalActivo } from './reproductor-tv.js';
import { crearBotonBloquear } from './admin.js';
import { expandirHoja } from './hoja.js';
import { limpiarPanel, mostrarCabecera, ocultarCabecera, mostrarEstado } from './panel-ui.js';
import { cargarRadio } from './radio.js';
import { cargarTv } from './tv.js';

// Esqueleto de carga (barras) mientras llegan los datos.
function mostrarEsqueleto() {
  const contenedor = document.getElementById('country-info');
  if (!contenedor) return;

  const lista = document.createElement('ul');
  lista.className = 'emisoras esqueleto';
  for (let i = 0; i < 4; i++) {
    const item = document.createElement('li');
    item.className = 'esqueleto-item';
    lista.appendChild(item);
  }
  contenedor.appendChild(lista);
}

// Prepara la vista de un país: limpia, pinta cabecera (nombre + chip) y
// expande la hoja en móvil. Devuelve el código ISO-2 ('' si no tiene).
function prepararPanel(props) {
  const iso2 = getIso2(props);
  limpiarPanel();
  mostrarCabecera(getName(props), iso2);
  expandirHoja();
  return iso2;
}

// Estado vacío del panel/hoja (§5.3). Se pinta al cargar y al deseleccionar el
// país (C8); el texto depende de la pestaña activa.
function mostrarPanelVacio() {
  limpiarPanel();
  // En el estado vacío no hay título ni chip: la cabecera se oculta.
  ocultarCabecera();
  mostrarEstado({
    tipo: 'vacio',
    titulo: 'Elige un país',
    texto:
      leerEstado('modoActual') === 'tv'
        ? 'para ver sus canales de TV'
        : 'para ver sus emisoras de radio',
  });
}

// Pinta el país seleccionado y pide los datos del modo activo. La usan el clic
// del globo, la barra de pestañas y la vuelta desde favoritos/bloqueos.
function mostrarPais(feature) {
  if (!feature) {
    mostrarPanelVacio();
    return;
  }

  const props = feature.properties;
  const iso2 = getIso2(props);
  const nombrePais = getNombrePais(props); // C7: nombre formateado o código

  if (leerEstado('modoActual') === 'tv') {
    document.getElementById('country-name').textContent = nombrePais;
    actualizarPanelTv(props, iso2 ? { loading: true } : null);
    if (!iso2) return; // Sin código no se llama a la API.
    cargarTv(iso2).then((datos) => {
      // Descartar respuestas si cambió la pestaña o el país seleccionado.
      if (leerEstado('modoActual') !== 'tv' || leerEstado('selectedFeature') !== feature) return;
      actualizarPanelTv(props, datos);
    });
    return;
  }

  document.getElementById('country-name').textContent = nombrePais;
  actualizarPanel(props, iso2 ? { loading: true } : null);
  if (!iso2) return;
  cargarRadio(iso2).then((datos) => {
    if (leerEstado('modoActual') !== 'radio' || leerEstado('selectedFeature') !== feature) return;
    actualizarPanel(props, datos);
  });
}

// Chip del bloque de texto: categoría (TV), etiqueta (radio) o aviso. El
// llamador decide el texto; aquí solo se crea el nodo (sin innerHTML).
function agregarChip(contenedor, texto, esAviso = false) {
  const chip = document.createElement('span');
  chip.className = esAviso ? 'chip canal-aviso' : 'chip';
  chip.textContent = texto;
  contenedor.appendChild(chip);
}

// Bloque de texto común de la tarjeta: nombre en una línea y chips debajo.
function crearTexto(nombre, etiquetas = [], aviso = '') {
  const texto = document.createElement('div');
  texto.className = 'emisora-texto';

  const spanNombre = document.createElement('span');
  spanNombre.className = 'emisora-nombre';
  spanNombre.textContent = nombre;
  spanNombre.title = nombre;
  texto.appendChild(spanNombre);

  const chips = document.createElement('div');
  chips.className = 'emisora-chips';
  etiquetas.forEach((etiqueta) => agregarChip(chips, etiqueta));
  if (aviso) agregarChip(chips, aviso, true);
  if (chips.children.length) texto.appendChild(chips);

  return texto;
}

// Columna de acciones de la tarjeta (§5.4): "Bloquear" (solo admin) y
// reproducir/pausar (C2). C1 sacó el corazón de las listas: ahora vive en el
// reproductor expandido. "Bloquear" va entre el texto y reproducir.
function crearAcciones(item, tarjeta) {
  const acciones = document.createElement('div');
  acciones.className = 'emisora-acciones';

  const bloquear = crearBotonBloquear(item, tarjeta);
  if (bloquear) acciones.appendChild(bloquear);

  acciones.appendChild(crearBotonReproducir(item));

  return acciones;
}

// Tarjeta de radio: [ficha 48][texto 1fr][acciones] (§5.4, §8).
function crearTarjetaRadio(est, iso2) {
  const li = document.createElement('li');
  li.className = 'emisora';
  const url = est.streamUrl || est.url;
  li.dataset.url = url;

  // Nombre recortado antes del primer " - ".
  const nombreOriginal = est.nombre;
  const nombreCorto = nombreOriginal.split(' - ')[0];

  // Datos exactos que necesita POST /favorites. El país se toma del item y, si
  // no es válido, del país que se está viendo.
  const item = {
    type: 'radio',
    itemId: est.id,
    name: nombreCorto,
    country: normalizarCountry(est.country, iso2),
    streamUrl: url,
    logo: est.logo || '',
  };
  // Identidad estable de la tarjeta para quitarla al bloquear (§5.8).
  li.dataset.tipo = item.type;
  li.dataset.itemId = item.itemId != null ? String(item.itemId) : '';

  li.appendChild(crearLogoEmisora(est.logo, 'emisora-ficha', 'radio'));
  li.appendChild(crearTexto(nombreCorto, est.tags || []));
  li.appendChild(crearAcciones(item, li));

  return li;
}

// Tarjeta de canal de TV con los mismos estados que radio.
function crearTarjetaTv(canal, iso2) {
  const li = document.createElement('li');
  li.className = 'emisora canal';
  li.dataset.url = canal.streamUrl;

  // Datos exactos para crear el favorito; el país ya viene normalizado desde
  // cargarTv (item primero, país seleccionado como respaldo).
  const item = {
    type: 'tv',
    itemId: canal.id,
    name: canal.nombre,
    country: normalizarCountry(canal.country, iso2),
    streamUrl: canal.streamUrl,
    logo: canal.logo || '',
  };
  // Identidad estable de la tarjeta para quitarla al bloquear (§5.8).
  li.dataset.tipo = item.type;
  li.dataset.itemId = item.itemId != null ? String(item.itemId) : '';

  // La categoría se muestra tal cual llega de la API; su traducción es C7.
  li.appendChild(crearLogoEmisora(canal.logo, 'emisora-ficha', 'tv'));
  li.appendChild(
    crearTexto(
      canal.nombre,
      canal.categoria ? [canal.categoria] : [],
      canal.secure ? '' : 'Enlace no seguro'
    )
  );
  li.appendChild(crearAcciones(item, li));

  return li;
}

function actualizarPanel(props, datosRadio = null) {
  const iso2 = prepararPanel(props);

  if (!iso2) {
    mostrarEstado({ tipo: 'sin-codigo', titulo: 'Este territorio no tiene código de país' });
    return;
  }

  if (!datosRadio || datosRadio.cancelled) return;

  if (datosRadio.loading) {
    mostrarEsqueleto();
    return;
  }

  if (datosRadio.error) {
    mostrarEstado({
      tipo: 'error',
      titulo: 'No se pudo cargar las emisoras, intenta de nuevo',
    });
    return;
  }

  if (datosRadio.vacio) {
    mostrarEstado({ tipo: 'sin-resultados', titulo: 'Sin emisoras para este país' });
    return;
  }

  const lista = document.createElement('ul');
  lista.className = 'emisoras';
  datosRadio.emisoras.forEach((est) => lista.appendChild(crearTarjetaRadio(est, iso2)));
  document.getElementById('country-info').appendChild(lista);
  marcarEmisoraActiva();
}

function actualizarPanelTv(props, datos = null) {
  if (!props) return;

  const iso2 = prepararPanel(props);

  if (!iso2) {
    mostrarEstado({ tipo: 'sin-codigo', titulo: 'Este territorio no tiene código de país' });
    return;
  }

  if (!datos || datos.cancelled) return;

  if (datos.loading) {
    mostrarEsqueleto();
    return;
  }

  if (datos.error) {
    // §5.3: el error conserva la URL intentada.
    mostrarEstado({
      tipo: 'error',
      titulo: 'No se pudo cargar los canales, intenta de nuevo',
      url: datos.url || '',
    });
    return;
  }

  if (datos.vacio) {
    mostrarEstado({ tipo: 'sin-resultados', titulo: 'Sin canales para este país' });
    return;
  }

  const lista = document.createElement('ul');
  lista.className = 'emisoras canales';
  datos.canales.forEach((canal) => lista.appendChild(crearTarjetaTv(canal, iso2)));
  document.getElementById('country-info').appendChild(lista);
  marcarCanalActivo();
}

export { actualizarPanel, actualizarPanelTv, mostrarPais, mostrarPanelVacio };
