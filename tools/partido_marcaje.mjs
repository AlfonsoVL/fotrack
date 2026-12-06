// Marcaje al hombre: cuánto pesa, a quién le sale a cuenta y qué cuesta
import { simularPartido } from '../src/logica/liga.js';
import { textoAccion } from '../src/logica/acciones.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const S = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const j = (l, i, p, m = 88, esp = null) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ataque: ATR[p].ataque, media: m, forma: 0, atributos: { ...ATR[p] }, ...(esp ? { esp } : {}) });
const eq = (l, o = {}) => ({ id: l, nombre: l, puntuacion: 95, quimica: 8, tactica: 'equilibrada', encaje: 60, moral: 50, marcaje: o.marcaje || null,
  jugadores: S.map((x, k) => (k === 6 && o.crack ? j(l, k, x, 96, o.crack) : j(l, k, x))), suplentes: [j(l, 7, 'DEF', 85), j(l, 8, 'DEL', 85)] });
const N = 8000;
function mide(nombre, oA, oB) {
  const m = { pts: 0, gA: 0, gB: 0, crack: 0, amaMarc: 0, rojaMarc: 0, golMarc: 0, cambioMarc: 0, roto: 0 };
  for (let i = 0; i < N; i++) {
    const r = simularPartido(eq('A', oA), eq('B', oB), `mc${i}`);
    m.pts += r.golesLocal > r.golesVisitante ? 3 : r.golesLocal === r.golesVisitante ? 1 : 0; m.gA += r.golesLocal; m.gB += r.golesVisitante;
    m.crack += r.goles.filter((g) => g.equipo === 'visitante' && g.autor === 'B DEL6').length;
    const marc = oA.marcaje ? `A ${S[+oA.marcaje.slice(1)]}${oA.marcaje.slice(1)}` : null;
    if (marc) {
      m.amaMarc += r.hechos.filter((h) => h.tipo === 'amarilla' && h.equipo === 'local' && h.autor === marc).length;
      m.rojaMarc += r.hechos.filter((h) => h.tipo === 'roja' && h.equipo === 'local' && h.autor === marc).length;
      m.golMarc += r.goles.filter((g) => g.equipo === 'local' && g.autor === marc).length;
      m.cambioMarc += r.hechos.filter((h) => h.tipo === 'cambio' && h.equipo === 'local' && h.sale === marc).length;
    }
    for (const x of [...r.goles, ...r.hechos]) { const t = textoAccion(x.tipo ? x : { ...x, tipo: 'gol' }); if (t && /undefined|\{/.test(t)) m.roto++; }
    if (/undefined|\{/.test(r.resumen)) m.roto++;
  }
  const f = (x) => (x / N).toFixed(2);
  console.log(`${nombre.padEnd(44)} pts A ${f(m.pts)} · ${f(m.gA)}-${f(m.gB)} · goles del 9 rival ${f(m.crack)}${oA.marcaje ? ` · marcador: amarillas ${f(m.amaMarc)}, rojas ${f(m.rojaMarc)}, goles ${f(m.golMarc)}, sustituido ${f(m.cambioMarc)}` : ''} · roto ${m.roto}`);
}
mide('sin marcaje (rival normal)', {}, {});
mide('central A1 marca (rival normal)', { marcaje: 'A1' }, {});
mide('sin marcaje (rival con crack: regate+remate)', {}, { crack: [['regate', 1], ['remate', 1]] });
mide('central A1 marca al crack', { marcaje: 'A1' }, { crack: [['regate', 1], ['remate', 1]] });
mide('medio A3 marca al crack', { marcaje: 'A3' }, { crack: [['regate', 1], ['remate', 1]] });
mide('delantero A6 marca al crack (mala idea)', { marcaje: 'A6' }, { crack: [['regate', 1], ['remate', 1]] });
