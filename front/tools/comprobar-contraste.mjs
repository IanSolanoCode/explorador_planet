// Tabla de contraste WCAG 2.x (sin dependencias). Ejecutar con:
//   node tools/comprobar-contraste.mjs
// Comprueba todos los pares en ambos temas y contra los peores fondos del
// globo (negro del espacio y blanco del hielo). El foco usa DOBLE anillo
// (--foco + --foco-alt): cada color puede fallar contra un extremo, pero se
// verifica que siempre quede al menos un anillo visible sobre cada fondo.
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
function mezclar(hex, base, alpha) {
  const c = hexRgb(hex);
  const b = hexRgb(base);
  const m = c.map((v, i) => Math.round(alpha * v + (1 - alpha) * b[i]));
  return '#' + m.map((v) => v.toString(16).padStart(2, '0')).join('');
}

const NEGRO = '#000000';
const BLANCO = '#FFFFFF';

const oscuro = {
  fondo: '#14151C', superficie: '#1D1F29', borde: '#70747E',
  texto: '#F3F3F0', texto2: '#A3A6B3', placeholder: '#8A8E99',
  avisoBg: '#3B3215', avisoTx: '#F5D778',
  errorBg: '#3B2424', errorTx: '#F5A3A3',
  okBg: '#1E3122', okTx: '#A6E3A6',
  foco: '#ffd700', focoAlt: '#0a0a0f',
  acento: '#ffd700', acentoTexto: '#111111', acentoIcono: '#ffd700',
};
const claro = {
  fondo: '#F4F4EF', superficie: '#FFFFFF', borde: '#84847C',
  texto: '#14151C', texto2: '#5B5E6B', placeholder: '#6B707B',
  avisoBg: '#F7E7C3', avisoTx: '#5F4700',
  errorBg: '#F9DDDD', errorTx: '#7A2A2A',
  okBg: '#DDEEDD', okTx: '#24582A',
  foco: '#14151C', focoAlt: '#FFFFFF',
  acento: '#ffd700', acentoTexto: '#111111', acentoIcono: '#8a6d00',
};
const rep = { superficie: '#1D1F29', texto: '#F3F3F0', texto2: '#A3A6B3', borde: '#70747E' };
// Fondo real del dock y del popover de volumen (--rep-bg). Es más oscuro que
// --rep-superficie, así que sus pares se miden por separado.
const repFondo = '#14151C';
// Pantalla completa de TV: overlay negro al 88 % sobre el peor fondo posible
// (una escena blanca). Los iconos van sobre botones opacos, pero el borde y el
// texto de la barra sí quedan sobre este compuesto.
const repOverlayBlanco = mezclar(NEGRO, BLANCO, 0.88);

const supOscSobreNegro = mezclar(oscuro.superficie, NEGRO, 0.92);
const supOscSobreBlanco = mezclar(oscuro.superficie, BLANCO, 0.92);
const supClaroSobreNegro = mezclar(claro.superficie, NEGRO, 0.92);
const supClaroSobreBlanco = mezclar(claro.superficie, BLANCO, 0.92);

const filas = [];
const agregar = (nombre, fg, bg, umbral, informativo = false) =>
  filas.push({ nombre, fg, bg, umbral, informativo });

