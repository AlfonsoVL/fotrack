// Retrato del futbolista por capas, a partir de las piezas ilustradas de public/jugadores/ (tools/piezas_jugador.py):
// cara ya teñida en su tono de piel → camiseta → barba → pelo. Las tres últimas se colorean aquí: cada zona es una
// capa del color que toca recortada con su máscara, encima va su sombra (se multiplica) y luego su brillo.
// La camiseta lleva el escudo del club en el hueco que dejó la ilustración.
import { h } from '../lib/dom.js';
import { PIEZAS } from '../data/piezas-jugador.js';

const URL = '/jugadores/';
const tinte = (color, mascara) => h('span', { class: 'retrato__tinte', style: { background: color, '--mascara': `url(${URL}${mascara})` } });
const img = (src, clase) => h('img', { class: clase, src: `${URL}${src}`, alt: '', draggable: 'false', decoding: 'async' });

function capa(nombre, color) {
  return [tinte(color, `${nombre}.png`), img(`${nombre}.png`, 'retrato__sombra'), img(`${nombre}-brillo.png`, 'retrato__brillo')];
}

// Los peinados están dibujados sobre el cráneo de la cara a: en las demás se escalan y mueven para que lo cubran
function ajustarPelo(capas, cara) {
  const c = PIEZAS.craneo?.[cara];
  if (!c || cara === 'a') return capas;
  const estilo = { 'transform-origin': `50% ${c.origen}%`, transform: `translate(${c.dx}%, ${c.dy}%) scale(${c.escala})` };
  capas.forEach((el) => Object.entries(estilo).forEach(([k, v]) => el.style.setProperty(k, v)));
  return capas;
}

// Las barbas también se dibujaron sobre la cara a: en las caras con la boca y el mentón más bajos (e, f) se
// estiran o encogen en vertical para que el bigote quede entre la nariz y la boca (PIEZAS.barbilla)
function ajustarBarba(capas, cara) {
  const b = PIEZAS.barbilla?.[cara];
  if (!b || (b.escala === 1 && !b.dy)) return capas;
  capas.forEach((el) => { el.style.setProperty('transform-origin', '50% 0'); el.style.setProperty('transform', `translateY(${b.dy}%) scaleY(${b.escala})`); });
  return capas;
}

// Accesorios (20 dic): las gafas se encajan por los ojos de cada cara (PIEZAS.gafas), los pendientes por las orejas
// (PIEZAS.orejas) y lo que va en la cabeza con el cráneo, como el pelo.
function ajustar(capas, a) {
  if (!a || (a.escala === 1 && !a.dy && !a.dx)) return capas;
  const estilo = { 'transform-origin': `50% ${a.origen}%`, transform: `translate(${a.dx || 0}%, ${a.dy}%) scale(${a.escala})` };
  capas.forEach((el) => Object.entries(estilo).forEach(([k, v]) => el.style.setProperty(k, v)));
  return capas;
}
function capaAccesorio(x, colores, escudo) {
  const nombre = `accesorio-${x}`;
  const zonas = PIEZAS.accesorios?.zonas?.[x];
  if (!zonas) return [img(`${nombre}.png`, 'retrato__accesorio')]; // gafas y pendiente: con su color
  const capas = [];
  for (let i = 0; i < zonas; i++) capas.push(tinte(colores[i] || '#ffffff', `${nombre}-${i + 1}.png`));
  capas.push(img(`${nombre}.png`, 'retrato__sombra'), img(`${nombre}-brillo.png`, 'retrato__brillo'));
  const panel = PIEZAS.accesorios?.panelGorra;
  if (x === 'gorra' && escudo && panel) { // el escudo del club en el frontal de la gorra (va en una capa entera para moverlo con ella)
    const lado = panel.ancho * 0.95;
    capas.push(h('span', { class: 'retrato__capa' }, h('img', {
      class: 'retrato__escudo', src: escudo, alt: '', draggable: 'false', decoding: 'async', referrerpolicy: 'no-referrer',
      style: { left: `${panel.x - lado / 2}%`, top: `${panel.y - lado / 2}%`, width: `${lado}%` }, onerror: (e) => e.target.remove(),
    })));
  }
  return capas;
}

/** r = { cara, piel, pelo, colorPelo, barba, colorBarba? (si falta, el del pelo), camiseta, colores: [c1, c2, c3], escudo, accesorios?, coloresAccesorio?, escudoGorra? } (de avatarDe) */
export function Retrato(r, { clase = '' } = {}) {
  const cam = PIEZAS.camisetas[r.camiseta] ? r.camiseta : 'lisa';
  const nombre = `camiseta-${cam}`;
  const hueco = PIEZAS.camisetas[cam]?.escudo;
  const capas = [
    img(`rostro-${r.cara}-${r.piel}.webp`, 'retrato__rostro'),
    ...r.colores.map((c, i) => tinte(c, `${nombre}-${i + 1}.png`)),
    img(`${nombre}.png`, 'retrato__sombra'),
    img(`${nombre}-brillo.png`, 'retrato__brillo'),
  ];
  if (r.escudo && hueco) {
    const lado = hueco.ancho * 1.35;
    capas.push(h('img', {
      class: 'retrato__escudo', src: r.escudo, alt: '', draggable: 'false', decoding: 'async', referrerpolicy: 'no-referrer',
      style: { left: `${hueco.x - lado / 2}%`, top: `${hueco.y - lado / 2}%`, width: `${lado}%` },
      onerror: (e) => e.target.remove(),
    }));
  }
  if (r.barba && PIEZAS.barbas.includes(r.barba)) capas.push(...ajustarBarba(capa(`barba-${r.barba}`, r.colorBarba || r.colorPelo), r.cara));
  const acc = (r.accesorios || []).filter((x) => PIEZAS.accesorios && Object.values(PIEZAS.accesorios).some((l) => Array.isArray(l) && l.includes(x)));
  const tapa = acc.find((x) => PIEZAS.accesorios?.tapaPelo?.includes(x));
  if (r.pelo && PIEZAS.pelos.includes(r.pelo)) {
    const pelo = ajustarPelo(capa(`pelo-${r.pelo}`, r.colorPelo), r.cara);
    if (tapa) pelo.forEach((el) => { el.classList.add('retrato__bajo-gorra'); el.style.setProperty('--tapa', `url(${URL}accesorio-${tapa === 'gorra' ? 'gorra' : tapa}-pelo.png)`); }); // lo que asoma por encima, fuera
    capas.push(...pelo);
  }
  const colAcc = r.coloresAccesorio || [r.colores[0], r.colores[1], '#ffffff'];
  const debajo = new Set([...(PIEZAS.accesorios?.cara || []), ...(PIEZAS.accesorios?.cuello || [])]); // pecas, tiritas… bajo las gafas
  for (const x of [...acc.filter((y) => debajo.has(y)), ...acc.filter((y) => !debajo.has(y))]) {
    const capasX = capaAccesorio(x, colAcc, x === 'gorra' ? (r.escudoGorra ?? r.escudo) : null);
    const encaje = PIEZAS.accesorios?.encaje || {};
    if (encaje.gafas?.includes(x)) ajustar(capasX, PIEZAS.gafas?.[r.cara]); // gafas y lo de la cara: por los ojos
    else if (encaje.orejas?.includes(x)) ajustar(capasX, PIEZAS.orejas?.[r.cara]);
    else if (!encaje.fijo?.includes(x)) ajustarPelo(capasX, r.cara); // lo de la cabeza, con el cráneo; cuello, quieto
    capas.push(...capasX);
  }
  return h('span', { class: ['retrato', clase], 'aria-hidden': 'true' }, ...capas);
}
