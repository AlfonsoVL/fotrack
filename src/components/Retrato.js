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

/** r = { cara, piel, pelo, colorPelo, barba, camiseta, colores: [c1, c2, c3], escudo } (de avatarDe) */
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
  if (r.barba && PIEZAS.barbas.includes(r.barba)) capas.push(...ajustarBarba(capa(`barba-${r.barba}`, r.colorPelo), r.cara));
  if (r.pelo && PIEZAS.pelos.includes(r.pelo)) capas.push(...ajustarPelo(capa(`pelo-${r.pelo}`, r.colorPelo), r.cara));
  return h('span', { class: ['retrato', clase], 'aria-hidden': 'true' }, ...capas);
}
