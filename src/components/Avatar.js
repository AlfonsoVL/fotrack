// Avatar SVG por capas. Las piezas viven en public/avatares/sprite.svg, que se mete una sola vez en
// la página (cargarSprite) para que cada avatar las use con <use href="#…"> y sus variables de color.
const NS = 'http://www.w3.org/2000/svg';
let promesa = null;

export function cargarSprite() {
  if (!promesa) {
    promesa = fetch('/avatares/sprite.svg')
      .then((r) => (r.ok ? r.text() : ''))
      .then((t) => {
        if (!t || document.getElementById('sprite-avatares')) return;
        const caja = document.createElement('div');
        caja.id = 'sprite-avatares';
        caja.setAttribute('aria-hidden', 'true');
        caja.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        caja.innerHTML = t; // archivo propio del juego, servido desde el mismo origen
        document.body.prepend(caja);
      })
      .catch(() => {});
  }
  return promesa;
}

/** avatar = { piezas: [id], variables: { '--piel': … } } */
export function Avatar(avatar, { clase = '' } = {}) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 240');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', `avatar ${clase}`.trim());
  for (const [k, v] of Object.entries(avatar?.variables || {})) svg.style.setProperty(k, v);
  for (const id of avatar?.piezas || []) {
    const use = document.createElementNS(NS, 'use');
    use.setAttribute('href', `#${id}`);
    svg.append(use);
  }
  return svg;
}
