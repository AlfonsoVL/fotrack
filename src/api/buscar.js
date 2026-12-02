// Cliente del autocompletado. Contrato (CLAUDE.md, límite de 60 peticiones/min/IP):
// - nunca busca con menos de 3 caracteres (con 2, entre 20.000 nombres, la lista casi nunca acierta);
// - guarda en memoria las respuestas ya pedidas;
// - cancela la petición anterior si llega una nueva (AbortController);
// - ante un 429 deja de sugerir unos segundos sin bloquear el juego.
// El "esperar 300 ms desde la última tecla" lo aplica BuscadorJugador.

import { ErrorJuego, errorDeRed } from './errores.js';

export const MIN_CARACTERES = 3;
export const ESPERA_MS = 300;
const PAUSA_429_MS = 15000;

/**
 * @param {(q: string, signal: AbortSignal) => Promise<{resultados: {id:string,nombre:string}[]}>} fuente
 */
export function crearBuscador(fuente) {
  const cache = new Map();
  let controlador = null;
  let pausadoHasta = 0;

  async function buscar(texto) {
    const q = String(texto || '').trim().slice(0, 60);
    if (q.length < MIN_CARACTERES) return [];
    const clave = q.toLowerCase();
    if (cache.has(clave)) return cache.get(clave);

    if (Date.now() < pausadoHasta) {
      throw new ErrorJuego('Demasiadas búsquedas seguidas', {
        tipo: 'limite', estado: 429,
      });
    }

    if (controlador) controlador.abort();
    controlador = new AbortController();
    const { signal } = controlador;

    try {
      const datos = await fuente(q, signal);
      const resultados = Array.isArray(datos?.resultados) ? datos.resultados : [];
      cache.set(clave, resultados);
      return resultados;
    } catch (e) {
      if (e?.name === 'AbortError') throw e;
      if (e instanceof ErrorJuego && e.tipo === 'limite') {
        pausadoHasta = Date.now() + PAUSA_429_MS;
      }
      throw e;
    } finally {
      if (controlador?.signal === signal) controlador = null;
    }
  }

  return {
    buscar,
    cancelar() {
      if (controlador) controlador.abort();
      controlador = null;
    },
    segundosEnPausa() {
      return Math.max(0, Math.ceil((pausadoHasta - Date.now()) / 1000));
    },
  };
}

/** Fuente real: el endpoint propio /api/jugadores/buscar (mismo origen). */
export async function fuenteServidor(q, signal) {
  let r;
  try {
    r = await fetch(`/api/jugadores/buscar?q=${encodeURIComponent(q)}`, {
      signal,
      headers: { accept: 'application/json' },
      credentials: 'same-origin',
    });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    throw errorDeRed(e);
  }
  if (r.status === 429) throw new ErrorJuego('Demasiadas búsquedas seguidas', { tipo: 'limite', estado: 429 });
  if (r.status === 403) throw new ErrorJuego('Búsqueda no disponible', { tipo: 'origen', estado: 403 });
  if (!r.ok) throw new ErrorJuego('La búsqueda no responde', { tipo: 'servidor', estado: r.status });
  try {
    return await r.json();
  } catch {
    return { resultados: [] };
  }
}
