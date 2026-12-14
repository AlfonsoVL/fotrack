// Logros (#/logros; #/medallas sigue valiendo): resumen con anillo de progreso y medallas por grado,
// «A por ella» con la más cercana, filtro y la vitrina por categorías. Al abrirla, el servidor concede
// las del álbum, el club y las ligas; las recién ganadas llegan con `nueva` (aviso y brillo).
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Ilustrado } from '../components/IconoPartido.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Medalla, SiguienteMedalla, abrirMedalla } from '../components/Medalla.js';
import { ToastMedalla } from '../components/Toast.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { CATEGORIAS, GRADOS } from '../api/logros-catalogo.js';

const FILTROS = [['todas', 'Todas'], ['conseguidas', 'Conseguidas'], ['pendientes', 'Pendientes']];

/** La sin conseguir (y no secreta) con más progreso relativo; a igualdad, la de grado más bajo (va antes en la lista). */
function siguiente(logros) {
  const pendientes = logros.filter((l) => !l.conseguido_at && !l.secreta && l.umbral);
  if (!pendientes.length) return null;
  return pendientes.reduce((mejor, l) => ((l.progreso || 0) / l.umbral > (mejor.progreso || 0) / mejor.umbral ? l : mejor));
}

function Resumen(logros) {
  const n = logros.filter((l) => l.conseguido_at).length;
  const pct = logros.length ? Math.round((n / logros.length) * 100) : 0;
  return h('section', { class: 'logros-resumen', 'aria-label': `Has conseguido ${n} de ${logros.length} medallas` },
    h('div', { class: 'logros-anillo', style: { '--p': `${pct}%` }, 'aria-hidden': 'true' },
      h('span', {}, h('b', {}, String(n)), h('small', {}, `de ${logros.length}`))),
    h('div', { class: 'logros-resumen__texto' },
      h('h2', {}, 'Tu vitrina'),
      h('p', {}, n ? `${pct} % completada` : 'Aún vacía: tu primer acierto la estrena'),
      h('ul', { class: 'logros-grados' }, Object.entries(GRADOS).map(([g, nombre]) => {
        const del = logros.filter((l) => l.grado === g);
        const tengo = del.filter((l) => l.conseguido_at).length;
        return h('li', { class: `grado-${g}`, title: nombre },
          h('span', { class: 'logros-grados__punto', 'aria-hidden': 'true' }),
          h('span', {}, h('span', { class: 'visually-hidden' }, `${nombre}: `), `${tengo}/${del.length}`));
      }))));
}

export function LogrosScreen({ contenedor, onInicio }) {
  let logros = [];
  let filtro = 'todas';

  function pintar() {
    const sig = siguiente(logros);
    const pasa = (l) => filtro === 'todas' || (filtro === 'conseguidas' ? !!l.conseguido_at : !l.conseguido_at);
    const secciones = CATEGORIAS.map((c) => {
      const todas = logros.filter((l) => l.categoria === c.id);
      const vistas = todas.filter(pasa);
      if (!vistas.length) return null;
      const tengo = todas.filter((l) => l.conseguido_at).length;
      return h('section', { class: 'logros-categoria', 'aria-labelledby': `cat-${c.id}` },
        h('header', { class: 'logros-categoria__cabecera' },
          Ilustrado(c.icono, 26),
          h('h2', { id: `cat-${c.id}` }, c.nombre),
          h('span', { class: 'logros-categoria__cuenta' }, h('span', { class: 'visually-hidden' }, 'conseguidas '), `${tengo}/${todas.length}`)),
        h('ul', { class: 'medallas' }, vistas.map((l) => Medalla(l, { onClick: () => abrirMedalla(l) }))));
    }).filter(Boolean);

    render(contenedor, h('div', { class: 'pantalla pantalla--medallas' },
      TopBar({ titulo: 'Logros', onVolver: onInicio }),
      Resumen(logros),
      sig ? SiguienteMedalla(sig, { onClick: () => abrirMedalla(sig) }) : null,
      h('div', { class: 'tabs logros-tabs', role: 'tablist', 'aria-label': 'Filtrar medallas' }, FILTROS.map(([id, texto]) => h('button', {
        class: ['tab', filtro === id && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': filtro === id ? 'true' : 'false',
        onclick: () => { filtro = id; pintar(); },
      }, texto))),
      secciones.length ? secciones : h('p', { class: 'logros-vacio' }, filtro === 'conseguidas' ? 'Todavía ninguna. ¡A por la primera!' : '¡Las tienes todas! Eres historia del fútbol.'),
      h('div', { class: 'medallas__pie' }, Ilustrado('trophy', 26), h('span', {}, 'Toca una medalla para ver', h('br'), 'cómo se consigue'))));
  }

  async function cargar() {
    render(contenedor, LoadingState());
    try {
      logros = await api.misLogros();
      if (!contenedor.isConnected) return;
      pintar();
      logros.filter((l) => l.nueva).forEach((l, i) => setTimeout(() => ToastMedalla(l), 500 + i * 1300));
    } catch (e) {
      render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio }));
    }
  }
  cargar();
}
