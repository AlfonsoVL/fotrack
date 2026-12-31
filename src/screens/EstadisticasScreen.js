// Estadísticas: generales y por nivel (racha, aciertos y distribución de intentos).
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { NOMBRE_NIVEL, hoyMadrid } from '../lib/format.js';
import { RESUMEN } from '../logica/resumenAnual.js';
import { IconoNivel, Marca } from '../components/Sello.js';

// 7 dic: diseño del usuario (maqueta de ChatGPT): cuatro tarjetas, pestañas Total y por nivel, intentos, por nivel
// y la colección. Los colores de cada nivel son los de la app (los de los sellos), no los de la maqueta.
const sumar = (xs) => xs.reduce((a, b) => a + b, 0);
const pct = (g, j) => (j ? Math.round((g / j) * 100) : 0);
const titulo = (t) => h('h3', { class: 'est-caja__titulo' }, t);

function Tarjeta(dibujo, etiqueta, valor) {
  return h('div', { class: 'est-tarjeta' }, dibujo, h('span', { class: 'est-tarjeta__etiqueta' }, etiqueta), h('strong', { class: 'est-tarjeta__valor' }, valor));
}

function Intentos(dist) {
  const max = Math.max(1, ...dist);
  return h('section', { class: 'est-caja' }, titulo('Intentos'),
    h('ol', { class: 'est-intentos', 'aria-label': 'Intentos que necesitaste' }, dist.map((v, i) => h('li', { class: i === 6 ? 'is-fallo' : null },
      h('span', { class: 'est-intentos__n' }, i === 6 ? 'X' : String(i + 1)),
      h('span', { class: 'est-intentos__pista' }, h('span', { class: 'est-intentos__barra', style: { '--v': v / max } })),
      h('span', { class: 'est-intentos__v' }, String(v))))));
}

function PorNivel(s) {
  return h('section', { class: 'est-caja' }, titulo('Por nivel'),
    h('ul', { class: 'est-niveles' }, api.NIVELES.map((n) => {
      const x = s.porNivel[n]; const p = pct(x.ganadas, x.jugadas);
      return h('li', { class: `nivel-${n}` },
        h('span', { class: 'est-niveles__nombre' }, IconoNivel(n, { tamano: 30 }), NOMBRE_NIVEL[n]),
        h('span', { class: 'est-niveles__datos' }, h('small', {}, `${x.jugadas} ${x.jugadas === 1 ? 'jugada' : 'jugadas'} · racha ${x.racha}`),
          h('span', { class: 'est-niveles__pista' }, h('span', { class: 'est-niveles__barra', style: { '--v': p / 100 } }))),
        h('strong', { class: 'est-niveles__pct' }, `${p} %`));
    })));
}

function Coleccion(cromos, onRuta) {
  if (!cromos) return null;
  const n = (r) => cromos.filter((c) => c.rareza === r).length;
  return h('section', { class: 'est-caja' }, titulo('Tu colección'),
    h('button', { class: 'est-coleccion', type: 'button', onclick: () => onRuta('album'), 'aria-label': 'Ir al álbum' },
      Ilustrado(null, 92, { dibujo: 'album', clase: 'est-coleccion__img' }),
      h('span', { class: 'est-coleccion__datos' },
        h('span', { class: 'est-coleccion__total' }, h('small', {}, 'Futbolistas en tu álbum'), h('strong', {}, String(cromos.length))),
        h('span', { class: 'est-coleccion__rarezas' }, ['bronce', 'plata', 'oro', 'leyenda'].map((r) => h('span', { class: `est-rareza is-${r}` }, Marca(`rareza-${r}`), h('strong', {}, String(n(r)))))))));
}

export function EstadisticasScreen({ contenedor, onInicio, onRuta }) {
  let pestana = 'total';
  let stats = null;
  let cromos = null;
  function pintar() {
    const s = stats;
    const x = pestana === 'total' ? null : s.porNivel[pestana];
    const jugadas = x ? x.jugadas : s.jugadas;
    const porcentaje = x ? pct(x.ganadas, x.jugadas) : s.porcentaje;
    const dist = x ? x.distribucion : [0, 1, 2, 3, 4, 5, 6].map((i) => sumar(api.NIVELES.map((n) => s.porNivel[n].distribucion[i] || 0)));
    const tab = (id, texto) => h('button', { class: ['tab', `est-tab--${id}`, pestana === id && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': pestana === id ? 'true' : 'false', onclick: () => { pestana = id; pintar(); } }, texto);
    render(contenedor, h('div', { class: 'pantalla pantalla--stats' },
      TopBar({ titulo: 'Estadísticas', onVolver: onInicio }),
      h('div', { class: 'est-tarjetas' },
        Tarjeta(Ilustrado(null, 48, { dibujo: 'libreta' }), 'Jugadas', String(jugadas)),
        Tarjeta(Ilustrado(null, 48, { dibujo: 'diana' }), 'Aciertos', `${porcentaje} %`),
        Tarjeta(Ilustrado(null, 48, { dibujo: 'racha' }), 'Racha', String(x ? x.racha : s.racha)),
        Tarjeta(Ilustrado(null, 48, { dibujo: 'trofeo-goleador' }), 'Mejor racha', String(x ? x.mejorRacha : s.mejorRacha))),
      h('div', { class: 'tabs est-tabs', role: 'tablist' }, tab('total', 'Total'), ...api.NIVELES.map((n) => tab(n, NOMBRE_NIVEL[n]))),
      Intentos(dist),
      PorNivel(s),
      Coleccion(cromos, onRuta),
      hoyMadrid() >= RESUMEN.abre ? h('button', { class: 'btn btn--primario', type: 'button', onclick: () => onRuta('resumen') }, `Tu ${RESUMEN.anio} en Futrack`) : null,
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => onRuta('logros') }, 'Ver mis logros')));
  }
  async function cargar() {
    render(contenedor, LoadingState());
    try {
      stats = await api.misEstadisticas();
      pintar();
      try { cromos = await api.coleccion(); pintar(); } catch { /* sin colección: el resto sigue */ }
    } catch (e) {
      render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio }));
    }
  }
  cargar();
}
