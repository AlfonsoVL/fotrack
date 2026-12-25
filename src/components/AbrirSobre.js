// Apertura del sobre de regalo. Fases (clases en .abrir-sobre):
//   is-cerrado → el sobre tiembla y espera un toque
//   is-rasgado → la tira de arriba sale volando por la línea dentada
//   is-luz     → suspense: sale del sobre una luz del color de la rareza (más larga y con chispas en oro y leyenda)
//   is-saliendo → el sobre cae y el cromo sube boca abajo, gira y queda de frente
//   is-abierto → rayos detrás del cromo y confeti en oro y leyenda; se llama a onAbierto
// «Saltar» va directo al final. Con «reducir movimiento» no hay animación: el cromo sale ya de frente.
// Sobre y reverso: ilustraciones del usuario (2 dic; prompts en tools/prompts_sobre.json, pasadas con
// tools/preparar_sobre.py). El logotipo se pinta encima, en su escudo vacío. Con ILUSTRACIONES a null se
// dibujan en CSS (reserva).
import { Ilustrado } from './IconoPartido.js';
import { h, prefiereMenosMovimiento } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Cromo, RAREZA } from './Cromo.js';

export const ILUSTRACIONES = { sobre: '/cromos/sobre.webp', reverso: '/cromos/reverso.webp' };
// Sobres con otro papel (tools/sobre_navidad.py)
const PAPELES = { navidad: '/cromos/sobre-navidad.webp' };
const imagenSobre = (papel) => PAPELES[papel] || ILUSTRACIONES.sobre;

// Precarga de las imágenes del sobre (y, si se pasa, del marco del cromo): así el sobre ya está dibujado al
// abrir la pantalla. Se resuelve aunque alguna falle; con `espera` (ms) no espera más de eso.
const cargadas = new Map();
export function precargar(urls, espera = 0) {
  const todas = Promise.all(urls.filter(Boolean).map((u) => {
    if (!cargadas.has(u)) {
      cargadas.set(u, new Promise((ok) => {
        const im = new Image();
        im.onload = im.onerror = () => (im.decode ? im.decode().catch(() => {}).then(ok) : ok());
        im.src = u;
      }));
    }
    return cargadas.get(u);
  }));
  return espera ? Promise.race([todas, new Promise((ok) => setTimeout(ok, espera))]) : todas;
}
export const precargarSobre = (rareza = null, espera = 0, papel = null) => precargar([
  imagenSobre(papel), ILUSTRACIONES.reverso, '/logo-futrack.webp',
  rareza && `/cromos/marco-${rareza}.webp`, rareza && `/cromos/silueta-${rareza}.png`, rareza && '/cromos/fondo.webp',
], espera);

// Luz del suspense por rareza: color y duración (ms)
const LUZ = {
  bronce: { color: '#e0954f', ms: 700 },
  plata: { color: '#e6f1ff', ms: 900 },
  oro: { color: '#ffd34d', ms: 1300, chispas: true },
  leyenda: { color: '#c79bff', ms: 1900, chispas: true },
};
const RASGAR_MS = 380;
const SALIR_MS = 950;
// % de la altura del sobre donde se rasga: justo bajo el cierre dentado de arriba
const CORTE = ILUSTRACIONES.sobre ? 7.6 : 13;

// Línea dentada del rasgado: la tira se queda con lo de arriba y el cuerpo con lo de abajo
function dientes(arriba) {
  const n = 14;
  const pts = Array.from({ length: n + 1 }, (_, i) => `${(i / n) * 100}% ${CORTE + (i % 2 ? 1 : -1)}%`);
  return arriba ? `polygon(0 0, 100% 0, ${pts.reverse().join(', ')})` : `polygon(${pts.join(', ')}, 100% 100%, 0 100%)`;
}

function Papel(papel) {
  const logo = h('img', { class: 'abrir-sobre__logo', src: '/logo-futrack.webp', alt: '', draggable: 'false' });
  const imagen = imagenSobre(papel);
  return imagen
    ? h('span', { class: 'abrir-sobre__papel is-ilustrado', style: { 'background-image': `url(${imagen})` } }, logo)
    : h('span', { class: 'abrir-sobre__papel' }, h('span', { class: 'abrir-sobre__balon' }, Ilustrado('goal', 30)), logo);
}

function Reverso(rareza) {
  return h('span', {
    class: ['abrir-sobre__cara', 'abrir-sobre__dorso', ILUSTRACIONES.reverso && 'is-ilustrado'],
    style: { '--silueta': `url(/cromos/silueta-${rareza}.png)`, ...(ILUSTRACIONES.reverso ? { 'background-image': `url(${ILUSTRACIONES.reverso})` } : {}) },
  }, h('img', { class: 'abrir-sobre__logo', src: '/logo-futrack.webp', alt: '', draggable: 'false' }));
}

