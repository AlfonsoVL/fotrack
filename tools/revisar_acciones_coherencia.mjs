// Revisión del 6 dic: cuánto responden goles, faltas, tarjetas y paradas a táctica, moral, entrenador, cansancio y portero. node tools/revisar_acciones_coherencia.mjs
import { simularPartido } from '../src/logica/liga.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const S = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const j = (l, i, p, o = {}) => ({ id: `${l}${i}`, nombre: `${l}${p}${i}`, pos: p, posNatural: p, ataque: ATR[p].ataque, media: 88, forma: 0, atributos: { ...ATR[p], ...(p === 'POR' && o.porteria ? { porteria: o.porteria } : {}) } });
const eq = (l, o = {}) => ({ id: l, nombre: l, puntuacion: 95, quimica: 8, formacion: '2-3-1', tactica: o.t || 'equilibrada', habilidades: o.hab || {}, encaje: o.encaje ?? 60, moral: o.moral ?? 50, cansancio: o.cansancio || 0,
  jugadores: S.map((x, i) => j(l, i, x, o)), suplentes: [j(l, 7, 'MC'), j(l, 8, 'DEF')] });
const N = 4000;
function mide(nombre, oA, oB) {
  const m = { gA: 0, gB: 0, tramoA: [0, 0, 0, 0, 0, 0], faltasA: 0, amaA: 0, paradasB: 0, fallosB: 0, ocA: 0, rojasA: 0, amaUltimoPerdiendoA: 0, cambiosA: 0 };
  for (let i = 0; i < N; i++) {
    const r = simularPartido(eq('A', oA), eq('B', oB), `${nombre}${i}`);
    m.gA += r.golesLocal; m.gB += r.golesVisitante;
    for (const g of r.goles) if (g.equipo === 'local') m.tramoA[Math.min(5, Math.floor((g.minuto - 1) / 15))]++;
    m.faltasA += r.estadisticas.faltas?.[0] || 0;
    for (const h of r.hechos) {
      if (h.equipo === 'local' && h.tipo === 'amarilla') { m.amaA++; if (h.minuto > 75) { const gl = r.goles.filter((g) => g.minuto < h.minuto); if (gl.filter((g) => g.equipo === 'local').length < gl.filter((g) => g.equipo === 'visitante').length) m.amaUltimoPerdiendoA++; } }
      if (h.equipo === 'local' && h.tipo === 'roja') m.rojasA++;
      if (h.equipo === 'local' && h.tipo === 'cambio') m.cambiosA++;
      if (h.equipo === 'visitante' && ['parada', 'palo', 'fuera'].includes(h.tipo)) { m.fallosB++; if (h.tipo === 'parada') m.paradasB++; }
      if (h.equipo === 'local' && ['parada', 'palo', 'fuera'].includes(h.tipo)) m.ocA++;
    }
  }
  const f = (x) => (x / N).toFixed(2);
  console.log(`${nombre.padEnd(34)} goles A ${f(m.gA)}-${f(m.gB)} · ocasiones falladas A ${f(m.ocA)} · faltas A ${f(m.faltasA)} · amarillas A ${f(m.amaA)} · rojas A ${f(m.rojasA)} · paradas/fallos B ${(m.paradasB / m.fallosB * 100).toFixed(0)}% · cambios A ${f(m.cambiosA)} · goles A por tramo ${m.tramoA.map((x) => (x / m.gA * 100).toFixed(0)).join('/')}%`);
}
mide('base (iguales)', {}, {});
for (const t of ['presion', 'posesion', 'autobus', 'contra']) mide(`A ${t} vs equilibrada`, { t }, {});
mide('A contra vs B presion', { t: 'contra' }, { t: 'presion' });
mide('A presion encaje 30 (no llega)', { t: 'presion', encaje: 30 }, {});
mide('A moral 85 vs B 50', { moral: 85 }, {});
mide('A moral 15 vs B 50', { moral: 15 }, {});
mide('A ataque 5 (entrenador)', { hab: { ataque: 5 } }, {});
mide('A cansancio (entreno intenso)', { cansancio: 1 }, {});
mide('B portero 60 (A tira)', {}, { porteria: 60 });
mide('B portero 99 (A tira)', {}, { porteria: 99 });
function encajados(nombre, oA, oB) {
  const t = [0, 0, 0, 0, 0, 0]; let tot = 0;
  for (let i = 0; i < N; i++) { const r = simularPartido(eq('A', oA), eq('B', oB), `${nombre}${i}`); for (const g of r.goles) if (g.equipo === 'visitante') { t[Math.min(5, Math.floor((g.minuto - 1) / 15))]++; tot++; } }
  console.log(`${nombre.padEnd(34)} encaja A ${(tot / N).toFixed(2)} · por tramo ${t.map((x) => (x / N).toFixed(3)).join(' / ')}`);
}
encajados('A fresco', {}, {});
encajados('A cansancio intenso', { cansancio: 1 }, {});
encajados('A presion encaje 30', { t: 'presion', encaje: 30 }, {});
