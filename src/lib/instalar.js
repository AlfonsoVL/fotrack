// Instalar la app (PWA). Chrome en Android manda `beforeinstallprompt` cuando la web es instalable; al guardarlo con
// preventDefault() Chrome ya no enseña su propio aviso, así que lo tiene que ofrecer la app (13 dic: en Android «no
// salta el instalador» porque el botón solo estaba dentro de Ajustes). Este módulo se importa desde main.js lo antes
// posible para no perder el evento, y avisa con `futrack:instalable` cuando cambia.
import { leer, guardar } from './storage.js';

let aviso = null;
const avisar = () => window.dispatchEvent(new CustomEvent('futrack:instalable'));

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; avisar(); });
window.addEventListener('appinstalled', () => { aviso = null; guardar('instalada', Date.now()); avisar(); });

export const yaInstalada = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
export const esIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const puedeInstalar = () => !!aviso && !yaInstalada();

// Abre el diálogo nativo. Devuelve true si la ha instalado.
export async function instalar() {
  const a = aviso;
  if (!a) return false;
  aviso = null;
  a.prompt();
  const r = await a.userChoice.catch(() => null);
  avisar();
  return r?.outcome === 'accepted';
}

// La tarjeta del inicio se puede cerrar: vuelve a salir a los 7 días.
const ESPERA_MS = 7 * 24 * 3600 * 1000;
export const tarjetaCerrada = () => Date.now() - (Number(leer('instalar.cerrada')) || 0) < ESPERA_MS;
export const cerrarTarjeta = () => { guardar('instalar.cerrada', Date.now()); avisar(); };
