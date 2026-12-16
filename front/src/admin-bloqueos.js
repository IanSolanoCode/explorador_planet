// Panel "Bloqueos" del administrador: formulario, listado, estados y
// desbloqueo (§5.8). Separado de `admin.js` para no superar el tamaño razonable
// por archivo. Sin dependencias circulares: este módulo no importa `admin.js`.
//
// Invariantes:
// - El formulario (`admin-bloqueo-form.js`) permanece montado arriba mientras
//   la lista cambia entre carga, error, vacío y filas.
// - Cada fila muestra chip de tipo, identificador monoespaciado, motivo con
//   `texto-2`, fecha corta y botón "Desbloquear" de 44.
// - Al desbloquear, el foco pasa a la siguiente fila o al campo Identificador
//   del formulario, y la región aria-live anuncia "Contenido desbloqueado".

import { leerEstado } from './estado.js';
import { mostrarAviso, peticionApi } from './api.js';
import { marcarVistaFavoritos } from './favoritos.js';
import { expandirHoja } from './hoja.js';
import { limpiarPanel, mostrarCabecera, mostrarNota } from './panel-ui.js';
import { crearFormularioPanelBloqueo } from './admin-bloqueo-form.js';
import { anunciarBloqueo } from './bloqueo-sync.js';
import { API_BASE } from './utils.js';

let controladorBloqueos = null;
let generacionBloqueos = 0;

const FORMATO_FECHA = new Intl.DateTimeFormat('es', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

// Copia local de la comprobación de rol (admin.js no puede importarse aquí
// sin crear un ciclo). La fuente sigue siendo el usuario autenticado.
function esAdmin() {
  const usuario = leerEstado('usuarioActual');
  return !!(usuario && usuario.role === 'admin');
}

// El panel de bloqueos es el único que pone `country-name` a "Bloqueos";
// sirve para saber si una respuesta atrasada aún puede tocar el panel.
function panelBloqueosVisible() {
  const nombre = document.getElementById('country-name');
  return !!nombre && nombre.textContent === 'Bloqueos';
}

// Fecha corta "dd/mm/aaaa" con Intl ('es'), p. ej. "06/12/2026".
function formatearFecha(valor) {
  if (!valor) return '';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  try {
    return FORMATO_FECHA.format(fecha);
  } catch {
    // Navegadores sin locale: fecha ISO (aaaa-mm-dd) como respaldo legible.
    return fecha.toISOString().slice(0, 10);
  }
}

// Fila de bloqueo: [chip + identificador / motivo / fecha | Desbloquear].
function crearFilaBloqueo(bloqueo) {
  const itemId = bloqueo.itemId != null ? String(bloqueo.itemId) : '';
  const esTv = bloqueo.type === 'tv';

  const li = document.createElement('li');
  li.className = 'emisora bloqueo-item';

  const info = document.createElement('div');
  info.className = 'bloqueo-info';

  const cabecera = document.createElement('div');
  cabecera.className = 'bloqueo-cabecera';

  const chip = document.createElement('span');
  chip.className = 'panel-bloqueo-chip';
  chip.textContent = esTv ? 'TV' : 'Radio';

  const identificador = document.createElement('span');
  identificador.className = 'bloqueo-identificador';
  identificador.textContent = itemId;

  cabecera.appendChild(chip);
  cabecera.appendChild(identificador);

  const motivo = document.createElement('p');
  motivo.className = 'bloqueo-motivo texto-2';
  motivo.textContent = bloqueo.reason || 'Sin motivo';

  const fecha = document.createElement('span');
  fecha.className = 'bloqueo-fecha';
  fecha.textContent = formatearFecha(bloqueo.createdAt);

  info.appendChild(cabecera);
  info.appendChild(motivo);
  info.appendChild(fecha);
  li.appendChild(info);

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'btn-desbloquear';
  boton.textContent = 'Desbloquear';
  boton.setAttribute('aria-label', `Desbloquear ${itemId || 'contenido'}`);
  boton.addEventListener('click', () => desbloquear(bloqueo, li, boton));
  li.appendChild(boton);

  return li;
}

// Nota de estado dentro del hueco de la lista (contador o vacío).
function crearNotaLista(texto, tipo = 'secundario') {
  const parrafo = document.createElement('p');
  parrafo.className = `panel-nota ${tipo}`;
  parrafo.textContent = texto;
  return parrafo;
}

// Esqueleto de carga con la forma aproximada de las filas finales.
function crearEsqueletoBloqueos() {
  const lista = document.createElement('ul');
  lista.className = 'emisoras esqueleto bloqueos-esqueleto';
  lista.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 3; i += 1) {
    const item = document.createElement('li');
    item.className = 'esqueleto-item';
    lista.appendChild(item);
  }
  return lista;
}

