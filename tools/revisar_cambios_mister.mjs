// Revisión del 6 dic: cuántos cambios hace cada míster y por qué, según táctica, marcador, cansancio y banquillo. node tools/revisar_cambios_mister.mjs
import { simularPartido } from '../src/logica/liga.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const S = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const j = (l, i, p, m = 88) => ({ id: `${l}${i}`, nombre: `${l}${p}${i}`, pos: p, posNatural: p, ataque: ATR[p].ataque, media: m, forma: 0, atributos: { ...ATR[p] } });
const eq = (l, o = {}) => ({ id: l, nombre: l, puntuacion: o.pu || 95, quimica: 8, formacion: '2-3-1', tactica: o.t || 'equilibrada', habilidades: o.hab || {}, encaje: 60, moral: 50, cansancio: o.cansancio || 0,
  jugadores: S.map((x, i) => j(l, i, x)), suplentes: o.sup || [j(l, 7, 'DEF', 85), j(l, 8, 'DEL', 85)] });
const N = 4000;
function mide(nombre, oA, oB) {
  const dist = [0, 0, 0]; const mot = {}; let g = [0, 0]; let res = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    const r = simularPartido(eq('A', oA), eq('B', oB), `${nombre}${i}`);
    g[0] += r.golesLocal; g[1] += r.golesVisitante; res[r.golesLocal > r.golesVisitante ? 0 : r.golesLocal === r.golesVisitante ? 1 : 2]++;
    const c = r.hechos.filter((h) => h.tipo === 'cambio' && h.equipo === 'local');
    dist[Math.min(2, c.length)]++;
    for (const h of c) mot[h.motivo] = (mot[h.motivo] || 0) + 1;
  }
  const pc = (x) => `${Math.round(x / N * 100)}%`;
  console.log(`${nombre.padEnd(30)} ${(g[0] / N).toFixed(2)}-${(g[1] / N).toFixed(2)} G/E/P ${res.map(pc).join('/')} · cambios A 0/1/2 ${dist.map(pc).join('/')} · ${Object.entries(mot).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / N).toFixed(2)}`).join(', ')}`);
}
mide('iguales', {}, {});
mide('A autobús', { t: 'autobus' }, {});
mide('A presión', { t: 'presion' }, {});
mide('A +10', { pu: 105 }, {});
mide('A +30', { pu: 125 }, {});
mide('A -20', { pu: 75 }, {});
mide('A entreno intenso', { cansancio: 1 }, {});
mide('A ataque 5', { hab: { ataque: 5 } }, {});
mide('A banquillo 2 medios', { sup: [j('A', 7, 'MC', 85), j('A', 8, 'MC', 85)] }, {});
