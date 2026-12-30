// Simulación de comprobación del plan B: invariantes en muchos partidos al azar
import { simularPartido, CAMBIOS_MISTER, LINEA_PLAN_B } from '../src/logica/liga.js';
import { canteranosBanca, zonasDe, rolBase, FORMACIONES } from '../src/logica/equipo.js';
import { textoAccion } from '../src/logica/acciones.js';
import { cumplePlanB, planBLimpio } from '../src/logica/manager.js';
import { arbitroDe } from '../src/logica/condiciones.js';
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const FORM = [['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'], ['POR', 'DEF', 'DEF', 'DEF', 'MC', 'MC', 'DEL'], ['POR', 'DEF', 'DEF', 'MC', 'MC', 'DEL', 'DEL']];
const TAC = ['presion', 'posesion', 'autobus', 'contra', 'equilibrada', 'directo'];
const CUANDO = ['perdiendo', 'empatando', 'ganando'];
let s0 = 12345; const rnd = () => { s0 = (s0 * 1103515245 + 12345) % 2147483648; return s0 / 2147483648; };
const pick = (l) => l[Math.floor(rnd() * l.length)];
const j = (l, i, p, m) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ataque: ATR[p].ataque, media: m, forma: Math.floor(rnd() * 9) - 4, atributos: { ...ATR[p], porteria: p === 'POR' ? 60 + Math.floor(rnd() * 40) : 10 } });
function equipo(l) {
  const t = pick(TAC);
  const plan = rnd() < 0.7 ? planBLimpio({ tactica: pick(TAC), cuando: pick(CUANDO), minuto: pick([61, 76]) }, t) : null;
  const n = Math.floor(rnd() * 5);
  const base = 78 + Math.floor(rnd() * 20);
  return { id: l, nombre: l === 'L' ? 'Locales' : 'Visitantes', puntuacion: base + 5 + Math.floor(rnd() * 10), quimica: 8, formacion: '2-3-1', tactica: t,
    habilidades: { ataque: Math.floor(rnd() * 6), defensa: Math.floor(rnd() * 6), contra: Math.floor(rnd() * 4), libreta: Math.floor(rnd() * 6), fisico: Math.floor(rnd() * 6), balon: Math.floor(rnd() * 6) }, familiaridad: 40 + Math.floor(rnd() * 61), encaje: Math.floor(rnd() * 100), moral: Math.floor(rnd() * 100),
    cansancio: rnd() < 0.2 ? 1 : 0, marcaje: rnd() < 0.4 ? `${l}${1 + Math.floor(rnd() * 6)}` : null, planB: plan ? { ...plan, encaje: Math.floor(rnd() * 100) } : null,
    jugadores: pick(FORM).map((p, i) => j(l, i, p, base + Math.floor(rnd() * 8))),
    suplentes: (n === 0 ? [] : [j(l, 7, pick(['DEF', 'MC', 'DEL', 'POR']), base - 3), ...(n >= 2 ? [j(l, 8, pick(['DEF', 'MC', 'DEL']), base - 4)] : []), ...(n >= 3 ? [j(l, 9, pick(['DEF', 'MC', 'DEL']), base - 4)] : []), ...(n === 4 ? [j(l, 10, pick(['DEF', 'MC', 'DEL', 'POR']), base - 4)] : [])])
      .concat(rnd() < 0.5 ? canteranosBanca(Array(n).fill({ pos: 'MC' })).map(({ nombre, pos, media }) => ({ nombre, cantera: true, pos, ataque: 45, media })) : []) }; // la mitad, completado con canteranos (28 dic)
}
/** Dos de cada tres equipos, con las fichas movidas en la pizarra (29 dic, colocacion.js). */
function colocado(e) {
  const f = Object.keys(FORMACIONES).find((k) => FORMACIONES[k].map((s) => s.pos).join() === e.jugadores.map((x) => x.pos).join());
  if (rnd() < 0.34) return e;
  return { ...e, formacion: f, jugadores: e.jugadores.map((x, i) => { const zona = pick(zonasDe(FORMACIONES[f][i])).id; return { ...x, zona, rol: rolBase(zona) }; }) };
}
const N = 50000; const fallos = {}; const mal = (k, ej) => { fallos[k] = fallos[k] || { n: 0, ej }; fallos[k].n++; };
let porPlanB = 0; let conPlan = 0; let activados = 0; let porCond = {};
for (let i = 0; i < N; i++) {
  const L = colocado(equipo('L')); const V = colocado(equipo('V'));
  let r;
  const aforo = pick([18000, 30000, 42000]);
  const cond = rnd() < 0.8 ? { estadio: 'normal', clima: pick(['despejado', 'lluvia', 'calor', 'frio', 'viento']), arbitro: arbitroDe(`inv${i}`), espectadores: Math.round(aforo * (0.05 + rnd() * 0.95)), aforo } : null;
  try { r = simularPartido(L, V, `inv${i}`, cond); } catch (e) { mal('excepción', String(e)); continue; }
  // marcador
  if (r.goles.filter((g) => g.equipo === 'local').length !== r.golesLocal || r.goles.filter((g) => g.equipo === 'visitante').length !== r.golesVisitante) mal('marcador', i);
  const difEn = (lado, min) => { let d = 0; for (const g of r.goles) if (g.minuto < min) d += g.equipo === lado ? 1 : -1; return d; };
  for (const [lado, e] of [['local', L], ['visitante', V]]) {
    const ts = r.hechos.filter((h) => h.tipo === 'tactica' && h.equipo === lado);
    if (e.planB) conPlan++;
    if (ts.length > 1) mal('más de un plan B', i);
    if (!e.planB && ts.length) mal('plan B sin tenerlo', i);
    if (e.planB) {
      const desde = e.planB.minuto; // el plan mira el marcador al empezar su tramo
      const cumple = cumplePlanB(e.planB, difEn(lado, desde));
      const k = `${e.planB.cuando} ${desde}`; porCond[k] = porCond[k] || [0, 0]; porCond[k][0]++; if (ts.length) porCond[k][1]++;
      if (cumple && !ts.length) mal('no se activó cumpliéndose', i);
      if (!cumple && ts.length) mal('se activó sin cumplirse', { i, plan: e.planB, dif: difEn(lado, desde) });
      if (ts.length) {
        activados++;
        const h = ts[0];
        if (h.minuto < desde || h.minuto > desde + 1) mal('minuto del plan B', h.minuto);
        if (h.a !== e.planB.tactica || h.de !== e.tactica || h.a === h.de) mal('táctica del plan B', h);
      }
    }
  }
  // minutos coherentes con cambios y rojas
  const eventos = [...r.goles.map((g) => ({ ...g, tipo: 'gol' })), ...r.hechos];
  for (const c of r.hechos.filter((h) => h.tipo === 'cambio')) {
    if (eventos.some((x) => x.equipo === c.equipo && x.autor === c.entra && x.minuto < c.minuto)) mal('suplente actúa antes de entrar', i);
    if (eventos.some((x) => x.equipo === c.equipo && x.autor === c.sale && x.minuto > c.minuto)) mal('sustituido actúa después', i);
  }
  for (const ro of r.hechos.filter((h) => h.tipo === 'roja')) {
    if (eventos.some((x) => x !== ro && x.equipo === ro.equipo && x.autor === ro.autor && x.minuto > ro.minuto)) mal('expulsado actúa después', i);
    if (r.hechos.some((x) => x.tipo === 'cambio' && x.equipo === ro.equipo && x.sale === ro.autor && x.minuto > ro.minuto)) mal('cambian a un expulsado', i);
  }
  // asistencias (30 dic): de un compañero que estaba en el campo, nunca de penalti, de falta ni del propio goleador
  for (const g of r.goles) if (g.asistencia) {
    const suyos = r.hechos.filter((h) => h.equipo === g.equipo); const e = g.equipo === 'local' ? L : V;
    if (g.asistencia === g.autor) mal('se asiste a sí mismo', i);
    if (['penalti', 'falta'].includes(g.jugada)) mal('asistencia de penalti o falta', i);
    if (![...e.jugadores, ...e.suplentes].some((j) => j.nombre === g.asistencia)) mal('asistente que no es del equipo', i);
    if (e.suplentes.some((j) => j.nombre === g.asistencia) && !suyos.some((h) => h.tipo === 'cambio' && h.entra === g.asistencia && h.minuto <= g.minuto)) mal('asiste sin haber entrado', i);
    if (suyos.some((h) => ((h.tipo === 'cambio' && h.sale === g.asistencia) || (h.tipo === 'roja' && h.autor === g.asistencia)) && h.minuto < g.minuto)) mal('asiste después de salir', i);
  }
  for (const lado of ['local', 'visitante']) {
    const e = lado === 'local' ? L : V;
    if (r.hechos.filter((h) => h.tipo === 'cambio' && h.equipo === lado).length > e.suplentes.length) mal('más cambios que suplentes', i);
    const suyos = r.hechos.filter((h) => h.tipo === 'cambio' && h.equipo === lado);
    if (suyos.filter((h) => h.motivo !== 'lesion').length > CAMBIOS_MISTER.maximo) mal('más de tres cambios', i);
    // hombre por hombre (30 dic): solo cambian de línea la lesión, el portero expulsado y el plan B (una vez)
    const sitio = new Map(e.jugadores.map((x) => [x.nombre, x.pos])); const pos = new Map(e.suplentes.map((x) => [x.nombre, x.pos]));
    const plan = r.hechos.find((h) => h.tipo === 'tactica' && h.equipo === lado);
    if (suyos.filter((h) => h.dibujo).length > 1) mal('dos cambios de dibujo', i);
    for (const h of suyos) {
      const de = sitio.get(h.sale); const a = pos.get(h.entra); const libre = h.motivo === 'lesion' || h.motivo === 'portero';
      if (h.motivo === 'plan B') {
        porPlanB++;
        if (!plan || a !== LINEA_PLAN_B[plan.a] || a === de || h.dibujo !== `${de}>${a}` || h.minuto < plan.minuto || h.minuto > plan.minuto + 2) mal('cambio del plan B', { h, plan });
        const [gf, gc] = [lado, lado === 'local' ? 'visitante' : 'local'].map((l) => r.goles.filter((g) => g.equipo === l && g.minuto < (plan.minuto < 70 ? 61 : 76)).length); // se decide al empezar el tramo
        const sube = ['DEF', 'MC', 'DEL'].indexOf(a) > ['DEF', 'MC', 'DEL'].indexOf(de);
        if ((gf < gc && !sube) || (gf > gc && sube)) mal('plan B contra el marcador', { h, gf, gc });
      } else if (!libre && (a !== de || h.dibujo)) mal('cambio de otra línea', { h, de, a });
      sitio.set(h.entra, h.motivo === 'plan B' ? a : de);
    }
  }
  // marcaje: como mucho uno por equipo, en el minuto 0, del marcador pedido (si es de campo) al mejor de campo del rival
  for (const [lado, e, o] of [['local', L, V], ['visitante', V, L]]) {
    const todos = r.hechos.filter((h) => h.tipo === 'marcaje' && h.equipo === lado);
    const ms = todos.filter((h) => !h.libre);
    const pedido = e.marcaje && e.jugadores.find((x) => x.id === e.marcaje && x.pos !== 'POR');
    const [mejor, segundo] = o.jugadores.filter((x) => x.pos !== 'POR').sort((a, b) => b.media - a.media || b.ataque - a.ataque);
    const estrella = mejor && (mejor.media >= (segundo?.media || 0) + 3 || (mejor.esp || []).length > 0);
    if (todos.length > 1 || (!!pedido !== !!todos.length)) mal('marcaje: cuántos', { i, todos, marcaje: e.marcaje });
    if (pedido && (!!ms.length !== !!estrella)) mal('marcaje: estrella clara', { i, mejor: mejor?.media, segundo: segundo?.media });
    if (ms.length) {
      const m = ms[0];
      if (m.minuto !== 0 || m.autor !== pedido.nombre || m.objetivo !== mejor.nombre) mal('marcaje: quién', m);
    }
    for (const h of r.hechos.filter((x) => (x.tipo === 'amarilla' || x.tipo === 'roja') && x.marca && x.equipo === lado)) if (!ms.length) mal('tarjeta de marcaje sin marcaje', h);
  }
  // árbitro y público en las condiciones guardadas
  if (cond && (r.condiciones?.arbitro?.nombre !== cond.arbitro.nombre || r.condiciones?.espectadores !== cond.espectadores)) mal('condiciones', r.condiciones);
  // lesiones: el lesionado no hace nada después; entra un suplente en ese minuto o, sin cambios, el equipo se queda con uno menos
  for (const le of r.hechos.filter((h) => h.tipo === 'lesion')) {
    if (eventos.some((x) => x !== le && x.equipo === le.equipo && x.autor === le.autor && x.minuto > le.minuto)) mal('lesionado actúa después', le);
    const c = r.hechos.find((h) => h.tipo === 'cambio' && h.motivo === 'lesion' && h.equipo === le.equipo && h.sale === le.autor);
    if (!!c === !!le.sinCambio) mal('lesión: cambio', le);
    if (c && c.minuto !== le.minuto) mal('lesión: minuto del cambio', { le, c });
    const e = le.equipo === 'local' ? L : V;
    if (le.sinCambio && r.hechos.filter((h) => h.tipo === 'cambio' && h.equipo === le.equipo && h.minuto <= le.minuto).length < e.suplentes.length) mal('lesión sin cambio teniendo cambios', le);
  }
  // portero expulsado: después hay otro bajo palos (cambio «portero» o «guantes») y las paradas no son del expulsado
  for (const ro of r.hechos.filter((h) => h.tipo === 'roja')) {
    const e = ro.equipo === 'local' ? L : V;
    const eraPortero = e.jugadores.some((x) => x.nombre === ro.autor && x.pos === 'POR') || r.hechos.some((h) => h.tipo === 'guantes' && h.equipo === ro.equipo && h.autor === ro.autor) || r.hechos.some((h) => h.tipo === 'cambio' && h.motivo === 'portero' && h.equipo === ro.equipo && h.entra === ro.autor);
    if (!eraPortero) continue;
    const otro = r.hechos.some((h) => h.equipo === ro.equipo && ((h.tipo === 'cambio' && h.motivo === 'portero') || h.tipo === 'guantes') && h.minuto >= ro.minuto);
    if (!otro) mal('portero expulsado sin sustituto', ro);
    if (r.hechos.some((h) => h.portero === ro.autor && h.minuto > ro.minuto && h.equipo !== ro.equipo)) mal('para un portero expulsado', ro);
  }
  // textos
  for (const x of eventos) { const t = textoAccion(x); if (t && /undefined|null|NaN|\{/.test(t)) mal('frase rota', t); }
  if (/undefined|null|NaN|\{/.test(r.resumen)) mal('crónica rota', r.resumen);
  // la crónica del plan B dice lo que pasó
  const p = r.hechos.find((h) => h.tipo === 'tactica');
  if (p) {
    const a = r.goles.filter((g) => g.equipo === p.equipo && g.minuto > p.minuto).length; const b = r.goles.filter((g) => g.equipo !== p.equipo && g.minuto > p.minuto).length;
    const bien = /le salió bien|funcionó:|giró a favor/.test(r.resumen); const malo = /le salió caro|no funcionó|lo aprovechó/.test(r.resumen); const nada = /sin que cambiara|movió el marcador|no se movió/.test(r.resumen);
    if ((a > b && !bien) || (b > a && !malo) || (a === b && !nada)) mal('crónica del plan B no cuadra', { a, b, resumen: r.resumen });
  }
  // determinismo
  if (i % 50 === 0 && JSON.stringify(simularPartido(L, V, `inv${i}`, cond)) !== JSON.stringify(r)) mal('no determinista', i);
}
console.log(`cambios de dibujo por plan B ${porPlanB}`);
console.log(`${N} partidos · equipos con plan B ${conPlan} · activados ${activados} (${(activados / conPlan * 100).toFixed(0)} %)`);
console.log('activación por condición:', Object.entries(porCond).sort().map(([k, [n, a]]) => `${k} ${(a / n * 100).toFixed(0)} %`).join(' · '));
console.log(Object.keys(fallos).length ? fallos : 'SIN FALLOS');
