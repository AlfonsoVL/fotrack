// Futrack · arranque y enrutado por hash: #/, #/reto/<nivel>, #/estadisticas, #/logros.
// Las hojas de estilo se enlazan en index.html (Vite las empaqueta igual).

import { h, render } from './lib/dom.js';
import './lib/instalar.js'; // lo antes posible: guarda el aviso de instalación de Chrome
import './lib/ampliarEscudo.js'; // tocar un escudo lo enseña en grande
import * as api from './api/index.js';
import { aplicarTemaGuardado } from './components/Ajustes.js';
import { BottomNav } from './components/BottomNav.js';
import { cargarSprite } from './components/Avatar.js';
import { AlbumScreen, ClubScreen, RepetidosScreen } from './screens/AlbumScreen.js';
import { InocentesScreen } from './screens/InocentesScreen.js';
import { EquipoScreen } from './screens/EquipoScreen.js';
import { GacetaScreen } from './screens/GacetaScreen.js';
import { LigasScreen, LigaScreen, abrirUnirse } from './screens/LigasScreen.js';
import { LoadingState, ErrorState } from './components/Estados.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { RetoScreen } from './screens/RetoScreen.js';
import { ResumenScreen } from './screens/ResumenScreen.js';
import { EstadisticasScreen } from './screens/EstadisticasScreen.js';
import { LogrosScreen } from './screens/LogrosScreen.js';
import { NovedadesScreen } from './screens/NovedadesScreen.js';
import { JugadorSemanaScreen } from './screens/JugadorSemanaScreen.js';
import { PremiosScreen } from './screens/PremiosScreen.js';
import { CarreraScreen } from './screens/CarreraScreen.js';
import { FichajesScreen } from './screens/FichajesScreen.js';
import { ReciclajeScreen } from './screens/ReciclajeScreen.js';
import { DirectoScreen } from './screens/DirectoScreen.js';
import { JornadaDirectoScreen } from './screens/JornadaDirectoScreen.js';
import { NOMBRE_NIVEL } from './lib/format.js';
import { leer, guardar } from './lib/storage.js';
import { Toast } from './components/Toast.js';
import { vigilarSalidas } from './lib/juegoLimpio.js';

vigilarSalidas(); // un reto a medias: salir de la app cuenta en cualquier pantalla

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

let nivelConfirmado = null; // nivel elegido en el inicio (con su confirmación) que aún no se ha abierto

// Un partido abierto desde la jornada de todas las ligas (#/directo) vuelve a ella, no a su liga
let deTodas = false;

