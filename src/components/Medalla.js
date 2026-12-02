// Medalla de la vitrina: escudo con icono y nombre. El color del escudo es el de su grado
// (bronce, plata, oro, leyenda, como los cromos); sin conseguir va en gris con candado y, si tiene
// umbral, barra de progreso. Al tocarla se abre la ficha (abrirMedalla).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { ZONA } from '../lib/format.js';
import { abrirHoja } from './Hoja.js';
import { GRADOS, CATEGORIAS } from '../api/logros-catalogo.js';

const SIN_RELLENO = ['clock', 'target', 'goal', 'calendar-check', 'clipboard', 'users', 'repeat', 'book-open', 'layers-cromos', 'package', 'flag', 'boot'];

/** «2 dic» o, larga, «2 de diciembre de 2026», en hora de Madrid. */
export function fechaLogro(iso, larga = false) {
  if (!iso) return '';
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return '';
  const opciones = larga ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' };
  return new Intl.DateTimeFormat('es-ES', { ...opciones, timeZone: ZONA }).format(f).replace('.', '');
}

function Escudo(l, tamano) {
  const conseguida = !!l.conseguido_at;
  const nombreIcono = conseguida || !l.secreta ? (l.icono || 'trophy') : 'circle-help';
  return h('span', { class: ['medalla__escudo', `grado-${l.grado || 'oro'}`], 'aria-hidden': 'true' },
    h('span', { class: 'medalla__interior' },
      icon(nombreIcono, { size: tamano, fill: conseguida && !SIN_RELLENO.includes(nombreIcono) })),
    !conseguida ? h('span', { class: 'medalla__candado' }, icon('lock', { size: 12 })) : null);
}

function Barra(l) {
  const pct = Math.round(((l.progreso || 0) / l.umbral) * 100);
  return h('span', { class: 'medalla__barra', style: { '--p': `${pct}%` } }, h('span', {}));
}

export function Medalla(l, { onClick = null } = {}) {
  const conseguida = !!l.conseguido_at;
  const conProgreso = !conseguida && l.umbral > 1 && !l.secreta;
  const estado = conseguida ? `Conseguida el ${fechaLogro(l.conseguido_at, true)}.`
    : conProgreso ? `Sin conseguir: ${l.progreso || 0} de ${l.umbral}.` : 'Sin conseguir.';
  return h('li', { class: ['medalla', conseguida ? 'is-conseguida' : 'is-bloqueada', l.secreta && 'is-secreta', l.nueva && 'is-nueva'] },
    h('button', { class: 'medalla__boton', type: 'button', onclick: onClick, 'aria-label': `${l.nombre}, ${GRADOS[l.grado] || ''}. ${l.descripcion} ${estado}` },
      l.nueva ? h('span', { class: 'medalla__nueva', 'aria-hidden': 'true' }, '¡Nueva!') : null,
      Escudo(l, 30),
      h('span', { class: 'medalla__nombre', 'aria-hidden': 'true' }, l.nombre),
      conProgreso ? h('span', { class: 'medalla__pie', 'aria-hidden': 'true' }, Barra(l), h('small', {}, `${l.progreso || 0}/${l.umbral}`))
        : conseguida ? h('span', { class: 'medalla__fecha', 'aria-hidden': 'true' }, fechaLogro(l.conseguido_at)) : null));
}

/** Tarjeta «A por ella»: la medalla sin conseguir más cerca de caer. */
export function SiguienteMedalla(l, { onClick } = {}) {
  return h('button', { class: 'logros-siguiente', type: 'button', onclick: onClick },
    Escudo({ ...l, conseguido_at: null }, 24),
    h('span', { class: 'logros-siguiente__texto' },
      h('small', {}, 'A por ella'),
      h('strong', {}, l.nombre),
      h('span', {}, l.descripcion),
      l.umbral > 1 ? h('span', { class: 'logros-siguiente__progreso' }, Barra(l), h('b', {}, `${l.progreso || 0}/${l.umbral}`)) : null),
    icon('chevron-right', { size: 20 }));
}

/** Ficha de una medalla en una hoja inferior. */
export function abrirMedalla(l) {
  const conseguida = !!l.conseguido_at;
  const categoria = CATEGORIAS.find((c) => c.id === l.categoria);
  let estado;
  if (conseguida) {
    estado = h('p', { class: 'ficha-medalla__estado is-conseguida' }, icon('circle-check', { size: 18 }), `Conseguida el ${fechaLogro(l.conseguido_at, true)}`);
  } else if (l.secreta) {
    estado = h('p', { class: 'ficha-medalla__estado' }, icon('sparkle', { size: 18 }), 'Es secreta: sabrás qué es cuando la consigas.');
  } else if (l.umbral > 1) {
    estado = h('div', { class: 'ficha-medalla__progreso' },
      h('p', {}, `Llevas ${l.progreso || 0} de ${l.umbral}`, h('span', {}, `${Math.round(((l.progreso || 0) / l.umbral) * 100)} %`)), Barra(l));
  } else {
    estado = h('p', { class: 'ficha-medalla__estado' }, icon('lock', { size: 18 }), 'Todavía sin conseguir.');
  }
  abrirHoja({
    titulo: categoria?.nombre || 'Medalla',
    clase: 'hoja--medalla',
    contenido: h('div', { class: ['ficha-medalla', conseguida ? 'is-conseguida' : 'is-bloqueada'] },
      h('div', { class: ['medalla', 'medalla--grande', conseguida ? 'is-conseguida' : 'is-bloqueada'] }, Escudo(l, 52)),
      h('span', { class: ['ficha-medalla__grado', `grado-${l.grado}`] }, `Medalla de ${(GRADOS[l.grado] || 'oro').toLowerCase()}`),
      h('h3', { class: 'ficha-medalla__nombre' }, l.nombre),
      h('p', { class: 'ficha-medalla__descripcion' }, l.secreta && !conseguida ? 'Sigue jugando: hay cosas que se descubren solas.' : l.descripcion),
      estado),
  });
}
