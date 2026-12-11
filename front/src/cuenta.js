// Botón y menú de cuenta. El botón es solo icono en todos los anchos (§5.1) y
// el nombre vive en el encabezado del menú. §5.2: con sesión, "Mis favoritos",
// "Bloqueos" (solo admin) y "Salir"; sin sesión, el clic abre el modal.

import { leerEstado } from './estado.js';
import { alCambiarSesion } from './registro.js';
import { abrirModalAuth } from './modal-auth.js';
import { cerrarSesionRemota } from './auth.js';
import { iconoCorazon, iconoEscudo, iconoSalir } from './iconos.js';

function esAdmin() {
  const usuario = leerEstado('usuarioActual');
  return !!(usuario && usuario.role === 'admin');
}

function nombreDeUsuario(usuario) {
  return (usuario && typeof usuario.name === 'string' ? usuario.name : '').trim();
}

// Cierra el menú. Con `devolverFoco` (Escape) el foco vuelve siempre al botón;
// en el resto de cierres solo si estaba dentro del menú (ítem pulsado), para
// no robar el foco al elemento en el que el usuario acaba de hacer clic.
function cerrarMenu(boton, menu, devolverFoco = false) {
  if (!menu) return;
  const teniaFoco = menu.contains(document.activeElement);
  menu.hidden = true;
  if (boton) {
    boton.setAttribute('aria-expanded', 'false');
    if (devolverFoco || teniaFoco) boton.focus();
  }
}

// Iconos estáticos (iconos.js, currentColor) del menú. Los ítems conservan su
// texto como nombre accesible y los SVG quedan aria-hidden. El escudo del
// encabezado usa el acento mediante CSS y solo aparece con `es-admin`.
function prepararIconosMenu() {
  const escudo = document.querySelector('.cuenta-menu-escudo');
  if (escudo && !escudo.firstChild) escudo.appendChild(iconoEscudo(20));

  const conIcono = [
    ['btn-menu-favoritos', iconoCorazon(false, 20)],
    ['btn-bloqueos', iconoEscudo(20)],
    ['btn-salir', iconoSalir(20)],
  ];
  for (const [id, icono] of conIcono) {
    const boton = document.getElementById(id);
    if (boton && !boton.querySelector('svg')) boton.prepend(icono);
  }
}

function actualizarBotonCuenta() {
  const boton = document.getElementById('btn-cuenta');
  const menu = document.getElementById('menu-cuenta');
  const cabecera = document.getElementById('menu-cuenta-cabecera');
  const menuNombre = document.getElementById('menu-cuenta-nombre');
  const itemBloqueos = document.getElementById('btn-bloqueos');
  if (!boton) return;

  const usuario = leerEstado('usuarioActual');
  const nombreUsuario = nombreDeUsuario(usuario);

  if (usuario) {
    if (menuNombre) menuNombre.textContent = nombreUsuario || 'Mi cuenta';
    if (cabecera) cabecera.hidden = false;
    // El icono aislado necesita el nombre en la etiqueta accesible.
    boton.setAttribute('aria-label', nombreUsuario ? `Cuenta de ${nombreUsuario}` : 'Cuenta');
  } else {
    if (menuNombre) menuNombre.textContent = '';
    if (cabecera) cabecera.hidden = true;
    boton.setAttribute('aria-label', 'Cuenta');
    // La sesión pudo cerrarse con el menú abierto: no dejarlo visible.
    if (menu && !menu.hidden) cerrarMenu(boton, menu);
  }

  // "Bloqueos" solo para administradores.
  if (itemBloqueos) itemBloqueos.hidden = !esAdmin();

  if (menu) boton.setAttribute('aria-expanded', menu.hidden ? 'false' : 'true');
}

function setupCuenta() {
  const boton = document.getElementById('btn-cuenta');
  const menu = document.getElementById('menu-cuenta');
  const contenedor = document.getElementById('cuenta');
  const itemFavoritos = document.getElementById('btn-menu-favoritos');
  const botonSalir = document.getElementById('btn-salir');

  prepararIconosMenu();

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

  if (itemFavoritos) {
    itemFavoritos.addEventListener('click', () => {
      // Si la vista ya está abierta, el menú solo se cierra: el interruptor
      // abrir/cerrar es el corazón, no este ítem.
      if (leerEstado('vistaFavoritos')) return;
      const corazon = document.getElementById('btn-favoritos');
      if (corazon) corazon.click();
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
      cerrarMenu(boton, menu, true);
    });
  }

  // auth.js avisa de los cambios de sesión; el botón se actualiza aquí.
  alCambiarSesion(actualizarBotonCuenta);

  actualizarBotonCuenta();
}

export { actualizarBotonCuenta, setupCuenta };
