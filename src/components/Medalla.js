// Medalla de la vitrina: escudo con icono y nombre. El color del escudo es el de su grado
// (bronce, plata, oro, leyenda, como los cromos); sin conseguir va en gris con candado y, si tiene
// umbral, barra de progreso. Al tocarla se abre la ficha (abrirMedalla).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { ZONA } from '../lib/format.js';
import { abrirHoja } from './Hoja.js';
import { GRADOS, CATEGORIAS } from '../api/logros-catalogo.js';
import { MARCOS_MEDALLA } from '../data/medallas-piezas.js';

const SIN_RELLENO = ['clock', 'target', 'goal', 'calendar-check', 'clipboard', 'users', 'repeat', 'book-open', 'layers-cromos', 'package', 'flag', 'boot'];

/** «2 dic» o, larga, «2 de diciembre de 2026», en hora de Madrid. */
export function fechaLogro(iso, larga = false) {
  if (!iso) return '';
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return '';
  const opciones = larga ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' };
  return new Intl.DateTimeFormat('es-ES', { ...opciones, timeZone: ZONA }).format(f).replace('.', '');
}

// Símbolo ilustrado de cada icono del catálogo (public/logros/, tools/preparar_logros.py). Si falta, el de Lucide.
const SIMBOLO = {
  goal: 'porteria', clock: 'cronometro', target: 'diana', 'book-open': 'hemeroteca', shirt: 'camiseta',
  'calendar-check': 'calendario', crown: 'corona', star: 'naipes', boot: 'bota', trophy: 'copa', flame: 'llama',
  zap: 'rayo', 'layers-cromos': 'cromos', package: 'sobre', repeat: 'cambio', handshake: 'manos', sparkle: 'destello',
  medal: 'medalla', shield: 'escudo', clipboard: 'pizarra', users: 'jugadores', flag: 'banderin', moon: 'luna',
};
// Algunas medallas comparten icono de Lucide pero piden otro dibujo
const SIMBOLO_DE = { fiestas: 'destello', pagina_1: 'cromos', paginas_5: 'cromos',
  carrera_ascenso: 'rayo', carrera_mejor: 'medalla', carrera_momentos_10: 'cronometro', carrera_partidos_50: 'jugadores',
  // Dibujos propios de los logros del 30 dic (ilustraciones del usuario, tools/prompts_logros_2.txt)
  hat_trick_equipo: 'tres-balones', bocina: 'bocina', invicto_5: 'muro', asistidos_25: 'pases', copa_1: 'copa-corona', duelo_1: 'birrete', quiniela_exacta: 'pulpo', charlas_10: 'megafono',
  amistoso_1: 'cono', leyenda_primera: 'televisor', sin_salir_20: 'movil', reciclaje_5: 'contenedor', cromos_250: 'libros', uno_menos: 'tarjeta', consuelo_5: 'tirita' };

function simboloDe(l, conseguida) {
  if (!conseguida && l.secreta) return 'interrogacion';
  return SIMBOLO_DE[l.id] || SIMBOLO[l.icono || 'trophy'] || null;
}

// Medallas dibujadas enteras (8 dic, tablero del usuario): el modo carrera. public/logros/carrera/<id>.webp
const COMPLETAS = new Set(['carrera_debut', 'carrera_gol', 'carrera_momentos_10', 'carrera_asistencias_10', 'carrera_partidos_50', 'carrera_especial', 'carrera_internacional',
  'carrera_ascenso', 'carrera_goles_25', 'carrera_pichichi', 'carrera_mejor', 'carrera_campeon', 'carrera_primera']);

function Escudo(l, tamano) {
  const conseguida = !!l.conseguido_at;
  if (COMPLETAS.has(l.id)) {
    return h('span', { class: ['medalla__escudo', 'is-ilustrada', 'is-completa', `grado-${l.grado || 'oro'}`], 'aria-hidden': 'true', style: { '--aspecto': 1 } },
      h('img', { class: 'medalla__marco', src: `/logros/carrera/${l.id}.webp`, alt: '', loading: 'lazy', decoding: 'async' }),
      !conseguida ? h('span', { class: 'medalla__candado' }, icon('lock', { size: 12 })) : null);
  }
  const grado = MARCOS_MEDALLA[l.grado] ? l.grado : 'oro';
  const simbolo = simboloDe(l, conseguida);
  const candado = !conseguida ? h('span', { class: 'medalla__candado' }, icon('lock', { size: 12 })) : null;
  if (simbolo) {
    // Marco ilustrado del grado y, en su medallón, el símbolo en gris teñido del color del grado (Medalla en CSS)
    const m = MARCOS_MEDALLA[grado];
    const url = `/logros/${simbolo}.webp`;
    return h('span', { class: ['medalla__escudo', 'is-ilustrada', `grado-${grado}`], 'aria-hidden': 'true',
      style: { '--mx': `${m.x}%`, '--my': `${m.y}%`, '--mr': `${m.r}%`, '--aspecto': m.aspecto, '--simbolo': `url(${url})` } },
      h('img', { class: 'medalla__marco', src: `/logros/marco-${grado}.webp`, alt: '', loading: 'lazy', decoding: 'async' }),
      h('span', { class: 'medalla__simbolo' },
        h('span', { class: 'medalla__tinte' }),
        h('img', { class: 'medalla__relieve', src: url, alt: '', loading: 'lazy', decoding: 'async' })),
      candado);
  }
  const nombreIcono = conseguida || !l.secreta ? (l.icono || 'trophy') : 'circle-help';
  return h('span', { class: ['medalla__escudo', `grado-${l.grado || 'oro'}`], 'aria-hidden': 'true' },
    h('span', { class: 'medalla__interior' },
      icon(nombreIcono, { size: tamano, fill: conseguida && !SIN_RELLENO.includes(nombreIcono) })),
    candado);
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
