// Hoja inferior (móvil) / panel lateral (escritorio): asa, plegado y X.
// La hoja está siempre visible (§3.2, C6): el estado vacío ocupa su contenido.
// Sin maquinaria de medidas: el layout lo resuelve CSS Grid en flujo normal
// (ver layout.css). La X delega en globo.js mediante el registro (C8).

import { escribirEstado } from './estado.js';
import { aplicarMinimizado } from './reproductor-ui.js';
import { volverAlPanel } from './registro.js';

let iniciada = false;

function iniciarHoja() {
  if (iniciada) return;
  iniciada = true;

  const aside = document.getElementById('sidebar');
  if (!aside) return;

  // Asa para plegar/expandir (solo visible en móvil). Es un botón real para
  // teclado y lectores de pantalla.
  const asa = aside.querySelector('.hoja-asa');
  if (asa) {
    asa.addEventListener('click', () => {
      // Alterna el pliegue manual del usuario. Plegada = asa + cabecera.
      const plegada = aside.classList.toggle('plegada');
      asa.setAttribute('aria-expanded', plegada ? 'false' : 'true');
      asa.setAttribute('aria-label', plegada ? 'Expandir panel' : 'Plegar panel');
      // Prioridad en pantallas cortas: al expandir la hoja, la TV se minimiza.
      if (!plegada) minimizarTvSiExpandida();
    });
  }

  // La X vuelve a la vista del país o al estado vacío (no detiene el
  // reproductor). globo.js comprueba si la vista abierta es favoritos/bloqueos.
  const cerrar = aside.querySelector('.hoja-cerrar');
  if (cerrar) cerrar.addEventListener('click', () => volverAlPanel());
}

// Expande la hoja sin destruir su contenido. Se llama al pintar país, favoritos
// o bloqueos; con la hoja ya expandida solo vuelve a minimizar la TV si hace
// falta, así que es idempotente.
function expandirHoja() {
  const aside = document.getElementById('sidebar');
  if (!aside) return;

  aside.classList.remove('plegada');

  const asa = aside.querySelector('.hoja-asa');
  if (asa) {
    asa.setAttribute('aria-expanded', 'true');
    asa.setAttribute('aria-label', 'Plegar panel');
  }

  // Al abrir/expandir la hoja, el vídeo de TV se minimiza para dejarle sitio.
  minimizarTvSiExpandida();
}

// Prioridad de pantalla (teléfono): con la hoja abierta, la TV expandida se
// minimiza. Solo afecta al reproductor de TV visible y expandido; la radio no.
function minimizarTvSiExpandida() {
  const tv = document.getElementById('tv-player');
  if (!tv || tv.hidden || tv.classList.contains('minimizado')) return;

  escribirEstado('reproductorMinimizado', true);
  aplicarMinimizado(tv, tv.querySelector('.reproductor-minimizar'));
}

export { iniciarHoja, expandirHoja };
