// Asistencias en los partidos de 7 (30 dic, a petición del usuario: «Modrić para dar asistencia»). Al final de
// simularPartido, `ponerAsistencias` pone en cada gol quién dio el pase (`asistencia`, su nombre). Usa su propio azar:
// no cambia goles, cambios ni tarjetas; solo la nota (y con ella el MVP y el jugador de la semana).
// En el modo carrera no hace nada: allí las asistencias salen de los momentos clave.
import { nivelEspecial as esp, mult } from './especiales.js';

/** Con qué probabilidad un gol lleva asistencia, según cómo fue (acciones.js). De penalti, de falta o de rechace, nunca. */
export const CON_PASE = { toque: 0.95, centro: 1, largo: 1, cabeza: 0.95, contra: 0.85, llegada: 0.85, falso9: 0.75, area: 0.75, lateral: 0.75,
  decisivo: 0.75, liderazgo: 0.6, lejana: 0.6, robo: 0.5, regate: 0.45, corner: 1, corner_especialista: 1, rechace: 0, error: 0 };
/** Quién la da: sitio y rol; la creación y las habilidades de pase mandan. */
export const PASE = {
  sitio: { POR: 0.05, DEF: 0.8, MC: 2, DEL: 1.3 }, rol: { lateral: 1.4, falso9: 1.4, pivote: 0.8, llegador: 0.9 },
  creacion: 1.5, vision: 0.5, centro: 0.4, centroAlto: 1, regate: 0.25, porteroLargo: 0.6,
};
const POR_ALTO = new Set(['centro', 'cabeza', 'corner', 'corner_especialista']);
const MAX_JUGADORES = 8; // los partidos de 11 son del modo carrera

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Lo que pesa un jugador para dar el pase de un gol que fue `como`. */
export function pesoPase(j, como) {
  const sitio = j.sitio || j.pos;
  if (sitio === 'POR') return PASE.sitio.POR + (como === 'largo' ? PASE.porteroLargo * (1 + esp(j, 'pies')) : 0);
  const alto = POR_ALTO.has(como);
  return (PASE.sitio[sitio] || 1) * (PASE.rol[j.rol] || 1) * ((j.atributos?.creacion ?? 65) / 75) ** PASE.creacion
    * mult(PASE.vision, esp(j, 'vision')) * mult(alto ? PASE.centroAlto : PASE.centro, esp(j, 'centro')) * mult(PASE.regate, esp(j, 'regate'));
}

/** goles y hechos del partido (se añade `asistencia` a los goles). equipos = { local, visitante } con `jugadores` (titulares) y `campo`. */
export function ponerAsistencias({ goles, hechos, equipos }, semilla) {
  if (['local', 'visitante'].some((l) => (equipos?.[l]?.jugadores || []).length > MAX_JUGADORES)) return;
  const r = azar(hash(`${semilla}|asistencias`));
  // Quién estaba en el campo en ese minuto, con el sitio que ocupaba
  const enCampo = (lado, minuto) => {
    const sale = new Map(); const entra = new Map();
    for (const h of hechos) {
      if (h.equipo !== lado) continue;
      if (h.tipo === 'cambio') { sale.set(h.sale, Math.min(sale.get(h.sale) ?? 999, h.minuto)); entra.set(h.entra, h.minuto); }
      if (h.tipo === 'roja' || (h.tipo === 'lesion' && h.sinCambio)) sale.set(h.autor, Math.min(sale.get(h.autor) ?? 999, h.minuto));
    }
    const vistos = new Set();
    return [...(equipos[lado].jugadores || []), ...(equipos[lado].campo || []).filter((j) => j.entro)]
      .filter((j) => j?.nombre && !vistos.has(j.nombre) && vistos.add(j.nombre) && (sale.get(j.nombre) ?? 999) > minuto && (entra.get(j.nombre) ?? 0) <= minuto);
  };
  for (const g of goles) {
    const x = r(); const y = r(); // siempre dos sorteos por gol: un gol no mueve la asistencia de otro
    if (g.asistencia || g.jugada === 'penalti' || g.jugada === 'falta') continue;
    if (x >= (CON_PASE[g.como] ?? 0.7)) continue;
    const lista = enCampo(g.equipo, g.minuto).filter((j) => j.nombre !== g.autor).map((j) => [j, pesoPase(j, g.como)]);
    let k = y * lista.reduce((s, [, p]) => s + p, 0);
    for (const [j, p] of lista) { k -= p; if (k <= 0) { g.asistencia = j.nombre; break; } }
  }
}
