// Lesiones: cuántas, de qué tipo, a quién, cuándo y qué cambian
import { simularPartido } from '../src/logica/liga.js';
import { textoAccion } from '../src/logica/acciones.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const S = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const j = (l, i, p, m = 88) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ataque: ATR[p].ataque, media: m, forma: 0, atributos: { ...ATR[p] } });
const eq = (l, o = {}) => ({ id: l, nombre: l, puntuacion: 95, quimica: 8, tactica: o.t || 'equilibrada', encaje: o.encaje ?? 60, moral: 50, cansancio: o.cansancio || 0,
  jugadores: S.map((x, k) => j(l, k, x)), suplentes: o.sup ?? [j(l, 7, 'DEF', 85), j(l, 8, 'DEL', 85)] });
const N = 10000;
function mide(nombre, oA, oB = {}, cond = null) {
  const m = { les: 0, entrada: 0, muscular: 0, sin: 0, por: 0, tramo: [0, 0, 0, 0, 0, 0], pts: 0, g: [0, 0], partidosCon: 0, roto: 0 };
  for (let i = 0; i < N; i++) {
    const r = simularPartido(eq('A', oA), eq('B', oB), `le${i}`, cond);
    const ls = r.hechos.filter((h) => h.tipo === 'lesion' && h.equipo === 'local');
    m.les += ls.length; if (ls.length) m.partidosCon++;
    for (const l of ls) { m[l.causa]++; if (l.sinCambio) m.sin++; if (/POR/.test(l.autor)) m.por++; m.tramo[Math.min(5, Math.floor((l.minuto - 1) / 15))]++; }
    m.pts += r.golesLocal > r.golesVisitante ? 3 : r.golesLocal === r.golesVisitante ? 1 : 0; m.g[0] += r.golesLocal; m.g[1] += r.golesVisitante;
    for (const x of r.hechos) { const t = textoAccion(x); if (t && /undefined|\{/.test(t)) m.roto++; }
    if (/undefined|\{/.test(r.resumen)) m.roto++;
  }
  const f = (x) => (x / N).toFixed(3);
  console.log(`${nombre.padEnd(34)} lesiones A ${f(m.les)} (partidos con alguna ${(m.partidosCon / N * 100).toFixed(1)} %) · entrada ${f(m.entrada)} · muscular ${f(m.muscular)} · sin cambio ${f(m.sin)} · portero ${f(m.por)} · por tramo ${m.tramo.join('/')} · pts ${(m.pts / N).toFixed(2)} · ${f(m.g[0])}-${f(m.g[1])} · roto ${m.roto}`);
}
mide('base', {});
mide('A entrenamiento intenso', { cansancio: 1 });
mide('A presión sin piernas (encaje 30)', { t: 'presion', encaje: 30 });
mide('B presión (más entradas a A)', {}, { t: 'presion' });
mide('B presión, árbitro tarjetero', {}, { t: 'presion' }, { estadio: 'normal', clima: 'despejado', arbitro: { nombre: 'X', estilo: 'tarjetero' } });
mide('calor', {}, {}, { estadio: 'normal', clima: 'calor' });
mide('A sin banquillo', { sup: [] });
