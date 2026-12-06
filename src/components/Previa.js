// Previa del partido (5 dic): de las 19:00 (cierre de alineaciones) a las 20:00 (pitido inicial) y, después, como
// cabecera del directo y de la repetición. Datos de `previaDe` en servicio.js (frases en logica/previa.js).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { escudoDe } from './Partido.js';
import { RetratoMister } from './AvatarEntrenador.js';
import { climaPorId, estiloArbitro } from '../logica/condiciones.js';

const miles = (n) => String(n || 0).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const RESULTADO = { G: 'Victoria', E: 'Empate', P: 'Derrota' };
const mister = (n) => String(n || '').replace(/^m[ií]ster\s+/i, '');

/** Últimos resultados en bolitas (G verde, E gris, P roja), del más antiguo al último. */
export function Forma(racha = []) {
  if (!racha.length) return h('span', { class: 'previa__forma texto-suave' }, 'Sin partidos');
  return h('span', { class: 'previa__forma', 'aria-label': `Últimos resultados: ${racha.map((x) => RESULTADO[x]).join(', ')}` },
    racha.map((x) => h('i', { class: `previa__bola is-${x}`, 'aria-hidden': 'true' }, x)));
}

function Lado(t, lado) {
  return h('div', { class: ['previa__lado', `previa__lado--${lado}`] },
    escudoDe(t, 'lg'),
    h('strong', { class: 'previa__club' }, t.nombre),
    t.puesto && t.pj ? h('span', { class: 'previa__puesto' }, `${t.puesto}.º · ${t.pts} ${t.pts === 1 ? 'punto' : 'puntos'}`) : h('span', { class: 'previa__puesto' }, 'Se estrena'),
    Forma(t.racha),
    t.misterAvatar ? RetratoMister(t.misterAvatar.avatar || t.misterAvatar, { escudo: t.escudo, nombre: mister(t.mister), tamano: 'md', etiqueta: `Míster ${mister(t.mister)}` }) : null,
    t.mister ? h('small', { class: 'previa__mister' }, `Míster ${mister(t.mister)}`) : null);
}

/** Cara a cara: escudos, puesto, forma y místers. En medio, `centro` (cuenta atrás o «vs»). */
export function CaraACara(pv, centro = null) {
  return h('section', { class: 'previa__cara' },
    Lado(pv.local, 'local'),
    h('div', { class: 'previa__centro' }, centro || h('span', { class: 'previa__vs' }, 'VS')),
    Lado(pv.visitante, 'visitante'));
}

/** Estadio, tiempo, público y moral de los dos vestuarios. */
export function DatosPartido(pv) {
  const c = climaPorId(pv.condiciones?.clima);
  const e = pv.espectadores || {};
  const fila = (ic, titulo, valor, nota) => h('li', {}, icon(ic, { size: 18 }), h('div', {}, h('small', {}, titulo), h('strong', {}, valor), nota ? h('span', {}, nota) : null));
  const moral = (t) => h('div', { class: 'previa__moral-fila' }, h('span', {}, t.nombre),
    h('span', { class: 'previa__moral-barra', 'aria-hidden': 'true' }, h('i', { class: t.moral >= 60 ? 'is-alta' : t.moral <= 40 ? 'is-baja' : 'is-media', style: { width: `${t.moral}%` } })), h('b', {}, String(t.moral)));
  return h('section', { class: 'previa__datos' },
    h('ul', {},
      fila('landmark', 'Estadio', pv.estadio),
      fila(c.icono, 'Tiempo', c.nombre, c.texto),
      fila('users', 'Espectadores', e.lleno ? `${miles(e.total)} · ¡Lleno!` : miles(e.total), `${e.ocupacion} % del aforo (${miles(e.aforo)}): ${e.ocupacion >= 80 ? 'la grada empuja al local' : e.ocupacion <= 25 ? 'poco ambiente' : 'buen ambiente'}`),
      pv.arbitro ? fila(estiloArbitro(pv.arbitro.estilo).icono, 'Árbitro', `${pv.arbitro.nombre} · ${estiloArbitro(pv.arbitro.estilo).nombre.toLowerCase()}`, estiloArbitro(pv.arbitro.estilo).texto) : null),
    h('div', { class: 'previa__moral' }, h('small', {}, 'Moral del vestuario'), moral(pv.local), moral(pv.visitante)));
}

/** La crónica previa, como en el periódico. */
export function CronicaPrevia(pv, { fecha = null } = {}) {
  return h('article', { class: 'previa__cronica' },
    h('p', { class: 'previa__cabecera-diario' }, h('span', {}, 'La previa'), fecha ? h('span', {}, fecha) : null),
    h('h2', {}, pv.intro.titular),
    h('p', { class: 'previa__texto' }, pv.intro.texto));
}

/** Claves del partido: el mejor de cada equipo, bajas y la ida. */
export function ClavesPartido(pv) {
  if (!pv.claves?.length) return null;
  return h('section', { class: 'partido-seccion previa__claves' }, h('h3', {}, icon('flag', { size: 18 }), 'Claves del partido'),
    h('ul', {}, pv.claves.map((k) => h('li', {}, icon(k.icono, { size: 16 }), h('span', {}, k.texto)))));
}

/** Cuenta atrás «mm:ss» (o «h:mm:ss») hasta `ms`. */
export function textoCuenta(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const hh = Math.floor(s / 3600); const mm = Math.floor((s % 3600) / 60); const ss = s % 60;
  const dos = (n) => String(n).padStart(2, '0');
  return hh ? `${hh}:${dos(mm)}:${dos(ss)}` : `${dos(mm)}:${dos(ss)}`;
}

const PITIDOS = ['¡Comienza el partido!', '¡Arranca el partido!', '¡Rueda el balón!', '¡Pitido inicial!', '¡Echa a rodar el balón!', '¡Empieza el espectáculo!'];
/** Capa del pitido inicial: aparece, se queda un momento y se va sola. */
export function pitidoInicial(contenedor, semilla = '') {
  let x = 0; for (const ch of String(semilla)) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
  const capa = h('div', { class: 'directo__pitido', role: 'status' },
    icon('megaphone', { size: 48 }), h('strong', {}, PITIDOS[x % PITIDOS.length]), h('span', {}, 'Árbitro, cuando quiera'));
  contenedor.append(capa);
  try { navigator.vibrate?.([80, 60, 80, 60, 260]); } catch { /* sin vibración */ }
  setTimeout(() => capa.remove(), 3000);
}
