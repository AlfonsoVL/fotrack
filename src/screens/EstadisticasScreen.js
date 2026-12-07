// Estadísticas: generales y por nivel (racha, aciertos y distribución de intentos).
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { IconoNivel } from '../components/Sello.js';

function Tarjeta(ico, valor, etiqueta) {
  return h('div', { class: 'stat' }, Ilustrado(ico, 24, { clase: 'stat__icono' }), h('span', { class: 'stat__valor' }, valor), h('span', { class: 'stat__etiqueta' }, etiqueta));
}

function Anillo(nivel, pct) {
  return h('div', { class: ['anillo', `nivel-${nivel}`], style: { '--pct': pct }, role: 'img', 'aria-label': `${NOMBRE_NIVEL[nivel]}: ${pct} % de aciertos` },
    h('span', { class: 'anillo__valor' }, `${pct}%`), h('span', { class: 'anillo__etiqueta' }, NOMBRE_NIVEL[nivel]));
}

function General(s) {
  const maxRacha = Math.max(1, ...api.NIVELES.map((n) => s.porNivel[n].mejorRacha));
  return h('div', { class: 'stats-general' },
    h('div', { class: 'stats-rejilla' },
      Tarjeta('flame', s.racha, 'Racha actual'),
      Tarjeta('trophy', s.mejorRacha, 'Mejor racha'),
      Tarjeta('circle-check', `${s.porcentaje}%`, 'Aciertos totales'),
      Tarjeta('calendar-days', s.jugadas, 'Retos jugados')),
    h('h2', { class: 'stats-titulo' }, 'Tus rachas por dificultad'),
    h('ul', { class: 'barras' }, api.NIVELES.map((n) => h('li', { class: ['barra', `nivel-${n}`] },
      h('span', { class: 'barra__nombre' }, IconoNivel(n, { tamano: 20 }), NOMBRE_NIVEL[n]),
      h('span', { class: 'barra__pista' }, h('span', { class: 'barra__relleno', style: { '--v': s.porNivel[n].racha / maxRacha } })),
      h('span', { class: 'barra__valor' }, s.porNivel[n].racha)))),
    h('h2', { class: 'stats-titulo' }, 'Tu porcentaje por nivel'),
    h('div', { class: 'anillos' }, api.NIVELES.map((n) => {
      const x = s.porNivel[n];
      return Anillo(n, x.jugadas ? Math.round((x.ganadas / x.jugadas) * 100) : 0);
    })));
}

function PorNivel(s) {
  return h('div', { class: 'stats-niveles' }, api.NIVELES.map((n) => {
    const x = s.porNivel[n];
    const max = Math.max(1, ...x.distribucion);
    return h('section', { class: ['stats-nivel', `nivel-${n}`] },
      h('h2', { class: 'stats-nivel__titulo' }, IconoNivel(n, { tamano: 24 }), NOMBRE_NIVEL[n],
        h('span', { class: 'stats-nivel__resumen' }, `${x.ganadas}/${x.jugadas} · mejor racha ${x.mejorRacha}`)),
      h('ol', { class: 'distribucion', 'aria-label': `Intentos necesarios en ${NOMBRE_NIVEL[n]}` }, x.distribucion.map((v, i) => h('li', {},
        h('span', { class: 'distribucion__etiqueta' }, i === 6 ? 'X' : String(i + 1)),
        h('span', { class: 'distribucion__barra', style: { '--v': v / max } }, String(v))))));
  }));
}

export function EstadisticasScreen({ contenedor, onInicio, onRuta }) {
  let pestana = 'general';
  let stats = null;
  function pintar() {
    const tab = (id, texto) => h('button', { class: ['tab', pestana === id && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': pestana === id ? 'true' : 'false', onclick: () => { pestana = id; pintar(); } }, texto);
    render(contenedor, h('div', { class: 'pantalla pantalla--stats' },
      TopBar({ titulo: 'Estadísticas', onVolver: onInicio }),
      h('div', { class: 'tabs', role: 'tablist' }, tab('general', 'General'), tab('nivel', 'Por nivel'),
        h('button', { class: 'tab', type: 'button', onclick: () => onRuta('logros') }, 'Logros')),
      pestana === 'general' ? General(stats) : PorNivel(stats)));
  }
  async function cargar() {
    render(contenedor, LoadingState());
    try {
      stats = await api.misEstadisticas();
      pintar();
    } catch (e) {
      render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio }));
    }
  }
  cargar();
}
