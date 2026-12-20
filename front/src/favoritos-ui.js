// Vista de "Mis favoritos" (§5.7): secciones, tarjetas, botón "Quitar", foco y
// anuncio. Módulo neutral: no conoce la API ni el mapa de favoritos; recibe
// `alQuitar` como callback para que favoritos.js haga el DELETE y sincronice.
//
// Invariantes:
// - Cada sección conserva su encabezado aunque esté vacía (contador en 0); si
//   ambas están vacías, la vista se reduce a un único mensaje general.
// - El encabezado lleva `tabindex="-1"` para recibir el foco programático
//   cuando la sección se queda sin tarjetas.
// - Todo el DOM se crea con createElement/textContent; nada de innerHTML.

import { crearLogoEmisora } from './utils.js';
import { crearBotonReproducir } from './boton-reproducir.js';
import { iconoCorazon } from './iconos.js';

// Textos y orden de las dos secciones. El prefijo `favoritos-` es propio.
const SECCIONES_FAVORITOS = {
  tv: { titulo: 'Canales de TV', vacio: 'Aún no tienes canales de TV favoritos' },
  radio: { titulo: 'Emisoras de radio', vacio: 'Aún no tienes emisoras de radio favoritas' },
};
const TEXTO_TODO_VACIO = 'Aún no tienes favoritos';

// Mensaje de sección vacía o de "todo vacío". El bloque general usa una
// variante centrada; ambos son texto plano, sin iconos.
function crearMensajeVacio(texto, clase = 'favoritos-vacio') {
  const parrafo = document.createElement('p');
  parrafo.className = clase;
  parrafo.textContent = texto;
  return parrafo;
}

// Esqueleto de carga con la forma de las tarjetas finales (dos por sección).
function crearEsqueletoFavoritos() {
  const lista = document.createElement('ul');
  lista.className = 'emisoras esqueleto favoritos-esqueleto';
  for (let i = 0; i < 2; i += 1) {
    const item = document.createElement('li');
    item.className = 'esqueleto-item';
    lista.appendChild(item);
  }
  return lista;
}

// Sección de §5.7: encabezado siempre presente (con contador al cargar datos),
// grupo accesible y lista o estado vacío propio.
function crearSeccionFavoritos(tipo, items, { cargando = false, alQuitar } = {}) {
  if (!SECCIONES_FAVORITOS[tipo]) return null;

  const seccion = document.createElement('section');
  seccion.className = 'favoritos-seccion';
  seccion.dataset.seccionFavoritos = tipo;
  seccion.setAttribute('role', 'group');

  const titulo = document.createElement('h2');
  titulo.className = 'favoritos-titulo';
  titulo.id = `favoritos-titulo-${tipo}`;
  // Mientras carga no se conoce el número: se omite en vez de mentir con 0.
  titulo.textContent = cargando
    ? SECCIONES_FAVORITOS[tipo].titulo
    : `${SECCIONES_FAVORITOS[tipo].titulo} (${items.length})`;
  // Foco programático cuando la sección se queda sin tarjetas.
  titulo.tabIndex = -1;
  seccion.setAttribute('aria-labelledby', titulo.id);
  seccion.appendChild(titulo);

  if (cargando) {
    seccion.appendChild(crearEsqueletoFavoritos());
    return seccion;
  }

  if (!items.length) {
    seccion.appendChild(crearMensajeVacio(SECCIONES_FAVORITOS[tipo].vacio));
    return seccion;
  }

  const lista = document.createElement('ul');
  lista.className = 'emisoras';
  items.forEach((item) => lista.appendChild(crearTarjetaFavorito(item, seccion, alQuitar)));
  seccion.appendChild(lista);
  return seccion;
}

// Tarjeta de §5.4 con una segunda fila a la derecha para "Quitar" (§5.7):
// [ficha 48][texto 1fr][reproducir / quitar]. El país es el único chip.
function crearTarjetaFavorito(item, seccion, alQuitar) {
  const li = document.createElement('li');
  li.className = item.type === 'tv' ? 'emisora canal favorito-item' : 'emisora favorito-item';
  li.dataset.url = item.streamUrl;
  li.dataset.favoritoId = item.favoritoId != null ? String(item.favoritoId) : '';
  li.dataset.tipo = item.type === 'tv' ? 'tv' : 'radio';
  li.dataset.itemId = item.itemId != null ? String(item.itemId) : '';

  li.appendChild(crearLogoEmisora(item.logo, 'emisora-ficha', item.type === 'tv' ? 'tv' : 'radio'));

  const texto = document.createElement('div');
  texto.className = 'emisora-texto';

  const nombre = document.createElement('span');
  nombre.className = 'emisora-nombre';
  nombre.textContent = item.name;
  nombre.title = item.name;
  texto.appendChild(nombre);

  // La API de favoritos no guarda categoría ni etiquetas: solo el país (§5.7).
  if (item.pais) {
    const chips = document.createElement('div');
    chips.className = 'emisora-chips';
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = item.pais;
    chips.appendChild(chip);
    texto.appendChild(chips);
  }

  li.appendChild(texto);

  const acciones = document.createElement('div');
  acciones.className = 'emisora-acciones';
  const boton = crearBotonReproducir(item);
  if (!item.streamUrl) {
    boton.disabled = true;
    boton.title = 'Este favorito no tiene una URL de reproducción';
  }
  acciones.appendChild(boton);
  li.appendChild(acciones);

  li.appendChild(crearBotonQuitar(item, li, seccion, alQuitar));

  return li;
}

