// Adaptador del SERVIDOR (Vercel Functions en /api + Neon). Mismo contrato que mock.js.
// El navegador nunca habla con la base de datos: todo pasa por /api, que solo devuelve lo que ya
// se puede ver (regla anti-spoiler). Se activa con VITE_API=1.
// Pendiente: las funciones de /api y la sesión anónima con Neon Auth (ver CLAUDE.md, «Por hacer»).

import { ErrorJuego, errorDeRed, tipoPorMensaje } from './errores.js';
import { fuenteServidor } from './buscar.js';

export const nombre = 'servidor';
export const configurado = (() => {
  try { return import.meta.env?.VITE_API === '1'; } catch { return false; }
})();

async function llamar(accion, datos = {}) {
  let r;
  try {
    r = await fetch(`/api/juego/${accion}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(datos),
    });
  } catch (e) {
    throw errorDeRed(e);
  }
  let cuerpo = null;
  try { cuerpo = await r.json(); } catch { /* sin cuerpo */ }
  if (!r.ok) {
    const mensaje = cuerpo?.error || `Error ${r.status}`;
    throw new ErrorJuego(mensaje, { tipo: cuerpo?.tipo || tipoPorMensaje(mensaje, r.status), estado: r.status });
  }
  return cuerpo;
}

export async function iniciar() {
  await llamar('sesion');
}
export const empezarReto = (nivel, fecha) => llamar('empezar', { nivel, fecha });
export const responder = (retoId, intento) => llamar('responder', { retoId, ...intento });
export const misEstadisticas = () => llamar('estadisticas');
export const estadosDeHoy = () => llamar('hoy');
export const misLogros = () => llamar('logros');
export const misCromos = () => llamar('cromos');
export const buscarFuente = fuenteServidor;
export function reiniciarDemo() { /* solo en la demo */ }
