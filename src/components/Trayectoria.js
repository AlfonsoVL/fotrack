// Trayectoria del jugador: escudos unidos por una línea, de arriba (primer club) abajo (último).
// Lo que se ve depende del nivel; el servidor ya manda solo lo visible.
import { h } from '../lib/dom.js';
import { Escudo, EscudoOculto } from './Escudo.js';
import { anios } from '../lib/format.js';

function Tramo(t, nivel, i) {
  const conNombre = !!t.club;
  const conAnios = t.desde != null;
  return h('li', { class: ['tramo', conNombre && 'tramo--completo'], style: { '--i': i } },
    h('span', { class: 'tramo__nodo' }, Escudo(t.escudo, { tamano: nivel === 'leyenda' ? 'lg' : 'md', etiqueta: conNombre ? `Escudo del ${t.club}` : `Club ${i + 1} de su trayectoria` })),
    h('div', { class: 'tramo__info' },
      conNombre ? h('span', { class: 'tramo__club' }, t.club) : null,
      conAnios ? h('span', { class: conNombre ? 'tramo__anios' : 'tramo__anios tramo__anios--pill' }, anios(t)) : null,
      t.cedido ? h('span', { class: 'chip chip--cedido' }, 'Cedido') : null));
}

export function Trayectoria(estado) {
  const { trayectoria, reto, clubesOcultos } = estado;
  const nivel = reto.nivel;
  const quedanPorVer = clubesOcultos === null; // Leyenda en juego: no se sabe cuántos quedan
  const lista = h('ol', { class: ['trayectoria', `trayectoria--${nivel}`], 'aria-label': 'Trayectoria del jugador, del primer al último club' },
    trayectoria.map((t, i) => Tramo(t, nivel, i)),
    quedanPorVer ? h('li', { class: 'tramo tramo--oculto' },
      h('span', { class: 'tramo__nodo' }, EscudoOculto({ tamano: 'lg' })),
      h('div', { class: 'tramo__info' }, h('span', { class: 'tramo__club tramo__club--tenue' }, 'Cada fallo destapa el siguiente club'))) : null);
  return h('section', { class: 'trayectoria-panel' },
    nivel === 'leyenda' ? h('p', { class: 'trayectoria-panel__cuenta' }, `Trayectoria (${trayectoria.length}/${quedanPorVer ? '?' : trayectoria.length})`) : null,
    lista);
}
