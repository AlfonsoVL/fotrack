// Botón de nivel del inicio con su estado de hoy.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { NOMBRE_NIVEL, ICONO_NIVEL } from '../lib/format.js';

function textoEstado(e) {
  if (!e) return 'Por jugar';
  if (e.estado === 'ganado') return `Acertado (${e.intentos}/6)`;
  if (e.estado === 'perdido') return 'Fallado';
  return `En juego · ${e.intentos}/6`;
}

// Lo que se gana con cada nivel: cuanto más difícil, mejor cromo (Leyenda = leyendas retiradas, los mejores).
const PREMIO = { facil: 'Cromo bronce', normal: 'Cromo plata', dificil: 'Cromo oro', leyenda: 'Cromo leyenda' };

export function NivelCard(nivel, estadoHoy, onClick) {
  const e = estadoHoy;
  return h('button', {
    type: 'button',
    class: ['nivel-card', `nivel-${nivel}`, e?.estado === 'ganado' && 'is-ganado', e?.estado === 'perdido' && 'is-perdido'],
    onclick: () => onClick(nivel),
  },
  h('span', { class: 'nivel-card__icono' }, icon(e?.estado === 'ganado' ? 'circle-check' : ICONO_NIVEL[nivel], { size: 24, fill: !e && nivel !== 'normal' })),
  h('span', { class: 'nivel-card__nombre' }, NOMBRE_NIVEL[nivel], h('small', { class: 'nivel-card__premio' }, PREMIO[nivel])),
  h('span', { class: 'nivel-card__estado' }, textoEstado(e)));
}
