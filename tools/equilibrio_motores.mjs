// Equilibrio del motor: liga de cromos (7 contra 7) y modo carrera (11 contra 11). node tools/equilibrio_motores.mjs
const raiz = process.argv[2] || new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { simularPartido, emparejar } = await import(`${raiz}/src/logica/liga.js`);
const { arbitroDe } = await import(`${raiz}/src/logica/condiciones.js`);
const CL = await import(`${raiz}/src/logica/carreraLiga.js`);
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 70, defensa: 40, porteria: 10 } };
const F7 = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const TAC = ['presion', 'posesion', 'autobus', 'contra', 'equilibrada', 'directo'];
const jug = (l, i, p, m) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ataque: ATR[p].ataque, media: m, forma: 0, atributos: { ...ATR[p] } });
const equipo7 = (l, punt, tactica = 'equilibrada', encaje = 60) => ({ id: l, nombre: l, puntuacion: punt, quimica: 8, formacion: '2-3-1', tactica, habilidades: {}, encaje, moral: 50,
  jugadores: F7.map((p, i) => jug(l, i, p, punt - 8)), suplentes: [jug(l, 7, 'DEF', punt - 11), jug(l, 8, 'DEL', punt - 11)] });
const pct = (n, t) => `${(100 * n / t).toFixed(1)} %`;
function serie(N, hacer) {
  const r = { g: 0, e: 0, p: 0, gl: 0, gv: 0, am: 0, ro: 0, les: 0, max: 0, cero: 0, mas6: 0, marc: {} };
  for (let i = 0; i < N; i += 1) {
    const x = hacer(i);
    r.gl += x.golesLocal; r.gv += x.golesVisitante; r.max = Math.max(r.max, x.golesLocal, x.golesVisitante);
    if (x.golesLocal > x.golesVisitante) r.g += 1; else if (x.golesLocal < x.golesVisitante) r.p += 1; else r.e += 1;
    if (x.golesLocal + x.golesVisitante === 0) r.cero += 1; if (x.golesLocal + x.golesVisitante >= 7) r.mas6 += 1;
    const k = `${x.golesLocal}-${x.golesVisitante}`; r.marc[k] = (r.marc[k] || 0) + 1;
    for (const h of x.hechos || []) { if (h.tipo === 'amarilla') r.am += 1; if (h.tipo === 'roja') r.ro += 1; if (h.tipo === 'lesion') r.les += 1; }
  }
  r.N = N; return r;
}
const linea = (t, r) => console.log(`${t.padEnd(34)} 1 ${pct(r.g, r.N).padStart(7)}  X ${pct(r.e, r.N).padStart(7)}  2 ${pct(r.p, r.N).padStart(7)}  goles ${(r.gl / r.N).toFixed(2)}-${(r.gv / r.N).toFixed(2)}  máx ${r.max}`);
const N = 6000; const cond = (i) => ({ estadio: 'normal', clima: 'despejado', arbitro: arbitroDe(`eq${i}`), espectadores: 15000, aforo: 30000 });

