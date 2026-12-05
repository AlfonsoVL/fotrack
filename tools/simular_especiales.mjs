// Impacto de las habilidades especiales en el resultado (5 dic). node tools/simular_especiales.mjs (N=12000 por fila, ~1 min).
import { simularPartido } from '../src/logica/liga.js';
import { espSimulacion, ESPECIALISTAS } from '../src/logica/especialistas.js';
import { EFECTOS } from '../src/logica/especiales.js';

const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 92 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 },
  MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const SITIOS = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const jug = (lado, i, pos, esp = undefined, media = 88) => ({ id: `${lado}${i}`, nombre: `${lado}-${pos}${i}`, pos, posNatural: pos,
  ataque: ATR[pos].ataque, media, forma: 0, atributos: ATR[pos], esp });
function equipo(lado, { esps = {}, puntuacion = 95, tactica = 'equilibrada' } = {}) {
  return { id: lado, nombre: lado, puntuacion, quimica: 8, formacion: '2-3-1', tactica, habilidades: {}, encaje: 60, moral: 50,
    jugadores: SITIOS.map((p, i) => jug(lado, i, p, esps[i])), suplentes: [jug(lado, 7, 'MC', esps[7], 84), jug(lado, 8, 'DEF', esps[8], 84)] };
}
const N = Number(process.env.N || 12000);
function jugar(fA, fB, { semilla = 'x', alFinal = null } = {}) {
  let g = 0, e = 0, p = 0, gf = 0, gc = 0;
  for (let i = 0; i < N; i++) {
    const A = fA(), B = fB(); const loc = i % 2 === 0;
    const r = loc ? simularPartido(A, B, `${semilla}${i}`) : simularPartido(B, A, `${semilla}${i}`);
    const lado = loc ? 'local' : 'visitante';
    const ga = loc ? r.golesLocal : r.golesVisitante, gb = loc ? r.golesVisitante : r.golesLocal;
    gf += ga; gc += gb; if (ga > gb) g++; else if (ga < gb) p++; else e++;
    if (alFinal) alFinal(r, lado);
  }
  return { g: g / N, e: e / N, p: p / N, gf: gf / N, gc: gc / N, pts: (3 * g + e) / N };
}
// Curva de referencia: puntos por partido según la ventaja de puntuación (para traducir el efecto a «puntos de puntuación»)
const curva = [];
for (const d of [0, 1, 2, 3, 4, 6, 8]) curva.push([d, jugar(() => equipo('A', { puntuacion: 95 + d }), () => equipo('B'), { semilla: `c${d}|` }).pts]);
const equivale = (pts) => { for (let i = 1; i < curva.length; i++) { const [d0, p0] = curva[i - 1], [d1, p1] = curva[i]; if (pts <= p1) return d0 + ((pts - p0) / (p1 - p0)) * (d1 - d0); } return 8; };
const base = jugar(() => equipo('A'), () => equipo('B'), { semilla: 'b|' });
const fmt = (r) => `${(r.g * 100).toFixed(1)}/${(r.e * 100).toFixed(1)}/${(r.p * 100).toFixed(1)}  ${r.gf.toFixed(2)}-${r.gc.toFixed(2)}  ${r.pts.toFixed(3)} pts`;
console.log('N =', N, 'partidos por fila (mitad en casa)');
console.log('Curva: ' + curva.map(([d, p]) => `+${d}→${p.toFixed(3)}`).join('  '));
console.log('\nBASE (iguales, sin especialistas)  G/E/P %  goles  puntos');
console.log('  ' + fmt(base));
// Un especialista de cada efecto (principal), en su sitio natural
const sitioDe = { reflejos: 0, parapenaltis: 0, pies: 0, muro: 1, resistencia: 1, limpio: 6, liderazgo: 1, recuperador: 3, vision: 3, llegada: 3, centro: 4, cabeza: 1, penalti: 1, falta: 4, proteccion: 6, regate: 6, velocidad: 6, disparo: 6, remate: 6, decisivo: 6 };
const tactDe = { velocidad: 'contra', vision: 'posesion', recuperador: 'presion', pies: 'posesion' };
console.log('\nUN ESPECIALISTA (principal) frente a un rival igual sin especialistas');
const filas = [];
for (const ef of Object.keys(EFECTOS)) {
  const t = tactDe[ef] || 'equilibrada';
  const r = jugar(() => equipo('A', { esps: { [sitioDe[ef]]: [[ef, 1]] }, tactica: t }), () => equipo('B', { tactica: t }), { semilla: 'b|' });
  const b0 = t === 'equilibrada' ? base : jugar(() => equipo('A', { tactica: t }), () => equipo('B', { tactica: t }), { semilla: 'b|' });
  filas.push([ef, r.pts - b0.pts, equivale(base.pts + (r.pts - b0.pts)), r.gf - b0.gf, r.gc - b0.gc, t]);
}
filas.sort((a, b) => b[1] - a[1]);
for (const [ef, dp, eq, dgf, dgc, t] of filas) console.log(`  ${ef.padEnd(12)} ${dp >= 0 ? '+' : ''}${dp.toFixed(3)} pts  ≈ ${eq >= 0 ? '+' : ''}${eq.toFixed(1)} punt.  goles ${dgf >= 0 ? '+' : ''}${dgf.toFixed(2)} / ${dgc >= 0 ? '+' : ''}${dgc.toFixed(2)}${t !== 'equilibrada' ? `  (${t})` : ''}`);
// Onces reales con las habilidades del catálogo
const ids = (lista) => Object.fromEntries(lista.map((id, i) => [i, id ? espSimulacion(id) : undefined]));
const onces = {
  'Típico: 1 especialista (Villa)': [null, null, null, null, null, null, 'villa'],
  'Típico: 2 (Xavi, Villa)': [null, null, null, 'xavi-hernandez', null, null, 'villa'],
  'Bueno: 3 (Casillas, Xavi, Messi)': ['casillas', null, null, 'xavi-hernandez', null, null, 'lionel-messi'],
  'Galácticos: 7 (todos)': ['casillas', 'virgil-van-dijk', 'sergio-ramos', 'xavi-hernandez', 'n-golo-kante', 'iniesta', 'lionel-messi'],
  'Galácticos + 2 suplentes': ['casillas', 'virgil-van-dijk', 'sergio-ramos', 'xavi-hernandez', 'n-golo-kante', 'iniesta', 'lionel-messi', 'cristiano-ronaldo', 'carles-puyol'],
};
console.log('\nONCES CON HABILIDADES REALES frente a un rival igual sin especialistas (misma puntuación)');
for (const [nombre, lista] of Object.entries(onces)) {
  const r = jugar(() => equipo('A', { esps: ids(lista) }), () => equipo('B'), { semilla: 'b|' });
  console.log(`  ${nombre.padEnd(34)} ${fmt(r)}  ≈ +${equivale(r.pts).toFixed(1)} punt.`);
}
console.log('\nGALÁCTICOS contra GALÁCTICOS (los dos con 7): ' + fmt(jugar(() => equipo('A', { esps: ids(onces['Galácticos: 7 (todos)']) }), () => equipo('B', { esps: ids(onces['Galácticos: 7 (todos)']) }), { semilla: 'b|' })));
console.log('Galácticos (7) contra un rival SIN especialistas pero +3 de puntuación: ' + fmt(jugar(() => equipo('A', { esps: ids(onces['Galácticos: 7 (todos)']) }), () => equipo('B', { puntuacion: 98 }), { semilla: 'b|' })));
console.log('Galácticos (7) contra un rival SIN especialistas pero +6 de puntuación: ' + fmt(jugar(() => equipo('A', { esps: ids(onces['Galácticos: 7 (todos)']) }), () => equipo('B', { puntuacion: 101 }), { semilla: 'b|' })));
