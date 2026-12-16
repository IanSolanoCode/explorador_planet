// Formulario para crear un bloqueo desde el panel "Bloqueos" (§5.8, solo
// admin). Módulo sin efectos secundarios al importar: devuelve el <form> y el
// párrafo de error general para que `admin-bloqueos.js` los monte en su vista.
//
// Invariantes:
// - Prefijo propio `.panel-bloqueo-*`; no comparte clases con el modal de la
//   tarjeta (`.modal-bloqueo-*`). Los IDs también son propios y únicos.
// - Al enviar se recorta Identificador y Motivo; Tipo sale del radio marcado
//   (TV por defecto).
// - Un 422 pinta cada error bajo su campo con aria-invalid y aria-describedby;
//   un 403 se muestra debajo del formulario sin cerrar la sesión.
// - Si la vista desaparece mientras viaja la petición, la respuesta tardía no
//   toca el DOM del panel (solo se aplica la sincronización global de éxito).

import { peticionApi, mostrarAviso } from './api.js';
import { sincronizarBloqueo, anunciarBloqueo } from './bloqueo-sync.js';

const MAX_CAMPO = 255;

function primerMensaje(valor) {
  if (Array.isArray(valor)) {
    return valor.find((texto) => typeof texto === 'string' && texto) || '';
  }
  return typeof valor === 'string' ? valor : '';
}

/**
 * Crea el formulario del panel "Bloqueos".
 * @param {Object} opciones
 * @param {(bloqueo: Object) => void} [opciones.alCrear] - inserta el bloqueo en
 *   la lista tras un POST correcto.
 * @returns {{ elemento: HTMLFormElement, error: HTMLParagraphElement }}
 */
