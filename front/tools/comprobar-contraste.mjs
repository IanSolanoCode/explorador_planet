// Tabla de contraste WCAG 2.x (sin dependencias). Ejecutar con:
//   node tools/comprobar-contraste.mjs
// Comprueba todos los pares de DISENO.md §4 en ambos temas, contra los peores
// fondos del globo (negro del espacio y blanco del hielo), los controles
// flotantes al 92 %, el reproductor (oscuro siempre) y el anillo de foco doble.
// Sale con código 1 si algún par obligatorio falla.
//
// Único par excluido y documentado: --acento-icono sobre el blanco del hielo en
// tema oscuro. Por la invariante de DISENO.md §1 el dorado nunca se pinta
// directamente sobre el globo: siempre va sobre una superficie propia >= 90 %
// opaca. El par no existe en la interfaz y por eso se imprime como EXCLUIDO.

function hexRgb(h) {
  const s = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
}
function lum(h) {
  const [r, g, b] = hexRgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(a, b) {
  const l = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l[0] + 0.05) / (l[1] + 0.05);
}
// Simula transparencia: mezcla `hex` con `base` al valor `alpha` (0..1).
function mezclar(hex, base, alpha) {
  const c = hexRgb(hex);
  const b = hexRgb(base);
  const m = c.map((v, i) => Math.round(alpha * v + (1 - alpha) * b[i]));
  return '#' + m.map((v) => v.toString(16).padStart(2, '0')).join('');
}

const NEGRO = '#000000';
const BLANCO = '#FFFFFF';

// Paleta oscura (DISENO.md §4). Los nombres siguen los tokens de tokens.css.
const oscuro = {
  fondo: '#111318',
  superficieBaja: '#161922',
  superficie: '#1C202B',
  superficieAlta: '#252A38',
  texto: '#F3F4F6',
  texto2: '#B8C0D0',
  placeholder: '#8A8E99',
  bordeDecorativo: '#282D3D',
  bordeControl: '#707A8A',
  chipTexto: '#E5E7EB',
  avisoBg: '#3B3215',
  avisoTx: '#F5D778',
  errorBg: '#3B2424',
  errorTx: '#F5A3A3',
  error: '#FF5449',
  okBg: '#1E3122',
  okTx: '#A6E3A6',
  acento: '#FFD700',
  acentoTexto: '#111111',
  acentoIcono: '#FFD700',
  focoInterior: '#111318',
  focoExterior: '#FFD700',
};
// Paleta clara. El acento de relleno y el anillo de foco NO se invierten.
const claro = {
  fondo: '#F5F7FA',
  superficieBaja: '#FFFFFF',
  superficie: '#F0F2F7',
  superficieAlta: '#E4E8F0',
  texto: '#111318',
  texto2: '#4A5264',
  placeholder: '#666C78',
  bordeDecorativo: '#DCE1EC',
  bordeControl: '#7A8294',
  chipTexto: '#1F2430',
  avisoBg: '#F7E7C3',
  avisoTx: '#5F4700',
  errorBg: '#F9DDDD',
  errorTx: '#7A2A2A',
  error: '#BA1A1A',
  okBg: '#DDEEDD',
  okTx: '#24582A',
  acento: '#FFD700',
  acentoTexto: '#111111',
  acentoIcono: '#8A6D00',
  focoInterior: '#111318',
  focoExterior: '#FFD700',
};
// Reproductor: familia --rep-*, oscura en los dos temas.
const rep = {
  fondo: '#111318',
  superficie: '#161922',
  texto: '#F3F4F6',
  texto2: '#B8C0D0',
  borde: '#707A8A',
};
// Pantalla completa de TV: overlay negro al 88 % sobre el peor fondo posible
// (una escena blanca). Texto y bordes de la barra quedan sobre este compuesto.
const repOverlayBlanco = mezclar(NEGRO, BLANCO, 0.88);

// Controles flotantes: superficie-baja propia al 92 % sobre el peor fondo del
// globo (DISENO.md §4 asigna superficie-baja a los controles flotantes). Es el
// escenario real de la barra superior, transparente al arrastre. Obliga a que
// .btn-icono y .btn-cuenta consuman --superficie-baja, no --superficie.
const flotanteOscNegro = mezclar(oscuro.superficieBaja, NEGRO, 0.92);
const flotanteOscBlanco = mezclar(oscuro.superficieBaja, BLANCO, 0.92);
const flotanteClaNegro = mezclar(claro.superficieBaja, NEGRO, 0.92);
const flotanteClaBlanco = mezclar(claro.superficieBaja, BLANCO, 0.92);

