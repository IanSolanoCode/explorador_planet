// Comprobador de solapes — pegar en la consola del navegador.
// Sin dependencias. Lista: (a) pares de elementos visibles que se solapan,
// (b) scroll horizontal o salida de pantalla, (c) controles < 44 px, (d) el
// tamaño real de #globe (avisa si baja del mínimo) y (e) textos cortados.

(() => {
  const esVisible = (el) => {
    if (!el || el.nodeType !== 1) return false;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };

  const selector = (el) => (el.id ? '#' + el.id
    : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\s+/).join('.') : ''));

  const visibles = Array.from(document.querySelectorAll('body *')).filter(esVisible);

  // (a) solapes
  const solapes = [];
  for (let i = 0; i < visibles.length; i++) {
    for (let j = i + 1; j < visibles.length; j++) {
      const a = visibles[i];
      const b = visibles[j];
      if (a.contains(b) || b.contains(a)) continue;
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const ix = Math.max(0, Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left));
      const iy = Math.max(0, Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top));
      if (ix > 2 && iy > 2) solapes.push(`${selector(a)} ⇄ ${selector(b)} (${Math.round(ix)}×${Math.round(iy)})`);
    }
  }

  // (b) scroll horizontal / fuera de pantalla
  const desbordes = [];
  visibles.forEach((el) => {
    if (el.scrollWidth > el.clientWidth + 1) {
      desbordes.push(`${selector(el)} scroll-horizontal (${el.scrollWidth} > ${el.clientWidth})`);
    }
    const r = el.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1) {
      desbordes.push(`${selector(el)} sale de pantalla (right ${Math.round(r.right)})`);
    }
  });

  // (c) zona táctil < 44px
  const tactiles = [];
  document.querySelectorAll('button, [role="button"], input[type="range"], a').forEach((el) => {
    if (!esVisible(el)) return;
    const r = el.getBoundingClientRect();
    if (r.width < 44 || r.height < 44) tactiles.push(`${selector(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
  });

  // (d) globo
  const globo = document.getElementById('globe');
  const g = globo ? globo.getBoundingClientRect() : null;
  const minGlobo = Math.max(200, innerHeight * 0.30);

  // (e) textos cortados (hojas de texto con ellipsis/overflow)
  const cortados = [];
  document.querySelectorAll('body *').forEach((el) => {
    if (!esVisible(el) || el.children.length) return;
    const s = getComputedStyle(el);
    const corta = (s.textOverflow === 'ellipsis' || s.overflow === 'hidden') && el.scrollWidth > el.clientWidth + 1;
    if (corta) cortados.push(`${selector(el)} "${(el.textContent || '').trim().slice(0, 32)}"`);
  });

  console.group('%cComprobador de layout', 'font-weight:bold');
  console.log('Viewport:', innerWidth + '×' + innerHeight);
  console.log('Globo:', globo ? `${Math.round(g.width)}×${Math.round(g.height)}` : '(no #globe)', '| mínimo', Math.round(minGlobo) + 'px');
  if (globo && g.height < minGlobo - 1) {
    console.warn('⚠️ El globo está por debajo del mínimo:', Math.round(g.height), '<', Math.round(minGlobo));
  }
  console.log('Solapes (' + solapes.length + '):');
  solapes.forEach((x) => console.warn('  ' + x));
  console.log('Desbordes/scroll (' + desbordes.length + '):');
  desbordes.forEach((x) => console.warn('  ' + x));
  console.log('Zona táctil <44px (' + tactiles.length + '):');
  tactiles.forEach((x) => console.warn('  ' + x));
  console.log('Textos cortados (' + cortados.length + '):');
  cortados.forEach((x) => console.log('  ' + x));
  console.groupEnd();
})();
