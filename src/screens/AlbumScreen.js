// Álbum de cromos (diseños: portada, página de un club, repetidos y estado vacío).
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Escudo } from '../components/Escudo.js';
import { Cromo } from '../components/Cromo.js';
import { abrirCromo } from '../components/CromoDetalle.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function Progreso(valor, total, { grande = false } = {}) {
  const p = pct(valor, total);
  return h('div', { class: ['progreso', grande && 'progreso--grande'], role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': p, 'aria-label': `${valor} de ${total}` },
    h('span', { class: 'progreso__barra' }, h('span', { style: { '--v': p / 100 } })),
    grande ? h('span', { class: 'progreso__pct' }, `${p}%`) : null);
}

function Vacio(onRuta) {
  return h('section', { class: 'album-vacio' },
    h('div', { class: 'album-vacio__libro', 'aria-hidden': 'true' }, icon('book-open', { size: 96 })),
    h('h2', {}, 'Tu álbum está por empezar'),
    h('p', {}, 'Acierta tu primer reto diario y consigue tu primer cromo. ¡Completa las páginas de tus clubs favoritos!'),
    h('button', { class: 'btn btn--primario', type: 'button', onclick: () => onRuta('reto') }, 'Jugar el reto del día'));
}

export function AlbumScreen({ contenedor, onInicio, onRuta }) {
  let datos = null;
  let pais = '';
  let orden = 'progreso';

  function pintar() {
    if (!datos.conseguidos && !datos.cromosDistintos) {
      render(contenedor, h('div', { class: 'pantalla pantalla--album' }, TopBar({ titulo: 'Álbum de cromos', onVolver: onInicio }), Vacio(onRuta)));
      return;
    }
    const paises = [...new Set(datos.clubes.map((c) => c.pais).filter(Boolean))].sort();
    let clubes = datos.clubes.filter((c) => !pais || c.pais === pais);
    if (orden === 'alfabetico') clubes = [...clubes].sort((a, b) => a.nombre.localeCompare(b.nombre));
    const selector = (etiqueta, valor, opciones, onCambio) => h('label', { class: 'selector' },
      h('span', { class: 'visually-hidden' }, etiqueta),
      h('select', { onchange: (e) => onCambio(e.target.value) }, opciones.map(([v, t]) => h('option', { value: v, selected: v === valor }, t))),
      icon('chevron-down', { size: 18 }));
    render(contenedor, h('div', { class: 'pantalla pantalla--album' },
      TopBar({ titulo: 'Álbum de cromos', onVolver: onInicio }),
      h('section', { class: 'coleccion' },
        icon('layers-cromos', { size: 44, className: 'coleccion__icono' }),
        h('div', { class: 'coleccion__datos' },
          h('p', { class: 'coleccion__titulo' }, 'Mi colección'),
          h('p', { class: 'coleccion__valor' }, `${datos.conseguidos} de ${datos.total}`),
          Progreso(datos.conseguidos, datos.total, { grande: true }))),
      h('div', { class: 'filtros' },
        selector('País', pais, [['', 'Todos los países'], ...paises.map((p) => [p, p])], (v) => { pais = v; pintar(); }),
        selector('Orden', orden, [['progreso', 'Más completos'], ['alfabetico', 'De la A a la Z']], (v) => { orden = v; pintar(); })),
      h('a', { class: 'enlace-repetidos', href: '#/album/repetidos' }, icon('repeat', { size: 18 }), 'Cromos repetidos', icon('chevron-right', { size: 18 })),
      h('ul', { class: 'clubes' }, clubes.map((c) => h('li', {},
        h('a', { class: ['club-card', c.completo && 'is-completo', !c.conseguidos && 'is-vacio'], href: `#/album/${c.id}`,
          'aria-label': `${c.nombre}: ${c.conseguidos} de ${c.total}${c.completo ? ', completado' : ''}` },
        c.completo ? h('span', { class: 'club-card__corona', 'aria-hidden': 'true' }, icon('crown', { size: 18, fill: true })) : null,
        Escudo(c, { tamano: 'lg' }),
        h('span', { class: 'club-card__nombre' }, c.nombre),
        h('span', { class: 'club-card__cuenta' }, `${c.conseguidos} / ${c.total}`),
        Progreso(c.conseguidos, c.total),
        h('span', { class: 'club-card__pct' }, `${pct(c.conseguidos, c.total)}%`)))))));
  }

  async function cargar() {
    render(contenedor, LoadingState('Abriendo el álbum…'));
    try { datos = await api.album(); pintar(); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio })); }
  }
  cargar();
}

