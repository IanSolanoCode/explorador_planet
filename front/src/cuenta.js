// Botón y menú de cuenta (icono + nombre). En móvil el botón es solo icono y
// el nombre se muestra dentro del menú. El menú incluye "Bloqueos" (solo para
// administradores) y "Salir".

import { leerEstado } from './estado.js';
import { alCambiarSesion } from './registro.js';
import { abrirModalAuth } from './modal-auth.js';
import { cerrarSesionRemota } from './auth.js';

// Mismo corte exacto que el CSS (`@media (width < 480px)`). Una sola constante
// evita que la condición del CSS y la de `matchMedia` se desfasen si cambia.
// Sintaxis de rangos de Media Queries Nivel 4: Chrome/Edge 104+, Firefox 63+,
// Safari/iOS 16.4+ (caniuse ~96% global); el proyecto ya exige :has() y color-mix().
const CONSULTA_SOLO_ICONO = '(width < 480px)';

function esAdmin() {
  const usuario = leerEstado('usuarioActual');
  return !!(usuario && usuario.role === 'admin');
}

// Por debajo de 480 px el botón es solo icono: el nombre visible pasa al menú
// y el aria-label no puede depender del texto oculto.
function soloIcono() {
  return window.matchMedia(CONSULTA_SOLO_ICONO).matches;
}

function nombreDeUsuario(usuario) {
  return (usuario && typeof usuario.name === 'string' ? usuario.name : '').trim();
}

function cerrarMenu(boton, menu) {
  if (!menu) return;
  menu.hidden = true;
  if (boton) boton.setAttribute('aria-expanded', 'false');
}

function actualizarBotonCuenta() {
  const boton = document.getElementById('btn-cuenta');
  const nombre = document.getElementById('cuenta-nombre');
  const menu = document.getElementById('menu-cuenta');
  const menuNombre = document.getElementById('menu-cuenta-nombre');
  const itemBloqueos = document.getElementById('btn-bloqueos');
  if (!boton) return;

  const usuario = leerEstado('usuarioActual');
  const nombreUsuario = nombreDeUsuario(usuario);

  if (usuario) {
    const texto = nombreUsuario || 'Mi cuenta';
    if (nombre) nombre.textContent = texto;
    if (menuNombre) {
      // El CSS lo oculta desde 480 px, donde el nombre ya va en el botón.
      menuNombre.textContent = texto;
      menuNombre.hidden = false;
    }
    // Con texto visible el nombre accesible lo contiene (WCAG 2.5.3); con solo
    // icono, "Cuenta de X" es la única forma de oírlo.
    boton.setAttribute('aria-label', nombreUsuario ? `Cuenta de ${nombreUsuario}` : 'Cuenta');
  } else {
    if (nombre) nombre.textContent = 'Entrar';
    if (menuNombre) menuNombre.hidden = true;
    // Icono aislado: se anuncia como "Cuenta". Con texto visible: "Entrar".
    boton.setAttribute('aria-label', soloIcono() ? 'Cuenta' : 'Entrar');
  }

  // "Bloqueos" solo para administradores.
  if (itemBloqueos) itemBloqueos.hidden = !esAdmin();

  if (menu) boton.setAttribute('aria-expanded', menu.hidden ? 'false' : 'true');
}

function setupCuenta() {
  const boton = document.getElementById('btn-cuenta');
  const menu = document.getElementById('menu-cuenta');
  const contenedor = document.getElementById('cuenta');
  const botonSalir = document.getElementById('btn-salir');

  if (boton) {
    boton.addEventListener('click', (evento) => {
      evento.stopPropagation();
      if (!leerEstado('usuarioActual')) {
        abrirModalAuth('login');
        return;
      }
      if (!menu) return;
      menu.hidden = !menu.hidden;
      boton.setAttribute('aria-expanded', menu.hidden ? 'false' : 'true');
    });
  }

  if (botonSalir) {
    botonSalir.addEventListener('click', () => {
      cerrarMenu(boton, menu);
      cerrarSesionRemota();
    });
  }

  if (menu) {
    // Cualquier clic en un item cierra el menú (Bloqueos lo abre admin.js).
    menu.addEventListener('click', (evento) => {
      if (evento.target.closest('[role="menuitem"]')) cerrarMenu(boton, menu);
    });
  }

  if (contenedor) {
    document.addEventListener('click', (evento) => {
      if (!menu || menu.hidden) return;
      if (!contenedor.contains(evento.target)) cerrarMenu(boton, menu);
    });

    // Escape cierra el menú y devuelve el foco al botón (salvo con modal abierto).
    document.addEventListener('keydown', (evento) => {
      if (evento.key !== 'Escape' || !menu || menu.hidden) return;
      if (document.querySelector('.modal-auth:not([hidden]), .modal-bloqueo:not([hidden])')) return;
      cerrarMenu(boton, menu);
      if (boton) boton.focus();
    });
  }

  // auth.js avisa de los cambios de sesión; el botón se actualiza aquí.
  alCambiarSesion(actualizarBotonCuenta);

  // Al cruzar el corte 480 cambia la etiqueta accesible ("Cuenta" ↔ "Entrar")
  // y el CSS muestra u oculta el nombre del menú. Se usa la misma constante que
  // `soloIcono()` para que CSS y JS no puedan desfasarse.
  const mqSoloIcono = window.matchMedia(CONSULTA_SOLO_ICONO);
  mqSoloIcono.addEventListener('change', actualizarBotonCuenta);

  actualizarBotonCuenta();
}

export { actualizarBotonCuenta, setupCuenta };
