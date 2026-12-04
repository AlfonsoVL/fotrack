// Juego limpio (4 dic, a petición del usuario; de momento solo el candado): mientras un reto está en juego, el navegador
// avisa cuando la app deja de verse (`visibilitychange`). Cada ausencia de más de 15 s cuenta como una salida. Si el
// reto se terminó sin salir, el resultado y el texto compartido llevan «🔒 Sin salir de la app». No sabemos qué se hizo
// fuera (una llamada, una notificación…), así que no castiga nada: solo da el candado. Se guarda en este navegador.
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
  if (Date.now() - d.fuera > UMBRAL_SALIDA_MS) d.salidas = (d.salidas || 0) + 1;
  d.fuera = null;
  guardarUno(retoId, d);
}

/** Empieza a vigilar un reto en juego. Devuelve la función para dejar de vigilar. */
export function vigilarReto(retoId) {
  if (!retoId) return () => {};
  const d = todos()[retoId] || { vigilado: true, salidas: 0, fuera: null };
  guardarUno(retoId, { ...d, vigilado: true });
  cerrarAusencia(retoId); // si se cerró la app con el reto a medias y se ha vuelto
  const alCambiar = () => {
    if (document.visibilityState === 'hidden') {
      const x = todos()[retoId];
      if (x && !x.fuera) guardarUno(retoId, { ...x, fuera: Date.now() });
    } else {
      cerrarAusencia(retoId);
    }
  };
  document.addEventListener('visibilitychange', alCambiar);
  window.addEventListener('pagehide', alCambiar);
  return () => {
    document.removeEventListener('visibilitychange', alCambiar);
    window.removeEventListener('pagehide', alCambiar);
  };
}

/** true = jugado entero aquí sin salir; false = salió; null = no se vigiló (jugado en otro sitio o antes del cambio). */
export function juegoLimpio(retoId) {
  const d = todos()[retoId];
  if (!d?.vigilado) return null;
  return !(d.salidas > 0);
}
export const salidasDe = (retoId) => todos()[retoId]?.salidas || 0;
