// Calibración general: todos con plan B al azar contra nadie con plan B (mismas semillas)
import { simularPartido } from '../src/logica/liga.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const S = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const TAC = ['presion', 'posesion', 'autobus', 'contra', 'equilibrada'];
const j = (l, i, p, m = 88) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ataque: ATR[p].ataque, media: m, forma: 0, atributos: { ...ATR[p] } });
const eq = (l, i, dif, plan) => { const t = TAC[(i * (l === 'A' ? 7 : 3)) % 5]; const tb = TAC[(i * 11 + (l === 'A' ? 1 : 2)) % 5];
  return { id: l, nombre: l, puntuacion: 95 + dif, quimica: 8, tactica: t, encaje: 60, moral: 50,
    planB: plan && tb !== t ? { tactica: tb, cuando: ['perdiendo', 'empatando', 'ganando'][i % 3], minuto: i % 2 ? 61 : 76, encaje: 60 } : null,
    jugadores: S.map((x, k) => j(l, k, x)), suplentes: [j(l, 7, 'DEF', 85), j(l, 8, 'DEL', 85)] }; };
const N = 10000;
for (const dif of [0, 10, 30]) for (const plan of [false, true]) {
  let g = [0, 0]; const res = [0, 0, 0]; let maxGoles = 0;
  for (let i = 0; i < N; i++) { const r = simularPartido(eq('A', i, dif, plan), eq('B', i, 0, plan), `cal${i}`); g[0] += r.golesLocal; g[1] += r.golesVisitante; res[r.golesLocal > r.golesVisitante ? 0 : r.golesLocal === r.golesVisitante ? 1 : 2]++; maxGoles = Math.max(maxGoles, r.golesLocal + r.golesVisitante); }
  console.log(`+${String(dif).padEnd(2)} ${plan ? 'con plan B' : 'sin plan B'} · goles ${(g[0] / N).toFixed(2)}-${(g[1] / N).toFixed(2)} · local/empate/visitante ${res.map((x) => (x / N * 100).toFixed(0)).join('/')} % · máximo ${maxGoles} goles`);
}