// "Quitar" (§5.7): corazón relleno + texto, 44 de alto y borde-control. El
// callback deshabilita el botón antes de enviar para evitar el doble envío.
function crearBotonQuitar(item, li, seccion, alQuitar) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'favorito-quitar';
  boton.setAttribute('aria-label', `Quitar ${item.name} de favoritos`);
  boton.title = 'Quitar de favoritos';
  boton.appendChild(iconoCorazon(true, 20));

  const texto = document.createElement('span');
  texto.textContent = 'Quitar';
  boton.appendChild(texto);

  boton.addEventListener('click', (evento) => {
    evento.preventDefault();
    evento.stopPropagation();
    if (typeof alQuitar === 'function') alQuitar(item, li, boton, seccion);
  });

  return boton;
}

// Actualiza el contador de la sección y su estado vacío tras un borrado.
function actualizarSeccionFavoritos(seccion) {
  const tipo = seccion.dataset.seccionFavoritos;
  if (!SECCIONES_FAVORITOS[tipo]) return;

  const restantes = seccion.querySelectorAll('.favorito-item').length;
  const titulo = seccion.querySelector('.favoritos-titulo');
  if (titulo) titulo.textContent = `${SECCIONES_FAVORITOS[tipo].titulo} (${restantes})`;

  const vacio = seccion.querySelector('.favoritos-vacio');
  if (restantes === 0 && !vacio) {
    seccion.appendChild(crearMensajeVacio(SECCIONES_FAVORITOS[tipo].vacio));
  } else if (restantes > 0 && vacio) {
    vacio.remove();
  }
}

// Quita la tarjeta del DOM y lleva el foco al siguiente "Quitar", al anterior
// o al encabezado de la sección (§5.7). Si ambas secciones quedan vacías, la
// vista se reduce al mensaje único y el foco va allí.
function quitarTarjetaDelPanel(li, seccion) {
  const vista = document.querySelector('#country-info .favoritos-vista');
  if (!vista || !li || !seccion) return;

  const tarjetas = Array.from(seccion.querySelectorAll('.favorito-item'));
  const indice = tarjetas.indexOf(li);
  const siguiente = indice >= 0 ? tarjetas[indice + 1] : null;
  const anterior = indice > 0 ? tarjetas[indice - 1] : null;
  const destino =
    (siguiente && siguiente.querySelector('.favorito-quitar')) ||
    (anterior && anterior.querySelector('.favorito-quitar')) ||
    seccion.querySelector('.favoritos-titulo');

  li.remove();
  actualizarSeccionFavoritos(seccion);

  let objetivo = destino;
  if (!vista.querySelector('.favorito-item')) {
    vista.textContent = '';
    const mensaje = crearMensajeVacio(TEXTO_TODO_VACIO, 'favoritos-vacio favoritos-vacio--todo');
    mensaje.tabIndex = -1;
    vista.appendChild(mensaje);
    objetivo = mensaje;
  }

  anunciarQuitadoFavorito();
  if (objetivo && typeof objetivo.focus === 'function') objetivo.focus();
}

// Región viva de §5.7. Se vacía antes de escribir para que dos borrados
// seguidos vuelvan a anunciarse.
function anunciarQuitadoFavorito() {
  const region = document.getElementById('favoritos-anuncio');
  if (!region) return;
  region.textContent = '';
  window.setTimeout(() => {
    if (document.getElementById('favoritos-anuncio') === region) {
      region.textContent = 'Quitado de favoritos';
    }
  }, 60);
}

export {
  TEXTO_TODO_VACIO,
  actualizarSeccionFavoritos,
  crearMensajeVacio,
  crearSeccionFavoritos,
  quitarTarjetaDelPanel,
};
