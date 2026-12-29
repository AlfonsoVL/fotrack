// ¿Gana siempre alguna colocación de la pizarra? (29 dic, logica/colocacion.js)
//   node tools/simular_colocacion.mjs factores [equipos.json]      → todas las colocaciones contra todos los rivales
//   node tools/simular_colocacion.mjs partidos <caso> [n] [equipos.json] → puntos por partido jugando de verdad
//     casos: serie | media (la mejor de media) | acierta (la mejor contra ese rival) | falla (la peor) | azar | sinmirar (la mejor contra otro rival)
// equipos.json = [{ f: formación, t: táctica, p: puntuación, enc: encaje, js: [{ pos, m: media, z: hueco }] }]. Sin él, inventados.
import fs from 'node:fs';
import { FORMACIONES, zonasDe, rolBase } from '../src/logica/equipo.js';
import { sitioColocacion, efectoColocacion } from '../src/logica/colocacion.js';
import { simularPartido } from '../src/logica/liga.js';

const [modo = 'factores', ...resto] = process.argv.slice(2);
const archivo = resto.find((x) => x.endsWith('.json'));
let s0 = 4321; const rnd = () => { s0 = (s0 * 1103515245 + 12345) % 2147483648; return s0 / 2147483648; };
const pick = (l) => l[Math.floor(rnd() * l.length)];
// Perfil medio de cada puesto con media 82 (atributos.js), llevado a la media de cada uno
const PERFIL = { POR: [8, 42, 46, 82], DEF: [44, 60, 82, 8], MC: [68, 82, 58, 8], DEL: [82, 66, 32, 8] };
const serieDe = (f) => FORMACIONES[f].map((s) => zonasDe(s).find((z) => z.defecto).id);
const jugador = (l, i, pos, m, z) => {
  const [ataque, creacion, defensa, porteria] = PERFIL[pos].map((v) => Math.max(5, Math.min(99, v + Math.round(m - 78))));
  return { id: `${l}${i}`, nombre: `${l}${i}`, pos, media: m, forma: 0, ataque, atributos: { ataque, creacion, defensa, porteria }, zona: z, rol: rolBase(z) };
};
const F = Object.keys(FORMACIONES);
const datos = archivo ? JSON.parse(fs.readFileSync(archivo, 'utf8')) : Array.from({ length: 60 }, () => {
  const f = pick(['2-3-1', '2-3-1', '2-2-2', '2-1-3', '3-2-1', '3-1-2']);
  return { f, t: pick(['posesion', 'posesion', 'contra', 'contra', 'presion', 'equilibrada', 'directo', 'autobus']), p: 100, enc: 90,
    js: FORMACIONES[f].map((s) => ({ pos: s.pos, m: 86 + Math.floor(rnd() * 14), z: pick([zonasDe(s).find((z) => z.defecto).id, pick(zonasDe(s)).id]) })) };
});
const equipo = (d, l, zonas = null) => ({ id: l, nombre: l, puntuacion: d.p, formacion: d.f, tactica: d.t, encaje: d.enc, moral: 50, habilidades: {},
  jugadores: d.js.map((j, i) => jugador(l, i, j.pos, j.m, zonas?.[i] || j.z || serieDe(d.f)[i])),
  suplentes: ['DEF', 'MC', 'DEL'].map((p, i) => jugador(l, 7 + i, p, 86, serieDe('2-3-1')[1])) });
const conCol = (e) => e.jugadores.map((j, i) => ({ ...j, col: sitioColocacion(e.formacion, i, j.zona) }));
const neto = (A, ta, B, tb) => Math.log(efectoColocacion(A, B, ta).factor) - Math.log(efectoColocacion(B, A, tb).factor);
/** Todas las colocaciones de una formación sin cambiar de rol (o una muestra). */
function colocaciones(f, max = 1500) {
  let l = [[]];
  FORMACIONES[f].forEach((s, i) => { const base = serieDe(f)[i]; const v = zonasDe(s).filter((z) => z.rol === base).map((z) => z.id); l = l.flatMap((a) => v.map((z) => [...a, z])); });
  return l.length > max ? l.filter(() => rnd() < max / l.length) : l;
}
const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const pc = (x) => `${(100 * x).toFixed(1)} %`;

