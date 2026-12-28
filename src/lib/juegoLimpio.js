// Juego limpio (4 dic, a petición del usuario): mientras un reto está en juego, el navegador avisa cuando la app deja de
// verse (`visibilitychange`). Cada ausencia de más de 15 s cuenta como una salida. Sin salidas, el resultado y el texto
// compartido llevan «🔒 Sin salir de la app». Desde el 28 dic (también a petición suya), con alguna salida el cromo
// acertado no lleva el extra del nivel (+2/+4/+8): `perdioExtra` viaja con cada respuesta y el servidor lo guarda.
// No sabemos qué se hizo fuera (una llamada, el móvil bloqueado…). Se apunta en este navegador.
import { leer, guardar } from './storage.js';

const CLAVE = 'retos.limpio';
export const UMBRAL_SALIDA_MS = 15000;

const todos = () => leer(CLAVE, {});
function guardarUno(retoId, dato) {
  const t = todos();
  t[retoId] = dato;
  const claves = Object.keys(t);
  if (claves.length > 30) for (const k of claves.slice(0, claves.length - 30)) delete t[k];
  guardar(CLAVE, t);
}

/** Cierra una ausencia pendiente (la app se ocultó y ahora vuelve a verse o se recarga). */
function cerrarAusencia(retoId) {
  const d = todos()[retoId];
  if (!d?.fuera) return;
  const salio = Date.now() - d.fuera > UMBRAL_SALIDA_MS;
  if (salio) {
    d.salidas = (d.salidas || 0) + 1;
    // Un reto que se empezó con la versión de antes no tiene `enJuego`: nadie le avisó de que perdería el extra
    if (d.enJuego) d.sinExtra = true;
  }
  d.fuera = null;
  guardarUno(retoId, d);
  if (salio) window.dispatchEvent(new CustomEvent('futrack:salida', { detail: { retoId } }));
}

const enJuego = () => Object.entries(todos()).filter(([, d]) => d?.enJuego).map(([id]) => id);
const alOcultar = () => { for (const id of enJuego()) { const d = todos()[id]; if (!d.fuera) guardarUno(id, { ...d, fuera: Date.now() }); } };
const alVolver = () => enJuego().forEach(cerrarAusencia);

let escuchando = false;
/**
 * Escucha en toda la app, no solo en la pantalla del reto: si no, bastaría con pasar por el inicio para poder salir sin
 * que contara. La llama main.js al arrancar, para cerrar también la ausencia de quien cerró la app a medias.
 */
export function vigilarSalidas() {
  if (!escuchando) {
    escuchando = true;
    document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? alOcultar() : alVolver()));
    window.addEventListener('pagehide', alOcultar);
    window.addEventListener('pageshow', alVolver);
  }
  if (document.visibilityState !== 'hidden') alVolver();
}

/** Empieza a vigilar un reto en juego (se puede llamar en cada pintado). */
export function vigilarReto(retoId) {
  if (!retoId || todos()[retoId]?.enJuego) return;
  cerrarAusencia(retoId); // empezado con la versión de antes
  guardarUno(retoId, { salidas: 0, fuera: null, ...todos()[retoId], vigilado: true, enJuego: true });
  vigilarSalidas();
}

/** El reto ha terminado: lo que se haga después ya no cuenta. */
export function dejarDeVigilar(retoId) {
  const d = todos()[retoId];
  if (d?.enJuego) guardarUno(retoId, { ...d, enJuego: false, fuera: null });
}

/** true = jugado entero aquí sin salir; false = salió; null = no se vigiló (jugado en otro sitio o antes del cambio). */
export function juegoLimpio(retoId) {
  const d = todos()[retoId];
  if (!d?.vigilado) return null;
  return !(d.salidas > 0);
}
export const salidasDe = (retoId) => todos()[retoId]?.salidas || 0;
/** ¿Salió más de 15 s sabiendo la regla? Entonces el cromo no lleva el extra del nivel. */
export const perdioExtra = (retoId) => !!todos()[retoId]?.sinExtra;
