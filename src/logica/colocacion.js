// Colocación en la pizarra (29 dic, a petición del usuario: «¿qué podemos mejorar para que sirva para algo moverlo de
// posición?»). Hasta entonces, mover una ficha dentro de su rol solo cambiaba el dibujo. Ahora cuenta, poco y siempre
// según el rival:
//  · Duelos por zonas: el campo se parte en izquierda, centro y derecha. Cada equipo ataca más por donde junta gente y
//    calidad, y menos por donde el rival tiene más y mejores defensas. Lo que se carga en una zona falta en otra.
//  · Altura de la defensa: más arriba, el equipo llega más, pero deja espacio a la espalda (sobre todo contra el
//    contraataque y el juego directo); más atrás, al revés.
// Ninguna colocación es buena porque sí: se descuenta lo que esa misma colocación daría contra un rival medio, así que
// solo gana quien acierta con lo que tiene delante (y pierde quien se equivoca). Simulado con tools/simular_colocacion.mjs.
// Todo se mide contra el dibujo de serie de la formación: si nadie mueve una ficha el factor es exactamente 1 y el
// partido sale idéntico al de antes. Los roles conservan sus efectos de siempre (aquí solo cuenta dónde están).
// Lo usan la simulación (liga.js) y la pizarra (EquipoScreen.js), para que enseñe lo mismo que pasa en el partido.

import { FORMACIONES, zonasDe, rolBase } from './equipo.js';

export const COLOCACION = {
  carriles: [20, 50, 80], // centro de cada carril (x en %); entre dos, el jugador cuenta en los dos a partes
  ataque: { DEF: 0.12, MC: 0.6, DEL: 1 }, // lo que pesa cada línea en ataque…
  defensa: { DEF: 1, MC: 0.5, DEL: 0.1 }, // …y en defensa
  base: 0.5, // lo que defiende cualquier zona aunque no haya nadie (ayudas, portero)
  carga: 0.8, // juntar gente rinde cada vez menos
  freno: 0.75, // cuánto frena la defensa de una zona
  fuerza: 1, // cuánto se nota todo en las ocasiones
  tope: 0.04, // como mucho, ±4 % por las zonas
  altura: 0.03, // toda la defensa arriba: +3 % de ocasiones propias (atrás, −3 %)
  espalda: { posesion: 1, autobus: 1, presion: 3, equilibrada: 3, contra: 5, directo: 5 }, // …y lo que gana el rival según su táctica, en %
  masUsada: 4, // veces de más que cuenta la 2-3-1 en el rival medio
  paso: 8, // dy de un hueco «más arriba» o «más atrás»
};
export const CARRILES = ['izquierda', 'centro', 'derecha'];

/** Dónde está un jugador: x real, x de serie de su sitio y altura (−1 atrás … 1 arriba, solo defensas). null si no se sabe. */
export function sitioColocacion(formacion, i, zona) {
  const s = FORMACIONES[formacion]?.[i];
  if (!s || s.pos === 'POR' || !zona) return null;
  const zonas = zonasDe(s);
  const z = zonas.find((x) => x.id === zona);
  if (!z) return { x: s.x, x0: s.x, alto: 0 };
  const principal = zonas.find((x) => x.id === rolBase(zona)) || z;
  return { x: z.x, x0: s.x, alto: s.pos === 'DEF' ? Math.max(-1, Math.min(1, (principal.y - z.y) / COLOCACION.paso)) : 0 };
}

