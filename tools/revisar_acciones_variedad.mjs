// Revisión del 6 dic: variedad de las frases de las acciones y repeticiones dentro de un partido. node tools/revisar_acciones_variedad.mjs
import { simularPartido } from '../src/logica/liga.js';
import { textoAccion } from '../src/logica/acciones.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const S = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL']; const ROL = [null, 'central', 'central', 'mixto', 'llegador', 'mixto', 'referencia'];
const j = (l, i, p, esp) => ({ id: `${l}${i}`, nombre: `${l}${p}${i}`, pos: p, posNatural: p, rol: ROL[i], ataque: ATR[p].ataque, media: 88, forma: 0, atributos: ATR[p], esp });
const eq = (l, t, esps = {}) => ({ id: l, nombre: l, puntuacion: 95, quimica: 8, formacion: '2-3-1', tactica: t, habilidades: {}, encaje: 60, moral: 50, jugadores: S.map((x, i) => j(l, i, x, esps[i])), suplentes: [j(l, 7, 'MC'), j(l, 8, 'DEF')] });
const T = ['presion', 'posesion', 'autobus', 'contra', 'equilibrada'];
const comoPorTac = {}; const textos = new Set(); let eventos = 0; const regateEsp = {}; const portero = {};
for (let i = 0; i < 6000; i++) {
  const tA = T[i % 5], tB = T[(i * 7) % 5];
  const r = simularPartido(eq('A', tA, { 6: [['regate', 1]] }), eq('B', tB), `n${i}`);
  for (const g of r.goles) {
    const t = g.equipo === 'local' ? tA : tB; (comoPorTac[t] ||= {}); comoPorTac[t][g.como] = (comoPorTac[t][g.como] || 0) + 1;
    if (g.equipo === 'local' && g.autor === 'ADEL6' && !g.jugada) regateEsp[g.como] = (regateEsp[g.como] || 0) + 1;
  }
  for (const x of [...r.goles.map((g) => ({ ...g, tipo: 'gol' })), ...r.hechos]) { const tx = textoAccion(x); if (tx) { eventos++; textos.add(tx.replace(/[AB](POR|DEF|MC|DEL)\d/g, 'X').replace(/\(\d+-\d+\)/, '')); } }
}
console.log('acciones narradas', eventos, '· frases distintas', textos.size);
for (const [t, m] of Object.entries(comoPorTac)) { const tot = Object.values(m).reduce((a, b) => a + b, 0); console.log(t.padEnd(12), Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${(v / tot * 100).toFixed(0)}%`).join(' · ')); }
const tot = Object.values(regateEsp).reduce((a, b) => a + b, 0); console.log('goles del DEL con regate:', Object.entries(regateEsp).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${(v / tot * 100).toFixed(0)}%`).join(' · '));
let conRep = 0; const N2 = 3000;
for (let i = 0; i < N2; i++) {
  const r = simularPartido(eq('A', T[i % 5]), eq('B', T[(i * 3) % 5]), `q${i}`);
  const vistos = new Set(); let rep = false;
  for (const x of [...r.goles.map((g) => ({ ...g, tipo: 'gol' })), ...r.hechos]) { const tx = textoAccion(x); if (!tx) continue; const k = tx.replace(/[AB](POR|DEF|MC|DEL)\d/g, 'X').replace(/\(\d+-\d+\)/, ''); if (vistos.has(k)) rep = true; vistos.add(k); }
  if (rep) conRep++;
}
console.log('partidos con alguna frase repetida:', (conRep / N2 * 100).toFixed(1) + '%');
