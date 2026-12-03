// Futrack · arranque y enrutado por hash: #/, #/reto/<nivel>, #/estadisticas, #/logros.
// Las hojas de estilo se enlazan en index.html (Vite las empaqueta igual).

import { h, render } from './lib/dom.js';
import * as api from './api/index.js';
import { aplicarTemaGuardado } from './components/Ajustes.js';
import { BottomNav } from './components/BottomNav.js';
import { cargarSprite } from './components/Avatar.js';
import { AlbumScreen, ClubScreen, RepetidosScreen } from './screens/AlbumScreen.js';
import { EquipoScreen } from './screens/EquipoScreen.js';
import { MiClubScreen } from './screens/MiClubScreen.js';
import { LigasScreen, LigaScreen, abrirUnirse } from './screens/LigasScreen.js';
import { LoadingState, ErrorState } from './components/Estados.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { RetoScreen } from './screens/RetoScreen.js';
import { EstadisticasScreen } from './screens/EstadisticasScreen.js';
import { LogrosScreen } from './screens/LogrosScreen.js';
import { FichajesScreen } from './screens/FichajesScreen.js';
import { NOMBRE_NIVEL } from './lib/format.js';

aplicarTemaGuardado();
cargarSprite();

const raiz = document.getElementById('app');
const main = h('main', { id: 'contenido', class: 'app-main', tabindex: '-1' });
const pie = h('footer', { class: 'pie' });
const nav = BottomNav();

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
  nav.marcar(ruta);

  const inicio = () => ir('');
  if (enReto) {
    const nivel = ruta.slice(5);
    if (!api.NIVELES.includes(nivel)) { ir(''); return; }
    document.title = `${NOMBRE_NIVEL[nivel]} · Futrack`;
    RetoScreen({ contenedor, nivel, onInicio: inicio, onRuta: ir });
  } else if (ruta === 'reto') {
    // «Reto» en la barra: el primer nivel de hoy que quede por jugar.
    let estados = {};
    try { estados = await api.estadosDeHoy(); } catch { /* sin estados: Fácil */ }
    // Un reto al día: si ya has elegido nivel, vas a ese; si no, al inicio a elegirlo.
    const nivel = api.NIVELES.find((n) => estados?.[n]);
    window.location.replace(nivel ? `#/reto/${nivel}` : '#/');
    return;
  } else if (ruta === 'estadisticas') {
    document.title = 'Estadísticas · Futrack';
    EstadisticasScreen({ contenedor, onInicio: inicio, onRuta: ir });
  } else if (ruta === 'logros' || ruta === 'medallas') {
    document.title = 'Logros · Futrack';
    LogrosScreen({ contenedor, onInicio: inicio });
  } else if (ruta === 'album') {
    document.title = 'Álbum de cromos · Futrack';
    AlbumScreen({ contenedor, onInicio: inicio, onRuta: ir });
  } else if (ruta === 'album/repetidos') {
    document.title = 'Cromos repetidos · Futrack';
    RepetidosScreen({ contenedor, onVolver: () => ir('album') });
  } else if (ruta.startsWith('album/')) {
    document.title = 'Álbum de cromos · Futrack';
    ClubScreen({ contenedor, club: decodeURIComponent(ruta.slice(6)).replace(/[^a-z0-9-]/g, ''), onVolver: () => ir('album') });
  } else if (ruta === 'equipo') {
    document.title = 'Equipo de la semana · Futrack';
    EquipoScreen({ contenedor, onInicio: inicio, onRuta: ir });
  } else if (ruta === 'club') {
    document.title = 'Mi club · Futrack';
    MiClubScreen({ contenedor, onVolver: () => ir('equipo'), onRuta: ir });
  } else if (ruta === 'fichajes' || ruta.startsWith('fichajes/')) {
    document.title = 'Fichajes · Futrack';
    FichajesScreen({ contenedor, pestana: ruta.split('/')[1], onVolver: () => ir('ligas'), onRuta: ir });
  } else if (ruta === 'ligas') {
    document.title = 'Mis ligas · Futrack';
    LigasScreen({ contenedor, onInicio: inicio, onRuta: ir });
  } else if (ruta.startsWith('liga/')) {
    document.title = 'Liga · Futrack';
    LigaScreen({ contenedor, id: decodeURIComponent(ruta.slice(5)), onVolver: () => ir('ligas') });
  } else if (ruta.startsWith('unirse/')) {
    const codigo = decodeURIComponent(ruta.slice(7)).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    window.location.replace('#/ligas');
    setTimeout(() => abrirUnirse(codigo, (liga) => ir(`liga/${liga.id}`)), 300);
    return;
  } else {
    document.title = 'Futrack · ¿Reconoces su camino?';
    render(contenedor, LoadingState());
    let stats = null;
    let estados = {};
    let album = null;
    try {
      [stats, estados, album, avisos] = await Promise.all([api.misEstadisticas(), api.estadosDeHoy(), api.album().catch(() => null), api.avisos().catch(() => avisos)]);
    } catch { /* secundario: el inicio se pinta igual */ }
    if (!contenedor.isConnected) return;
    render(contenedor, HomeScreen({
      stats, estados, album, avisos, onNivel: (n) => ir(`reto/${n}`), onRuta: ir,
      onReiniciarDemo: api.esDemo() ? () => { api.reiniciarDemo(); window.location.reload(); } : null,
    }));
  }
  refrescarAvisos();
  if (enrutar.yaArrancado) main.focus({ preventScroll: true });
  enrutar.yaArrancado = true;
  window.scrollTo(0, 0);
}

/** Propuestas de fichaje sin contestar: globo en «Ligas» (y en el inicio, un aviso). */
let avisos = { fichajes: 0 };
async function refrescarAvisos() {
  try { avisos = (await api.avisos()) || avisos; } catch { /* sin avisos: nada que marcar */ }
  nav.aviso('ligas', avisos.fichajes || 0);
}
window.addEventListener('futrack:avisos', refrescarAvisos);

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
  render(pie,
    api.esDemo() ? h('p', {}, 'Modo demostración: tus partidas se guardan solo en este navegador.') : null,
    h('p', { class: 'pie__legal' }, 'Escudos: TheSportsDB. Los escudos son marcas de sus clubes; Futrack no está afiliado a ningún club ni liga.'));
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
