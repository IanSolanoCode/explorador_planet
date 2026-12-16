// Administración: botón "Admin", botón "Bloquear" de cada tarjeta y
// formulario de bloqueo. El panel de bloqueos vive en `admin-bloqueos.js`.
// Sin efectos secundarios al importar: todo se ejecuta desde setupAdmin() o
// desde funciones que llama panel.js. La visibilidad del botón "Admin" y de
// los botones "Bloquear" se controla con la clase `es-admin` en <body>, de
// modo que las tarjetas ya dibujadas se actualizan solas al cambiar la sesión.

import { leerEstado, mapaFavoritos } from './estado.js';
import { mostrarAviso, peticionApi } from './api.js';
import { alCambiarSesion, detenerRegistrado } from './registro.js';
import { urlRadioSonando } from './reproductor-radio.js';
import { urlTvSonando } from './reproductor-tv.js';
import {
  mostrarBloqueos,
  panelBloqueosVisible,
  renderBloqueosPanel,
} from './admin-bloqueos.js';
import { iconoCerrar } from './iconos.js';

const MAX_MOTIVO = 255;
const MAX_IDENTIFICADOR = 255;

// --- Clases del panel Bloqueos (prefijo .panel-bloqueo-*) ---
const CLASE_PANEL = 'panel-bloqueo';
const CLASE_FORM = 'panel-bloqueo-form';
const CLASE_FORM_LABEL = 'panel-bloqueo-label';
const CLASE_FORM_INPUT = 'panel-bloqueo-input';
const CLASE_FORM_ERROR = 'panel-bloqueo-error';
const CLASE_FORM_CONFIRMAR = 'panel-bloqueo-confirmar';
const CLASE_FORM_CANCELAR = 'panel-bloqueo-cancelar';

// La única fuente de verdad del rol es el usuario autenticado que llega de
// /auth/me o del login. Nunca se lee un rol guardado en localStorage.
function esAdmin() {
  const usuario = leerEstado('usuarioActual');
  return !!(usuario && usuario.role === 'admin');
}

// Misma clave que usa favoritos.js: `${type}:${itemId}`.
function claveFavorito(tipo, itemId) {
  return `${tipo}:${itemId != null ? String(itemId) : ''}`;
}

// ---------------------------------------------------------------------------
// Item "Bloqueos" del menú de cuenta (solo visible para administradores)
// ---------------------------------------------------------------------------

// Se ejecuta al salir de la vista de administración: el ítem "Bloqueos" y el
// botón de cuenta dejan de estar marcados (§5.1).
function desactivarBotonAdmin() {
  for (const id of ['btn-bloqueos', 'btn-cuenta']) {
    const item = document.getElementById(id);
    if (item) item.classList.remove('activo');
  }
}

// Se ejecuta en cada cambio de sesión: ajusta la clase global y limpia el
// estado de administración cuando el usuario deja de ser administrador. El
// item "Bloqueos" vive en el menú de la cuenta y lo muestra/oculta cuenta.js.
function manejarCambioSesionAdmin() {
  const admin = esAdmin();
  document.body.classList.toggle('es-admin', admin);

  if (admin) return;

  // Cerrar el formulario sin devolver el foco: la tarjeta que lo abrió puede
  // estar a punto de desaparecer al cerrar sesión.
  if (modalBloqueoEls && !modalBloqueoEls.fondo.hidden) {
    ocultarModalBloqueo();
  }

  // No dejar datos de administración a la vista de un usuario sin permisos.
  if (panelBloqueosVisible()) {
    renderBloqueosPanel({ sinPermiso: true });
  }
}

// ---------------------------------------------------------------------------
// Botón "Bloquear" de cada tarjeta
// ---------------------------------------------------------------------------

// Crea el botón de la tarjeta. Siempre se crea para que la clase `es-admin`
// del <body> lo muestre u oculte por CSS, sin reconstruir la lista.
function crearBotonBloquear(item, tarjeta) {
  if (!item || item.itemId == null || item.itemId === '') return null;

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'btn-bloquear';
  // Texto, no icono (§5.4): zona táctil de 44 de alto; el ancho lo determina el
  // texto y el CSS lo coloca en la segunda fila de la tarjeta.
  boton.textContent = 'Bloquear';
  const nombre = typeof item.name === 'string' && item.name ? item.name : 'este contenido';
  boton.setAttribute('aria-label', `Bloquear ${nombre}`);
  boton.title = 'Bloquear contenido';

  boton.addEventListener('click', (evento) => {
    // Igual que el corazón: no debe activar la reproducción de la tarjeta.
    evento.preventDefault();
    evento.stopPropagation();
    abrirModalBloqueo(item, tarjeta, boton);
  });

  return boton;
}

