// Sobre de rescate (4 dic, decidido con el usuario): el equipo que cierra 2 jornadas seguidas último en su liga recibe un
// sobre de regalo (como el de un reto Normal, en «Premios») y «el vestuario se conjura»: +5 de moral para el siguiente
// partido. Para que no compense dejarse perder: solo jornadas jugadas (la de descanso ni suma ni corta), como mucho un
// rescate cada 3 jornadas por equipo y liga, nunca por la última jornada de la temporada y solo en ligas de 4 equipos o más.
// Se calcula siempre desde las jornadas guardadas (determinista), igual para la moral que para el premio.
import { clasificacion } from './liga.js';

export const RESCATE = { seguidas: 2, cada: 3, minEquipos: 4, moral: 5 };
export const RESCATE_DESDE = '2026-11-30';

/**
 * Rescates de una temporada. `jornadas` = las terminadas de esa temporada. Los equipos son los que aparecen en ellas
 * (partidos y descanso); la tabla es la de esas jornadas, sin el balance de quien entró con la temporada empezada.
 * «Último» = el de abajo y los empatados con él en puntos, diferencia y goles (si son más de la mitad, nadie).
 * → [{ jugador, semana, numero, temporada }]
 */
export function rescatesTemporada(jornadas) {
  const js = [...(jornadas || [])].filter((j) => j.semana >= RESCATE_DESDE).sort((a, b) => a.semana.localeCompare(b.semana));
  const ids = new Set();
  for (const j of js) {
    for (const p of j.partidos || []) { ids.add(p.local); ids.add(p.visitante); }
    if (j.descansa) ids.add(j.descansa);
  }
  if (ids.size < RESCATE.minEquipos) return [];
  const equipos = [...ids];
  const seguidas = {}; const ultimo = {}; const out = [];
  js.forEach((j, i) => {
    const tabla = clasificacion(equipos, js.slice(0, i + 1), {});
    const fondo = tabla[tabla.length - 1];
    let ultimos = tabla.filter((x) => x.pts === fondo.pts && x.dg === fondo.dg && x.gf === fondo.gf).map((x) => x.id);
    if (ultimos.length * 2 > equipos.length) ultimos = [];
    const jugaron = new Set((j.partidos || []).flatMap((p) => [p.local, p.visitante]));
    const numero = j.numero || i + 1;
    for (const id of equipos) {
      if (!jugaron.has(id)) continue; // descansa: ni suma ni corta
      seguidas[id] = ultimos.includes(id) ? (seguidas[id] || 0) + 1 : 0;
      const fin = j.total && numero >= j.total;
      if (seguidas[id] >= RESCATE.seguidas && !fin && (ultimo[id] == null || numero - ultimo[id] >= RESCATE.cada)) {
        out.push({ jugador: id, semana: j.semana, numero, temporada: j.temporada || 1 });
        ultimo[id] = numero; seguidas[id] = 0;
      }
    }
  });
  return out;
}
