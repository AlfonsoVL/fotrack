// Escudo genérico para los equipos de las ligas (nombre libre del jugador): colores y siglas sacados del nombre.
import { Escudo } from './Escudo.js';

const PALETA = [['#1d4fb8', '#ffffff'], ['#c8102e', '#ffffff'], ['#0b6e3b', '#ffd200'], ['#5b2d8e', '#ffffff'], ['#111111', '#f2b632'],
  ['#e85d04', '#0b1a2a'], ['#00838f', '#ffffff'], ['#ffd200', '#0a3c8c']];
const PATRONES = ['rayas', 'mitad', 'banda', 'franja', 'liso'];

export function escudoEquipo(nombre) {
  const n = [...String(nombre || '?')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const palabras = String(nombre || '?').replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter((p) => p.length > 2 || /^\p{Lu}/u.test(p));
  const siglas = (palabras.length > 1 ? palabras.slice(0, 3).map((p) => p[0]).join('') : (palabras[0] || '?').slice(0, 3)).toUpperCase();
  return { siglas, colores: PALETA[n % PALETA.length], patron: PATRONES[(n >> 3) % PATRONES.length], nombre };
}

export function EscudoEquipo(nombre, opciones = {}) {
  return Escudo(escudoEquipo(nombre), { etiqueta: `Escudo de ${nombre}`, ...opciones });
}
