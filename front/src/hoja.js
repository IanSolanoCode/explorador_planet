// Hoja inferior (móvil) / panel lateral (escritorio): visibilidad y controles.
// La hoja se abre con CUALQUIER contenido del panel (país, "Mis favoritos" o
// "Bloqueos") y se pliega —no se destruye—. Sin maquinaria de medidas: el
// layout lo resuelve CSS Grid en flujo normal (ver layout.css).

import { escribirEstado } from './estado.js';
import { aplicarMinimizado } from './reproductor-ui.js';
import { iconoCerrar } from './iconos.js';

let iniciada = false;

function iniciarHoja() {
  if (iniciada) return;
  iniciada = true;

  const aside = document.getElementById('sidebar');
  if (!aside) return;

  // Asa para plegar/expandir (solo visible en móvil). Es un botón real para
  // teclado y lectores de pantalla.
  const asa = document.createElement('button');
  asa.type = 'button';
  asa.className = 'hoja-asa';
  asa.setAttribute('aria-expanded', 'false');
  asa.setAttribute('aria-label', 'Expandir panel');
  asa.addEventListener('click', () => {
    // Alterna el pliegue manual del usuario.
    const plegada = aside.classList.toggle('plegada');
    asa.setAttribute('aria-expanded', plegada ? 'false' : 'true');
    asa.setAttribute('aria-label', plegada ? 'Expandir panel' : 'Plegar panel');
    // Prioridad en pantallas cortas: al expandir la hoja, la TV se minimiza.
    if (!plegada) minimizarTvSiExpandida();
  });

  // Botón de cerrar (icono SVG, sin glifos de texto).
  const cerrar = document.createElement('button');
  cerrar.type = 'button';
  cerrar.className = 'hoja-cerrar';
  cerrar.setAttribute('aria-label', 'Cerrar panel');
  cerrar.appendChild(iconoCerrar(20));
  cerrar.addEventListener('click', ocultarHoja);

  aside.prepend(cerrar);
  aside.prepend(asa);

  // La hoja arranca cerrada; se abre al pintar contenido.
  aside.classList.add('hidden');
}

function mostrarHoja() {
  const aside = document.getElementById('sidebar');
  if (!aside) return;
  aside.classList.remove('hidden', 'plegada');

  const asa = aside.querySelector('.hoja-asa');
  if (asa) {
    asa.setAttribute('aria-expanded', 'true');
    asa.setAttribute('aria-label', 'Plegar panel');
  }

  // Al abrir/expandir la hoja, el vídeo de TV se minimiza para dejarle sitio.
  minimizarTvSiExpandida();
}

function ocultarHoja() {
  const aside = document.getElementById('sidebar');
  if (!aside) return;
  aside.classList.add('hidden');
}

// Prioridad de pantalla (teléfono): con la hoja abierta, la TV expandida se
// minimiza. Solo afecta al reproductor de TV visible y expandido; la radio no.
function minimizarTvSiExpandida() {
  const tv = document.getElementById('tv-player');
  if (!tv || tv.hidden || tv.classList.contains('minimizado')) return;

  escribirEstado('reproductorMinimizado', true);
  aplicarMinimizado(tv, tv.querySelector('.reproductor-minimizar'));
}

export { iniciarHoja, mostrarHoja, ocultarHoja };
