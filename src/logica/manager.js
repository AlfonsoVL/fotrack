// Mánager: el jugador es el entrenador de su club. Habilidades (puntos por rachas de 7 días),
// tácticas tipo piedra-papel-tijera, capitán y forma de la semana. Funciones puras, comunes a la
// demo y al servidor. Así dos jugadores con los mismos cromos tienen equipos distintos.

export const PUNTOS_POR_RACHA = 7; // días seguidos con algún acierto = 1 punto de habilidad
export const NIVEL_MAX = 5;

export const HABILIDADES = [
  { id: 'vestuario', nombre: 'Gestión de vestuario', icono: 'users', descripcion: 'Menos bajones de forma: cada nivel suaviza la mala forma de la semana.' },
  { id: 'quimica', nombre: 'Coordinación', icono: 'flask', descripcion: 'Cada nivel hace que la química entre jugadores valga un 15 % más.' },
  { id: 'ataque', nombre: 'Ataque', icono: 'goal', descripcion: 'Cada nivel, un 5 % más de ocasiones de gol.' },
  { id: 'defensa', nombre: 'Defensa', icono: 'shield', descripcion: 'Cada nivel, un 5 % menos de ocasiones para el rival.' },
  { id: 'contra', nombre: 'Contraataque', con: 'el contraataque', icono: 'zap', descripcion: 'Cada nivel, un 6 % más de goles contra rivales que juegan con presión alta o posesión.' },
  { id: 'cantera', nombre: 'Cantera', icono: 'sprout', descripcion: 'Cada nivel suma 2 a la media de los canteranos que tapan huecos.' },
];
export const IDS_HABILIDAD = HABILIDADES.map((x) => x.id);

// Cada táctica gana a la siguiente del círculo y pierde con la anterior:
// presión > posesión > autobús > contraataque > presión. Las opuestas (presión-autobús y
// posesión-contraataque) se neutralizan.
export const TACTICAS = [
  { id: 'presion', nombre: 'Presión alta', con: 'la presión alta', icono: 'flame', gana: 'posesion', ritmo: 1.12, descripcion: 'Robar arriba. Ahoga a los que tocan, pero deja la espalda libre.' },
  { id: 'posesion', nombre: 'Posesión', con: 'la posesión', icono: 'repeat', gana: 'autobus', ritmo: 1, descripcion: 'Balón y paciencia. Desmonta a los que se encierran.' },
  { id: 'autobus', nombre: 'Autobús', con: 'el autobús', icono: 'bus', gana: 'contra', ritmo: 0.78, descripcion: 'Todos atrás. Deja sin espacios al que vive de la contra.' },
  { id: 'contra', nombre: 'Contraataque', con: 'el contraataque', icono: 'zap', gana: 'presion', ritmo: 1.04, descripcion: 'Esperar y salir rápido. Castiga a los que presionan.' },
];
export const TACTICA_INICIAL = 'posesion';
const TACTICA = Object.fromEntries(TACTICAS.map((t) => [t.id, t]));
export const tactica = (id) => TACTICA[id] || TACTICA[TACTICA_INICIAL];

/** 1 si a gana a b, -1 si pierde, 0 si se neutralizan o son iguales. */
export function ventajaTactica(a, b) {
  if (tactica(a).gana === tactica(b).id) return 1;
  if (tactica(b).gana === tactica(a).id) return -1;
  return 0;
}

export const COLORES_CLUB = ['#d6202a', '#1d4fa3', '#0f8a3c', '#f2c200', '#111111', '#ffffff', '#6a2c91', '#f07a12', '#7ec8f2', '#7a1630'];
export const PATRONES_CLUB = ['liso', 'rayas', 'mitad', 'banda', 'franja'];

export function habilidadesLimpias(h = {}) {
  return Object.fromEntries(IDS_HABILIDAD.map((id) => [id, Math.max(0, Math.min(NIVEL_MAX, Math.floor(Number(h?.[id]) || 0)))]));
}

/** Puntos de habilidad ganados: 1 por cada 7 días seguidos con algún acierto (según la fecha del reto). */
export function puntosDeRacha(cromos, hoy) {
  const dias = [...new Set(cromos.filter((c) => !c.origen || c.origen === 'reto').map((c) => String(c.fecha).slice(0, 10)))].sort();
  let ganados = 0; let largo = 0; let anterior = null; let ultimoFin = null;
  for (const d of dias) {
    largo = anterior && Date.parse(d) - Date.parse(anterior) === 86400000 ? largo + 1 : 1;
    if (largo % PUNTOS_POR_RACHA === 0) ganados += 1;
    anterior = d; ultimoFin = d;
  }
  const viva = ultimoFin && hoy && (Date.parse(hoy) - Date.parse(ultimoFin)) <= 86400000;
  const actual = viva ? largo : 0;
  return { ganados, racha: actual, faltan: PUNTOS_POR_RACHA - (actual % PUNTOS_POR_RACHA) };
}

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Forma de la semana de un cromo (−4 a +4), distinta para cada entrenador. El vestuario suaviza los bajones. */
export function formaDe(jugador, futbolista, lunes, vestuario = 0) {
  const v = (hash(`${jugador}|${futbolista}|${lunes}`) % 9) - 4;
  return v < 0 ? Math.min(0, v + vestuario) : v;
}

/** Datos de entrenador y club que se pueden guardar (texto limpio y valores de listas cerradas). */
export function perfilLimpio({ nombre, club, colores, patron } = {}) {
  const limpio = (t, max) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, max);
  const c = Array.isArray(colores) ? colores.filter((x) => COLORES_CLUB.includes(x)).slice(0, 2) : [];
  return {
    nombre: limpio(nombre, 24),
    club: limpio(club, 24),
    colores: c.length === 2 && c[0] !== c[1] ? c : [COLORES_CLUB[0], COLORES_CLUB[5]],
    patron: PATRONES_CLUB.includes(patron) ? patron : 'liso',
  };
}

/** Siglas para el escudo del club propio (3 letras como mucho). */
export function siglasDe(nombre) {
  const palabras = String(nombre || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9 ]/g, '').split(' ').filter(Boolean);
  const utiles = palabras.filter((p) => !['DE', 'DEL', 'LA', 'EL', 'LOS', 'LAS', 'Y'].includes(p));
  const base = utiles.length ? utiles : palabras;
  if (base.length >= 2) return base.slice(0, 3).map((p) => p[0]).join('');
  return (base[0] || 'FT').slice(0, 3);
}