const filas = [];
const agregar = (nombre, fg, bg, umbral, nota) =>
  filas.push({ nombre, fg, bg, umbral, nota });

// --- Tema oscuro ---------------------------------------------------------
agregar('O texto/superficie', oscuro.texto, oscuro.superficie, 4.5);
agregar('O texto/fondo', oscuro.texto, oscuro.fondo, 4.5);
agregar('O texto2/superficie', oscuro.texto2, oscuro.superficie, 4.5);
agregar('O texto2/fondo', oscuro.texto2, oscuro.fondo, 4.5);
agregar('O placeholder/campo(fondo)', oscuro.placeholder, oscuro.fondo, 4.5);
agregar('O placeholder/superficie', oscuro.placeholder, oscuro.superficie, 4.5);
agregar('O chip-texto/superficie-alta', oscuro.chipTexto, oscuro.superficieAlta, 4.5);
agregar('O borde-control/superficie', oscuro.bordeControl, oscuro.superficie, 3);
agregar('O borde-control/fondo', oscuro.bordeControl, oscuro.fondo, 3);
agregar('O borde-control/superficie-alta', oscuro.bordeControl, oscuro.superficieAlta, 3);
agregar('O borde-control/negro(espacio)', oscuro.bordeControl, NEGRO, 3);
agregar('O borde-control/blanco(hielo)', oscuro.bordeControl, BLANCO, 3);
agregar('O borde-control/flotante 92%/negro', oscuro.bordeControl, flotanteOscNegro, 3);
agregar('O borde-control/flotante 92%/hielo', oscuro.bordeControl, flotanteOscBlanco, 3);
// borde-decorativo es solo contorno de tarjeta: informativo, nunca un control.
agregar('O borde-decorativo/superficie', oscuro.bordeDecorativo, oscuro.superficie, 3,
  'decorativo: ratio 1.19, solo contorno de tarjeta');
agregar('O aviso pill', oscuro.avisoTx, oscuro.avisoBg, 4.5);
agregar('O error pill', oscuro.errorTx, oscuro.errorBg, 4.5);
agregar('O ok pill', oscuro.okTx, oscuro.okBg, 4.5);
agregar('O error/superficie', oscuro.error, oscuro.superficie, 4.5);
agregar('O error/fondo', oscuro.error, oscuro.fondo, 4.5);
agregar('O acento relleno+#111', oscuro.acentoTexto, oscuro.acento, 4.5);
agregar('O acento-icono/superficie', oscuro.acentoIcono, oscuro.superficie, 3);
agregar('O acento-icono/superficie-alta', oscuro.acentoIcono, oscuro.superficieAlta, 3);
agregar('O icono/flotante 92%/negro', oscuro.texto, flotanteOscNegro, 3);
agregar('O texto2/flotante 92%/hielo', oscuro.texto2, flotanteOscBlanco, 4.5);

// --- Tema claro ----------------------------------------------------------
agregar('C texto/superficie', claro.texto, claro.superficie, 4.5);
agregar('C texto/fondo', claro.texto, claro.fondo, 4.5);
agregar('C texto2/superficie', claro.texto2, claro.superficie, 4.5);
agregar('C texto2/fondo', claro.texto2, claro.fondo, 4.5);
agregar('C placeholder/campo(blanco)', claro.placeholder, claro.superficieBaja, 4.5);
agregar('C placeholder/fondo', claro.placeholder, claro.fondo, 4.5);
agregar('C chip-texto/superficie-alta', claro.chipTexto, claro.superficieAlta, 4.5);
agregar('C borde-control/superficie', claro.bordeControl, claro.superficie, 3);
agregar('C borde-control/blanco', claro.bordeControl, claro.superficieBaja, 3);
agregar('C borde-control/superficie-alta', claro.bordeControl, claro.superficieAlta, 3);
agregar('C borde-control/negro(espacio)', claro.bordeControl, NEGRO, 3);
agregar('C borde-control/flotante 92%/negro', claro.bordeControl, flotanteClaNegro, 3);
agregar('C borde-control/flotante 92%/hielo', claro.bordeControl, flotanteClaBlanco, 3);
agregar('C borde-decorativo/superficie', claro.bordeDecorativo, claro.superficie, 3,
  'decorativo: solo contorno de tarjeta');
