// Habilidades especiales (5 dic, idea del usuario): algunos futbolistas top tienen una habilidad que es su firma
// (Messi, regate en espacios reducidos; Cristiano, juego aéreo…) y, a veces, una segunda. Cada una pertenece a un
// EFECTO, que es lo que hace en el partido (pequeño: un especialista no gana solo un partido). La primera habilidad
// de cada futbolista es la principal (efecto entero); la segunda, secundaria (efecto a la mitad).
// Este archivo solo tiene los efectos (lo puede usar el navegador). Quién tiene cada habilidad, con su dato real,
// está en especialistas.js, que solo usa el servidor (no viaja en el bundle de producción: nombres del catálogo).

export const EFECTOS = {
  regate: { nombre: 'Regate', icono: 'zap', texto: 'Desborda: su equipo crea un 3 % más de ocasiones y él remata más.' },
  velocidad: { nombre: 'Velocidad', icono: 'wind', texto: 'Rompe a la contra: +2 % de ocasiones para su equipo, +5 % si juega al contraataque.' },
  vision: { nombre: 'Visión de juego', icono: 'eye', texto: 'Ve el pase que nadie ve: +2 % de ocasiones, +5 % si su equipo juega a la posesión, y da más asistencias.' },
  llegada: { nombre: 'Llegada', icono: 'trending-up', texto: 'Aparece desde atrás: su equipo crea un 2 % más de ocasiones y, jugando de centrocampista, él remata un 60 % más.' },
  disparo: { nombre: 'Disparo', icono: 'target', texto: 'Le pega como nadie: remata un 30 % más y su equipo crea un 2 % más de ocasiones.' },
  remate: { nombre: 'Definición', icono: 'crosshair', texto: 'Instinto en el área: remata un 50 % más y su equipo crea un 2 % más de ocasiones.' },
  cabeza: { nombre: 'Juego aéreo', icono: 'arrow-up', texto: 'Gana todo por arriba: en los córners remata él mucho más y su equipo marca un 12 % más de cabeza.' },
  centro: { nombre: 'Centros', icono: 'corner-up-right', texto: 'Los pone con la mano: su equipo marca un 20 % más de goles tras córner y él da más asistencias por alto.' },
  falta: { nombre: 'Golpeo de falta', icono: 'flag', texto: 'Si lanza él, las faltas directas entran un 70 % más (al menos un 17 %, y un 13 % la secundaria). En automático, las tira él.' },
  penalti: { nombre: 'Penaltis', icono: 'circle-dot', texto: 'Si lanza él, mete al menos el 88 % de los penaltis (el 84 % la secundaria). En automático, los tira él.' },
  proteccion: { nombre: 'Protección de balón', icono: 'shield', texto: 'No hay quien se la quite: el rival le hace un 15 % más de faltas y su equipo tiene un 20 % más de penaltis.' },
  muro: { nombre: 'Anticipación', icono: 'brick-wall', texto: 'Llega antes que nadie: el rival crea un 3 % menos de ocasiones.' },
  recuperador: { nombre: 'Recuperación', icono: 'magnet', texto: 'Roba balones: el rival crea un 3 % menos de ocasiones (un 5 % con presión alta).' },
  reflejos: { nombre: 'Reflejos', icono: 'hand', texto: 'Portero: el rival marca un 5 % menos en jugada.' },
  parapenaltis: { nombre: 'Parapenaltis', icono: 'hand', texto: 'Portero: los penaltis del rival entran 12 puntos menos.' },
  pies: { nombre: 'Juego de pies', icono: 'footprints', texto: 'Portero líbero: el rival crea un 2 % menos y, con posesión, su equipo un 2 % más.' },
  resistencia: { nombre: 'Resistencia', icono: 'battery-full', texto: 'No se cansa: pierde un punto menos de forma física por tramo en la segunda parte.' },
  liderazgo: { nombre: 'Liderazgo', icono: 'crown', texto: 'Tira del equipo: perdiendo en la última media hora, su equipo crea un 6 % más de ocasiones.' },
  decisivo: { nombre: 'Gol decisivo', icono: 'timer', texto: 'Aparece al final: en los últimos 15 minutos su equipo crea un 8 % más y él remata mucho más.' },
  limpio: { nombre: 'Juego limpio', icono: 'heart-handshake', texto: 'Casi nunca hace falta y, si la hace, rara vez es tarjeta.' },
};
/** Efectos de portero: solo cuentan si juega en la portería. */
export const SOLO_PORTERO = new Set(['reflejos', 'parapenaltis', 'pies']);
/** La secundaria vale la mitad. */
export const PESO_SECUNDARIA = 0.5;
/** Topes de lo que suman los especialistas de un equipo a sus ocasiones y de lo que quitan al rival. */
export const TOPE_ESPECIALES = { propio: 1.1, rival: 0.92 };

/** Intensidad (0, 0,5 o 1) del efecto `efecto` en un jugador de la simulación (`j.esp` = [[efecto, peso]]). */
export function nivelEspecial(j, efecto) {
  if (!j?.esp?.length || j.expulsado) return 0;
  if (SOLO_PORTERO.has(efecto) && (j.sitio || j.pos) !== 'POR') return 0;
  let n = 0;
  for (const [e, p] of j.esp) if (e === efecto) n = Math.max(n, p);
  return n;
}
/** Multiplicador `1 + extra·nivel`. */
export const mult = (extra, nivel) => 1 + extra * nivel;