// Error de carga con la URL intentada (mismo patrón que el error de TV §5.3).
function crearErrorListaBloqueos() {
  const bloque = document.createElement('div');
  bloque.className = 'panel-estado panel-estado--error';

  const titulo = document.createElement('p');
  titulo.className = 'panel-estado__titulo';
  titulo.textContent = 'No se pudieron cargar los bloqueos. Inténtalo de nuevo.';

  const url = document.createElement('p');
  url.className = 'panel-estado__url';
  url.textContent = `${API_BASE}/admin/blocked`;

  bloque.appendChild(titulo);
  bloque.appendChild(url);
  return bloque;
}

// Pinta el estado de la lista dentro de su hueco, sin tocar el formulario.
function pintarListaBloqueos(contenedor, { lista = [] } = {}) {
  if (!contenedor) return;
  contenedor.textContent = '';

  if (!lista.length) {
    contenedor.appendChild(crearNotaLista('No hay contenido bloqueado'));
    return;
  }

  contenedor.appendChild(
    crearNotaLista(`${lista.length} bloqueo${lista.length === 1 ? '' : 's'}`)
  );

  const ul = document.createElement('ul');
  ul.className = 'emisoras bloqueos';
  lista.forEach((bloqueo) => ul.appendChild(crearFilaBloqueo(bloqueo)));
  contenedor.appendChild(ul);
}

// Actualiza el contador visible tras insertar o quitar filas.
function actualizarContadorLista(contenedor) {
  if (!contenedor) return;
  const filas = contenedor.querySelectorAll('.bloqueos .bloqueo-item').length;
  const nota = contenedor.querySelector('.panel-nota');
  if (nota) {
    nota.textContent = `${filas} bloqueo${filas === 1 ? '' : 's'}`;
  }
}

// Inserta un bloqueo recién creado arriba del todo de la lista visible.
function agregarBloqueoAlInicio(bloqueo) {
  if (!panelBloqueosVisible()) return;
  const vista = document.querySelector('#country-info .bloqueos-vista');
  const contenedor = vista ? vista.querySelector('.bloqueos-lista') : null;
  if (!contenedor) return;

  const ul = contenedor.querySelector('.bloqueos');
  if (!ul) {
    // Estaba vacía, cargando o con error: el bloqueo nuevo forma la lista.
    pintarListaBloqueos(contenedor, { lista: [bloqueo] });
    return;
  }

  ul.insertBefore(crearFilaBloqueo(bloqueo), ul.firstChild);
  actualizarContadorLista(contenedor);
}

// Tras borrar una fila: si no quedan, se muestra el estado vacío; si quedan,
// solo se actualiza el contador.
function actualizarListaTrasBorrado(contenedor, ul) {
  if (!contenedor) return;
  const restantes = ul ? ul.querySelectorAll('.bloqueo-item').length : 0;
  if (!restantes) {
    pintarListaBloqueos(contenedor, { lista: [] });
    return;
  }
  actualizarContadorLista(contenedor);
}

// Actualiza solo el hueco de la lista dejando intacto el formulario (y lo que
// el usuario esté escribiendo). Devuelve false si la vista ya no está.
function actualizarListaVisible(estado = {}) {
  if (!panelBloqueosVisible()) return false;
  const vista = document.querySelector('#country-info .bloqueos-vista');
  const contenedor = vista ? vista.querySelector('.bloqueos-lista') : null;
  if (!contenedor) return false;

  contenedor.textContent = '';
  if (estado.error) {
    contenedor.appendChild(crearErrorListaBloqueos());
    return true;
  }
  pintarListaBloqueos(contenedor, {
    lista: Array.isArray(estado.lista) ? estado.lista : [],
  });
  return true;
}

function renderBloqueosPanel(estado = {}) {
  const sidebar = document.getElementById('country-info');
  if (!sidebar) return;

  limpiarPanel();
  mostrarCabecera('Bloqueos');
  expandirHoja();

  if (estado.sinPermiso) {
    mostrarNota('No tienes permisos de administrador', 'error');
    return;
  }

  // Vista del panel "Bloqueos": formulario arriba, error general debajo y
  // hueco de lista. El formulario no se reemplaza al recargar la lista.
  const vista = document.createElement('div');
  vista.className = 'panel-bloqueo bloqueos-vista';

  const { elemento: form, error } = crearFormularioPanelBloqueo({
    alCrear: agregarBloqueoAlInicio,
  });
  const contenedorLista = document.createElement('div');
  contenedorLista.className = 'bloqueos-lista';

  vista.appendChild(form);
  vista.appendChild(error);
  vista.appendChild(contenedorLista);
  sidebar.appendChild(vista);

  if (estado.cargando) {
    contenedorLista.appendChild(crearEsqueletoBloqueos());
    return;
  }

  if (estado.error) {
    contenedorLista.appendChild(crearErrorListaBloqueos());
    return;
  }

  if (Array.isArray(estado.lista)) {
    pintarListaBloqueos(contenedorLista, { lista: estado.lista });
  }
}

