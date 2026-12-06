// Sorteo de la copa en animación (6 dic, a petición del usuario: «como el sorteo de la Champions»). El sorteo ya está
// hecho en el servidor (copa.js, `sortear`); esto lo cuenta: el bombo se agita, sale una bola, se abre y aparece el
// equipo en el papel, y su nombre va a su sitio en la lista de cruces. Al cerrar cada cruce, quién juega en casa.
// Ilustraciones del usuario en public/sorteo/ (tools/preparar_sorteo.py, que mide el papel en src/data/sorteo-piezas.js).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { escudoDe } from './Partido.js';
import { PIEZAS_SORTEO } from '../data/sorteo-piezas.js';

const IMG = (n) => `/sorteo/${n}.webp?v=1`;
const VELOCIDADES = [1, 2, 4];

/** Precarga las cuatro ilustraciones (para que la primera bola no salga a medias). */
export function precargarSorteo() {
  return Promise.all(['bombo-lleno', 'bombo-vacio', 'bola', 'bola-abierta'].map((n) => new Promise((ok) => {
    const im = new Image(); im.onload = ok; im.onerror = ok; im.src = IMG(n);
  })));
}

/**
 * Abre el sorteo a pantalla completa. `cruces` = [{ local, visitante }] de la primera ronda (con nombre, escudo,
 * invitado, soyYo), `nombre` = «Copa de X», `ronda` = «Octavos de final». `onFin` al cerrar.
 */
