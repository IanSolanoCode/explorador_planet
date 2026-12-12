// Globo 3D: estilos de países, clic, cámara y controles.
// No crea el globo al importarse; initGlobe() se llama desde init().

import Globe from 'globe.gl';
import { escribirEstado, leerEstado } from './estado.js';
import { getIso2, getName } from './paises.js';
import { mostrarPais, mostrarPanelVacio } from './panel.js';
import { desactivarBotonAdmin } from './admin.js';
import { marcarVistaFavoritos } from './favoritos.js';
import { panelBloqueosVisible } from './admin-bloqueos.js';
import { configurarVolverPanel } from './registro.js';

// Colores de país casi transparentes para dejar ver la textura de la Tierra.
const COLOR_PAIS_BASE = 'rgba(120, 170, 255, 0.10)';
const COLOR_PAIS_HOVER = 'rgba(255, 215, 0, 0.18)';
const COLOR_PAIS_SELECCIONADO = 'rgba(255, 215, 0, 0.35)';

let timerRotacion = null;

function aplicarEstilos() {
  leerEstado('globe')
    .polygonCapColor((f) => {
      if (f === leerEstado('selectedFeature')) return COLOR_PAIS_SELECCIONADO;
      if (f === leerEstado('hoveredFeature')) return COLOR_PAIS_HOVER;
      return COLOR_PAIS_BASE;
    })
    .polygonAltitude((f) => {
      if (f === leerEstado('selectedFeature')) return 0.03;
      if (f === leerEstado('hoveredFeature')) return 0.02;
      return 0.005;
    });
}

// Centro aproximado del país: promedio de sus coordenadas, ajustando el
// antimeridiano (±360) para no cruzar el globo en países como Rusia o Fiyi.
function calcularCentro(feature) {
  const puntos = [];
  const recolectar = (arr) => {
    if (typeof arr[0] === 'number') {
      puntos.push(arr);
    } else {
      arr.forEach(recolectar);
    }
  };
  const geo = feature.geometry;
  if (geo && geo.coordinates) recolectar(geo.coordinates);
  if (!puntos.length) return { lat: 0, lng: 0 };

  const refLng = puntos[0][0];
  let sumLat = 0;
  let sumLng = 0;
  puntos.forEach(([lng, lat]) => {
    let l = lng;
    while (l - refLng > 180) l -= 360;
    while (l - refLng < -180) l += 360;
    sumLat += lat;
    sumLng += l;
  });
  return { lat: sumLat / puntos.length, lng: sumLng / puntos.length };
}

function handleCountryClick(feature) {
  escribirEstado('selectedFeature', feature);
  marcarVistaFavoritos(false);
  // Elegir país sustituye el panel: la vista "Bloqueos" deja de estar abierta
  // y su acento en el botón de cuenta se retira (§5.1).
  desactivarBotonAdmin();
  aplicarEstilos();

  // El aviso "Toca un país" acompaña solo hasta la primera elección; no se
  // guarda en localStorage, así que vuelve a aparecer en la próxima visita.
  const aviso = document.getElementById('aviso-pais');
  if (aviso) aviso.hidden = true;

  // Vuelo suave de la cámara hacia el país seleccionado (~1 s).
  const centro = calcularCentro(feature);
  leerEstado('globe').pointOfView({ lat: centro.lat, lng: centro.lng, altitude: 1.6 }, 1000);

  // La pestaña activa decide qué datos se piden (panel.js).
  mostrarPais(feature);
}

// Cierre del panel/hoja (C8). Desde favoritos o bloqueos vuelve a la lista del
// país si hay uno elegido; desde la vista del país, la X lo deselecciona y deja
// el estado vacío. Nunca detiene el reproductor.
function cerrarPanel() {
  const enVistaSecundaria = leerEstado('vistaFavoritos') || panelBloqueosVisible();

  marcarVistaFavoritos(false);
  desactivarBotonAdmin();

  const feature = leerEstado('selectedFeature');
  if (!enVistaSecundaria && feature) {
    escribirEstado('selectedFeature', null);
    aplicarEstilos();
    mostrarPanelVacio();
    return;
  }

  if (feature) {
    mostrarPais(feature);
    return;
  }

  mostrarPanelVacio();
}