export function crearFormularioPanelBloqueo({ alCrear } = {}) {
  const form = document.createElement('form');
  form.className = 'panel-bloqueo-form';
  form.noValidate = true;

  // --- Identificador ---
  const campoItem = document.createElement('div');
  campoItem.className = 'panel-bloqueo-campo';

  const labelItem = document.createElement('label');
  labelItem.className = 'panel-bloqueo-label';
  labelItem.htmlFor = 'panel-bloqueo-item';
  labelItem.textContent = 'Identificador';

  const inputItem = document.createElement('input');
  inputItem.type = 'text';
  inputItem.id = 'panel-bloqueo-item';
  inputItem.name = 'itemId';
  inputItem.className = 'panel-bloqueo-input panel-bloqueo-input--mono';
  inputItem.placeholder = 'Ej. 15TV.mx';
  inputItem.maxLength = MAX_CAMPO;
  inputItem.required = true;
  inputItem.autocomplete = 'off';
  inputItem.spellcheck = false;
  inputItem.setAttribute('aria-describedby', 'panel-bloqueo-item-error');

  const errorItem = document.createElement('p');
  errorItem.id = 'panel-bloqueo-item-error';
  errorItem.className = 'panel-bloqueo-error';
  errorItem.setAttribute('aria-live', 'polite');

  campoItem.appendChild(labelItem);
  campoItem.appendChild(inputItem);
  campoItem.appendChild(errorItem);

  // --- Tipo (fieldset + radios nativos estilizados como segmentado) ---
  const campoType = document.createElement('fieldset');
  campoType.className = 'panel-bloqueo-tipo';
  campoType.setAttribute('aria-describedby', 'panel-bloqueo-tipo-error');

  const legendType = document.createElement('legend');
  legendType.className = 'panel-bloqueo-label';
  legendType.textContent = 'Tipo';

  const opcionesType = document.createElement('div');
  opcionesType.className = 'panel-bloqueo-tipo-opciones';

  const crearRadio = (valor, texto) => {
    const label = document.createElement('label');
    label.className = 'panel-bloqueo-tipo-radio';

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.className = 'panel-bloqueo-tipo-input';
    radio.name = 'type';
    radio.value = valor;
    if (valor === 'tv') radio.checked = true;

    const span = document.createElement('span');
    span.className = 'panel-bloqueo-tipo-texto';
    span.textContent = texto;

    label.appendChild(radio);
    label.appendChild(span);
    opcionesType.appendChild(label);
    return radio;
  };

  const radioTv = crearRadio('tv', 'TV');
  crearRadio('radio', 'Radio');

  const errorType = document.createElement('p');
  errorType.id = 'panel-bloqueo-tipo-error';
  errorType.className = 'panel-bloqueo-error';
  errorType.setAttribute('aria-live', 'polite');

  campoType.appendChild(legendType);
  campoType.appendChild(opcionesType);
  campoType.appendChild(errorType);

  // --- Motivo ---
  const campoMotivo = document.createElement('div');
  campoMotivo.className = 'panel-bloqueo-campo';

  const labelMotivo = document.createElement('label');
  labelMotivo.className = 'panel-bloqueo-label';
  labelMotivo.htmlFor = 'panel-bloqueo-motivo';
  labelMotivo.textContent = 'Motivo (obligatorio)';

  const inputMotivo = document.createElement('textarea');
  inputMotivo.id = 'panel-bloqueo-motivo';
  inputMotivo.name = 'reason';
  inputMotivo.className = 'panel-bloqueo-input';
  inputMotivo.rows = 3;
  inputMotivo.maxLength = MAX_CAMPO;
  inputMotivo.required = true;
  inputMotivo.setAttribute('aria-describedby', 'panel-bloqueo-motivo-error');
  // §5.8: el motivo se recorta al perder el foco, además de al enviar.
  inputMotivo.addEventListener('blur', () => {
    inputMotivo.value = inputMotivo.value.trim();
  });

  const errorMotivo = document.createElement('p');
  errorMotivo.id = 'panel-bloqueo-motivo-error';
  errorMotivo.className = 'panel-bloqueo-error';
  errorMotivo.setAttribute('aria-live', 'polite');

  campoMotivo.appendChild(labelMotivo);
  campoMotivo.appendChild(inputMotivo);
  campoMotivo.appendChild(errorMotivo);

  // --- Botón ---
  const confirmar = document.createElement('input');
  confirmar.type = 'submit';
  confirmar.id = 'panel-bloqueo-confirmar';
  confirmar.className = 'panel-bloqueo-confirmar';
  confirmar.value = 'Bloquear';

  form.appendChild(campoItem);
  form.appendChild(campoType);
  form.appendChild(campoMotivo);
  form.appendChild(confirmar);

  // Error general (403, fallo de la API sin campos): va debajo del formulario.
  const errorFormulario = document.createElement('p');
  errorFormulario.id = 'panel-bloqueo-error';
  errorFormulario.className = 'panel-bloqueo-error';
  errorFormulario.setAttribute('aria-live', 'polite');

  const campos = {
    item: { control: inputItem, error: errorItem, enfocable: inputItem },
    type: { control: campoType, error: errorType, enfocable: radioTv },
    motivo: { control: inputMotivo, error: errorMotivo, enfocable: inputMotivo },
  };

  function marcarError(campo, texto) {
    campo.error.textContent = texto || '';
    if (texto) campo.control.setAttribute('aria-invalid', 'true');
    else campo.control.removeAttribute('aria-invalid');
  }

  function limpiarErrores() {
    marcarError(campos.item, '');
    marcarError(campos.type, '');
    marcarError(campos.motivo, '');
    errorFormulario.textContent = '';
  }

  let enviando = false;

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviando) return;

    limpiarErrores();

    const identificador = inputItem.value.trim();
    const tipoMarcado = form.querySelector('input[name="type"]:checked');
    const tipo = tipoMarcado ? tipoMarcado.value : '';
    const motivo = inputMotivo.value.trim();

    // Reflejar los valores recortados para que no queden espacios residuales.
    inputItem.value = identificador;
    inputMotivo.value = motivo;

    // Validación local obligatoria (la API también valida con 422).
    let primero = null;
    if (!identificador) {
      marcarError(campos.item, 'El identificador es obligatorio.');
      primero = primero || campos.item.enfocable;
    }
    if (!tipo) {
      marcarError(campos.type, 'Selecciona un tipo.');
      primero = primero || campos.type.enfocable;
    }
    if (!motivo) {
      marcarError(campos.motivo, 'El motivo del bloqueo es obligatorio.');
      primero = primero || campos.motivo.enfocable;
    }
    if (primero) {
      primero.focus();
      return;
    }

    enviando = true;
    confirmar.disabled = true;
    confirmar.setAttribute('aria-busy', 'true');
    confirmar.value = 'Bloqueando...';

    try {
      const res = await peticionApi('/admin/blocked', {
        method: 'POST',
        body: JSON.stringify({
          type: tipo,
          itemId: identificador,
          reason: motivo,
        }),
      });

      // La vista se reconstruyó o se cambió de pestaña mientras viajaba la
      // petición: no se toca el formulario desconectado.
      const sigueEnLaVista = form.isConnected;

      // 401: api.js ya cerró la sesión local y avisó; no se pinta nada más.
      if (res.status === 401) return;

      if (res.red) {
        // Fallo de red: aviso global y el formulario conserva lo escrito.
        mostrarAviso('No se pudo conectar con el servidor. Inténtalo de nuevo.');
        return;
      }

      // 403 no cierra sesión ni retira el botón Admin: solo se informa debajo.
      if (res.status === 403) {
        if (sigueEnLaVista) errorFormulario.textContent = 'No tienes permisos de administrador';
        return;
      }

      if (res.status === 422) {
        if (!sigueEnLaVista) return;
        const errores = (res.data && res.data.errors) || {};
        const msgItem = primerMensaje(errores.itemId);
        const msgType = primerMensaje(errores.type);
        const msgMotivo = primerMensaje(errores.reason);

        if (msgItem) marcarError(campos.item, msgItem);
        if (msgType) marcarError(campos.type, msgType);
        if (msgMotivo) marcarError(campos.motivo, msgMotivo);

        if (!msgItem && !msgType && !msgMotivo) {
          errorFormulario.textContent =
            (res.data && res.data.message) || 'No se pudo crear el bloqueo.';
          return;
        }
        const primerCampo = msgItem
          ? campos.item.enfocable
          : msgType
            ? campos.type.enfocable
            : campos.motivo.enfocable;
        primerCampo.focus();
        return;
      }

      if (!res.ok) {
        if (sigueEnLaVista) {
          errorFormulario.textContent =
            (res.data && res.data.message) || 'No se pudo crear el bloqueo.';
        }
        return;
      }

      // Éxito: normalizar el bloqueo devuelto y aplicar efectos globales.
      const datos = (res.data && res.data.data) || {};
      const bloqueo = {
        id: datos.id,
        type: datos.type === 'tv' || datos.type === 'radio' ? datos.type : tipo,
        itemId: datos.itemId != null ? String(datos.itemId) : identificador,
        reason: datos.reason != null ? String(datos.reason) : motivo,
        createdAt: datos.createdAt || new Date().toISOString(),
      };

      sincronizarBloqueo({ type: bloqueo.type, itemId: bloqueo.itemId });

      if (!sigueEnLaVista || !form.isConnected) return;

      // Limpiar campos y errores; TV vuelve a ser el tipo por defecto.
      inputItem.value = '';
      inputMotivo.value = '';
      radioTv.checked = true;
      limpiarErrores();

      if (typeof alCrear === 'function') alCrear(bloqueo);
      inputItem.focus();
      anunciarBloqueo('Contenido bloqueado');
    } finally {
      enviando = false;
      if (form.isConnected) {
        confirmar.disabled = false;
        confirmar.removeAttribute('aria-busy');
        confirmar.value = 'Bloquear';
      }
    }
  });

  return { elemento: form, error: errorFormulario };
}
