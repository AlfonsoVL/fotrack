// Árbitro y afición: cuánto cambian tarjetas, penaltis, rojas y la ventaja de campo; calibración con todo junto
import { simularPartido } from '../src/logica/liga.js';
import { arbitroDe } from '../src/logica/condiciones.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const S = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const j = (l, i, p, m = 88) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ataque: ATR[p].ataque, media: m, forma: 0, atributos: { ...ATR[p] } });
const eq = (l, o = {}) => ({ id: l, nombre: l, puntuacion: 95 + (o.dif || 0), quimica: 8, tactica: o.t || 'equilibrada', encaje: 60, moral: 50,
  jugadores: S.map((x, k) => j(l, k, x)), suplentes: [j(l, 7, 'DEF', 85), j(l, 8, 'DEL', 85)] });
const N = 10000;
function mide(nombre, cond, oA = {}, oB = {}) {
  const m = { res: [0, 0, 0], g: [0, 0], ama: 0, roja: 0, pen: 0, prot: 0, tardeL: 0 };
  for (let i = 0; i < N; i++) {
    const c = typeof cond === 'function' ? cond(i) : cond;
    const r = simularPartido(eq('A', oA), eq('B', oB), `aa${i}`, c);
    m.res[r.golesLocal > r.golesVisitante ? 0 : r.golesLocal === r.golesVisitante ? 1 : 2]++; m.g[0] += r.golesLocal; m.g[1] += r.golesVisitante;
    m.ama += r.hechos.filter((h) => h.tipo === 'amarilla').length; m.roja += r.hechos.filter((h) => h.tipo === 'roja').length;
    m.pen += r.hechos.filter((h) => h.tipo === 'penalti').length + r.goles.filter((g) => g.jugada === 'penalti').length;
    m.prot += r.hechos.filter((h) => h.tipo === 'cambio' && /amonestado/.test(h.motivo)).length;
    m.tardeL += r.goles.filter((g) => g.equipo === 'local' && g.minuto >= 76).length;
  }
  const f = (x) => (x / N).toFixed(2); const pc = (x) => Math.round(x / N * 100);
  console.log(`${nombre.padEnd(36)} ${f(m.g[0])}-${f(m.g[1])} · L/E/V ${m.res.map(pc).join('/')} % · amarillas ${f(m.ama)} · rojas ${f(m.roja)} · penaltis ${f(m.pen)} · cambios por amonestado ${f(m.prot)} · goles del local 76-90 ${f(m.tardeL)}`);
}
const arb = (estilo) => ({ estadio: 'normal', clima: 'despejado', arbitro: { nombre: 'X', estilo } });
mide('sin árbitro ni público', null);
for (const e of ['tarjetero', 'normal', 'permisivo']) mide(`árbitro ${e}`, arb(e));
mide(`árbitro tarjetero, A presión`, arb('tarjetero'), { t: 'presion' });
mide(`árbitro permisivo, A presión`, arb('permisivo'), { t: 'presion' });
const pub = (o) => ({ estadio: 'normal', clima: 'despejado', espectadores: Math.round(30000 * o), aforo: 30000 });
for (const o of [0.1, 0.25, 0.4, 0.6, 1]) mide(`grada al ${o * 100} %`, pub(o));
console.log('— todo junto (árbitro al azar y público al azar), por diferencia de puntuación');
const todo = (i) => ({ estadio: 'normal', clima: 'despejado', arbitro: arbitroDe(`aa${i}`), espectadores: Math.round(30000 * (0.1 + ((i * 7919) % 90) / 100)), aforo: 30000 });
for (const dif of [0, 10, 30]) { mide(`+${dif} sin nada`, null, { dif }); mide(`+${dif} con árbitro y público`, todo, { dif }); }