// Un buen defensa cierra su zona bastante mejor que uno flojo (99 → 1,6; 85 → 1; 75 → 0,7; un canterano, 0,35)
const calidad = (v) => Math.max(0.35, Math.min(1.6, ((v ?? 60) / 85) ** 3));
/** Parte de un jugador en cada carril: suma 1 siempre. */
export function reparto(x) {
  const [a, b, c] = COLOCACION.carriles;
  if (x <= a) return [1, 0, 0];
  if (x >= c) return [0, 0, 1];
  return x <= b ? [(b - x) / (b - a), (x - a) / (b - a), 0] : [0, (c - x) / (c - b), (x - b) / (c - b)];
}
// Sin sus atributos (canteranos y alineaciones guardadas, que no los llevan), la defensa sale de la media y del puesto
const SIN_DEFENSA = { DEF: 0, MC: 20, DEL: 50 };
/** Gente y calidad por carril: { ataque: [i, c, d], defensa: [i, c, d] }. `serie` = en el dibujo de serie. */
export function carriles(jugadores, serie = false) {
  const out = { ataque: [0, 0, 0], defensa: [0, 0, 0] };
  for (const j of jugadores) {
    if (!j.col) continue;
    const pos = j.sitio || j.pos;
    const p = reparto(serie ? j.col.x0 : j.col.x);
    const at = (COLOCACION.ataque[pos] || 0) * calidad(j.atributos?.ataque ?? j.ataque);
    const de = (COLOCACION.defensa[pos] || 0) * calidad(j.atributos?.defensa ?? (j.media ?? 60) - (SIN_DEFENSA[pos] || 0));
    for (let k = 0; k < 3; k += 1) { out.ataque[k] += at * p[k]; out.defensa[k] += de * p[k]; }
  }
  return out;
}
/** Peligro por cada carril de quien ataca (el rival se mira de frente: su derecha defiende tu izquierda). */
function peligro(ataque, defensa) {
  const { base, carga, freno } = COLOCACION;
  return ataque.map((a, k) => (a ** carga) / ((defensa[2 - k] + base) ** freno));
}
const suma = (l) => l.reduce((s, v) => s + v, 0);
// El rival medio: las formaciones con su dibujo de serie y buenos jugadores; la 2-3-1, que usa más de la mitad, pesa más
let medio = null;
function rivalMedio() {
  if (medio) return medio;
  const lista = [...Object.keys(FORMACIONES), ...Array(COLOCACION.masUsada).fill('2-3-1')].map((f) => carriles(FORMACIONES[f].map((s, i) => ({ pos: s.pos, atributos: { ataque: 90, defensa: 90 }, col: sitioColocacion(f, i, zonasDe(s).find((z) => z.defecto)?.id) }))));
  const media = (que) => [0, 1, 2].map((k) => suma(lista.map((c) => c[que][k])) / lista.length);
  medio = { ataque: media('ataque'), defensa: media('defensa') };
  return medio;
}
/** Altura media de la defensa que está en el campo (−1 … 1). */
export function alturaDe(jugadores) {
  const defensas = jugadores.filter((j) => j.col && (j.sitio || j.pos) === 'DEF');
  return defensas.length ? suma(defensas.map((j) => j.col.alto)) / defensas.length : 0;
}
const movido = (jugadores) => jugadores.some((j) => j.col && (j.col.x !== j.col.x0 || j.col.alto));

/**
 * Lo que cambia la colocación de los dos en las ocasiones de `mios` (jugadores en el campo, con `col`).
 * tacticaMia: la de quien ataca (cuánto aprovecha el espacio a la espalda de la defensa rival).
 * → { factor, zonas, llegada, espalda } (multiplicadores; factor = los tres)
 */
export function efectoColocacion(mios, suyos, tacticaMia) {
  const nada = { factor: 1, zonas: 1, llegada: 1, espalda: 1 };
  if (!mios.some((j) => j.col) || !suyos.some((j) => j.col) || (!movido(mios) && !movido(suyos))) return nada;
  const A = carriles(mios).ataque; const D = carriles(suyos).defensa;
  const A0 = carriles(mios, true).ataque; const D0 = carriles(suyos, true).defensa;
  const M = rivalMedio();
  // Cuánto cambia el peligro en total, quitado lo que ya cambiaría contra un rival medio
  const total = (a, d) => Math.max(0.01, suma(peligro(a, d)));
  const cruce = (total(A, D) / total(A0, D0)) / ((total(A, M.defensa) / total(A0, M.defensa)) * (total(M.ataque, D) / total(M.ataque, D0)));
  const { fuerza, tope, altura, espalda } = COLOCACION;
  const zonas = Math.max(1 - tope, Math.min(1 + tope, cruce ** fuerza));
  const llegada = (1 + altura) ** alturaDe(mios);
  const hueco = (1 + (espalda[tacticaMia] ?? 3) / 100) ** alturaDe(suyos);
  return { factor: zonas * llegada * hueco, zonas, llegada, espalda: hueco };
}

