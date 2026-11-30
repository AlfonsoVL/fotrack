// Trayectoria del jugador. El servidor ya manda solo lo visible; aquí cambia la composición:
// - Fácil: filas con escudo, club y años, separadas por una línea fina.
// - Normal: escudos unidos por la línea y los años en una píldora.
// - Difícil: columna centrada de escudos, con «Cedido» al lado de las cesiones.
// - Leyenda: el último escudo destapado en grande y la cuenta «Trayectoria (n/?)».
import { h } from '../lib/dom.js';
import { Escudo } from './Escudo.js';
import { anios } from '../lib/format.js';

function etiqueta(t, i) {
  return t.club ? `Escudo del ${t.club}` : `Club ${i + 1} de su trayectoria`;
}

function Fila(t, i, nivel) {
  return h('li', { class: 'tramo', style: { '--i': i } },
    h('span', { class: 'tramo__nodo' }, Escudo(t.escudo, { tamano: nivel === 'dificil' ? 'lg' : 'md', etiqueta: etiqueta(t, i) })),
    nivel === 'facil' ? h('div', { class: 'tramo__info' },
      h('span', { class: 'tramo__club' }, t.club),
      h('span', { class: 'tramo__anios' }, anios(t))) : null,
    nivel === 'normal' ? h('span', { class: 'tramo__pill' }, anios(t)) : null,
    t.cedido && nivel !== 'facil' ? h('span', { class: 'chip chip--cedido' }, 'Cedido') : null,
    t.cedido && nivel === 'facil' ? h('span', { class: 'chip chip--cedido chip--mini' }, 'Cedido') : null);
}

function Leyenda(estado) {
  const { trayectoria, clubesOcultos } = estado;
  const enJuego = clubesOcultos === null;
  const ultimo = trayectoria[trayectoria.length - 1];
  const anteriores = trayectoria.slice(0, -1);
  return h('section', { class: 'trayectoria-panel trayectoria-panel--leyenda' },
    anteriores.length ? h('ol', { class: 'leyenda__anteriores', 'aria-label': 'Clubes ya destapados' },
      anteriores.map((t, i) => h('li', {}, Escudo(t.escudo, { tamano: 'sm', etiqueta: etiqueta(t, i) })))) : null,
    h('div', { class: 'leyenda__actual' }, Escudo(ultimo.escudo, { tamano: 'xl', etiqueta: `Club ${trayectoria.length} de su trayectoria` })),
    h('p', { class: 'leyenda__cuenta' }, `Trayectoria (${trayectoria.length}/${enJuego ? '?' : trayectoria.length})`),
    enJuego ? h('p', { class: 'leyenda__ayuda' }, 'Se revela con cada fallo') : null);
}

export function Trayectoria(estado) {
  const nivel = estado.reto.nivel;
  if (nivel === 'leyenda') return Leyenda(estado);
  return h('section', { class: ['trayectoria-panel', `trayectoria-panel--${nivel}`] },
    h('ol', { class: ['trayectoria', `trayectoria--${nivel}`], 'aria-label': 'Trayectoria del jugador, del primer al último club' },
      estado.trayectoria.map((t, i) => Fila(t, i, nivel))));
}
