// Tarjeta «Avisos de los partidos» (13 dic, a petición del usuario): activa las notificaciones del móvil (Web Push)
// para el partido del jueves del modo carrera y el cierre y el directo del domingo. En iPhone solo funcionan con la
// app instalada en la pantalla de inicio (iOS 16.4+); en la demo (sin clave VAPID) no sale.
import { Ilustrado } from './IconoPartido.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { Toast } from './Toast.js';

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
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

/** La tarjeta (se pinta sola cuando sabe el estado; nada si no hay avisos posibles). */
export function AvisosPush({ compacta = false } = {}) {
  const caja = h('section', { class: ['avisos-push', compacta && 'is-compacta'], hidden: true });
  const pintar = async () => {
    const clave = await clavePublica();
    if (!clave) { caja.hidden = true; return; }
    caja.hidden = false;
    // iPhone sin instalar: no hay avisos posibles, explicamos cómo
    if (esIOS() && !instalada()) {
      caja.replaceChildren(Ilustrado('bell', 24), h('div', {}, h('strong', {}, 'Avisos de los partidos'),
        h('small', {}, 'En iPhone llegan con Futrack instalada: toca Compartir y «Añadir a pantalla de inicio», ábrela desde ahí y actívalos.')));
      return;
    }
    if (!soportado()) { caja.hidden = true; return; }
    if (Notification.permission === 'denied') {
      caja.replaceChildren(Ilustrado('bell', 24), h('div', {}, h('strong', {}, 'Avisos bloqueados'),
        h('small', {}, 'Los has bloqueado en este navegador. Para activarlos, permite las notificaciones de Futrack en los ajustes.')));
      return;
    }
    const sub = await suscripcionActual().catch(() => null);
    if (sub) {
      caja.classList.add('is-activos');
      caja.replaceChildren(Ilustrado('bell', 24), h('div', {}, h('strong', {}, 'Avisos activados'),
        h('small', {}, 'Te avisamos antes del partido del jueves y del cierre y el directo del domingo.')),
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: desactivar }, 'Quitar'));
      return;
    }
    caja.classList.remove('is-activos');
    caja.replaceChildren(Ilustrado('bell', 24), h('div', {}, h('strong', {}, 'Avísame de los partidos'),
      h('small', {}, 'Una hora antes del partido (con los momentos que te faltan) y al empezar el directo.')),
    h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: activar }, 'Activar'));
  };
  async function activar(ev) {
    const b = ev.currentTarget; b.disabled = true;
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== 'granted') { Toast('Sin permiso no podemos avisarte.'); await pintar(); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uABytes(await clavePublica()) });
      await api.pushSuscribir(sub.toJSON());
      Toast('¡Listo! Te avisaremos de los partidos.');
    } catch (e) {
      Toast(e?.message ? `No se han podido activar: ${e.message}` : 'No se han podido activar los avisos.', { tipo: 'error' });
    }
    await pintar();
  }
  async function desactivar(ev) {
    ev.currentTarget.disabled = true;
    try {
      const sub = await suscripcionActual();
      if (sub) { await api.pushBaja(sub.endpoint).catch(() => {}); await sub.unsubscribe(); }
      Toast('Avisos quitados.');
    } catch { Toast('No se han podido quitar.', { tipo: 'error' }); }
    await pintar();
  }
  pintar();
  return caja;
}
