// Registro de callbacks entre módulos para romper dependencias circulares.
// - radio y TV se detienen mutuamente sin importarse entre sí.
// - auth notifica cambios de sesión; cuenta y favoritos se suscriben.
// - globo publica el cierre del panel para que la hoja, favoritos y bloqueos
//   vuelvan a la vista del país (o al estado vacío) sin importar globo.js.
// - favoritos publica la fábrica del corazón; los reproductores la usan sin
//   importar favoritos (evita reproductor → favoritos → botón → reproductor).
// Todo se registra desde funciones que llama init(), nunca al importar.

const detenedores = new Map();
const oyentesSesion = new Set();
let volverAlPanelFn = null;
let crearCorazonFn = null;

export function registrarDetenedor(tipo, fn) {
  detenedores.set(tipo, fn);
}

export function detenerRegistrado(tipo) {
  const fn = detenedores.get(tipo);
  if (fn) fn();
}

export function alCambiarSesion(fn) {
  oyentesSesion.add(fn);
}

export function notificarCambioSesion(detalle = {}) {
  oyentesSesion.forEach((fn) => fn(detalle));
}

// globo.js registra aquí su cierre del panel en initGlobe().
export function configurarVolverPanel(fn) {
  volverAlPanelFn = fn;
}

// Vuelve a la vista del país seleccionado o al estado vacío. La usan la X de
// la hoja, el segundo clic de favoritos y la salida de las vistas secundarias.
export function volverAlPanel() {
  if (volverAlPanelFn) volverAlPanelFn();
}

// favoritos.js registra aquí la creación del corazón genérico del reproductor.
export function registrarCorazonFavorito(fn) {
  crearCorazonFn = fn;
}

// Crea el corazón del reproductor para el item actual. Devuelve null si aún no
// hay fábrica registrada o si el item no se puede guardar (sin itemId).
export function crearCorazonFavorito(item) {
  return crearCorazonFn ? crearCorazonFn(item) : null;
}
