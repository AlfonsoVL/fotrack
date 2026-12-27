// Inocentada del 28 de diciembre (idea del usuario): al primer fallo del reto aparece el comentarista Maldini con un
// guantelete, chasquea los dedos y la mitad de los cromos se deshace… hasta que vuelven con el «¡Inocente!». Es solo una
// animación: no toca ningún cromo, ni en el servidor ni en el navegador.
import { h, prefiereMenosMovimiento, render } from '../lib/dom.js';
import { chasquear, prepararChasquido } from '../lib/sonidos.js';
import { precargar } from './AbrirSobre.js';
import { Cromo } from './Cromo.js';

// Las dos poses, con el mismo encuadre: antes y después de chasquear
export const MALDINI = '/inocentes/maldini.webp';
const MALDINI_CHAS = '/inocentes/maldini-chas.webp';
const EN_PANTALLA = 12; // cromos que se ven; el contador cuenta todos

const espera = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

// Guantelete propio, por si no carga la ilustración
const GUANTE = `<svg viewBox="0 0 200 260" aria-hidden="true"><defs><linearGradient id="gt-oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".45" stop-color="#e0a52c"/><stop offset="1" stop-color="#8a5510"/></linearGradient></defs>
<g fill="url(#gt-oro)" stroke="#4a2c06" stroke-width="5" stroke-linejoin="round">
<path d="M52 178h98l14 74H38z"/><path d="M44 164h114v26H44z"/>
<path d="M48 96q0-14 14-14h78q16 0 16 16v44q0 26-26 26H74q-26 0-26-26z"/>
<rect x="48" y="30" width="26" height="72" rx="13"/><rect x="75" y="16" width="26" height="86" rx="13"/><rect x="102" y="20" width="26" height="82" rx="13"/><rect x="129" y="40" width="26" height="62" rx="13"/>
<path d="M50 150q-30-16-36-52-2-14 8-17 11-3 16 10 4 14 14 20z"/></g>
<g stroke="#4a2c06" stroke-width="3"><circle cx="66" cy="112" r="8" fill="#8e44ec"/><circle cx="90" cy="110" r="8" fill="#2f7bff"/><circle cx="114" cy="110" r="8" fill="#ff3b3b"/><circle cx="138" cy="112" r="8" fill="#ff9d2e"/><circle cx="32" cy="112" r="7" fill="#36d158"/><ellipse cx="102" cy="142" rx="17" ry="13" fill="#ffe14a"/></g></svg>`;

export const precargarChasquido = () => { prepararChasquido(); return precargar([MALDINI, MALDINI_CHAS], 3000); };

/** cromos = `api.coleccion()`. Se resuelve cuando el jugador pulsa el botón del final. */
export async function Chasquido(cromos) {
  const total = cromos.length;
  const quedan = Math.ceil(total / 2);
  const vista = [...cromos].sort(() => Math.random() - 0.5).slice(0, EN_PANTALLA);
  const quieto = prefiereMenosMovimiento();

  const cartas = vista.map((c, i) => h('span', { class: ['chasquido__cromo', i % 2 === 1 && 'se-va'], style: { '--i': i } },
    Cromo(c, { tamano: 'mini' }),
    // El polvo en el que se deshace
    i % 2 === 1 && !quieto ? Array.from({ length: 14 }, (_, k) => h('i', { style: {
      left: `${(k * 37 + i * 11) % 96}%`, top: `${(k * 23 + i * 7) % 92}%`,
      '--dx': `${40 + ((k * 29) % 90)}px`, '--dy': `${-20 - ((k * 41) % 90)}px`, '--r': `${(k % 7) * 0.07}s` } })) : null));
  const cifra = h('strong', {}, String(total));
  const cuenta = h('p', { class: 'chasquido__cuenta' }, cifra, ' cromos en tu álbum');
  const figura = h('div', { class: 'chasquido__figura' },
    h('img', { src: MALDINI, alt: 'El comentarista Maldini con un guantelete de gemas', draggable: 'false', onerror: () => { figura.innerHTML = GUANTE; } }),
    // Si falla la segunda pose, se queda la primera
    h('img', { class: 'chasquido__chas', src: MALDINI_CHAS, alt: '', draggable: 'false', onerror: (e) => { e.target.remove(); figura.classList.add('sin-chas'); } }),
    h('span', { class: 'chasquido__chispa', 'aria-hidden': 'true' }));
  const frase = h('p', { class: 'chasquido__frase', role: 'status' }, 'Has fallado. El álbum está desequilibrado…');
  const pie = h('div', { class: 'chasquido__pie' });
  const capa = h('div', { class: 'chasquido', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Inocentada', tabindex: '-1' },
    h('div', { class: 'chasquido__destello', 'aria-hidden': 'true' }),
    figura, frase, h('div', { class: 'chasquido__cromos', 'aria-hidden': 'true' }, cartas), cuenta, pie);

  const contar = async (desde, hasta, ms) => {
    const pasos = quieto ? 1 : 20;
    for (let k = 1; k <= pasos; k += 1) { await espera(ms / pasos); cifra.textContent = String(Math.round(desde + ((hasta - desde) * k) / pasos)); }
  };

  document.body.append(capa);
  capa.focus({ preventScroll: true });
  const irse = () => capa.remove();
  window.addEventListener('hashchange', irse, { once: true }); // «atrás» del móvil
  try {
    await espera(2300);
    capa.classList.add('is-chasquido');
    chasquear();
    try { navigator.vibrate?.([40, 60, 300]); } catch { /* sin vibración */ }
    frase.textContent = '¡CHAS!';
    await espera(700);
    capa.classList.add('is-polvo');
    frase.textContent = 'Adiós a la mitad de tus cromos';
    await contar(total, quedan, 2200);
    await espera(1300);
    capa.classList.remove('is-polvo');
    capa.classList.add('is-vuelta');
    render(frase, h('strong', {}, '¡Inocente!'), ' No has perdido ninguno');
    await contar(quedan, total, 900);
    await new Promise((ok) => {
      const boton = h('button', { class: 'btn btn--primario anim-fade', type: 'button', onclick: ok }, 'Seguir con el reto');
      render(pie, boton);
      boton.focus({ preventScroll: true });
      window.addEventListener('hashchange', ok, { once: true });
    });
  } finally { window.removeEventListener('hashchange', irse); irse(); }
}
