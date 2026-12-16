// Utilidades neutrales de la estructura del panel/hoja: cabecera, estados y
// limpieza. Las usan panel.js, favoritos.js y admin-bloqueos.js; este módulo no
// importa ninguno de ellos, así que no introduce ciclos.
//
// Invariantes:
// - La cabecera (`#panel-cabecera`) solo se muestra con título de vista; en el
//   estado vacío se oculta y quedan el asa (móvil) y el contenido.
// - `#country-code` es el chip del código ISO; se oculta cuando no hay código.
// - `limpiarPanel()` borra listas, estados y notas, pero nunca la cabecera.

import { iconoGlobo } from './iconos.js';

// Quita todo el contenido dinámico de #country-info.
export function limpiarPanel() {
  const contenedor = document.getElementById('country-info');
  if (!contenedor) return;
  contenedor
    .querySelectorAll(
      '.emisoras, .canales, .esqueleto, .panel-estado, .panel-nota, .favoritos-vista, .bloqueos-vista'
    )
    .forEach((elemento) => elemento.remove());
}

// Pinta la cabecera con el título de la vista y, si procede, el chip ISO.
export function mostrarCabecera(titulo, chip = '') {
  const cabecera = document.getElementById('panel-cabecera');
  const nombre = document.getElementById('country-name');
  const codigo = document.getElementById('country-code');
  if (!cabecera || !nombre || !codigo) return;

  nombre.textContent = titulo || '';
  codigo.textContent = chip || '';
  // El chip solo tiene sentido con un código ISO-2 válido (no con "MX" vacío).
  codigo.hidden = !chip;
  cabecera.hidden = false;
}

// Oculta la cabecera completa (estado vacío, como en las capturas 01).
export function ocultarCabecera() {
  const cabecera = document.getElementById('panel-cabecera');
  if (cabecera) cabecera.hidden = true;
}

// Estado del panel (§5.3): vacío, sin resultados, error o sin código.
// `tipo: 'vacio'` añade el círculo con el globo; el resto son texto.
export function mostrarEstado({ tipo = 'vacio', titulo = '', texto = '', url = '' } = {}) {
  const contenedor = document.getElementById('country-info');
  if (!contenedor) return;

  const bloque = document.createElement('div');
  bloque.className = `panel-estado panel-estado--${tipo}`;

  if (tipo === 'vacio') {
    const circulo = document.createElement('span');
    circulo.className = 'panel-estado__icono';
    circulo.appendChild(iconoGlobo(24));
    bloque.appendChild(circulo);
  }

  if (titulo) {
    const encabezado = document.createElement('p');
    encabezado.className = 'panel-estado__titulo';
    encabezado.textContent = titulo;
    bloque.appendChild(encabezado);
  }

  if (texto) {
    const parrafo = document.createElement('p');
    parrafo.className = 'panel-estado__texto';
    parrafo.textContent = texto;
    bloque.appendChild(parrafo);
  }

  // La URL intentada solo se conserva en el error de TV (§5.3).
  if (url) {
    const parrafo = document.createElement('p');
    parrafo.className = 'panel-estado__url';
    parrafo.textContent = url;
    bloque.appendChild(parrafo);
  }

  contenedor.appendChild(bloque);
}

// Nota breve para vistas que aún no tienen su rediseño (favoritos/bloqueos):
// conserva contadores y mensajes de estado sin tocar su lógica.
export function mostrarNota(texto, tipo = 'secundario') {
  const contenedor = document.getElementById('country-info');
  if (!contenedor) return;

  const parrafo = document.createElement('p');
  parrafo.className = `panel-nota ${tipo}`;
  parrafo.textContent = texto;
  contenedor.appendChild(parrafo);
}