console.log('══ LIGA DE CROMOS (7 contra 7) ══');
const base = serie(N, (i) => simularPartido(equipo7('L', 100), equipo7('V', 100), `b${i}`, cond(i)));
linea('Iguales (100 vs 100)', base);
console.log(`   por partido: ${((base.gl + base.gv) / N).toFixed(2)} goles · ${(base.am / N).toFixed(2)} amarillas · ${(base.ro / N).toFixed(3)} rojas · ${(base.les / N).toFixed(3)} lesiones · 0-0 ${pct(base.cero, N)} · 7+ goles ${pct(base.mas6, N)}`);
console.log('   marcadores más repetidos:', Object.entries(base.marc).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k} ${pct(n, N)}`).join(' · '));
for (const d of [5, 10, 20, 30]) {
  const a = serie(N / 2, (i) => simularPartido(equipo7('L', 100 + d), equipo7('V', 100), `d${d}a${i}`, cond(i)));
  const b = serie(N / 2, (i) => simularPartido(equipo7('L', 100), equipo7('V', 100 + d), `d${d}b${i}`, cond(i)));
  const gana = a.g + b.p; const emp = a.e + b.e; const pier = a.p + b.g;
  console.log(`Mejor por +${String(d).padEnd(2)} (casa y fuera)        gana ${pct(gana, N).padStart(7)}  empata ${pct(emp, N).padStart(7)}  pierde ${pct(pier, N).padStart(7)}  goles ${((a.gl + b.gv) / N).toFixed(2)}-${((a.gv + b.gl) / N).toFixed(2)}  máx ${Math.max(a.max, b.max)}`);
}
console.log('\nTácticas (misma puntuación, encaje 60): puntos por partido de la fila contra la columna');
console.log(''.padEnd(13) + TAC.map((t) => t.slice(0, 8).padStart(9)).join('') + '    media');
const M = 1500; const medias = {};
for (const a of TAC) {
  let fila = a.padEnd(13); let suma = 0;
  for (const b of TAC) {
    let pts = 0;
    for (let i = 0; i < M; i += 1) {
      const casa = i % 2 === 0;
      const x = simularPartido(equipo7('L', 100, casa ? a : b), equipo7('V', 100, casa ? b : a), `t${a}${b}${i}`, cond(i));
      const mios = casa ? x.golesLocal : x.golesVisitante; const suyos = casa ? x.golesVisitante : x.golesLocal;
      pts += mios > suyos ? 3 : mios === suyos ? 1 : 0;
    }
    fila += (pts / M).toFixed(2).padStart(9); suma += pts / M;
  }
  medias[a] = suma / TAC.length; console.log(`${fila}${(suma / TAC.length).toFixed(2).padStart(9)}`);
}

console.log('\n══ MODO CARRERA (11 contra 11) ══');
// Ligas de 10 equipos generados (2 fuertes, 5 medios, 2 flojos + 1 medio de relleno), temporada de 18 jornadas
const T = 300; const acum = { g: 0, e: 0, p: 0, gl: 0, gv: 0, n: 0, am: 0, ro: 0, max: 0, cero: 0, mas6: 0 }; const puestos = { fuerte: [], medio: [], flojo: [] }; const ptsCampeon = []; const ptsUltimo = [];
let fallos = 0;
for (let t = 0; t < T; t += 1) {
  const rivales = CL.generarRivales(`liga${t}`, 4);
  const extra = { ...rivales.find((r) => r.nivel === 'medio'), id: 'rX', nombre: 'Equipo Décimo' };
  const equipos = [...rivales, extra]; const tabla = Object.fromEntries(equipos.map((e) => [e.id, { pts: 0, dg: 0, nivel: e.nivel }]));
  for (let n = 0; n < CL.JORNADAS; n += 1) {
    const { partidos } = emparejar(equipos.map((e) => ({ jugador: e.id })), n);
    for (const [a, b] of partidos.map((p) => [p[0].jugador, p[1].jugador])) {
      const A = equipos.find((e) => e.id === a); const B = equipos.find((e) => e.id === b);
      let x; try { x = simularPartido(CL.fichaRival(A, n, n + 1, `s${t}`), CL.fichaRival(B, n, n + 1, `s${t}`), `c${t}|${n}|${a}|${b}`, { estadio: 'normal', clima: 'despejado' }); } catch (e) { fallos += 1; if (fallos < 3) console.log('FALLO', e.message); continue; }
      acum.n += 1; acum.gl += x.golesLocal; acum.gv += x.golesVisitante; acum.max = Math.max(acum.max, x.golesLocal, x.golesVisitante);
      if (x.golesLocal + x.golesVisitante === 0) acum.cero += 1; if (x.golesLocal + x.golesVisitante >= 7) acum.mas6 += 1;
      for (const h of x.hechos || []) { if (h.tipo === 'amarilla') acum.am += 1; if (h.tipo === 'roja') acum.ro += 1; }
      if (x.golesLocal > x.golesVisitante) { acum.g += 1; tabla[a].pts += 3; } else if (x.golesLocal < x.golesVisitante) { acum.p += 1; tabla[b].pts += 3; } else { acum.e += 1; tabla[a].pts += 1; tabla[b].pts += 1; }
      tabla[a].dg += x.golesLocal - x.golesVisitante; tabla[b].dg += x.golesVisitante - x.golesLocal;
    }
  }
  const orden = Object.values(tabla).sort((p, q) => q.pts - p.pts || q.dg - p.dg);
  orden.forEach((f, i) => puestos[f.nivel].push(i + 1)); ptsCampeon.push(orden[0].pts); ptsUltimo.push(orden[9].pts);
}
const med = (l) => (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1);
console.log(`${T} temporadas · ${acum.n} partidos · fallos ${fallos}`);
console.log(`1 ${pct(acum.g, acum.n)}  X ${pct(acum.e, acum.n)}  2 ${pct(acum.p, acum.n)} · goles ${(acum.gl / acum.n).toFixed(2)}-${(acum.gv / acum.n).toFixed(2)} (${((acum.gl + acum.gv) / acum.n).toFixed(2)} por partido) · máx ${acum.max} · 0-0 ${pct(acum.cero, acum.n)} · 7+ goles ${pct(acum.mas6, acum.n)}`);
console.log(`amarillas ${(acum.am / acum.n).toFixed(2)} · rojas ${(acum.ro / acum.n).toFixed(3)} por partido`);
console.log(`puesto medio: fuertes ${med(puestos.fuerte)} · medios ${med(puestos.medio)} · flojos ${med(puestos.flojo)}`);
console.log(`campeón fuerte ${pct(puestos.fuerte.filter((x) => x === 1).length, T)} · medio ${pct(puestos.medio.filter((x) => x === 1).length, T)} · flojo ${pct(puestos.flojo.filter((x) => x === 1).length, T)} · puntos del campeón ${med(ptsCampeon)} · del último ${med(ptsUltimo)}`);
