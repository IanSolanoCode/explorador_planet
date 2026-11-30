// Control de volumen compartido por radio y TV.
//
// Un único valor (estado.volumenRecordado + localStorage) y un popover vertical
// que solo existe con puntero fino. El estado "abierto" se decide SOLO con
// data-abierto desde JS: el CSS no abre con :hover ni :focus-within, de modo
// que Escape puede cerrarlo aunque el foco siga en el botón.
//
// Invariantes:
// - Sin `(hover: hover) and (pointer: fine)` el popover no se abre; el botón
//   sigue funcionando como interruptor de silencio.
// - Mientras se arrastra el slider ningún cierre programado oculta la barra.
// - Los temporizadores se cancelan al cerrar, al minimizar y al desmontar.

import { escribirEstado, leerEstado } from './estado.js';
import { guardarVolumen, VOLUMEN_POR_DEFECTO } from './utils.js';
import { iconoAltavoz } from './iconos.js';

const RETARDO_CIERRE = 200;
const MEDIA_PUNTERO = '(hover: hover) and (pointer: fine)';

// Controles vivos: al mover uno, todos reflejan el mismo valor (radio y TV).
const controles = new Set();

// El último volumen > 0 permite recuperar sonido si el usuario dejó el slider
// a 0 y pulsa "Activar sonido". Es memoria de sesión, no una segunda fuente de
// verdad: el valor persistido sigue siendo volumenRecordado.
let ultimoVolumenPositivo = 0;

// Detección única. Se hace en la primera llamada (init), no al importar, para
// que el módulo siga sin efectos secundarios.
let soporte = null;

function detectarSoporte() {
  if (soporte) return soporte;

  // iOS ignora la asignación de .volume en los medios: si al escribir 0.5 la
  // lectura no lo respeta, el slider no serviría de nada y se oculta.
  let volumenAjustable = false;
  try {
    const audio = document.createElement('audio');
    audio.volume = 0.5;
    volumenAjustable = Math.abs(audio.volume - 0.5) < 0.01;
  } catch {
    volumenAjustable = false;
  }

  // `writing-mode` existe en todos los navegadores, pero aplicado a un range
  // solo orienta el control desde 2024. Se mide el tamaño intrínseco: si el
  // navegador lo ignora, el input sigue siendo más ancho que alto.
  let verticalNativo = false;
  try {
    if (window.CSS && window.CSS.supports('writing-mode', 'vertical-lr')) {
      const prueba = document.createElement('input');
      prueba.type = 'range';
      prueba.tabIndex = -1;
      prueba.setAttribute('aria-hidden', 'true');
      prueba.style.cssText =
        'position:fixed;top:0;left:-9999px;writing-mode:vertical-lr;direction:rtl;';
      document.body.appendChild(prueba);
      const caja = prueba.getBoundingClientRect();
      verticalNativo = caja.height > caja.width;
      prueba.remove();
    }
  } catch {
    verticalNativo = false;
  }

  soporte = {
    volumenAjustable,
    verticalNativo,
    // Con cualquiera de los dos sin soporte se oculta el slider en todos los
    // dispositivos; el botón de silencio sigue disponible.
    completo: volumenAjustable && verticalNativo,
  };
  document.documentElement.dataset.volumen = soporte.completo ? 'si' : 'no';
  return soporte;
}

function limitar(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return 0;
  return Math.min(1, Math.max(0, numero));
}

/**
 * Crea el botón de silencio y su barra vertical.
 *
 * @param {object} opciones
 * @param {string} [opciones.id] Identificador del popover (depuración).
 * @param {(valor:number)=>void} [opciones.alCambiarVolumen] Aplica el valor al medio.
 * @param {(mudo:boolean)=>void} [opciones.alCambiarMudo] Aplica el silencio al medio.
 * @param {()=>void} [opciones.alAbrir] Aviso al abrir (TV: mantener controles).
 * @returns {object} Control con `envoltorio`, `actualizarEstado`, `cerrar` y `desmontar`.
 */
