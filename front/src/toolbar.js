// Barra de pestañas Radio/TV: cambia de modo, corta el reproductor anterior
// y vuelve a cargar el país seleccionado (o refresca el estado vacío).

import { escribirEstado, leerEstado } from './estado.js';
import { detenerAudio } from './reproductor-radio.js';
import { detenerTv } from './reproductor-tv.js';
import { cancelarCargaRadio } from './radio.js';
import { cancelarCargaTv } from './tv.js';
import { mostrarPais, mostrarPanelVacio } from './panel.js';
import { marcarVistaFavoritos } from './favoritos.js';

function setupToolbar() {
  // Solo las pestañas reales; la cuenta y "Mis favoritos" usan otras acciones.
  const botones = document.querySelectorAll('.tab-btn[data-tab]');

  botones.forEach((btn) => {
    btn.addEventListener('click', () => {
      // Quitar clase active de todos (y reflejarlo en aria-pressed; §5.1).
      botones.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      // Añadir clase active al clicado
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');

      const tab = btn.dataset.tab;
      escribirEstado('modoActual', tab);
      marcarVistaFavoritos(false);

      if (tab === 'tv') {
        // Detener lo que suene y cancelar la carga de radio en curso.
        detenerAudio();
        detenerTv();
        cancelarCargaRadio();
      } else {
        // Al volver a radio, cortar la TV y su carga pendiente.
        detenerTv();
        cancelarCargaTv();
      }

      // Con país, se recarga su lista en el modo nuevo; sin país, el estado
      // vacío cambia de texto según la pestaña (§5.3).
      const feature = leerEstado('selectedFeature');
      if (feature) mostrarPais(feature);
      else mostrarPanelVacio();
    });
  });
}

export { setupToolbar };