function mostrarBloqueos() {
  if (!esAdmin()) return;

  // El panel de bloqueos ocupa el mismo hueco que "Mis favoritos".
  marcarVistaFavoritos(false);

  const boton = document.getElementById('btn-bloqueos');
  if (boton) {
    boton.classList.add('activo');
  }

  // §5.1: con la vista "Bloqueos" abierta, el botón de cuenta lleva relleno
  // acento. Se retira al salir de la vista (admin.js, `desactivarBotonAdmin`).
  const cuenta = document.getElementById('btn-cuenta');
  if (cuenta) cuenta.classList.add('activo');

  renderBloqueosPanel({ cargando: true });
  cargarBloqueos();
}

async function cargarBloqueos() {
  if (!esAdmin()) {
    renderBloqueosPanel({ sinPermiso: true });
    return;
  }

  if (controladorBloqueos) controladorBloqueos.abort();
  controladorBloqueos = new AbortController();
  const controlador = controladorBloqueos;
  const generacion = ++generacionBloqueos;

  let res;
  try {
    res = await peticionApi('/admin/blocked', { signal: controlador.signal });
  } finally {
    if (controladorBloqueos === controlador) controladorBloqueos = null;
  }

  // Respuesta atrasada o de una vista que ya no está activa: se ignora.
  if (res.abortado || generacion !== generacionBloqueos || !panelBloqueosVisible()) return;

  if (res.status === 401) return; // La sesión ya se cerró y el aviso se mostró.

  // 403 solo informa; no cierra sesión ni retira el botón Admin.
  if (res.status === 403) {
    renderBloqueosPanel({ sinPermiso: true });
    return;
  }

  if (res.red || !res.ok) {
    if (!actualizarListaVisible({ error: true })) renderBloqueosPanel({ error: true });
    return;
  }

  const lista = res.data && Array.isArray(res.data.data) ? res.data.data : [];
  // Respuesta normal: se repinta solo la lista; el formulario sigue montado.
  if (!actualizarListaVisible({ lista })) renderBloqueosPanel({ lista });
}

async function desbloquear(bloqueo, fila, boton) {
  if (!esAdmin() || !bloqueo || bloqueo.id == null) return;
  if (boton && boton.disabled) return;

  const tipo = bloqueo.type === 'tv' ? 'el canal' : 'la emisora';
  const confirmado = window.confirm(`¿Desbloquear ${tipo} "${bloqueo.itemId}"?`);
  if (!confirmado) return;

  const generacion = generacionBloqueos;
  if (boton) {
    boton.disabled = true;
    boton.setAttribute('aria-busy', 'true');
    boton.textContent = 'Desbloqueando...';
  }

  try {
    const res = await peticionApi(`/admin/blocked/${encodeURIComponent(bloqueo.id)}`, {
      method: 'DELETE',
    });

    if (res.status === 401) return; // api.js ya cerró la sesión y avisó.

    // Si la lista se volvió a pintar o se cambió de vista, se ignora.
    if (generacion !== generacionBloqueos || !panelBloqueosVisible()) return;

    // 200/204 o 404 (ya no existía): la fila desaparece igualmente.
    if (res.ok || res.status === 404) {
      // Destino del foco calculado antes de quitar la fila: siguiente fila
      // o, si no hay, el campo Identificador del formulario.
      const siguiente = fila && fila.isConnected ? fila.nextElementSibling : null;
      const siguienteBoton = siguiente ? siguiente.querySelector('.btn-desbloquear') : null;
      const contenedor = fila && fila.isConnected ? fila.closest('.bloqueos-lista') : null;
      const ul = fila && fila.isConnected ? fila.closest('.bloqueos') : null;

      if (fila && fila.isConnected) {
        fila.remove();
        actualizarListaTrasBorrado(contenedor, ul);
      }

      const inputFormulario = document.getElementById('panel-bloqueo-item');
      const destino =
        siguienteBoton && siguienteBoton.isConnected ? siguienteBoton : inputFormulario;
      if (destino && typeof destino.focus === 'function') destino.focus();

      anunciarBloqueo('Contenido desbloqueado');
      if (res.status === 404) mostrarAviso('El bloqueo ya no existía.');
      return;
    }

    // 403 solo informa; la sesión no se toca.
    if (res.status === 403) {
      mostrarAviso('No tienes permisos de administrador');
      return;
    }

    if (res.red) {
      mostrarAviso('No se pudo conectar con el servidor. Inténtalo de nuevo.');
      return;
    }

    mostrarAviso((res.data && res.data.message) || 'No se pudo desbloquear.');
  } finally {
    if (boton && boton.isConnected) {
      boton.disabled = false;
      boton.removeAttribute('aria-busy');
      boton.textContent = 'Desbloquear';
    }
  }
}

export { mostrarBloqueos, panelBloqueosVisible, renderBloqueosPanel };
