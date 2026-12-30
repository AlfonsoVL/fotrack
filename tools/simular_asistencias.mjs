// Asistencias (30 dic, logica/asistencias.js): cuántas hay, quién las da y cuánto cambian la nota y el MVP.
//   node tools/simular_asistencias.mjs [n=4000] [equipos.json]
// equipos.json = fichas de partido ({ nombre, puntuacion, formacion, tactica, encaje, jugadores, suplentes }). Sin él, inventados.
import fs from 'node:fs';
import { simularPartido } from '../src/logica/liga.js';
import { notasCompletas, notasPartido } from '../src/logica/notas.js';

const N = Number(process.argv[2]) || 4000; const archivo = process.argv[3];
let s = 7; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const ATR = { POR: [10, 45, 50, 90], DEF: [50, 62, 88, 8], MC: [76, 88, 64, 8], DEL: [90, 74, 38, 8] };
const ESP = { DEF: ['muro', 'cabeza', 'centro'], MC: ['vision', 'llegada', 'recuperador'], DEL: ['remate', 'regate', 'velocidad'] };
const jug = (e, i, pos) => { const [ataque, creacion, defensa, porteria] = ATR[pos].map((v) => Math.min(99, Math.round(v + rnd() * 14 - 7))); const nombre = `${e}-${pos}${i}`;
  return { id: nombre, nombre, pos, media: 90, forma: 0, ataque, atributos: { ataque, creacion, defensa, porteria }, esp: ESP[pos] && rnd() < 0.5 ? [[ESP[pos][Math.floor(rnd() * 3)], 1]] : [] }; };
const E = archivo ? JSON.parse(fs.readFileSync(archivo, 'utf8')) : Array.from({ length: 40 }, (_, e) => ({ nombre: `E${e}`, puntuacion: 98, formacion: '2-3-1', encaje: 80, moral: 50, habilidades: {},
  tactica: ['posesion', 'contra', 'presion', 'autobus', 'equilibrada', 'directo'][e % 6], jugadores: ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'].map((p, i) => jug(e, i, p)), suplentes: ['DEF', 'MC', 'DEL'].map((p, i) => jug(e, 7 + i, p)) }));
const suma = (o, k) => { o[k] = (o[k] || 0) + 1; };
const pc = (o) => { const t = Object.values(o).reduce((a, b) => a + b, 0); return Object.entries(o).map(([k, v]) => `${k} ${Math.round((100 * v) / t)} %`).join(' · '); };
let goles = 0; let con = 0; let nota = [0, 0]; let filas = 0; const por = {}; const mvp = {}; const pases = {}; const pj = {};
for (let i = 0; i < N; i += 1) {
  const a = E[Math.floor(rnd() * E.length)]; let b = a; while (b === a) b = E[Math.floor(rnd() * E.length)];
  const p = simularPartido({ ...structuredClone(a), id: 'L' }, { ...structuredClone(b), id: 'V' }, `asis${i}`);
  const de = { local: a, visitante: b }; const quien = (l, n) => [...de[l].jugadores, ...de[l].suplentes].find((j) => j?.nombre === n);
  for (const e of [a, b]) for (const j of e.jugadores) if (j.id) suma(pj, j.nombre);
  for (const g of p.goles) { goles += 1; if (g.asistencia) { con += 1; const j = quien(g.equipo, g.asistencia); suma(por, j?.pos); if (j?.id) suma(pases, g.asistencia); } }
  if (p.mvp) suma(mvp, quien(p.mvp.equipo, p.mvp.nombre)?.pos);
  for (const l of ['local', 'visitante']) { const x = { ...p, equipos: de }; for (const n of notasPartido(x, l)) { nota[0] += n.nota; filas += 1; } for (const n of notasCompletas(x, l)) nota[1] += n.nota; }
}
console.log(`${N} partidos · goles con asistencia ${((100 * con) / goles).toFixed(1)} % · las da: ${pc(por)}`);
console.log(`MVP: ${pc(mvp)} · nota media sin contarlas ${(nota[0] / filas).toFixed(2)}, con ellas ${(nota[1] / filas).toFixed(2)}`);
const L = Object.entries(pases).filter(([n]) => pj[n] >= N / 60).map(([n, x]) => [n, (x / pj[n]) * 18]).sort((x, y) => y[1] - x[1]);
console.log(`Asistencias en 18 partidos: ${L.slice(0, 8).map(([n, x]) => `${n} ${x.toFixed(1)}`).join(', ')} … mediana ${(L[L.length >> 1]?.[1] || 0).toFixed(1)}`);
