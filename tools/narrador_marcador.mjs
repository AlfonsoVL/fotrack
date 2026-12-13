// Frases de marcador del narrador (13 dic): en muchos partidos simulados, cuántas veces sale cada una por gol
// y que cuadran con el marcador (`jugadaMarcador` con los goles del partido tal como los guarda `simularPartido`).
import { simularPartido } from '../src/logica/liga.js';
import { jugadaMarcador, FRASES } from '../src/lib/narrador.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const FORM = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
let s0 = 777; const rnd = () => { s0 = (s0 * 1103515245 + 12345) % 2147483648; return s0 / 2147483648; };
const equipo = (l) => { const base = 78 + Math.floor(rnd() * 20); return { id: l, nombre: l, puntuacion: base + Math.floor(rnd() * 15), quimica: 8, formacion: '2-3-1', tactica: 'equilibrada', habilidades: {}, encaje: 50, moral: 50,
  jugadores: FORM.map((p, i) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ataque: ATR[p].ataque, media: base, forma: 0, atributos: ATR[p] })), suplentes: [] }; };
const N = 20000; const cuenta = {}; let goles = 0; const fallos = [];
for (let i = 0; i < N; i++) {
  const r = simularPartido(equipo('L'), equipo('V'), `narr${i}`);
  r.goles.forEach((g, k) => {
    goles++;
    const j = jugadaMarcador(r.goles, k);
    cuenta[j || 'sin frase'] = (cuenta[j || 'sin frase'] || 0) + 1;
    if (j && !FRASES[j]) fallos.push(['sin audios', j]);
    // comprobación con el marcador guardado
    const [a, b] = g.marcador.split('-').map(Number); const [m, s] = g.equipo === 'local' ? [a, b] : [b, a];
    const ok = j === 'empata' ? m === s : j === null ? (m > s + 1 || m < s) : m === s + 1;
    if (!ok) fallos.push([i, k, g.marcador, j]);
  });
}
console.log(`${N} partidos, ${goles} goles`);
for (const [k, v] of Object.entries(cuenta)) console.log(`  ${k}: ${v} (${(100 * v / goles).toFixed(1)} %)`);
console.log('fallos:', fallos.length, fallos.slice(0, 5));
