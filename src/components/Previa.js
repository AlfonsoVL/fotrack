// Previa del partido (5 dic): de las 19:00 (cierre de alineaciones) a las 20:00 (pitido inicial) y, después, como
// cabecera del directo y de la repetición. Datos de `previaDe` en servicio.js (frases en logica/previa.js).
import { h } from '../lib/dom.js';
import { escudoDe } from './Partido.js';
import { RetratoMister } from './AvatarEntrenador.js';
import { Ilustrado } from './IconoPartido.js';
import { CondicionesPartido } from './CondicionesPartido.js';

const RESULTADO = { G: 'Victoria', E: 'Empate', P: 'Derrota' };
const mister = (n) => String(n || '').replace(/^m[ií]ster\s+/i, '');

/** Últimos resultados en bolitas (G verde, E gris, P roja), del más antiguo al último. */
export function Forma(racha = []) {
  if (!racha.length) return h('span', { class: 'previa__forma texto-suave' }, 'Sin partidos');
  return h('span', { class: 'previa__forma', 'aria-label': `Últimos resultados: ${racha.map((x) => RESULTADO[x]).join(', ')}` },
    racha.map((x) => h('i', { class: `previa__bola is-${x}`, 'aria-hidden': 'true' }, x)));
}

function Lado(t, lado, amistoso) {
  return h('div', { class: ['previa__lado', `previa__lado--${lado}`] },
    escudoDe(t, 'lg'),
    h('strong', { class: 'previa__club' }, t.nombre),
    h('span', { class: 'previa__puesto' }, amistoso ? (t.invitado ? 'Equipo IA' : 'Amistoso') : t.invitado ? 'Invitado' : t.puesto && t.pj ? `${t.puesto}.º · ${t.pts} ${t.pts === 1 ? 'punto' : 'puntos'}` : 'Se estrena'),
    amistoso ? null : t.invitado ? h('span', { class: 'previa__forma texto-suave' }, 'De fuera de la liga') : Forma(t.racha));
}
function Mister(t) {
  if (!t.mister && !t.misterAvatar) return h('div', {});
  const nombre = mister(t.mister);
  return h('div', { class: 'previa__mister' },
    t.misterAvatar ? RetratoMister(t.misterAvatar.avatar || t.misterAvatar, { escudo: t.escudo, nombre, tamano: 'md', etiqueta: `Míster ${nombre}` }) : null,
    nombre ? h('p', {}, h('small', {}, 'Míster'), h('strong', {}, nombre)) : null);
}

/** Cara a cara: escudos, puesto, forma y místers. En medio, `VS` y, si la hay, `cuenta` (la cuenta atrás). */
export function CaraACara(pv, cuenta = null) {
  return h('section', { class: 'previa__cara' },
    Lado(pv.local, 'local', pv.amistoso),
    h('div', { class: 'previa__centro' }, h('span', { class: 'previa__vs' }, 'VS'), cuenta),
    Lado(pv.visitante, 'visitante', pv.amistoso),
    h('div', { class: 'previa__misters' }, Mister(pv.local), Mister(pv.visitante)));
}

/** Estadio, tiempo, público, árbitro y moral de los dos vestuarios. */
export function DatosPartido(pv) {
  const moral = (t) => h('div', { class: 'previa__moral-fila' }, h('span', {}, t.nombre),
    h('span', { class: 'previa__moral-barra', 'aria-hidden': 'true' }, h('i', { class: t.moral >= 60 ? 'is-alta' : t.moral <= 40 ? 'is-baja' : 'is-media', style: { width: `${t.moral}%` } })), h('b', {}, String(t.moral)));
  return h('section', { class: 'previa__datos' },
    CondicionesPartido(pv.condiciones, { local: pv.local.nombre, estadio: pv.estadio, espectadores: pv.espectadores, arbitro: pv.arbitro }),
    // En un amistoso los dos salen con la moral en 50: no dice nada
    pv.amistoso ? null : h('div', { class: 'previa__moral' }, h('small', {}, 'Moral del vestuario'), moral(pv.local), moral(pv.visitante)));
}

/** La crónica previa, en un recorte de periódico. */
export function CronicaPrevia(pv) {
  return h('article', { class: 'recorte recorte--previa' },
    h('p', { class: 'recorte__antetitulo' }, 'La previa'),
    h('h2', { class: 'recorte__titular' }, pv.intro.titular),
    h('div', { class: 'recorte__texto' }, h('p', {}, pv.intro.texto)));
}

// Dibujo de cada clave (`icono` de clavesPartido, logica/previa.js); sin él, el de `Ilustrado`
const DIBUJO_CLAVE = { star: 'diana', ban: 'tarjeta-roja', repeat: 'calendario', users: 'grada', square: 'tarjetas', hand: 'silbato' };
/** Claves del partido: el mejor de cada equipo, bajas y la ida. */
export function ClavesPartido(pv) {
  if (!pv.claves?.length) return null;
  return h('section', { class: 'partido-seccion previa__claves' }, h('h3', {}, 'Claves del partido'),
    h('ul', {}, pv.claves.map((k) => h('li', {}, Ilustrado(k.icono, 34, { dibujo: DIBUJO_CLAVE[k.icono] }), h('span', {}, k.texto)))));
}

/** Cuenta atrás «mm:ss» (o «h:mm:ss») hasta `ms`. */
export function textoCuenta(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const hh = Math.floor(s / 3600); const mm = Math.floor((s % 3600) / 60); const ss = s % 60;
  const dos = (n) => String(n).padStart(2, '0');
  return hh ? `${hh}:${dos(mm)}:${dos(ss)}` : `${dos(mm)}:${dos(ss)}`;
}