// ---------------------------------------------------------------------------
// Modal del formulario de bloqueo
// ---------------------------------------------------------------------------

let modalBloqueoEls = null;
let itemBloqueando = null;
let tarjetaBloqueando = null;
let ultimoFocoBloqueo = null;

function crearModalBloqueo() {
  if (modalBloqueoEls) return modalBloqueoEls;

  const fondo = document.createElement('div');
  fondo.className = CLASE_PANEL;
  fondo.hidden = true;

  const dialogo = document.createElement('div');
  dialogo.className = 'modal-bloqueo__dialog';
  dialogo.setAttribute('role', 'dialog');
  dialogo.setAttribute('aria-modal', 'true');
  dialogo.setAttribute('aria-labelledby', 'bloqueo-titulo');
  dialogo.setAttribute('aria-describedby', 'bloqueo-detalle');

  const cerrar = document.createElement('button');
  cerrar.type = 'button';
  cerrar.className = 'modal-bloqueo__cerrar';
  cerrar.setAttribute('aria-label', 'Cerrar');
  cerrar.appendChild(iconoCerrar(20));
  cerrar.addEventListener('click', cerrarModalBloqueo);

  const titulo = document.createElement('h2');
  titulo.id = 'bloqueo-titulo';
  titulo.className = 'modal-bloqueo__titulo';
  titulo.textContent = 'Bloquear contenido';

  const detalle = document.createElement('p');
  detalle.id = 'bloqueo-detalle';
  detalle.className = 'modal-bloqueo__detalle';

  const form = document.createElement('form');
  form.className = CLASE_FORM;
  form.noValidate = true;

  // Identificador: obligatorio, monoespaciado y máximo 255. El valor y el tipo
  // se rellenan al abrir el modal; aquí solo se construye la estructura.
  const labelId = document.createElement('label');
  labelId.htmlFor = 'bloqueo-id';
  labelId.className = CLASE_FORM_LABEL;
  labelId.textContent = 'Identificador';

  const idInput = document.createElement('input');
  idInput.type = 'text';
  idInput.id = 'bloqueo-id';
  idInput.name = 'identifier';
  idInput.placeholder = 'Ej. 15TV.mx';
  idInput.maxLength = MAX_IDENTIFICADOR;
  idInput.required = true;
  idInput.className = CLASE_FORM_INPUT;
  idInput.setAttribute('aria-describedby', 'bloqueo-id-error');

  const idError = document.createElement('p');
  idError.id = 'bloqueo-id-error';
  idError.className = CLASE_FORM_ERROR;
  idError.setAttribute('aria-live', 'polite');

  // Tipo: fieldset con radios nativos; TV queda marcado por defecto.
  const tipoFieldset = document.createElement('fieldset');
  tipoFieldset.className = 'panel-bloqueo-tipo';

  const tipoLegend = document.createElement('legend');
  tipoLegend.className = CLASE_FORM_LABEL;
  tipoLegend.textContent = 'Tipo';
  tipoFieldset.appendChild(tipoLegend);

  const tipoRadios = ['tv', 'radio'].map((valor, indice) => {
    const opcion = document.createElement('label');
    opcion.className = 'panel-bloqueo-tipo-radio';

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'type';
    radio.value = valor;
    radio.className = 'panel-bloqueo-tipo-input';
    radio.checked = indice === 0; // TV por defecto (§5.8)

    opcion.appendChild(radio);
    opcion.appendChild(document.createTextNode(valor === 'tv' ? 'TV' : 'Radio'));
    tipoFieldset.appendChild(opcion);
    return radio;
  });

  const label = document.createElement('label');
  label.htmlFor = 'bloqueo-motivo';
  label.className = CLASE_FORM_LABEL;
  label.textContent = 'Motivo';

  const input = document.createElement('textarea');
  input.id = 'bloqueo-motivo';
  input.name = 'reason';
  input.rows = 3;
  input.maxLength = MAX_MOTIVO;
  input.required = true;
  input.className = CLASE_FORM_INPUT;
  input.setAttribute('aria-describedby', 'bloqueo-error');
  // Con el teclado abierto, centra el campo para no perderlo bajo él.
  input.addEventListener('focus', () => input.scrollIntoView({ block: 'center' }));
  // §5.8: el motivo se recorta al perder el foco, además de al enviar.
  input.addEventListener('blur', () => {
    input.value = input.value.trim();
  });

  const error = document.createElement('p');
  error.id = 'bloqueo-error';
  error.className = CLASE_FORM_ERROR;
  error.setAttribute('aria-live', 'polite');

  const acciones = document.createElement('div');
  acciones.className = 'panel-bloqueo-acciones';

  const cancelar = document.createElement('button');
  cancelar.type = 'button';
  cancelar.className = CLASE_FORM_CANCELAR;
  cancelar.textContent = 'Cancelar';
  cancelar.addEventListener('click', cerrarModalBloqueo);

  const confirmar = document.createElement('button');
  confirmar.type = 'submit';
  confirmar.className = CLASE_FORM_CONFIRMAR;
  confirmar.textContent = 'Bloquear';

  acciones.appendChild(cancelar);
  acciones.appendChild(confirmar);
  form.appendChild(labelId);
  form.appendChild(idInput);
  form.appendChild(idError);
  form.appendChild(tipoFieldset);
  form.appendChild(label);
  form.appendChild(input);
  form.appendChild(error);
  form.appendChild(acciones);
  dialogo.appendChild(cerrar);
  dialogo.appendChild(titulo);
  dialogo.appendChild(detalle);
  dialogo.appendChild(form);
  fondo.appendChild(dialogo);
  document.body.appendChild(fondo);

  fondo.addEventListener('click', (evento) => {
    if (evento.target === fondo) cerrarModalBloqueo();
  });
  form.addEventListener('submit', enviarBloqueo);
  document.addEventListener('keydown', manejarTeclaBloqueo);

  // Referencias que usan abrir/enviar/limpiar. `motivoInput` conserva el
  // nombre histórico para no tocar el resto del flujo.
  modalBloqueoEls = {
    fondo,
    dialogo,
    detalle,
    idInput,
    idError,
    motivoInput: input,
    error,
    confirmar,
    tipoRadios,
  };
  return modalBloqueoEls;
}

