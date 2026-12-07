// Habilidades especiales desbloqueables del modo carrera (7 dic, a petición del usuario: «elegirla o ganarla como premio
// de temporada»). Antes salían solas al llegar a 80 en un atributo; ahora cada futbolista tiene hasta HUECOS huecos:
// - el primero se abre al llegar a UMBRAL_ESPECIAL (80) en un atributo y vale para una habilidad de atributo;
// - los otros dos se ganan con premios de temporada (campeón, ascenso, pichichi, mejor jugador, máximo asistente,
//   internacional: cada trofeo, una ficha) y valen para una habilidad de atributo o para una «de premio» (liderazgo,
//   gol decisivo, penaltis…), que no dependen de ningún atributo.
// Las de atributo pesan según el valor (0,2 en 80 hasta 1 en 96); las de premio, PESO_PREMIO. Sin elegir nada, el primer
// hueco coge solo la habilidad del atributo más alto (para que nadie pierda lo que tenía).
import { ATRIBUTOS } from './carrera.js';

export const HUECOS = 3;
export const UMBRAL_ESPECIAL = 80;
export const ESPECIAL_DE = { tiro: 'remate', regate: 'regate', velocidad: 'velocidad', vision: 'vision', cabeza: 'cabeza', entrada: 'recuperador', colocacion: 'muro', porteria: 'reflejos', fisico: 'resistencia' };
const ATRIBUTO_DE = Object.fromEntries(Object.entries(ESPECIAL_DE).map(([a, e]) => [e, a]));
// Las que solo se ganan con premios (las de portero, solo para porteros)
export const DE_PREMIO = ['liderazgo', 'decisivo', 'penalti', 'falta', 'proteccion', 'centro', 'llegada', 'disparo', 'limpio'];
export const DE_PREMIO_PORTERO = ['parapenaltis', 'pies', 'liderazgo', 'limpio'];
export const PESO_PREMIO = 0.7;
export const TROFEOS_FICHA = ['campeon', 'ascenso', 'pichichi', 'mejor', 'asistente', 'seleccion'];

export const pesoAtributo = (v) => Math.min(1, Math.round(((v - UMBRAL_ESPECIAL + 4) / 20) * 100) / 100);

/** Fichas de premio ganadas: una por trofeo de temporada (de `trofeosDe`). */
export const fichasDe = (trofeos) => (trofeos || []).filter((t) => TROFEOS_FICHA.includes(t.tipo)).length;

/**
 * Estado de las habilidades de un futbolista: huecos abiertos, las activas (con su peso) y lo que puede elegir.
 * atributos = atributosDe(...); elegidas = lo guardado (lista de efectos) o null; fichas = fichasDe(trofeos).
 */
export function habilidadesDe(posicion, atributos, elegidas, fichas) {
  const de80 = ATRIBUTOS.filter((a) => ESPECIAL_DE[a] && (atributos[a] ?? 0) >= UMBRAL_ESPECIAL).sort((a, b) => atributos[b] - atributos[a]);
  const huecoAtributo = de80.length > 0;
  const huecosPremio = Math.min(HUECOS - 1, fichas || 0);
  const abiertos = (huecoAtributo ? 1 : 0) + huecosPremio;
  const premio = posicion === 'POR' ? DE_PREMIO_PORTERO : DE_PREMIO;
  const opcionesAtributo = de80.map((a) => ({ efecto: ESPECIAL_DE[a], atributo: a, valor: atributos[a], peso: pesoAtributo(atributos[a]), tipo: 'atributo' }));
  const opcionesPremio = premio.map((e) => ({ efecto: e, peso: PESO_PREMIO, tipo: 'premio' }));
  // Limpia lo guardado: sin repetidas, que existan, que se pueda (atributo a 80; de premio, sin pasar de las fichas)
  let lista = Array.isArray(elegidas) ? [...new Set(elegidas)] : null;
  const auto = !lista;
  if (auto) lista = de80.length ? [ESPECIAL_DE[de80[0]]] : [];
  const activas = []; let usadasPremio = 0;
  for (const e of lista) {
    if (activas.length >= abiertos) break;
    const oa = opcionesAtributo.find((o) => o.efecto === e);
    if (oa) { activas.push(oa); continue; }
    const op = opcionesPremio.find((o) => o.efecto === e);
    if (op && usadasPremio < huecosPremio) { usadasPremio += 1; activas.push(op); }
  }
  // Si las de premio ocupan el hueco de atributo y no queda sitio, la de atributo no se pierde: el hueco 1 es de atributo
  return {
    huecos: HUECOS, abiertos, huecoAtributo, huecosPremio, fichas: fichas || 0, auto,
    activas: activas.map((x) => ({ ...x })),
    opciones: { atributo: opcionesAtributo, premio: opcionesPremio },
    proximoAtributo: huecoAtributo ? null : ATRIBUTOS.filter((a) => ESPECIAL_DE[a]).map((a) => ({ atributo: a, falta: UMBRAL_ESPECIAL - (atributos[a] ?? 0) })).sort((x, y) => x.falta - y.falta)[0],
  };
}

/** Lista válida para guardar (o error en texto). */
export function validarElegidas(posicion, atributos, elegidas, fichas) {
  if (!Array.isArray(elegidas)) return { error: 'Elige tus habilidades' };
  const uniq = [...new Set(elegidas.map(String))];
  const h = habilidadesDe(posicion, atributos, uniq, fichas);
  if (uniq.length > h.abiertos) return { error: h.abiertos ? `Solo tienes ${h.abiertos} ${h.abiertos === 1 ? 'hueco' : 'huecos'}` : 'Aún no tienes ningún hueco de habilidad' };
  if (h.activas.length !== uniq.length) return { error: 'Alguna habilidad no la puedes elegir todavía' };
  const dePremio = h.activas.filter((x) => x.tipo === 'premio').length;
  if (dePremio > h.huecosPremio) return { error: 'Las habilidades de premio se ganan con trofeos de temporada' };
  // Con las de premio llenando todo, el hueco de atributo queda sin usar: no pasa nada, pero no puede haber más de premio que fichas
  return { lista: uniq };
}

/** Lo que recibe el motor: [[efecto, peso]] o undefined. */
export const espMotor = (h) => (h.activas.length ? h.activas.map((x) => [x.efecto, x.peso]) : undefined);
export const atributoDeEspecial = (efecto) => ATRIBUTO_DE[efecto] || null;