function Confeti(rareza) {
  const colores = rareza === 'leyenda' ? ['#ffd34d', '#c79bff', '#6fd8ff', '#ffffff'] : ['#ffd34d', '#e6b02e', '#fff3c2', '#ffffff'];
  return h('div', { class: 'confeti', 'aria-hidden': 'true' },
    Array.from({ length: 36 }, (_, i) => h('span', { style: {
      '--x': `${(i * 37) % 100}%`, '--d': `${(i % 8) * 70}ms`, '--r': `${(i * 53) % 360}deg`, '--c': colores[i % colores.length],
    } })));
}

const vibrar = (patron) => { try { navigator.vibrate?.(patron); } catch { /* sin vibración */ } };

/**
 * d = detalle del cromo (como en NuevoCromo). onAbierto se llama una vez, al quedar el cromo de frente. papel: clave de
 * PAPELES. Para cromos que no son de futbolista (Santos Inocentes): `frente` (la carta ya pintada) y `mensaje`.
 */
export function AbrirSobre(d, { onAbierto, papel = null, frente = null, mensaje = null } = {}) {
  const luz = LUZ[d.rareza] || LUZ.bronce;
  const nombre = (RAREZA[d.rareza] || RAREZA.bronce).nombre;
  const tiempos = [];
  let fase = 'is-cerrado';
  let hecho = false;

  const aviso = h('p', { class: 'visually-hidden', 'aria-live': 'polite' });
  const escenario = h('div', { class: 'abrir-sobre__escenario', style: { '--luz': luz.color, '--corte': `${CORTE}%` } },
    h('span', { class: 'abrir-sobre__luz', 'aria-hidden': 'true' }),
    h('span', { class: 'nuevo-cromo__rayos abrir-sobre__rayos', 'aria-hidden': 'true' }),
    luz.chispas ? h('span', { class: 'abrir-sobre__chispas', 'aria-hidden': 'true' },
      Array.from({ length: 16 }, (_, i) => h('span', { style: { '--a': `${i * 22.5}deg`, '--d': `${(i % 4) * 90}ms` } }))) : null,
    // La subida (posición, tamaño y transparencia) va por fuera del giro: la transparencia en el elemento que
    // gira aplana el 3D y se veía el cromo del revés en vez del reverso
    h('div', { class: 'abrir-sobre__salida' }, h('div', { class: 'abrir-sobre__giro' },
      h('span', { class: ['abrir-sobre__cara', 'abrir-sobre__frente'] }, frente || Cromo(d, { tamano: 'grande' })),
      Reverso(d.rareza))));
  const paquete = h('button', { class: 'abrir-sobre__paquete', type: 'button', 'aria-label': 'Abrir el sobre de regalo', onclick: abrir },
    h('span', { class: 'abrir-sobre__tira', style: { 'clip-path': dientes(true) } }, Papel(papel)),
    h('span', { class: 'abrir-sobre__cuerpo', style: { 'clip-path': dientes(false) } }, Papel(papel)));
  escenario.append(paquete);
  const ayuda = h('p', { class: 'abrir-sobre__ayuda' }, icon('hand', { size: 18 }), ' Toca el sobre para abrirlo');
  const saltar = h('button', { class: 'abrir-sobre__saltar', type: 'button', onclick: terminar }, 'Saltar');
  const el = h('div', { class: ['abrir-sobre', fase, `rareza-${d.rareza}`] }, escenario, ayuda, saltar, aviso);

  const poner = (f) => { el.classList.remove(fase); fase = f; el.classList.add(f); };
  const luego = (ms, fn) => tiempos.push(setTimeout(fn, ms));

  function abrir() {
    if (fase !== 'is-cerrado') return;
    paquete.disabled = true;
    ayuda.hidden = true;
    vibrar(25);
    poner('is-rasgado');
    luego(RASGAR_MS, () => {
      poner('is-luz');
      vibrar(luz.chispas ? [40, 60, 40, 60, 90] : 30);
      luego(luz.ms, () => {
        poner('is-saliendo');
        luego(SALIR_MS, terminar);
      });
    });
  }

  function terminar() {
    if (hecho) return;
    hecho = true;
    tiempos.forEach(clearTimeout);
    poner('is-abierto');
    paquete.remove(); ayuda.remove(); saltar.remove();
    if (luz.chispas && !prefiereMenosMovimiento()) escenario.append(Confeti(d.rareza));
    aviso.textContent = mensaje || `Te ha tocado ${d.nombre}, cromo ${nombre}`;
    onAbierto?.();
  }

  el.enfocar = () => paquete.focus();
  if (prefiereMenosMovimiento()) queueMicrotask(terminar);
  return el;
}