function limpiarFormularioBloqueo() {
  if (!modalBloqueoEls) return;
  modalBloqueoEls.idInput.value = '';
  modalBloqueoEls.motivoInput.value = '';
  modalBloqueoEls.idError.textContent = '';
  modalBloqueoEls.error.textContent = '';
  modalBloqueoEls.idInput.removeAttribute('aria-invalid');
  modalBloqueoEls.motivoInput.removeAttribute('aria-invalid');
  // El formulario vuelve siempre a su estado por defecto: Tipo = TV.
  modalBloqueoEls.tipoRadios.forEach((radio) => {
    radio.checked = radio.value === 'tv';
  });
  modalBloqueoEls.confirmar.disabled = false;
  modalBloqueoEls.confirmar.removeAttribute('aria-busy');
  modalBloqueoEls.confirmar.textContent = 'Bloquear';
}

// Oculta el modal sin tocar el foco (se usa al cerrar sesión).
function ocultarModalBloqueo() {
  if (!modalBloqueoEls) return;
  modalBloqueoEls.fondo.hidden = true;
  limpiarFormularioBloqueo();
  itemBloqueando = null;
  tarjetaBloqueando = null;
  ultimoFocoBloqueo = null;
}

function cerrarModalBloqueo() {
  if (!modalBloqueoEls || modalBloqueoEls.fondo.hidden) return;

  modalBloqueoEls.fondo.hidden = true;
  limpiarFormularioBloqueo();
  itemBloqueando = null;
  tarjetaBloqueando = null;

  // El foco vuelve al botón que abrió el formulario, si sigue en el documento.
  if (ultimoFocoBloqueo && document.contains(ultimoFocoBloqueo)) {
    ultimoFocoBloqueo.focus();
  }
  ultimoFocoBloqueo = null;
}

// Un solo modal a la vez: si el de autenticación está abierto, no se abre este.
function modalAuthAbierto() {
  const modal = document.querySelector('.modal-auth');
  return !!modal && !modal.hidden;
}