agregar('C aviso pill', claro.avisoTx, claro.avisoBg, 4.5);
agregar('C error pill', claro.errorTx, claro.errorBg, 4.5);
agregar('C ok pill', claro.okTx, claro.okBg, 4.5);
agregar('C error/blanco', claro.error, claro.superficieBaja, 4.5);
agregar('C acento relleno+#111', claro.acentoTexto, claro.acento, 4.5);
agregar('C acento-icono/superficie', claro.acentoIcono, claro.superficie, 3);
agregar('C acento-icono/superficie-alta', claro.acentoIcono, claro.superficieAlta, 3);
agregar('C acento-icono/blanco', claro.acentoIcono, claro.superficieBaja, 3);
agregar('C icono/flotante 92%/negro', claro.texto, flotanteClaNegro, 3);
agregar('C texto2/flotante 92%/hielo', claro.texto2, flotanteClaBlanco, 4.5);

// Par excluido: se calcula y se imprime, pero no cuenta como fallo.
const excluido = {
  nombre: 'O acento-icono/blanco(hielo)',
  fg: oscuro.acentoIcono,
  bg: BLANCO,
};

// --- Reproductor (--rep-*), oscuro en ambos temas ------------------------
agregar('R texto/fondo', rep.texto, rep.fondo, 4.5);
agregar('R texto/superficie', rep.texto, rep.superficie, 4.5);
agregar('R texto2/superficie', rep.texto2, rep.superficie, 4.5);
agregar('R borde/fondo', rep.borde, rep.fondo, 3);
agregar('R borde/superficie', rep.borde, rep.superficie, 3);
agregar('R icono/overlay 88%/hielo', rep.texto, repOverlayBlanco, 3);
agregar('R borde/overlay 88%/hielo', rep.borde, repOverlayBlanco, 3);
// Volumen: el thumb blanco va separado de la pista por un anillo de 2 px del
// color del popover. Se miden los pares reales; el contacto directo
// thumb/relleno queda como INFO porque no ocurre.
agregar('R vol borde/negro', rep.borde, NEGRO, 3);
agregar('R vol borde/fondo', rep.borde, rep.fondo, 3);
agregar('R vol foco/popover', oscuro.focoExterior, rep.fondo, 3);
agregar('R vol thumb/anillo', rep.texto, rep.fondo, 3);
agregar('R vol anillo/pista llena', rep.fondo, oscuro.acento, 3);
agregar('R vol anillo/pista vacía', rep.fondo, rep.borde, 3);
agregar('R vol thumb/pista vacía', rep.texto, rep.borde, 3);
agregar('R vol thumb/pista llena (directo)', rep.texto, oscuro.acento, 3,
  'informativo: hay anillo de 2 px entre thumb y pista');

let fallos = 0;
for (const { nombre, fg, bg, umbral, nota } of filas) {
  const c = contraste(fg, bg);
  const informativo = Boolean(nota);
  const ok = c >= umbral;
  if (!ok && !informativo) fallos++;
  const estado = informativo ? 'INFO' : ok ? 'OK' : 'FALLA';
  const extra = nota ? `  (${nota})` : '';
  console.log(`${nombre.padEnd(44)} ${c.toFixed(2).padStart(5)}  ${estado}${extra}`);
}

console.log('\n--- Par excluido por la invariante del acento ---');
console.log(
  `${excluido.nombre.padEnd(44)} ${contraste(excluido.fg, excluido.bg).toFixed(2).padStart(5)}  EXCLUIDO  (el dorado nunca va directo sobre el globo)`
);

// --- Foco: doble anillo --------------------------------------------------
// 2 px interiores + 2 px exteriores. Sobre cada fondo extremo debe quedar al
// menos un anillo >= 3:1. Los dos tonos son fijos en ambos temas.
console.log('\n--- Foco (doble anillo: >=1 anillo visible por fondo) ---');
for (const [nombre, tema] of [['Oscuro', oscuro], ['Claro', claro]]) {
  for (const [fn, fb] of [['negro', NEGRO], ['blanco', BLANCO]]) {
    const c1 = contraste(tema.focoInterior, fb);
    const c2 = contraste(tema.focoExterior, fb);
    const ok = c1 >= 3 || c2 >= 3;
    if (!ok) fallos++;
    console.log(
      `  ${nombre} sobre ${fn.padEnd(5)} interior=${c1.toFixed(2)} exterior=${c2.toFixed(2)}  ${ok ? 'OK' : 'FALLA'}`
    );
  }
}

console.log('');
console.log('Flotante 92 % oscuro /negro =', flotanteOscNegro, '| /hielo =', flotanteOscBlanco);
console.log('Flotante 92 % claro  /negro =', flotanteClaNegro, '| /hielo =', flotanteClaBlanco);
console.log('Overlay TV 88 % negro /hielo =', repOverlayBlanco);
console.log(fallos ? `\nHAY ${fallos} PAR(ES) QUE FALLA(N)` : '\nTodos los pares pasan.');
process.exit(fallos ? 1 : 0);