export async function abrirSorteo({ nombre, ronda, cruces, onFin = null }) {
  const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let velocidad = 1;
  let saltar = false;
  let animaciones = [];
  const t = (ms) => ms / velocidad;

  const filas = cruces.map((c, i) => {
    const hueco = (lado) => h('span', { class: ['sorteo__hueco', `sorteo__hueco--${lado}`] });
    return { c, el: h('li', { class: ['sorteo__cruce', (c.local?.soyYo || c.visitante?.soyYo) && 'is-mio'] },
      h('span', { class: 'sorteo__num' }, String(i + 1)), hueco('local'), h('span', { class: 'sorteo__vs' }, 'vs'), hueco('visitante'),
      h('span', { class: 'sorteo__casa' })) };
  });
  const bombo = h('img', { class: 'sorteo__bombo', src: IMG('bombo-lleno'), alt: '', draggable: 'false' });
  const papel = h('div', { class: 'sorteo__papel', style: { left: `${PIEZAS_SORTEO.papel.x}%`, top: `${PIEZAS_SORTEO.papel.y}%`,
    width: `${PIEZAS_SORTEO.papel.ancho}%`, height: `${PIEZAS_SORTEO.papel.alto}%` } });
  const cerrada = h('img', { class: 'sorteo__bola-cerrada', src: IMG('bola'), alt: '', draggable: 'false' });
  const abierta = h('div', { class: 'sorteo__bola-abierta' }, h('img', { src: IMG('bola-abierta'), alt: '', draggable: 'false' }), papel);
  const bola = h('div', { class: 'sorteo__bola', 'aria-hidden': 'true' }, cerrada, abierta);
  const anuncio = h('p', { class: 'sorteo__anuncio', 'aria-live': 'polite' });
  const btnVel = h('button', { class: 'sorteo__btn', type: 'button', 'aria-label': 'Velocidad', onclick: () => {
    velocidad = VELOCIDADES[(VELOCIDADES.indexOf(velocidad) + 1) % VELOCIDADES.length];
    btnVel.textContent = `×${velocidad}`;
    for (const a of animaciones) { try { a.playbackRate = velocidad; } catch { /* terminada */ } }
  } }, '×1');
  const btnSaltar = h('button', { class: 'sorteo__btn', type: 'button', onclick: () => { saltar = true; for (const a of animaciones) a.finish?.(); } },
    icon('skip-forward', { size: 16 }), 'Saltar');
  const btnFin = h('button', { class: 'btn btn--primario sorteo__fin', type: 'button', onclick: () => cerrar() }, icon('trophy', { size: 18 }), 'Ver el cuadro');
  const capa = h('div', { class: 'sorteo', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Sorteo de la ${nombre}` },
    h('header', { class: 'sorteo__cabecera' },
      h('div', {}, h('small', {}, nombre), h('h2', {}, `Sorteo · ${ronda}`)),
      h('div', { class: 'sorteo__controles' }, btnVel, btnSaltar)),
    h('div', { class: 'sorteo__escena' }, h('div', { class: 'sorteo__foco', 'aria-hidden': 'true' }), bombo, bola),
    anuncio,
    h('ol', { class: 'sorteo__cruces' }, filas.map((f) => f.el)),
    btnFin);
  document.body.append(capa);
  document.body.classList.add('sin-scroll');
  function cerrar() {
    saltar = true;
    capa.classList.add('is-saliendo');
    setTimeout(() => { capa.remove(); document.body.classList.remove('sin-scroll'); onFin?.(); }, 250);
  }

  // Animación que respeta la velocidad y «Saltar»
  const animar = (el, frames, ms, extra = {}) => {
    if (saltar) return Promise.resolve();
    const a = el.animate(frames, { duration: ms, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.2,1)', ...extra });
    a.playbackRate = velocidad;
    animaciones.push(a);
    return a.finished.catch(() => {}).finally(() => { animaciones = animaciones.filter((x) => x !== a); });
  };
  const espera = (ms) => (saltar ? Promise.resolve() : new Promise((ok) => setTimeout(ok, t(ms))));

  const ponerEquipo = (fila, lado, e) => {
    const hueco = fila.el.querySelector(`.sorteo__hueco--${lado}`);
    hueco.replaceChildren(escudoDe(e, 'sm'), h('span', {}, e.soyYo ? `${e.nombre} (tú)` : e.nombre));
    hueco.classList.add('is-lleno');
    if (!saltar) hueco.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1 }, { transform: 'scale(1)' }], { duration: t(380), easing: 'ease-out' });
  };
  const ponerCasa = (fila) => {
    const casa = fila.el.querySelector('.sorteo__casa');
    casa.replaceChildren(icon('home', { size: 14 }));
    casa.title = `En casa: ${fila.c.local.nombre}`;
    fila.el.classList.add('is-hecho');
  };
  const final = () => {
    for (const f of filas) { if (!f.el.querySelector('.is-lleno')) { ponerEquipo(f, 'local', f.c.local); ponerEquipo(f, 'visitante', f.c.visitante); } ponerCasa(f); }
    bombo.src = IMG('bombo-vacio');
    for (const x of [bola, cerrada, abierta]) x.getAnimations().forEach((a) => a.cancel());
    bola.style.opacity = '0';
    anuncio.textContent = 'Juega en casa el que iba más abajo en la clasificación el día del sorteo (los invitados, siempre).';
    capa.classList.add('is-final');
    btnVel.disabled = true; btnSaltar.disabled = true;
    btnFin.focus({ preventScroll: true });
  };

  if (reducido) { final(); return; }
  await precargarSorteo();
  anuncio.textContent = '¡Empieza el sorteo!';
  await espera(900);

  for (const [k, fila] of filas.entries()) {
    fila.el.classList.add('is-actual');
    fila.el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    for (const lado of ['local', 'visitante']) {
      if (saltar) break;
      const e = fila.c[lado];
      anuncio.textContent = lado === 'local' ? `Cruce ${k + 1}…` : `…contra`;
      // El bombo se agita y sale una bola por arriba
      await animar(bombo, [{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(2deg)' }, { transform: 'rotate(0)' }], 520, { easing: 'ease-in-out' });
      for (const x of [bola, cerrada, abierta]) x.getAnimations().forEach((a) => a.cancel());
      cerrada.style.opacity = '1'; abierta.style.opacity = '0';
      papel.replaceChildren(escudoDe(e, 'sm'), h('strong', {}, e.nombre));
      await animar(bola, [
        { transform: 'translate(-50%, 115%) scale(.28)', opacity: 0 },
        { transform: 'translate(-50%, 40%) scale(.35)', opacity: 1, offset: 0.35 },
        { transform: 'translate(-50%, 28%) scale(1)', opacity: 1 },
      ], 700);
      // Se abre: aparece el papel con el equipo
      await Promise.all([
        animar(cerrada, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.15)' }], 260),
        animar(abierta, [{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'scale(1)' }], 320),
      ]);
      anuncio.textContent = e.soyYo ? `¡${e.nombre}! (tú)` : e.invitado ? `${e.nombre} (invitado)` : e.nombre;
      await espera(e.soyYo ? 1100 : 750);
      // A su sitio en la lista
      await animar(bola, [{ transform: 'translate(-50%, 28%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, 60%) scale(.3)', opacity: 0 }], 360, { easing: 'ease-in' });
      ponerEquipo(fila, lado, e);
      abierta.style.opacity = '0';
    }
    if (saltar) break;
    ponerCasa(fila);
    anuncio.textContent = `${fila.c.local.nombre} – ${fila.c.visitante.nombre} · en casa ${fila.c.local.nombre}`;
    await espera(700);
    fila.el.classList.remove('is-actual');
  }
  final();
}