function abrirModalBloqueo(item, tarjeta, boton) {
  if (!item || item.itemId == null || item.itemId === '') return;
  if (!esAdmin() || modalAuthAbierto()) return;

  crearModalBloqueo();
  // Limpiar antes de rellenar: si se limpiaba después se borraba el id.
  limpiarFormularioBloqueo();

  // Guardar el foco de origen antes de moverlo al campo Identificador.
  if (modalBloqueoEls.fondo.hidden) {
    ultimoFocoBloqueo =
      document.activeElement instanceof HTMLElement ? document.activeElement : boton;
  }

  itemBloqueando = item;
  tarjetaBloqueando = tarjeta || null;

  // El detalle guarda el nombre y el tipo para no olvidar qué se bloquea.
  const tipo = item.type === 'tv' ? 'TV' : 'Radio';
  const nombre = typeof item.name === 'string' && item.name ? item.name : 'este contenido';
  modalBloqueoEls.detalle.textContent = `${nombre} · ${tipo}`;

  // Prefill de Identificador y Tipo con el contenido de la tarjeta.
  modalBloqueoEls.idInput.value = String(item.itemId).trim();
  const radioDelItem = modalBloqueoEls.tipoRadios.find((radio) => radio.value === item.type);
  if (radioDelItem) radioDelItem.checked = true;

  // Mostrar el modal era lo que faltaba: sin esto el clic no hacía nada.
  modalBloqueoEls.fondo.hidden = false;
  modalBloqueoEls.idInput.focus();
}

function manejarTeclaBloqueo(evento) {
  if (!modalBloqueoEls || modalBloqueoEls.fondo.hidden) return;

  if (evento.key === 'Escape') {
    evento.preventDefault();
    cerrarModalBloqueo();
    return;
  }

  if (evento.key !== 'Tab') return;

  const enfocables = Array.from(
    modalBloqueoEls.dialogo.querySelectorAll(
      'button:not([disabled]), textarea:not([disabled]), input:not([disabled])'
    )
  ).filter((elemento) => elemento.offsetParent !== null);
  if (!enfocables.length) return;

  const primero = enfocables[0];
  const ultimo = enfocables[enfocables.length - 1];
  if (evento.shiftKey && document.activeElement === primero) {
    evento.preventDefault();
    ultimo.focus();
  } else if (!evento.shiftKey && document.activeElement === ultimo) {
    evento.preventDefault();
    primero.focus();
  }
}

function mostrarErrorBloqueo(texto) {
  if (!modalBloqueoEls) return;
  modalBloqueoEls.error.textContent = texto;
  modalBloqueoEls.motivoInput.setAttribute('aria-invalid', 'true');
  modalBloqueoEls.motivoInput.focus();
}

// Detiene el reproductor solo si lo que suena es exactamente esta tarjeta.
// Los reproductores solo conocen la URL en curso, así que se confirma que la
// URL actual sea la de la tarjeta antes de cortar (no se corta otro contenido).
function detenerSiSuena(item) {
  const url = item.type === 'tv' ? urlTvSonando() : urlRadioSonando();
  if (url && item.streamUrl && url === item.streamUrl) {
    detenerRegistrado(item.type);
  }
}