async function initGlobe() {
  const res = await fetch('/countries/ne_110m_admin_0_countries.geojson');
  if (!res.ok) throw new Error(`No se pudo cargar el mapa (HTTP ${res.status})`);
  const { features } = await res.json();

  const globe = Globe()(document.getElementById('globe'))
    .backgroundColor('#0a0a0f')
    .globeImageUrl('/textures/earth-blue-marble.jpg')
    .bumpImageUrl('/textures/earth-topology.png')
    .backgroundImageUrl('/textures/night-sky.png')
    .showAtmosphere(true)
    .atmosphereColor('lightskyblue')
    .atmosphereAltitude(0.1)
    .polygonsData(features)
    .polygonSideColor(() => 'rgba(0, 0, 0, 0)')
    .polygonStrokeColor(() => 'rgba(160, 190, 255, 0.25)')
    .polygonsTransitionDuration(300)
    .polygonLabel((f) => {
      const iso2 = getIso2(f.properties);
      const nombre = getName(f.properties);
      return iso2 ? `<b>${nombre}</b> (${iso2})` : `<b>${nombre}</b>`;
    })
    .onPolygonClick((f) => handleCountryClick(f))
    .onPolygonHover((f) => {
      escribirEstado('hoveredFeature', f);
      aplicarEstilos();
    });

  escribirEstado('globe', globe);
  aplicarEstilos();
  configurarControles();
  configurarRedimensionado();
  // La X de la hoja y las salidas de favoritos/bloqueos vuelven al panel sin
  // importar este módulo (ver registro.js).
  configurarVolverPanel(cerrarPanel);
  leerEstado('globe').renderer().setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

// Redimensiona el globo al cambiar el tamaño del contenedor (#globe) o al girar
// el dispositivo. globe.gl no se redimensiona solo; expone width() y height()
// (getter/setter). Un ResizeObserver con requestAnimationFrame evita saturar el
// hilo con llamadas seguidas.
function configurarRedimensionado() {
  const contenedor = document.getElementById('globe');
  if (!contenedor) return;

  let frame = 0;

  const redimensionar = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      const globe = leerEstado('globe');
      if (!globe) return;
      const ancho = contenedor.clientWidth;
      const alto = contenedor.clientHeight;
      if (ancho > 0 && alto > 0) globe.width(ancho).height(alto);
    });
  };

  let observer = null;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(redimensionar);
    observer.observe(contenedor);
  }

  // Al girar, las unidades dvh tardan unos ms en asentarse: se recalcula dos veces.
  const trasGiro = () => {
    redimensionar();
    setTimeout(redimensionar, 250);
  };
  window.addEventListener('orientationchange', trasGiro);

  // Referencia para desconectar si el globo llegara a destruirse.
  escribirEstado('_redimensionado', { observer, desconectar: () => {
    if (observer) observer.disconnect();
    window.removeEventListener('orientationchange', trasGiro);
  } });
}

// Controles de cámara: inercia, zoom limitado y rotación que se pausa al interactuar
function configurarControles() {
  const c = leerEstado('globe').controls();
  c.enableDamping = true;
  c.dampingFactor = 0.08;
  c.minDistance = 150;
  c.maxDistance = 500;
  c.autoRotate = true;
  c.autoRotateSpeed = 0.3;

  c.addEventListener('start', () => {
    c.autoRotate = false;
    if (timerRotacion) {
      clearTimeout(timerRotacion);
      timerRotacion = null;
    }
  });

  c.addEventListener('end', () => {
    if (timerRotacion) clearTimeout(timerRotacion);
    timerRotacion = setTimeout(() => {
      c.autoRotate = true;
      timerRotacion = null;
    }, 3000);
  });
}

export { initGlobe };