async function enrutar() {
  const ruta = (window.location.hash || '#/').replace(/^#\/?/, '');
  deTodas = ruta === 'directo' || (deTodas && ruta.startsWith('directo/'));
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
    // Abrir un nivel gasta el reto del día (7 dic, aviso de un jugador: una pestaña que se quedó ayer en Difícil le
    // metió hoy en Difícil sin preguntar). Solo se entra directo si se ha elegido en el inicio (con su confirmación)
    // o si ya se eligió ese nivel hoy; si no, al inicio a elegir.
    if (nivelConfirmado !== nivel) {
      let estados = null;
      try { estados = await api.estadosDeHoy(); } catch { /* sin estados: no arriesgar */ }
      if (!estados?.[nivel]) { window.location.replace('#/'); return; }
    }
    nivelConfirmado = null;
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
  } else if (ruta === 'resumen') { // el resumen animado del año (desde el 1 de enero)
    document.title = 'Tu año en Futrack';
    ResumenScreen({ contenedor, onInicio: inicio, onRuta: ir });
  } else if (ruta === 'premios') {
    document.title = 'Premios · Futrack';
    PremiosScreen({ contenedor, onVolver: () => (window.history.length > 1 ? window.history.back() : inicio()) });
  } else if (ruta === 'jugador-semana') {
    document.title = 'Jugador de la semana · Futrack';
    JugadorSemanaScreen({ contenedor, onVolver: () => (window.history.length > 1 ? window.history.back() : inicio()), onRuta: ir });
  } else if (ruta === 'novedades') {
    document.title = 'Novedades · Futrack';
    NovedadesScreen({ contenedor, onInicio: inicio });
  } else if (ruta === 'logros' || ruta === 'medallas') {
    document.title = 'Logros · Futrack';
    LogrosScreen({ contenedor, onInicio: inicio });
  } else if (ruta === 'album') {
    document.title = 'Álbum de cromos · Futrack';
    AlbumScreen({ contenedor, onInicio: inicio, onRuta: ir });
  } else if (ruta === 'album/repetidos') {
    document.title = 'Cromos repetidos · Futrack';
    RepetidosScreen({ contenedor, onVolver: () => ir('album') });
  } else if (ruta === 'album/inocentes') {
    document.title = 'Santos Inocentes · Futrack';
    InocentesScreen({ contenedor, onVolver: () => ir('album') });
  } else if (ruta.startsWith('album/')) {
    document.title = 'Álbum de cromos · Futrack';
    ClubScreen({ contenedor, club: decodeURIComponent(ruta.slice(6)).replace(/[^a-z0-9-]/g, ''), onVolver: () => ir('album') });
  } else if (ruta === 'equipo' || ruta.startsWith('equipo/') || ruta === 'club' || ruta === 'club/habilidades') {
    // Mi equipo con sus cuatro pestañas (4 dic): #/equipo[/entrenador|estadio|liga][/habilidades]. «Mi club» (#/club) era
    // una pantalla aparte: ahora es la pestaña Entrenador (y el estadio, la pestaña Estadio).
    let [, seccion = 'equipo', foco = null] = ruta.split('/');
    if (ruta.startsWith('club')) { seccion = 'entrenador'; foco = ruta === 'club/habilidades' ? 'habilidades' : null; window.history.replaceState(null, '', '#/equipo/entrenador'); }
    document.title = 'Mi equipo · Futrack';
    EquipoScreen({ contenedor, onInicio: inicio, onRuta: ir, seccion, foco });
  } else if (ruta === 'fichajes' || ruta.startsWith('fichajes/')) {
    document.title = 'Fichajes · Futrack';
    FichajesScreen({ contenedor, pestana: ruta.split('/')[1], onVolver: () => ir('ligas'), onRuta: ir });
  } else if (ruta === 'reciclaje') {
    document.title = 'Reciclaje · Futrack';
    ReciclajeScreen({ contenedor, onVolver: () => (window.history.length > 1 ? window.history.back() : ir('album/repetidos')) });
  } else if (ruta === 'carrera' || ruta.startsWith('carrera/')) {
    // Modo carrera: #/carrera/<partido|entrenar|trayectoria|equipo|liga|plantilla>, #/carrera/directo y
    // #/carrera/unirse/<CODIGO>; #/carrera abre la pestaña que toca. Del directo se vuelve a la liga y no a Partido, que
    // en los dos minutos de antes salta sola al directo.
    document.title = 'Modo carrera · Futrack';
    const [, sub, codigo] = ruta.split('/');
    CarreraScreen({ contenedor, vista: sub === 'unirse' ? null : sub || null, codigo: sub === 'unirse' ? decodeURIComponent(codigo || '') : null,
      onVolver: () => ir(sub === 'directo' ? 'carrera/liga' : 'ligas'), onRuta: ir });
  } else if (ruta === 'ligas') {
    document.title = 'Mis ligas · Futrack';
    LigasScreen({ contenedor, onInicio: inicio, onRuta: ir });
  } else if (ruta === 'directo/amistoso' || ruta.startsWith('directo/amistoso/')) {
    // Amistoso del viernes (24 dic): previa, directo y repetición del tuyo de esta semana
    document.title = 'Amistoso · Futrack';
    DirectoScreen({ contenedor, ligaId: 'amistoso', amistoso: true, onVolver: () => ir('equipo/liga') });
  } else if (ruta === 'directo') { // la jornada de todas tus ligas a la vez (28 dic)
    document.title = 'En directo · Futrack';
    JornadaDirectoScreen({ contenedor, onVolver: () => ir('ligas') });
  } else if (ruta.startsWith('directo/')) {
    const [, ligaId, numero, local] = ruta.split('/');
    document.title = 'En directo · Futrack';
    // `directo/<liga>/vivo/<local>`: la jornada de hoy abierta en ese partido (al tocar su fila en Jornadas)
    // y `directo/<liga>/<jornada>/<local>`: la repetición abierta en ese partido (enlaces compartidos, /p/…)
    // Copa (6 dic): `directo/<liga>/copa-vivo|copa-<ronda>/<local>`
    const copa = String(numero || '').startsWith('copa-');
    const n = copa ? numero.slice(5) : numero;
    const vivo = n === 'vivo';
    if (copa) document.title = 'Copa · Futrack';
    DirectoScreen({ contenedor, ligaId: decodeURIComponent(ligaId || ''), numero: n && !vivo ? Number(n) : null, copa,
      partido: local ? decodeURIComponent(local) : null, onVolver: () => ir(deTodas ? 'directo' : `liga/${ligaId}${copa ? '/copa' : ''}`) });
  } else if (ruta.startsWith('liga/')) {
    document.title = 'Liga · Futrack';
    const [idLiga, pestanaLiga, lunes] = ruta.slice(5).split('/');
    if (pestanaLiga === 'gaceta' && lunes) { // #/liga/<id>/gaceta/<lunes>: la portada de esa jornada
      document.title = 'La Gaceta · Futrack';
      GacetaScreen({ contenedor, ligaId: decodeURIComponent(idLiga), semana: decodeURIComponent(lunes), onVolver: () => ir(`liga/${idLiga}/jornadas`) });
      refrescarAvisos();
      return;
    }
    LigaScreen({ contenedor, id: decodeURIComponent(idLiga), pestanaInicial: pestanaLiga || null, onVolver: () => ir('ligas') });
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
    let resumen = null;
    try {
      [stats, estados, resumen, avisos] = await Promise.all([api.misEstadisticas(), api.estadosDeHoy(), api.inicio().catch(() => null), api.avisos().catch(() => avisos)]);
    } catch { /* secundario: el inicio se pinta igual */ }
    if (!contenedor.isConnected) return;
    render(contenedor, HomeScreen({
      stats, estados, inicio: resumen, avisos, onNivel: (n) => { nivelConfirmado = n; ir(`reto/${n}`); }, onRuta: ir,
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
/** Con evento (`futrack:avisos`: algo ha cambiado) se piden de nuevo; tras un cambio de pantalla vale la respuesta reciente. */
async function refrescarAvisos(ev) {
  try { avisos = (await api.avisos({ forzar: !!ev })) || avisos; } catch { /* sin avisos: nada que marcar */ }
  nav.aviso('ligas', avisos.fichajes || 0);
  // Puntos de habilidad por gastar: globo en «Mi equipo»; y si has ganado uno nuevo, aviso de celebración
  const ent = avisos.entrenador;
  nav.aviso('equipo', ent?.disponibles || 0, `${ent?.disponibles} ${ent?.disponibles === 1 ? 'punto' : 'puntos'} de habilidad por gastar`);
  if (ent && Number.isFinite(ent.ganados)) {
    const vistos = leer('puntos.vistos', null);
    if (vistos != null && ent.ganados > vistos) {
      const n = ent.ganados - vistos;
      const t = Toast(ent.creado ? 'Toca para mejorar a tu entrenador' : 'Crea tu club para gastarlo', {
        tipo: 'medalla', icono: 'sparkle', duracion: 6000, titulo: n === 1 ? '¡Punto de habilidad!' : `¡${n} puntos de habilidad!` });
      t.classList.add('toast--accion');
      t.addEventListener('click', () => ir(ent.creado ? 'equipo/entrenador/habilidades' : 'equipo/entrenador'));
    }
    if (vistos !== ent.ganados) guardar('puntos.vistos', ent.ganados);
  }
  window.dispatchEvent(new CustomEvent('futrack:avisos-listos', { detail: avisos }));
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

// Versión nueva publicada. Una pestaña del móvil o la app instalada pueden seguir abiertas días sin recargarse y
// se quedan con el código viejo (3 dic: un jugador veía aún «el intercambio llegará pronto»). Se compara el
// script de esta página con el de la portada recién pedida: al volver a la app se recarga sola; si está en
// primer plano, sale un aviso con «Actualizar» (no se recarga mientras alguien escribe).
const RE_SCRIPT = /\/assets\/index-[\w-]+\.js/;
const scriptActual = () => [...document.scripts].map((x) => x.src).find((src) => RE_SCRIPT.test(src)) || null;
async function hayVersionNueva() {
  const actual = scriptActual();
  if (!actual) return false;
  try {
    const res = await fetch(`/?comprobar=${Date.now()}`, { cache: 'no-store', credentials: 'same-origin' });
    if (!res.ok) return false;
    const m = (await res.text()).match(RE_SCRIPT);
    return !!m && !actual.endsWith(m[0]);
  } catch { return false; }
}
function avisoVersionNueva() {
  if (document.querySelector('.aviso-version')) return;
  document.body.append(h('div', { class: 'aviso-version', role: 'status' },
    h('span', {}, 'Hay una versión nueva de Futrack.'),
    h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => window.location.reload() }, 'Actualizar')));
}
if (produccion) {
  let oculta = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { oculta = Date.now(); return; }
    if (!(await hayVersionNueva())) return;
    // Volviendo a la app tras un rato fuera: recarga directa (el estado del juego vive en el servidor)
    if (oculta && Date.now() - oculta > 60 * 1000) window.location.reload();
    else avisoVersionNueva();
  });
  setInterval(async () => { if (!document.hidden && await hayVersionNueva()) avisoVersionNueva(); }, 15 * 60 * 1000);
}
