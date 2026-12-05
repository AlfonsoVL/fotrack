// Qué hace cada especialista en sí (goles, faltas, penaltis, tarjetas, cambios) por temporada de 18 jornadas (5 dic). node tools/simular_especialistas_individual.mjs
import { simularPartido } from '../src/logica/liga.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 92 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 },
  MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const SITIOS = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const jug = (lado, i, pos, esp, media = 88) => ({ id: `${lado}${i}`, nombre: `${lado}-${pos}${i}`, pos, posNatural: pos, ataque: ATR[pos].ataque, media, forma: 0, atributos: ATR[pos], esp });
const equipo = (lado, esps = {}) => ({ id: lado, nombre: lado, puntuacion: 95, quimica: 8, formacion: '2-3-1', tactica: 'equilibrada', habilidades: {}, encaje: 60, moral: 50,
  jugadores: SITIOS.map((p, i) => jug(lado, i, p, esps[i])), suplentes: [jug(lado, 7, 'MC', undefined, 84), jug(lado, 8, 'DEF', undefined, 84)] });
const N = 12000;
// Qué hace el especialista en sí: goles propios, faltas, penaltis, tarjetas, minutos
function medir(sitio, esp) {
  const c = { goles: 0, gFalta: 0, tFalta: 0, gPen: 0, tPen: 0, gCab: 0, amarillas: 0, rojas: 0, sale: 0, golesFin: 0, pSalvados: 0, pRival: 0 };
  for (const conEsp of [false, true]) {
    const k = conEsp ? 'con' : 'sin'; c[k] = { goles: 0, gFalta: 0, tFalta: 0, gPen: 0, tPen: 0, gCab: 0, amarillas: 0, rojas: 0, sale: 0, golesFin: 0, penRival: 0, penRivalGol: 0 };
    const x = c[k];
    for (let i = 0; i < N; i++) {
      const A = equipo('A', conEsp ? { [sitio]: esp } : {}); const B = equipo('B');
      const r = simularPartido(A, B, `i${i}`);
      const yo = `A-${SITIOS[sitio]}${sitio}`;
      for (const g of r.goles) {
        if (g.equipo === 'local' && g.autor === yo) { x.goles++; if (g.jugada === 'falta') x.gFalta++; if (g.jugada === 'penalti') x.gPen++; if (g.jugada === 'corner') x.gCab++; if (g.minuto > 75) x.golesFin++; }
        if (g.equipo === 'visitante' && g.jugada === 'penalti') { x.penRival++; x.penRivalGol++; }
      }
      for (const h of r.hechos) {
        if (h.equipo === 'local' && h.autor === yo) { if (h.tipo === 'falta_directa') x.tFalta++; if (h.tipo === 'penalti') x.tPen++; if (h.tipo === 'amarilla') x.amarillas++; if (h.tipo === 'roja') x.rojas++; }
        if (h.tipo === 'cambio' && h.equipo === 'local' && h.sale === yo) x.sale++;
        if (h.equipo === 'visitante' && h.tipo === 'penalti') x.penRival++;
      }
    }
  }
  return c;
}
const pct = (a, b) => (b ? `${(100 * a / b).toFixed(0)} %` : '—');
const por = (n) => (n / N * 38).toFixed(1); // por temporada de 38 partidos… mejor por 18 jornadas
const temp = (n) => (n / N * 18).toFixed(2);
const casos = [
  ['Messi (DEL): regate + falta', 6, [['regate', 1], ['falta', 0.5]]],
  ['Roberto Carlos (MC): falta principal', 4, [['falta', 1]]],
  ['Cristiano (DEL): cabeza + remate', 6, [['cabeza', 1], ['remate', 0.5]]],
  ['Gerd Müller (DEL): definición', 6, [['remate', 1]]],
  ['Lampard (MC): llegada', 3, [['llegada', 1]]],
  ['Hierro (DEF): penaltis + liderazgo', 1, [['penalti', 1], ['liderazgo', 0.5]]],
  ['Agüero (DEL): gol decisivo', 6, [['decisivo', 1]]],
  ['Lineker (DEL): juego limpio', 6, [['limpio', 1]]],
  ['Lineker-tipo (DEF): juego limpio', 1, [['limpio', 1]]],
  ['Zanetti (DEF): resistencia', 1, [['resistencia', 1]]],
  ['Casillas (POR): reflejos + parapenaltis', 0, [['reflejos', 1], ['parapenaltis', 0.5]]],
  ['Čech (POR): parapenaltis', 0, [['parapenaltis', 1]]],
];
console.log(`Por temporada de 18 jornadas (de ${N} partidos), el jugador sin habilidad → con habilidad`);
for (const [nombre, sitio, esp] of casos) {
  const { sin, con } = medir(sitio, esp);
  const l = [];
  l.push(`goles ${temp(sin.goles)} → ${temp(con.goles)}`);
  if (con.tFalta + con.gFalta + sin.gFalta) l.push(`faltas: ${temp(sin.gFalta)} → ${temp(con.gFalta)} goles (acierto ${pct(sin.gFalta, sin.gFalta + sin.tFalta)} → ${pct(con.gFalta, con.gFalta + con.tFalta)})`);
  if (con.tPen + con.gPen + sin.gPen) l.push(`penaltis: ${temp(sin.gPen + sin.tPen)} → ${temp(con.gPen + con.tPen)} tirados, acierto ${pct(sin.gPen, sin.gPen + sin.tPen)} → ${pct(con.gPen, con.gPen + con.tPen)}`);
  if (con.gCab || sin.gCab) l.push(`de córner ${temp(sin.gCab)} → ${temp(con.gCab)}`);
  if (esp[0][0] === 'decisivo') l.push(`goles del 76' al 90' ${temp(sin.golesFin)} → ${temp(con.golesFin)}`);
  if (esp[0][0] === 'limpio') l.push(`amarillas ${temp(sin.amarillas)} → ${temp(con.amarillas)}, rojas ${temp(sin.rojas)} → ${temp(con.rojas)}`);
  if (esp[0][0] === 'resistencia') l.push(`sustituido ${pct(sin.sale, N)} → ${pct(con.sale, N)} de los partidos`);
  if (sitio === 0) l.push(`penaltis del rival: acierto ${pct(sin.penRivalGol, sin.penRival)} → ${pct(con.penRivalGol, con.penRival)}`);
  console.log(`\n${nombre}\n  ${l.join('\n  ')}`);
}
