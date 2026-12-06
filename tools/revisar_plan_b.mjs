// Revisión del 6 dic: cuánto cambia el plan B (táctica en pleno partido) según condición, minuto y encaje. node tools/revisar_plan_b.mjs
import { simularPartido } from '../src/logica/liga.js';
import { textoAccion } from '../src/logica/acciones.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const S = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const j = (l, i, p, m = 88) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ataque: ATR[p].ataque, media: m, forma: 0, atributos: { ...ATR[p] } });
const eq = (l, o = {}) => ({ id: l, nombre: l, puntuacion: o.pu || 95, tactica: o.t || 'equilibrada', encaje: 60, moral: 50, planB: o.planB || null, jugadores: S.map((x, i) => j(l, i, x)), suplentes: [j(l, 7, 'DEF', 85), j(l, 8, 'DEL', 85)] });
const N = 6000;
function mide(nombre, oA, oB, ej = false) {
  let pts = 0; let g = [0, 0]; let act = 0; let tras = [0, 0]; let malos = 0; let ejemplo = null;
  for (let i = 0; i < N; i++) {
    const r = simularPartido(eq('A', oA), eq('B', oB), `pb${i}`);
    g[0] += r.golesLocal; g[1] += r.golesVisitante;
    pts += r.golesLocal > r.golesVisitante ? 3 : r.golesLocal === r.golesVisitante ? 1 : 0;
    const p = r.hechos.find((h) => h.tipo === 'tactica' && h.equipo === 'local');
    if (p) { act++; tras[0] += r.goles.filter((x) => x.equipo === 'local' && x.minuto > p.minuto).length; tras[1] += r.goles.filter((x) => x.equipo === 'visitante' && x.minuto > p.minuto).length; if (!ejemplo) ejemplo = r; }
    for (const h of r.hechos) { const t = textoAccion(h); if (t && /undefined|\{/.test(t)) malos++; }
    if (/undefined|\{/.test(r.resumen)) malos++;
  }
  console.log(`${nombre.padEnd(46)} pts A ${(pts / N).toFixed(2)} · goles ${(g[0] / N).toFixed(2)}-${(g[1] / N).toFixed(2)} · plan B ${(act / N * 100).toFixed(0)}%${act ? ` · después ${(tras[0] / act).toFixed(2)}-${(tras[1] / act).toFixed(2)}` : ''} · problemas ${malos}`);
  if (ej && ejemplo) console.log('   ', ejemplo.resumen, '\n   ', ejemplo.hechos.filter((h) => h.tipo === 'tactica').map(textoAccion).join(' | '));
}
mide('sin plan B (contra vs presión rival = gana)', { t: 'contra' }, { t: 'presion' });
mide('A autobús, rival presión (pierde pizarra)', { t: 'autobus' }, { t: 'presion' });
mide('  + plan B: perdiendo 61 → contra', { t: 'autobus', planB: { tactica: 'contra', cuando: 'perdiendo', minuto: 61, encaje: 60 } }, { t: 'presion' }, true);
mide('  + plan B: perdiendo 61 → posesión (peor)', { t: 'autobus', planB: { tactica: 'posesion', cuando: 'perdiendo', minuto: 61, encaje: 60 } }, { t: 'presion' }, true);
mide('A equilibrada vs equilibrada', {}, {});
mide('  + plan B: ganando 76 → autobús', { planB: { tactica: 'autobus', cuando: 'ganando', minuto: 76, encaje: 60 } }, {}, true);
mide('  + plan B: empatando 76 → presión', { planB: { tactica: 'presion', cuando: 'empatando', minuto: 76, encaje: 60 } }, {}, true);
mide('  + plan B: perdiendo 61 → presión (encaje 20)', { planB: { tactica: 'presion', cuando: 'perdiendo', minuto: 61, encaje: 20 } }, {});
mide('  + plan B: perdiendo 61 → presión (encaje 90)', { planB: { tactica: 'presion', cuando: 'perdiendo', minuto: 61, encaje: 90 } }, {});
mide('A posesión vs B presión (pierde pizarra)', { t: 'posesion' }, { t: 'presion' });
mide('  + plan B: perdiendo 61 → contra', { t: 'posesion', planB: { tactica: 'contra', cuando: 'perdiendo', minuto: 61, encaje: 60 } }, { t: 'presion' });
mide('  + plan B: perdiendo 61 → contra (encaje 90)', { t: 'posesion', planB: { tactica: 'contra', cuando: 'perdiendo', minuto: 61, encaje: 90 } }, { t: 'presion' });
mide('  + plan B: empatando 61 → contra', { t: 'posesion', planB: { tactica: 'contra', cuando: 'empatando', minuto: 61, encaje: 60 } }, { t: 'presion' });
