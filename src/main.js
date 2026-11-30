// Futrack · arranque y enrutado por hash: #/, #/reto/<nivel>, #/estadisticas, #/medallas.
// Las hojas de estilo se enlazan en index.html (Vite las empaqueta igual).

import { h, render } from './lib/dom.js';
import * as api from './api/index.js';
import { aplicarTemaGuardado } from './components/ThemeToggle.js';
import { BottomNav } from './components/BottomNav.js';
import { LoadingState, ErrorState } from './components/Estados.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { RetoScreen } from './screens/RetoScreen.js';
import { EstadisticasScreen } from './screens/EstadisticasScreen.js';
import { MedallasScreen } from './screens/MedallasScreen.js';
import { NOMBRE_NIVEL } from './lib/format.js';

aplicarTemaGuardado();

const raiz = document.getElementById('app');
const main = h('main', { id: 'contenido', class: 'app-main', tabindex: '-1' });
const nav = BottomNav();
const pie = h('footer', { class: 'pie' });

const ir = (ruta) => {
  if (window.location.hash === `#/${ruta}`) enrutar();
  else window.location.hash = `#/${ruta}`;
};

async function enrutar() {
  const ruta = (window.location.hash || '#/').replace(/^#\/?/, '');
  document.querySelectorAll('.toasts').forEach((t) => t.replaceChildren());
  const contenedor = h('div', { class: 'app-main__inner anim-fade' });
  render(main, contenedor);
  const enReto = ruta.startsWith('reto/');
  document.body.classList.toggle('en-reto', enReto);
  nav.marcar(enReto ? null : ruta);

  if (enReto) {
    const nivel = ruta.slice(5);
    if (!api.NIVELES.includes(nivel)) { ir(''); return; }
    document.title = `${NOMBRE_NIVEL[nivel]} · Futrack`;
    RetoScreen({ contenedor, nivel, onInicio: () => ir('') });
  } else if (ruta === 'estadisticas') {
    document.title = 'Estadísticas · Futrack';
    EstadisticasScreen({ contenedor, onInicio: () => ir(''), onRuta: ir });
  } else if (ruta === 'medallas') {
    document.title = 'Medallas · Futrack';
    MedallasScreen({ contenedor, onInicio: () => ir('') });
  } else {
    document.title = 'Futrack · ¿Reconoces su camino?';
    render(contenedor, LoadingState());
    let stats = null;
    let estados = {};
    try {
      [stats, estados] = await Promise.all([api.misEstadisticas(), api.estadosDeHoy()]);
    } catch { /* secundario: el inicio se pinta igual */ }
    if (!contenedor.isConnected) return;
    render(contenedor, HomeScreen({ stats, estados, onNivel: (n) => ir(`reto/${n}`), onRuta: ir }));
  }
  if (enrutar.yaArrancado) main.focus({ preventScroll: true });
  enrutar.yaArrancado = true;
  window.scrollTo(0, 0);
}

async function arrancar() {
  render(raiz,
    h('a', { href: '#contenido', class: 'skip-link', onclick: (e) => { e.preventDefault(); main.focus(); } }, 'Saltar al contenido'),
    main, pie, nav);
  render(main, h('div', { class: 'app-main__inner' }, LoadingState()));
  const conexion = await api.conectar();
  if (conexion.motivo === 'sin_red' || conexion.motivo === 'sin_sesion') {
    render(main, h('div', { class: 'app-main__inner' },
      ErrorState({ error: { tipo: conexion.motivo === 'sin_red' ? 'red' : 'sesion' }, onReintentar: () => window.location.reload() })));
    window.addEventListener('online', () => window.location.reload(), { once: true });
    return;
  }
  if (api.esDemo()) {
    render(pie, h('p', {}, 'Modo demostración: tus partidas se guardan solo en este navegador. ',
      h('button', { class: 'enlace', type: 'button', onclick: () => { api.reiniciarDemo(); window.location.reload(); } }, 'Reiniciar demo')),
    h('p', { class: 'pie__legal' }, 'Escudos genéricos de ejemplo. Futrack no está afiliado a ningún club ni liga.'));
  }
  window.addEventListener('hashchange', enrutar);
  await enrutar();
}

arrancar();

// PWA: el service worker solo guarda la interfaz; el juego siempre va a la red (ver public/sw.js).
let produccion = false;
try { produccion = !!import.meta.env?.PROD; } catch { produccion = false; }
if ('serviceWorker' in navigator && produccion) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('[futrack] Sin service worker:', e?.message));
  });
}