async function enviarBloqueo(evento) {
  evento.preventDefault();
  if (!modalBloqueoEls || modalBloqueoEls.fondo.hidden) return;
  if (modalBloqueoEls.confirmar.disabled) return;

  const item = itemBloqueando;
  const tarjeta = tarjetaBloqueando;
  if (!item || item.itemId == null) return;

  // Leer los nuevos campos del formulario con prefijo .panel-bloqueo-*
  const identificador = modalBloqueoEls.idInput.value.trim();
  const motivo = modalBloqueoEls.motivoInput.value.trim();
  modalBloqueoEls.idError.textContent = '';
  modalBloqueoEls.error.textContent = '';
  modalBloqueoEls.idInput.removeAttribute('aria-invalid');
  modalBloqueoEls.motivoInput.removeAttribute('aria-invalid');

  // Validar Tipo: leer el radio seleccionado (TV por defecto).
  let tipo = 'tv';
  modalBloqueoEls.tipoRadios.forEach((radio) => {
    if (radio.checked) tipo = radio.value;
  });

  if (!identificador) {
    modalBloqueoEls.idError.textContent = 'El identificador es obligatorio.';
    modalBloqueoEls.idInput.setAttribute('aria-invalid', 'true');
    modalBloqueoEls.idInput.focus();
    return;
  }

  if (!motivo) {
    modalBloqueoEls.error.textContent = 'El motivo del bloqueo es obligatorio.';
    modalBloqueoEls.motivoInput.setAttribute('aria-invalid', 'true');
    modalBloqueoEls.motivoInput.focus();
    return;
  }

  const confirmar = modalBloqueoEls.confirmar;
  confirmar.disabled = true;
  confirmar.setAttribute('aria-busy', 'true');
  confirmar.textContent = 'Bloqueando...';

  try {
    const res = await peticionApi('/admin/blocked', {
      method: 'POST',
      body: JSON.stringify({
        type: tipo,
        itemId: identificador,
        reason: motivo,
      }),
    });

    // 401: api.js ya cerró la sesión local y mostró el aviso.
    if (res.status === 401) {
      cerrarModalBloqueo();
      return;
    }

    if (res.red) {
      // Fallo de red: aviso global, el formulario queda abierto para reintentar.
      mostrarAviso('No se pudo conectar con el servidor. Inténtalo de nuevo.');
      return;
    }

    // 403 no cierra la sesión ni retira el botón Admin: solo se informa.
    if (res.status === 403) {
      mostrarErrorBloqueo('No tienes permisos de administrador');
      return;
    }

    if (res.status === 422) {
      // §5.8: cada error se muestra bajo su campo y marca solo ese campo.
      const errores = (res.data && res.data.errors) || {};
      let afectado = null;

      if (errores.itemId && errores.itemId[0]) {
        modalBloqueoEls.idError.textContent = errores.itemId[0];
        modalBloqueoEls.idInput.setAttribute('aria-invalid', 'true');
        afectado = modalBloqueoEls.idInput;
      }
      if (errores.reason && errores.reason[0]) {
        modalBloqueoEls.error.textContent = errores.reason[0];
        modalBloqueoEls.motivoInput.setAttribute('aria-invalid', 'true');
        afectado = afectado || modalBloqueoEls.motivoInput;
      }
      if (errores.type && errores.type[0]) {
        modalBloqueoEls.error.textContent = errores.type[0];
        afectado = afectado || modalBloqueoEls.motivoInput;
      }
      if (!afectado) {
        modalBloqueoEls.error.textContent =
          (res.data && res.data.message) || 'No se pudo crear el bloqueo.';
      }
      if (afectado) afectado.focus();
      return;
    }

    if (!res.ok) {
      mostrarErrorBloqueo((res.data && res.data.message) || 'No se pudo crear el bloqueo.');
      return;
    }

    // Éxito (201): cortar reproducción, actualizar favoritos y quitar la tarjeta.
    detenerSiSuena(item);
    mapaFavoritos().delete(claveFavorito(item.type, item.itemId));
    if (tarjeta && tarjeta.isConnected) tarjeta.remove();
    cerrarModalBloqueo();
    // Región aria-live (role=status): anuncia el resultado a lectores de pantalla.
    mostrarAviso('Contenido bloqueado');
  } finally {
    confirmar.disabled = false;
    confirmar.removeAttribute('aria-busy');
    confirmar.textContent = 'Bloquear';
  }
}

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------

function setupAdmin() {
  // La clase del <body> se actualiza en cada cambio de sesión; las tarjetas
  // ya dibujadas muestran u ocultan su botón sin re-renderizarse.
  alCambiarSesion(manejarCambioSesionAdmin);
  manejarCambioSesionAdmin();

  // El item "Bloqueos" del menú de cuenta abre el panel de bloqueos.
  const itemBloqueos = document.getElementById('btn-bloqueos');
  if (itemBloqueos) {
    itemBloqueos.addEventListener('click', () => {
      if (!esAdmin()) return;
      mostrarBloqueos();
    });
  }

  // Al cambiar de vista, el item "Bloqueos" (y el botón de cuenta) dejan de
  // estar activos.
  const botonFavoritos = document.getElementById('btn-favoritos');
  if (botonFavoritos) botonFavoritos.addEventListener('click', desactivarBotonAdmin);
  document.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', desactivarBotonAdmin);
  });
  // La X de la hoja también abandona la vista: lo hace globo.js desde
  // `cerrarPanel()` (registro.js), que llama a `desactivarBotonAdmin`.
}

export { crearBotonBloquear, desactivarBotonAdmin, setupAdmin };