export function ClubScreen({ contenedor, club, onVolver }) {
  async function cargar() {
    render(contenedor, LoadingState());
    let p;
    try { p = await api.paginaClub(club); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); return; }
    render(contenedor, h('div', { class: 'pantalla pantalla--club', style: { '--club-1': p.colores[0], '--club-2': p.colores[1] } },
      TopBar({ titulo: 'Álbum de cromos', onVolver }),
      h('header', { class: 'club-cabecera' },
        Escudo(p, { tamano: 'xl' }),
        h('div', {},
          h('h2', { class: 'club-cabecera__nombre' }, p.nombre),
          h('p', { class: 'club-cabecera__cuenta' }, `${p.conseguidos} de ${p.total} cromos`),
          Progreso(p.conseguidos, p.total))),
      h('ul', { class: 'casillas' }, p.casillas.map((c) => h('li', {},
        c.cromo
          ? Cromo(c.cromo, { tamano: 'mini', onClick: () => abrirCromo(c.cromo.jugador) })
          : h('div', { class: 'hueco', 'aria-label': `Hueco ${c.numero}: ${c.posicion}, ${c.epoca}` },
            h('span', { class: 'hueco__numero' }, `#${c.numero}`), h('span', {}, c.posicion), h('span', {}, `· ${c.epoca}`))))),
      h('section', { class: ['premio', p.completo && 'is-conseguido'] },
        icon('crown', { size: 34, className: 'premio__icono', fill: true }),
        h('p', {}, h('strong', {}, p.completo ? '¡Página completada!' : 'Premio por completar la página'), h('br'),
          'Escudo dorado con corona en la portada de tu álbum'))));
  }
  cargar();
}

export function RepetidosScreen({ contenedor, onVolver }) {
  async function cargar() {
    render(contenedor, LoadingState());
    let lista;
    try { lista = await api.repetidos(); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); return; }
    const total = lista.reduce((s, x) => s + x.repetidos, 0);
    render(contenedor, h('div', { class: 'pantalla pantalla--repetidos' },
      TopBar({ titulo: 'Cromos repetidos', onVolver }),
      h('section', { class: 'aviso-repetidos' }, icon('layers-cromos', { size: 32 }),
        h('p', {}, total ? `Tienes ${total} ${total === 1 ? 'cromo repetido' : 'cromos repetidos'}` : 'Aún no tienes cromos repetidos', h('br'),
          h('span', {}, '¡Intercámbialos en tu liga!'))),
      lista.length ? h('ul', { class: 'repetidos' }, lista.map((c) => h('li', { class: 'repetido' },
        Cromo(c, { tamano: 'mini', onClick: () => abrirCromo(c.jugador) }),
        h('div', { class: 'repetido__datos' }, h('strong', {}, c.nombre), h('span', {}, `${c.pos} · Media ${c.atributos.media}`)),
        h('span', { class: 'repetido__cuenta' }, `×${c.repetidos}`)))) : h('p', { class: 'texto-suave' }, 'Cuando aciertes a un jugador que ya tenías, su cromo aparecerá aquí.'),
      lista.length ? h('button', { class: 'btn btn--primario', type: 'button', onclick: () => Toast('El intercambio de cromos con tu liga llegará pronto.') },
        icon('repeat', { size: 20 }), 'Ofrecer a mi liga') : null));
  }
  cargar();
}
