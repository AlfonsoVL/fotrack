// ¿Cambia el partido el plan B? Pareado: mismas semillas con y sin plan B
import { simularPartido } from '../src/logica/liga.js';
import { ventajaTactica } from '../src/logica/manager.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const S = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const TAC = ['presion', 'posesion', 'autobus', 'contra', 'equilibrada'];
const NOM = { presion: 'presión', posesion: 'posesión', autobus: 'autobús', contra: 'contra', equilibrada: 'equilib.' };
const j = (l, i, p, m = 88) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ataque: ATR[p].ataque, media: m, forma: 0, atributos: { ...ATR[p] } });
const eq = (l, t, planB = null, encB = 60) => ({ id: l, nombre: l, puntuacion: 95, quimica: 8, tactica: t, encaje: 60, moral: 50, planB: planB && { ...planB, encaje: encB },
  jugadores: S.map((x, k) => j(l, k, x)), suplentes: [j(l, 7, 'DEF', 85), j(l, 8, 'DEL', 85)] });
const N = 1500;
const pts = (r) => (r.golesLocal > r.golesVisitante ? 3 : r.golesLocal === r.golesVisitante ? 1 : 0);
const cache = new Map();
function base(a, b) { const k = `${a}|${b}`; if (!cache.has(k)) { let s = 0; for (let i = 0; i < N; i++) s += pts(simularPartido(eq('A', a), eq('B', b), `ef${i}`)); cache.set(k, s / N); } return cache.get(k); }
function con(a, b, plan, encB = 60) { let s = 0; let act = 0; for (let i = 0; i < N; i++) { const r = simularPartido(eq('A', a, plan, encB), eq('B', b), `ef${i}`); s += pts(r); if (r.hechos.some((h) => h.tipo === 'tactica')) act++; } return [s / N, act / N]; }
const filas = []; const ganancias = []; let mejoresIntuitivos = 0; let total = 0;
for (const a of TAC) for (const b of TAC) {
  const p0 = base(a, b);
  let mejor = null; let peor = null;
  for (const t of TAC) { if (t === a) continue; for (const cuando of ['perdiendo', 'empatando', 'ganando']) for (const minuto of [61, 76]) {
    const [p1, act] = con(a, b, { tactica: t, cuando, minuto });
    const x = { t, cuando, minuto, d: p1 - p0, act };
    ganancias.push(x);
    if (!mejor || x.d > mejor.d) mejor = x; if (!peor || x.d < peor.d) peor = x;
  } }
  total++; if (ventajaTactica(mejor.t, b) >= ventajaTactica(a, b) || mejor.d < 0.02) mejoresIntuitivos++;
  filas.push(`${NOM[a].padEnd(9)} vs ${NOM[b].padEnd(9)} pizarra ${String(ventajaTactica(a, b)).padStart(2)} · sin plan ${p0.toFixed(2)} pts · mejor: ${mejor.cuando} ${mejor.minuto}' → ${NOM[mejor.t]} ${mejor.d >= 0 ? '+' : ''}${mejor.d.toFixed(2)} (se activa ${(mejor.act * 100).toFixed(0)} %) · peor: ${peor.cuando} ${peor.minuto}' → ${NOM[peor.t]} ${peor.d.toFixed(2)}`);
}
console.log(filas.join('\n'));
const ds = ganancias.map((x) => x.d).sort((p, q) => p - q);
console.log(`\n${ganancias.length} planes B probados (${N} partidos cada uno): mediana ${ds[Math.floor(ds.length / 2)].toFixed(3)} pts · máx +${ds.at(-1).toFixed(2)} · mín ${ds[0].toFixed(2)} · el mejor plan B usa una táctica igual o mejor en la pizarra en ${mejoresIntuitivos}/${total} cruces`);
// encaje del plan B
const [e20] = con('posesion', 'presion', { tactica: 'contra', cuando: 'perdiendo', minuto: 61 }, 20);
const [e90] = con('posesion', 'presion', { tactica: 'contra', cuando: 'perdiendo', minuto: 61 }, 90);
console.log(`posesión vs presión, plan B perdiendo 61' → contra: sin plan ${base('posesion', 'presion').toFixed(2)} · encaje 20 ${e20.toFixed(2)} · encaje 90 ${e90.toFixed(2)}`);