if (modo === 'factores') {
  // Ventaja neta = lo que suben tus ocasiones menos lo que suben las del rival
  const rivales = datos.map((d) => [conCol(equipo(d, 'V')), d.t]);
  const receta = {};
  for (const f of F) for (const t of ['posesion', 'contra']) {
    const mio = { f, t, p: 100, enc: 90, js: FORMACIONES[f].map((s) => ({ pos: s.pos, m: 93 })) };
    const mejor = Array(rivales.length).fill(-9); const quien = [];
    const todas = colocaciones(f, 700).map((z) => {
      const A = conCol(equipo(mio, 'L', z)); const v = rivales.map(([R, tr]) => neto(A, t, R, tr));
      v.forEach((x, i) => { if (x > mejor[i]) { mejor[i] = x; quien[i] = z.join(); } });
      return { z, m: media(v), min: Math.min(...v), pierde: v.filter((x) => x < -0.001).length / v.length };
    }).sort((a, b) => b.m - a.m);
    const S = conCol(equipo(mio, 'L', serieDe(f))); const serie = media(rivales.map(([R, tr]) => neto(S, t, R, tr)));
    console.log(`${f} ${t}: de serie ${pc(serie)} · la mejor de media ${pc(todas[0].m)} (sale mal contra el ${pc(todas[0].pierde)} de rivales; peor, ${pc(todas[0].min)}) · la peor de media ${pc(todas.at(-1).m)} · acertando siempre ${pc(media(mejor))} con ${new Set(quien).size} colocaciones distintas`);
    console.log(`   ${todas[0].z.join(' ')}`);
    receta[f] ||= todas[0].z;
  }
  // Y si todos copian la mejor de media, ¿sigue compensando?
  const copiones = datos.map((d) => [conCol(equipo(d, 'V', receta[d.f])), d.t]);
  for (const f of F) {
    const mio = { f, t: 'posesion', p: 100, enc: 90, js: FORMACIONES[f].map((s) => ({ pos: s.pos, m: 93 })) };
    const v = (z) => { const A = conCol(equipo(mio, 'L', z)); return media(copiones.map(([R, t]) => neto(A, 'posesion', R, t))); };
    const l = colocaciones(f, 700).map((z) => [v(z), z]).sort((a, b) => b[0] - a[0]);
    console.log(`si todos la copian, ${f}: la copiada ${pc(v(receta[f]))}, de serie ${pc(v(serieDe(f)))}, la mejor entonces ${pc(l[0][0])} (${l[0][1].join(' ')})`);
  }
} else {
  const caso = resto[0]; const n = Number(resto.find((x) => /^\d+$/.test(x))) || 20000;
  // Cada equipo juega en su sitio contra rivales al azar, con la misma puntuación para los dos (solo cuenta la pizarra)
  const cache = new Map();
  const elegida = (d, r) => {
    if (caso === 'serie') return serieDe(d.f);
    const k = `${datos.indexOf(d)}|${caso === 'media' || caso === 'azar' ? '' : datos.indexOf(r)}`;
    if (caso === 'azar') return pick(colocaciones(d.f, 9999));
    if (cache.has(k)) return cache.get(k);
    const rs = (caso === 'media' ? datos : [r]).map((x) => [conCol(equipo(x, 'V')), x.t]);
    const l = colocaciones(d.f, 300).map((z) => { const A = conCol(equipo(d, 'L', z)); return [media(rs.map(([R, t]) => neto(A, d.t, R, t))), z]; }).sort((a, b) => b[0] - a[0]);
    const z = (caso === 'falla' ? l.at(-1) : l[0])[1];
    cache.set(k, z); return z;
  };
  const muestra = datos.slice(0, 24);
  let pts = 0; let gf = 0; let gc = 0;
  for (let i = 0; i < n; i += 1) {
    const a = i % muestra.length; const b = (a + 1 + (Math.floor(i / muestra.length) % 6)) % muestra.length;
    const d = { ...muestra[a], p: 100 }; const r = { ...muestra[b], p: 100 };
    const objetivo = caso === 'sinmirar' ? muestra[(b + 11) % muestra.length] : muestra[b];
    const yo = equipo(d, 'A', elegida(muestra[a], objetivo)); const el = equipo(r, 'B');
    const casa = Math.floor(i / (muestra.length * 6)) % 2 === 0;
    const p = casa ? simularPartido(yo, el, `c${i}`) : simularPartido(el, yo, `c${i}`);
    const [x, y] = casa ? [p.golesLocal, p.golesVisitante] : [p.golesVisitante, p.golesLocal];
    gf += x; gc += y; pts += x > y ? 3 : x === y ? 1 : 0;
  }
  console.log(`${caso.padEnd(9)} ${n} partidos: ${(pts / n).toFixed(3)} puntos, ${(gf / n).toFixed(3)}-${(gc / n).toFixed(3)} goles`);
}