/**
 * Formaciones que ha usado un equipo en sus últimos partidos (29 dic, para la pizarra; ya se ven en la ficha de cada uno).
 * Sin jugadores: los cromos cambian cada semana y de un domingo a otro repiten 1 o 2 de 7 (aviso del usuario).
 * → { partidos, usadas: { '2-3-1': { veces, tactica, zonas } }, ultima } (táctica y huecos, los de la última vez)
 */
export function formacionesUsadas(jornadas, equipo, max = 5) {
  const out = { partidos: 0, usadas: {}, ultima: null };
  for (const j of [...jornadas].sort((a, b) => String(b.semana).localeCompare(String(a.semana)))) {
    const p = (j.partidos || []).find((x) => x.local === equipo || x.visitante === equipo);
    const lado = p?.local === equipo ? 'local' : 'visitante';
    const e = p?.equipos?.[lado];
    if (!FORMACIONES[e?.formacion]) continue;
    out.partidos += 1; out.ultima ||= e.formacion;
    const u = (out.usadas[e.formacion] ||= { veces: 0, tactica: p.tacticas?.[lado] || null, zonas: (e.jugadores || []).map((x) => x.zona || x.rol || null) });
    u.veces += 1;
    if (out.partidos === max) break;
  }
  return out;
}
/** Un rival de nivel parejo con esa formación, para lecturaColocacion. Sin `usada`, con el dibujo de serie. */
export function rivalCon(formacion, usada = null) {
  return { formacion, tactica: usada?.tactica || 'equilibrada',
    jugadores: FORMACIONES[formacion].map((s, i) => ({ pos: s.pos, zona: usada?.zonas?.[i] || zonasDe(s).find((z) => z.defecto).id, atributos: { ataque: 90, defensa: 90 } })) };
}

/**
 * Lo que enseña la pizarra: qué cambia tu colocación frente a dejar tu equipo como viene de serie, contra un rival
 * (rivalCon; null = la 2-3-1 de siempre). Equipos = { formacion, tactica, jugadores: [{ pos, zona,
 * atributos?, ataque?, media? }] }. Los carriles, vistos desde tu campo (0 = tu izquierda).
 * → { movido, ataque: [cambio por carril], defensa: [cambio del peligro rival por carril], altura, mias, suyas (cambio de
 *    ocasiones: 0,02 = +2 %) }
 */
export function lecturaColocacion(mio, rival = null) {
  const con = (e, serie = false) => e.jugadores.map((j, i) => {
    const col = sitioColocacion(e.formacion, i, j.zona);
    return { ...j, col: col && serie ? { x: col.x0, x0: col.x0, alto: 0 } : col };
  });
  const otro = rival || rivalCon('2-3-1');
  const A = con(mio); const S = con(mio, true); const R = con(otro);
  // Sobre el peligro medio de una zona: mejorar donde el rival es flojo se nota más que donde está cerrado
  const cambio = (v, base) => v.map((x, k) => (x - base[k]) / Math.max(0.01, suma(base) / 3));
  const suyo = carriles(R);
  const contra = (yo) => peligro(suyo.ataque, carriles(yo).defensa).reverse(); // su izquierda es tu derecha
  const ef = efectoColocacion;
  return {
    movido: movido(A), altura: alturaDe(A),
    ataque: cambio(peligro(carriles(A).ataque, suyo.defensa), peligro(carriles(S).ataque, suyo.defensa)),
    defensa: cambio(contra(A), contra(S)),
    mias: ef(A, R, mio.tactica).factor / ef(S, R, mio.tactica).factor - 1,
    suyas: ef(R, A, otro.tactica).factor / ef(R, S, otro.tactica).factor - 1,
  };
}
