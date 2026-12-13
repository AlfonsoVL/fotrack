// Avisos al móvil (Web Push). Desde el 13 dic (a petición del usuario: «en Ajustes, todos los tipos de notificaciones
// para activar por separado») se gestionan solo en Ajustes › Notificaciones (`SeccionAvisos`): un interruptor por tipo
// (`TIPOS_AVISO` en logica/avisosTipos.js), guardado por navegador en el servidor. En Mis ligas y Mi club de carrera
// queda `AvisosPush`, una tarjeta que solo sale si este navegador aún no tiene ninguno y lleva a Ajustes.
// En iPhone solo funcionan con la app instalada en la pantalla de inicio (iOS 16.4+); en la demo (sin clave VAPID) no salen.
import { Ilustrado } from './IconoPartido.js';
import { h } from '../lib/dom.js';
import * as api from '../api/index.js';
import { Toast } from './Toast.js';
import { TIPOS_AVISO } from '../logica/avisosTipos.js';

const b64uABytes = (t) => {
  const p = '='.repeat((4 - (t.length % 4)) % 4);
  const bin = atob((t + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const soportado = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

let claveCache;
async function clavePublica() {
  if (claveCache !== undefined) return claveCache;
  try { claveCache = (await api.pushClave())?.clave || null; } catch { claveCache = null; }
  return claveCache;
}
async function suscripcionActual() {
  if (!('serviceWorker' in navigator)) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

/**
 * Estado de los avisos en este navegador:
 * { modo: 'nada' | 'ios' | 'no' | 'bloqueados' | 'listo', sub, tipos: [ids activos] }
 */
async function estadoAvisos() {
  if (!(await clavePublica())) return { modo: 'nada', tipos: [] };
  if (esIOS() && !instalada()) return { modo: 'ios', tipos: [] };
  if (!soportado()) return { modo: 'no', tipos: [] };
  if (Notification.permission === 'denied') return { modo: 'bloqueados', tipos: [] };
  const sub = await suscripcionActual().catch(() => null);
  if (!sub) return { modo: 'listo', sub: null, tipos: [] };
  const e = await api.pushEstado(sub.endpoint).catch(() => null);
  return { modo: 'listo', sub, tipos: e?.registrada ? e.tipos : [] };
}

/** Pide permiso y suscribe este navegador con esos tipos. Devuelve la suscripción o null. */
async function suscribir(tipos) {
  const permiso = await Notification.requestPermission();
  if (permiso !== 'granted') { Toast('Sin permiso no podemos avisarte.'); return null; }
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription())
    || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uABytes(await clavePublica()) });
  await api.pushSuscribir(sub.toJSON(), tipos);
  return sub;
}
async function quitarTodo(sub) {
  if (!sub) return;
  await api.pushBaja(sub.endpoint).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

/** Sección «Notificaciones» de Ajustes: un interruptor por tipo de aviso, agrupados por modo. */
export function SeccionAvisos() {
  const caja = h('section', { class: 'ajustes__avisos', id: 'ajustes-avisos', 'aria-labelledby': 'ajustes-avisos-titulo', hidden: true });
  let est = null; let ocupado = false;
  const titulo = () => h('h3', { id: 'ajustes-avisos-titulo', class: 'ajustes__subtitulo' }, Ilustrado('bell', 22), 'Notificaciones');
  const nota = (t) => h('p', { class: 'texto-suave ajustes__nota' }, t);

  async function cambiar(tipo, activo) {
    if (ocupado) return;
    ocupado = true; pintar();
    const nuevos = TIPOS_AVISO.map((t) => t.id).filter((id) => (id === tipo ? activo : est.tipos.includes(id)));
    try {
      if (!nuevos.length) { await quitarTodo(est.sub); Toast('Notificaciones desactivadas en este móvil.'); }
      else if (!est.sub || !est.tipos.length) { if (await suscribir(nuevos)) Toast('¡Listo! Te avisaremos.'); }
      else await api.pushTipos(est.sub.endpoint, nuevos);
    } catch (e) {
      Toast(e?.message ? `No se ha podido guardar: ${e.message}` : 'No se ha podido guardar.', { tipo: 'error' });
    }
    est = await estadoAvisos(); ocupado = false; pintar();
  }
  async function todos(activo) {
    if (ocupado) return;
    ocupado = true; pintar();
    const ids = TIPOS_AVISO.map((t) => t.id);
    try {
      if (!activo) { await quitarTodo(est.sub); Toast('Notificaciones desactivadas en este móvil.'); }
      else if (!est.sub || !est.tipos.length) { if (await suscribir(ids)) Toast('¡Listo! Te avisaremos de todo.'); }
      else await api.pushTipos(est.sub.endpoint, ids);
    } catch (e) {
      Toast(e?.message ? `No se ha podido guardar: ${e.message}` : 'No se ha podido guardar.', { tipo: 'error' });
    }
    est = await estadoAvisos(); ocupado = false; pintar();
  }

  function pintar() {
    if (!est || est.modo === 'nada') { caja.hidden = true; return; }
    caja.hidden = false;
    if (est.modo === 'ios') return caja.replaceChildren(titulo(), nota('En iPhone llegan con Futrack instalada: toca Compartir y «Añadir a pantalla de inicio», ábrela desde ahí y vuelve a Ajustes para elegirlas.'));
    if (est.modo === 'no') return caja.replaceChildren(titulo(), nota('Este navegador no admite notificaciones.'));
    if (est.modo === 'bloqueados') return caja.replaceChildren(titulo(), nota('Las has bloqueado en este navegador. Para activarlas, permite las notificaciones de Futrack en los ajustes del móvil o del navegador.'));
    const grupos = [...new Set(TIPOS_AVISO.map((t) => t.grupo))];
    const todasOn = est.tipos.length === TIPOS_AVISO.length;
    caja.replaceChildren(
      titulo(),
      nota('Elige de qué quieres que te avisemos en este móvil.'),
      ...grupos.map((g) => h('div', { class: 'ajustes__grupo' },
        h('p', { class: 'ajustes__grupo-titulo' }, g),
        ...TIPOS_AVISO.filter((t) => t.grupo === g).map((t) => h('label', { class: 'ajustes__aviso' },
          h('span', { class: 'ajustes__aviso-texto' }, h('strong', {}, t.titulo), h('small', {}, t.texto)),
          h('span', { class: 'interruptor' },
            h('input', { type: 'checkbox', role: 'switch', checked: est.tipos.includes(t.id), disabled: ocupado, onchange: (e) => cambiar(t.id, e.target.checked) }),
            h('span', { 'aria-hidden': 'true' })))))),
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', disabled: ocupado, onclick: () => todos(!todasOn) },
        todasOn ? 'Desactivar todas' : 'Activar todas'),
    );
  }
  estadoAvisos().then((e) => { est = e; pintar(); }).catch(() => {});
  return caja;
}

/**
 * Tarjeta de Mis ligas y Mi club de carrera: solo si este navegador puede recibir avisos y aún no tiene ninguno.
 * Lleva a Ajustes › Notificaciones (`abrir`).
 */
export function AvisosPush({ abrir } = {}) {
  const caja = h('section', { class: 'avisos-push', hidden: true });
  estadoAvisos().then((e) => {
    if (e.modo !== 'listo' && e.modo !== 'ios') return;
    if (e.tipos.length) return;
    caja.hidden = false;
    caja.replaceChildren(Ilustrado('bell', 24), h('div', {}, h('strong', {}, 'Avísame de los partidos'),
      h('small', {}, 'Elige en Ajustes qué avisos quieres: partidos, directos y cierre de alineaciones.')),
    h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => abrir?.() }, 'Elegir'));
  }).catch(() => {});
  return caja;
}
