// Santos Inocentes (`#/album/inocentes`): su página del álbum, con el aspecto de la de un club (29 dic). Existe desde que se termina el reto del 28 de
// diciembre. El sobre se abre al terminarlo (RetoScreen); aquí solo queda por abrir si se salió antes de hacerlo.
import { h, render } from '../lib/dom.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { AperturaInocentes, precargarInocente, verInocente } from '../components/AperturaInocentes.js';
import { CartaInocente, ESCUDO_INOCENTES } from '../components/CartaInocente.js';
import { Escudo } from '../components/Escudo.js';
import { Progreso } from './AlbumScreen.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';

export function InocentesScreen({ contenedor, onVolver }) {
  async function abrir(boton) {
    if (boton.classList.contains('is-cargando')) return;
    boton.classList.add('is-cargando');
    try {
      const { carta } = await api.abrirInocentes();
      await precargarInocente(carta);
      if (!contenedor.isConnected) return;
      const el = AperturaInocentes(carta, { textoSeguir: 'Pegarlo en el álbum', onSeguir: cargar });
      render(contenedor, h('div', { class: 'pantalla pantalla--cromo pantalla--inocentes' }, el));
      window.scrollTo({ top: 0 });
      el.enfocar();
    } catch (e) {
      Toast(e.message || 'No se ha podido abrir el sobre', { tipo: 'error' });
      cargar();
    }
  }

  async function cargar() {
    render(contenedor, LoadingState('Abriendo el álbum…'));
    let d;
    try { d = await api.inocentes(); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); return; }
    render(contenedor, h('div', { class: 'pantalla pantalla--club pantalla--inocentes' },
      TopBar({ titulo: 'Santos Inocentes', onVolver }),
      h('header', { class: ['club-cabecera', d.tengo === d.total && 'is-completa'] },
        Escudo(ESCUDO_INOCENTES, { tamano: 'xl' }),
        h('div', {},
          h('p', { class: 'club-cabecera__nombre' }, 'Página especial'),
          Progreso(d.tengo, d.total),
          h('p', { class: 'club-cabecera__cuenta' }, `${d.tengo} de ${d.total} cromos`),
          h('small', {}, 'Salieron el 28 de diciembre, uno por entrenador. Son de broma: no se alinean ni cuentan.'))),
      d.porAbrir ? h('button', { class: 'btn btn--primario', type: 'button', onclick: (e) => abrir(e.currentTarget) }, 'Abrir tu sobre') : null,
      h('ul', { class: 'inocentes-rejilla' }, d.cartas.map((c) => h('li', {}, c.id
        ? CartaInocente(c, { mini: true, onClick: () => verInocente(c) })
        : h('div', { class: 'inocente-hueco', 'aria-label': `Cromo ${c.numero}, sin conseguir` }, h('span', {}, `#${c.numero}`), h('b', { 'aria-hidden': 'true' }, '?')))))));
    window.scrollTo({ top: 0 });
  }
  cargar();
}