agregar('O texto/superficie', oscuro.texto, oscuro.superficie, 4.5);
agregar('O texto2/superficie', oscuro.texto2, oscuro.superficie, 4.5);
agregar('O placeholder/superficie', oscuro.placeholder, oscuro.superficie, 4.5);
agregar('O borde/superficie', oscuro.borde, oscuro.superficie, 3);
agregar('O borde/negro(espacio)', oscuro.borde, NEGRO, 3);
agregar('O borde/blanco(hielo)', oscuro.borde, BLANCO, 3);
agregar('O aviso pill', oscuro.avisoTx, oscuro.avisoBg, 4.5);
agregar('O error pill', oscuro.errorTx, oscuro.errorBg, 4.5);
agregar('O ok pill', oscuro.okTx, oscuro.okBg, 4.5);
agregar('O acento relleno+#111', oscuro.acentoTexto, oscuro.acento, 4.5);
agregar('O acento-icono/superficie', oscuro.acentoIcono, oscuro.superficie, 3);
agregar('O icono sobre superficie 92%/negro', oscuro.texto, supOscSobreNegro, 3);
agregar('O texto2 sobre superficie 92%/blanco', oscuro.texto2, supOscSobreBlanco, 4.5);
agregar('O borde sobre superficie 92%/negro', oscuro.borde, supOscSobreNegro, 3);
agregar('C texto/superficie', claro.texto, claro.superficie, 4.5);
agregar('C texto2/superficie', claro.texto2, claro.superficie, 4.5);
agregar('C placeholder/superficie', claro.placeholder, claro.superficie, 4.5);
agregar('C borde/superficie', claro.borde, claro.superficie, 3);
agregar('C borde/negro(espacio)', claro.borde, NEGRO, 3);
agregar('C borde/blanco(hielo)', claro.borde, BLANCO, 3);
agregar('C aviso pill', claro.avisoTx, claro.avisoBg, 4.5);
agregar('C error pill', claro.errorTx, claro.errorBg, 4.5);
agregar('C ok pill', claro.okTx, claro.okBg, 4.5);
agregar('C acento relleno+#111', claro.acentoTexto, claro.acento, 4.5);
agregar('C acento-icono/superficie', claro.acentoIcono, claro.superficie, 3);
agregar('C acento-icono/blanco(hielo)', claro.acentoIcono, BLANCO, 3);
agregar('C icono sobre superficie 92%/negro', claro.texto, supClaroSobreNegro, 3);
agregar('C texto2 sobre superficie 92%/blanco', claro.texto2, supClaroSobreBlanco, 4.5);
agregar('C borde sobre superficie 92%/negro', claro.borde, supClaroSobreNegro, 3);
agregar('R texto/superficie', rep.texto, rep.superficie, 4.5);
agregar('R texto2/superficie', rep.texto2, rep.superficie, 4.5);
agregar('R borde/superficie', rep.borde, rep.superficie, 3);
agregar('R icono/overlay 88%/blanco', rep.texto, repOverlayBlanco, 3);
agregar('R borde/overlay 88%/blanco', rep.borde, repOverlayBlanco, 3);
// Volumen: el popover usa --rep-bg y el borde del reproductor. El thumb blanco
// va separado de la pista por un anillo de 2 px del color del popover; por eso
// se miden los pares reales (thumb/anillo y anillo/pista) y el contacto directo
// thumb/relleno queda como INFO, no como umbral bloqueante.
agregar('R vol borde popover/negro', rep.borde, NEGRO, 3);
agregar('R vol borde popover/fondo', rep.borde, repFondo, 3);
agregar('R vol foco/popover', oscuro.foco, repFondo, 3);
agregar('R vol thumb/anillo', rep.texto, repFondo, 3);
agregar('R vol anillo/pista llena', repFondo, oscuro.acento, 3);
agregar('R vol anillo/pista vacía', repFondo, rep.borde, 3);
agregar('R vol thumb/pista vacía', rep.texto, rep.borde, 3);
agregar('R vol thumb/pista llena (directo)', rep.texto, oscuro.acento, 3, true);

let fallos = 0;
for (const { nombre, fg, bg, umbral, informativo } of filas) {
  const c = contraste(fg, bg);
  const ok = c >= umbral;
  if (!ok && !informativo) fallos++;
  const estado = informativo ? 'INFO' : ok ? 'OK' : 'FALLA';
  console.log(`${nombre.padEnd(42)} ${c.toFixed(2).padStart(5)}  ${estado}`);
}
console.log('\nINFO = par informativo: el thumb no toca la pista; hay un anillo de 2 px del color del popover entre ambos.');

// Foco: doble anillo. Verifica que sobre CADA fondo extremo, en CADA tema,
// al menos uno de los dos anillos supere 3:1.
console.log('\n--- Foco (doble anillo: debe quedar >=1 anillo visible por fondo) ---');
const temas = [
  ['Oscuro', oscuro.foco, oscuro.focoAlt],
  ['Claro', claro.foco, claro.focoAlt],
];
for (const [nombre, f1, f2] of temas) {
  for (const [fn, fb] of [['negro', NEGRO], ['blanco', BLANCO]]) {
    const c1 = contraste(f1, fb);
    const c2 = contraste(f2, fb);
    const ok = c1 >= 3 || c2 >= 3;
    if (!ok) fallos++;
    console.log(
      `  ${nombre} sobre ${fn.padEnd(5)} anillo1=${c1.toFixed(2)} anillo2=${c2.toFixed(2)}  ${ok ? 'OK' : 'FALLA'}`
    );
  }
}

console.log('');
console.log('Superficie 92% oscura/negro =', supOscSobreNegro, '| /blanco =', supOscSobreBlanco);
console.log('Superficie 92% clara/negro =', supClaroSobreNegro);
console.log('Overlay TV 88% negro/blanco =', repOverlayBlanco);
console.log(fallos ? `\nHAY ${fallos} PAR(ES) QUE FALLA(N)` : '\nTodos los pares pasan.');