export function crearControlVolumen({ id, alCambiarVolumen, alCambiarMudo, alAbrir } = {}) {
  const soporteActual = detectarSoporte();

  const envoltorio = document.createElement('div');
  envoltorio.className = 'volumen-control';
  envoltorio.dataset.abierto = 'false';

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'btn-control reproductor-mute';
  // Es un interruptor (aria-pressed). No se anuncia como árbol expandible:
  // el slider solo existe con puntero fino y el botón sigue siendo el control.
  boton.setAttribute('aria-pressed', 'false');

  const popover = document.createElement('div');
  popover.className = 'volumen-popover';
  if (id) popover.id = id;

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'volumen';
  slider.min = '0';
  slider.max = '1';
  slider.step = '0.01';
  slider.setAttribute('aria-label', 'Volumen');

  popover.appendChild(slider);
  envoltorio.appendChild(boton);
  envoltorio.appendChild(popover);

  let mudo = false;
  let abierto = false;
  let arrastrando = false;
  let temporizador = null;
  // Tras cerrar con Escape el foco vuelve al botón; ese focusin no debe
  // reabrir el popover inmediatamente.
  let ignorarSiguienteFoco = false;

  const punteroFino = window.matchMedia(MEDIA_PUNTERO);

  function puedeAbrir() {
    return soporteActual.completo && punteroFino.matches;
  }

  function cancelarCierre() {
    if (temporizador !== null) {
      clearTimeout(temporizador);
      temporizador = null;
    }
  }

  function pintarSlider(valor) {
    const v = limitar(valor);
    slider.value = String(v);
    // El relleno se dibuja con un degradado; el porcentaje va en una variable
    // para que WebKit y Firefox compartan la misma pista.
    slider.style.setProperty('--volumen-pct', `${Math.round(v * 100)}%`);
    slider.setAttribute('aria-valuetext', `${Math.round(v * 100)} %`);
  }

  function nivelIcono() {
    if (mudo) return 'mudo';
    const valor = limitar(slider.value);
    if (valor === 0) return 'mudo';
    return valor < 0.5 ? 'bajo' : 'alto';
  }

  function pintarBoton() {
    // Sin sonido = silenciado o volumen 0. Así el primer clic con volumen 0
    // restaura el último valor audible en vez de "silenciar" algo ya mudo.
    const sinSonido = mudo || limitar(slider.value) === 0;
    const nivel = nivelIcono();
    // El SVG solo se reconstruye al cambiar de nivel: durante un arrastre hay
    // decenas de `input` y no hace falta recrear el icono en cada paso.
    if (boton.dataset.nivel !== nivel) {
      boton.dataset.nivel = nivel;
      boton.textContent = '';
      boton.appendChild(iconoAltavoz(nivel, 20));
    }
    boton.setAttribute('aria-pressed', sinSonido ? 'true' : 'false');
    const etiqueta = sinSonido ? 'Activar sonido' : 'Silenciar';
    boton.setAttribute('aria-label', etiqueta);
    boton.title = etiqueta;
  }

  function recordarPositivo(valor) {
    if (valor > 0) ultimoVolumenPositivo = valor;
  }

  // Actualiza el valor compartido: estado, localStorage, todos los sliders y
  // el medio del reproductor que la llamó. `notificar` evita avisos al
  // sincronizar desde el otro reproductor; `recordar` distingue el valor
  // asentado (change) del intermedio de un arrastre.
  function aplicarVolumen(valor, { notificar = true, recordar = true } = {}) {
    const v = limitar(valor);
    escribirEstado('volumenRecordado', v);
    guardarVolumen(v);
    if (recordar) recordarPositivo(v);
    pintarSlider(v);
    if (notificar && typeof alCambiarVolumen === 'function') alCambiarVolumen(v);
    controles.forEach((control) => {
      if (control !== api) control.sincronizarVolumen(v);
    });
    pintarBoton();
  }

  function aplicarMudo(nuevo) {
    mudo = !!nuevo;
    if (typeof alCambiarMudo === 'function') alCambiarMudo(mudo);
    pintarBoton();
  }

  function abrir() {
    if (!puedeAbrir()) return;
    cancelarCierre();
    if (abierto) return;
    abierto = true;
    envoltorio.dataset.abierto = 'true';
    if (typeof alAbrir === 'function') alAbrir();
  }

  function cerrar({ enfocar = false } = {}) {
    cancelarCierre();
    arrastrando = false;
    if (abierto) {
      abierto = false;
      envoltorio.dataset.abierto = 'false';
    }
    if (enfocar) {
      ignorarSiguienteFoco = true;
      try {
        boton.focus({ preventScroll: true });
      } catch {
        boton.focus();
      }
    }
  }

  // Solo el foco de teclado en la barra la mantiene abierta. Un arrastre de
  // ratón deja el foco en el slider, pero `:focus-visible` es false: al soltar
  // fuera se cierra igualmente. Es el mismo criterio que usa la TV en pantalla
  // completa para no confundir el foco de puntero con el de teclado.
  function focoTecladoEnBarra() {
    const activo = document.activeElement;
    if (!activo || !popover.contains(activo)) return false;
    try {
      return activo.matches(':focus-visible');
    } catch {
      return true; // Sin :focus-visible, conservar la barra es lo seguro.
    }
  }

  function programarCierre() {
    cancelarCierre();
    temporizador = setTimeout(() => {
      temporizador = null;
      if (arrastrando) return;
      // El puntero o el foco pueden haber vuelto dentro durante la espera.
      if (envoltorio.matches(':hover')) return;
      if (focoTecladoEnBarra()) return;
      cerrar();
    }, RETARDO_CIERRE);
  }

  // --- Eventos ---

  envoltorio.addEventListener('mouseenter', () => {
    ignorarSiguienteFoco = false;
    abrir();
  });

  envoltorio.addEventListener('mouseleave', programarCierre);

  envoltorio.addEventListener('focusin', (evento) => {
    if (ignorarSiguienteFoco && evento.target === boton) {
      ignorarSiguienteFoco = false;
      return;
    }
    ignorarSiguienteFoco = false;
    abrir();
  });

  envoltorio.addEventListener('focusout', (evento) => {
    if (evento.relatedTarget && envoltorio.contains(evento.relatedTarget)) return;
    programarCierre();
  });

  envoltorio.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape' || !abierto) return;
    // Cierra solo la barra: el Escape global no debe cerrar el reproductor.
    evento.preventDefault();
    evento.stopPropagation();
    cerrar({ enfocar: true });
  });

  // Un clic/toque fuera cierra de inmediato (no espera al retraso).
  function alPulsarFuera(evento) {
    if (!abierto) return;
    if (envoltorio.contains(evento.target)) return;
    cerrar();
  }
  document.addEventListener('pointerdown', alPulsarFuera, true);

  // Arrastrar hasta salirse del popover no debe cerrarlo: se marca el arrastre
  // y se espera a soltar para decidir. `lostpointercapture` cubre los casos en
  // los que el puntero se suelta fuera de la ventana.
  function empezarArrastre() {
    arrastrando = true;
    cancelarCierre();
  }

  function soltar() {
    if (!arrastrando) return;
    arrastrando = false;
    if (!envoltorio.matches(':hover')) programarCierre();
  }

  slider.addEventListener('pointerdown', empezarArrastre);
  slider.addEventListener('pointerup', soltar);
  slider.addEventListener('pointercancel', soltar);
  slider.addEventListener('lostpointercapture', soltar);
  window.addEventListener('pointerup', soltar);

  function alCambiarPuntero() {
    // Al perder el puntero fino (tablet, cambio de dispositivo) se cierra.
    if (!punteroFino.matches) cerrar();
  }
  punteroFino.addEventListener('change', alCambiarPuntero);

  boton.addEventListener('click', () => {
    const sinSonido = mudo || limitar(slider.value) === 0;
    if (!sinSonido) {
      aplicarMudo(true);
      return;
    }
    // Recupera sonido: si el volumen es 0 restaura el último audible (o 0.7).
    if (limitar(slider.value) === 0) {
      const restaurar =
        ultimoVolumenPositivo > 0
          ? ultimoVolumenPositivo
          : limitar(leerEstado('volumenRecordado')) > 0
            ? limitar(leerEstado('volumenRecordado'))
            : VOLUMEN_POR_DEFECTO;
      aplicarVolumen(restaurar);
    }
    aplicarMudo(false);
  });

  slider.addEventListener('input', () => {
    // Mover la barra devuelve el sonido: el usuario espera oír el cambio.
    if (mudo) aplicarMudo(false);
    // Durante el arrastre no se recuerda cada paso intermedio: el valor
    // audible se fija al soltar (change). Si se suelta en 0, se conserva el
    // último valor asentado en vez del 0.06 de camino al mínimo.
    aplicarVolumen(slider.value, { recordar: false });
  });

  slider.addEventListener('change', () => {
    recordarPositivo(limitar(slider.value));
  });

  const api = {
    envoltorio,
    /** Refresca icono, slider y aria desde el estado real del medio. */
    actualizarEstado({ mudo: nuevoMudo, volumen } = {}) {
      if (typeof nuevoMudo === 'boolean') mudo = nuevoMudo;
      if (volumen !== undefined) {
        const v = limitar(volumen);
        recordarPositivo(v);
        pintarSlider(v);
      }
      pintarBoton();
    },
    /** Refleja el valor compartido sin notificar al medio. */
    sincronizarVolumen(valor) {
      pintarSlider(valor);
      pintarBoton();
    },
    cerrar,
    desmontar() {
      cerrar();
      cancelarCierre();
      document.removeEventListener('pointerdown', alPulsarFuera, true);
      window.removeEventListener('pointerup', soltar);
      punteroFino.removeEventListener('change', alCambiarPuntero);
      controles.delete(api);
      envoltorio.remove();
    },
  };

  controles.add(api);

  const inicial = limitar(leerEstado('volumenRecordado'));
  recordarPositivo(inicial);
  pintarSlider(inicial);
  pintarBoton();

  return api;
}
