// Botón de nivel del inicio con su estado de hoy.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { IconoNivel } from './Sello.js';

function textoEstado(e) {
  if (!e) return 'Por jugar';
  if (e.estado === 'ganado') return `Acertado (${e.intentos}/6)`;
  if (e.estado === 'perdido') return 'Fallado';
  return `En juego · ${e.intentos}/6`;
}

// Lo que se gana con cada nivel (3 dic): el color del cromo es la calidad del futbolista, así que el nivel ya no
// dice el marco; dice los sobres de regalo (SOBRES_POR_NIVEL en equipo.js). Además, el sello suma a la media.
const PREMIO = { facil: 'Solo el cromo', normal: 'Cromo + 1 sobre', dificil: 'Cromo + sobre plata+', leyenda: 'Cromo + hasta 2 sobres\u00a0· cuenta doble' };

export function NivelCard(nivel, estadoHoy, onClick, { cerrado = false } = {}) {
  const e = estadoHoy;
  return h('button', {
    type: 'button',
    class: ['nivel-card', `nivel-${nivel}`, e?.estado === 'ganado' && 'is-ganado', e?.estado === 'perdido' && 'is-perdido', cerrado && 'is-cerrado'],
    disabled: cerrado,
    'aria-label': cerrado ? `${NOMBRE_NIVEL[nivel]}: cerrado, hoy ya has elegido otro nivel` : null,
    onclick: () => onClick(nivel),
  },
  h('span', { class: 'nivel-card__icono' }, cerrado || e?.estado === 'ganado' ? icon(cerrado ? 'lock' : 'circle-check', { size: 24 }) : IconoNivel(nivel, { tamano: 34 })),
  h('span', { class: 'nivel-card__nombre' }, NOMBRE_NIVEL[nivel], h('small', { class: 'nivel-card__premio' }, PREMIO[nivel])),
  h('span', { class: 'nivel-card__estado' }, cerrado ? 'Mañana' : textoEstado(e)));
}
