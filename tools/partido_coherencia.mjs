// Auditoría de coherencia (19 dic): simula partidos de 7 y de 11 y busca frases, motivos y datos que contradigan lo
// que pasó (MVP, cambios, tarjetas, narración, estadísticas, crónica). Las líneas «(info)» son para mirar, no fallos.
// node tools/partido_coherencia.mjs [partidos]
const R = new URL('../src/logica/', import.meta.url).href;
const { simularPartido } = await import(R + 'liga.js');
const { textoAccion } = await import(R + 'acciones.js');
const { notasPartido, notasCompletas } = await import(R + 'notas.js');
const { arbitroDe } = await import(R + 'condiciones.js');
const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 90 }, DEF: { ataque: 55, creacion: 65, defensa: 90, porteria: 10 }, MC: { ataque: 75, creacion: 90, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 75, defensa: 40, porteria: 10 } };
const F7 = [['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'], ['POR', 'DEF', 'DEF', 'DEF', 'MC', 'MC', 'DEL'], ['POR', 'DEF', 'DEF', 'MC', 'MC', 'DEL', 'DEL']];
const F11 = [['POR', 'DEF', 'DEF', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'MC', 'DEL', 'DEL'], ['POR', 'DEF', 'DEF', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL', 'DEL', 'DEL']];
const TAC = ['presion', 'posesion', 'autobus', 'contra', 'equilibrada', 'directo'];
let s0 = 777; const rnd = () => { s0 = (s0 * 1103515245 + 12345) % 2147483648; return s0 / 2147483648; };
const pick = (l) => l[Math.floor(rnd() * l.length)];
const j = (l, i, p, m) => ({ id: `${l}${i}`, nombre: `${l} ${p}${i}`, pos: p, ...ATR[p], media: m, forma: Math.floor(rnd() * 9) - 4, rareza: pick(['bronce', 'plata', 'oro']), atributos: { ...ATR[p] } });
function equipo(l, once) {
  const base = 76 + Math.floor(rnd() * 20); const f = pick(once ? F11 : F7); const n = once ? 5 : Math.floor(rnd() * 4);
  const sup = once ? ['POR', 'DEF', 'MC', 'MC', 'DEL'] : ['DEF', 'MC', 'DEL'].slice(0, n);
  return { id: l, nombre: l === 'L' ? 'Locales' : 'Visitantes', puntuacion: base + 5 + Math.floor(rnd() * 10), formacion: once ? '4-4-2' : '2-3-1', tactica: pick(TAC),
    habilidades: { ataque: Math.floor(rnd() * 6), defensa: Math.floor(rnd() * 6) }, encaje: Math.floor(rnd() * 100), moral: Math.floor(rnd() * 100), cansancio: rnd() < 0.2 ? 1 : 0,
    marcaje: rnd() < 0.3 ? `${l}${1 + Math.floor(rnd() * 6)}` : null,
    jugadores: f.map((p, i) => j(l, i, p, base + Math.floor(rnd() * 8))), suplentes: sup.map((p, i) => j(l, 20 + i, p, base - 3)) };
}
const N = +process.argv[2] || 20000; const c = {}; const mal = (k, ej) => { c[k] = c[k] || { n: 0, ej: [] }; c[k].n++; if (c[k].ej.length < 3) c[k].ej.push(ej); };
let total = 0, conMvp = 0;
for (let i = 0; i < N; i++) {
  const once = i % 2 === 1; const L = equipo('L', once), V = equipo('V', once);
  const aforo = 30000; const cond = { estadio: 'normal', clima: pick(['despejado', 'lluvia', 'calor', 'frio', 'viento']), arbitro: arbitroDe(`a${i}`), espectadores: Math.round(aforo * rnd()), aforo };
  const p = simularPartido(L, V, `aud${i}`, cond); total++;
  const lado = (n) => (n?.startsWith('L ') ? 'local' : n?.startsWith('V ') ? 'visitante' : null);
  const posDe = (n) => n?.split(' ')[1]?.replace(/\d+/, '');
  const dif = (ld, min, incl) => { let d = 0; for (const g of p.goles) if (incl ? g.minuto <= min : g.minuto < min) d += g.equipo === ld ? 1 : -1; return d; };
  const ev = [...p.goles.map((g) => ({ ...g, tipo: 'gol' })), ...p.hechos];
  // Notas (20 dic): nunca más de 10
  for (const ld of ['local', 'visitante']) for (const n of notasCompletas(p, ld, { todos: true })) { if (n.nota > 10) mal('nota por encima de 10', `${n.nombre} ${n.nota}`); if (n.bruta > 10) mal('(info) nota sin tope por encima de 10 (se enseña 10)', `${n.nombre} ${n.bruta}`); }
  // MVP
  if (p.mvp) { conMvp++;
    if (lado(p.mvp.nombre) !== p.mvp.equipo) mal('MVP con el equipo cambiado', `${p.golesLocal}-${p.golesVisitante} mvp ${p.mvp.nombre} equipo ${p.mvp.equipo}`);
    const top = notasPartido(p, p.mvp.equipo)[0]; if (top && top.nombre !== p.mvp.nombre) mal('(info) el MVP no es la mejor nota de su equipo', `${p.mvp.nombre} vs ${top.nombre} ${top.nota}`);
    const mej = [...notasPartido(p, 'local'), ...notasPartido(p, 'visitante')].sort((a, b) => b.nota - a.nota)[0];
    if (mej && mej.nombre !== p.mvp.nombre && mej.nota >= 8.5 && lado(mej.nombre) !== p.mvp.equipo && p.golesLocal === p.golesVisitante) mal('(info) empate: MVP local aunque el mejor fue visitante', `${mej.nombre} ${mej.nota}`);
    if (p.hechos.some((h) => h.tipo === 'cambio' && h.sale === p.mvp.nombre && ['sin chispa'].includes(h.motivo))) mal('MVP cambiado por sin chispa', i);
  }
  // cambios
  const cambios = p.hechos.filter((h) => h.tipo === 'cambio');
  for (const h of cambios) {
    const d0 = dif(h.equipo, h.minuto, true);
    if (cambios.some((x) => x.equipo === h.equipo && x.entra === h.sale)) mal(`sale uno que había entrado (${h.motivo})`, `${h.minuto}' ${h.sale}`);
    if (h.motivo === 'cerrar' && d0 <= 0) mal('«cerrar» sin ir ganando en ese minuto', `${h.minuto}' dif ${d0}`);
    if (h.motivo === 'arriesgar' && d0 >= 0) mal('«arriesgar» sin ir perdiendo en ese minuto', `${h.minuto}' dif ${d0}`);
    if (h.motivo === 'amarrar' && d0 !== 0) mal('«amarrar el empate» sin ir empatando', `${h.minuto}' dif ${d0}`);
    if (h.motivo === 'a por el partido' && d0 !== 0) mal('«a por el partido» sin ir empatando', `${h.minuto}' dif ${d0}`);
    if (h.motivo === 'descanso' && d0 < 3) mal('«partido resuelto» con menos de 3 de ventaja', `${h.minuto}' dif ${d0}`);
    if (/amonestado/.test(h.motivo) && !p.hechos.some((x) => x.tipo === 'amarilla' && x.autor === h.sale && x.minuto <= h.minuto)) mal('«amonestado» sin amarilla antes', h.sale);
    if ((posDe(h.entra) === 'POR') !== (posDe(h.sale) === 'POR') && h.motivo !== 'portero') mal('portero por jugador de campo', `${h.motivo} ${h.entra} por ${h.sale}`);
    if (['cansado', 'sin chispa', 'descanso'].includes(h.motivo) && p.goles.filter((g) => g.autor === h.sale).length >= 2) mal(`(info) sale por «${h.motivo}» con 2+ goles`, h.sale);
    if (h.motivo === 'cansado' && h.minuto < 70 && L.cansancio + V.cansancio === 0 && cond.clima !== 'calor') mal('(info) «ya no podía más» antes del 70 sin calor ni entreno intenso', `${h.minuto}'`);
  }
  // tarjetas y goles: el «como» cuadra con el momento
  for (const h of p.hechos.filter((x) => x.tipo === 'amarilla' || x.tipo === 'roja')) {
    if (h.como === 'nervios' && dif(h.equipo, h.minuto) >= 0) mal('tarjeta por «marcador en contra» sin ir perdiendo', `${h.minuto}' dif ${dif(h.equipo, h.minuto)}`);
    if (h.como === 'cansado' && h.minuto < 46) mal('tarjeta «sin piernas» en la primera parte', h.minuto);
    if (h.como === 'cansado' && cambios.some((x) => x.entra === h.autor && h.minuto - x.minuto < 15)) mal('tarjeta «sin piernas» a un recién entrado', `${h.minuto}'`);
    if (posDe(h.autor) === 'POR' && h.como === 'presion') mal('portero amonestado «en la presión»', i);
  }
  for (const n of new Set(p.hechos.filter((x) => x.tipo === 'amarilla').map((x) => x.autor))) {
    const am = p.hechos.filter((x) => x.tipo === 'amarilla' && x.autor === n).length; const ro = p.hechos.some((x) => x.tipo === 'roja' && x.autor === n);
    if (am >= 2 && !ro) mal('dos amarillas sin roja', n);
  }
  for (const g of p.goles) {
    const antes = dif(g.equipo, g.minuto);
    if (g.como === 'liderazgo' && antes >= 0) mal('gol «tira del equipo» sin ir perdiendo', antes);
    if (g.como === 'decisivo' && g.minuto < 76) mal('gol «cuando más quema» antes del 76', g.minuto);
    if (g.como === 'error' && g.minuto < 61) mal('gol «rival sin piernas» antes del 61', g.minuto);
    if (posDe(g.autor) === 'POR' && g.jugada !== 'penalti') mal('gol de un portero en jugada', `${g.como || g.jugada}`);
    if (g.asistencia && g.asistencia === g.autor) mal('se asiste a sí mismo', i);
    if (lado(g.autor) && lado(g.autor) !== g.equipo) mal('gol apuntado al otro equipo', i);
  }
  // quién está bajo palos / en el campo en cada acción
  const fuera = (n, min) => cambios.some((x) => x.sale === n && x.minuto < min) || p.hechos.some((x) => (x.tipo === 'roja' || x.tipo === 'lesion') && x.autor === n && x.minuto < min);
  const noHaEntrado = (n, min) => cambios.some((x) => x.entra === n && x.minuto > min);
  for (const h of ev) {
    for (const k of ['autor', 'portero', 'rematador', 'defensor', 'sobre', 'asistencia']) {
      const n = h[k]; if (!n || !lado(n) || h.tipo === 'cambio' || h.tipo === 'marcaje') continue;
      if (fuera(n, h.minuto)) mal(`actúa ya fuera del campo (${h.tipo}.${k})`, `${h.minuto}' ${n}`);
      if (noHaEntrado(n, h.minuto)) mal(`actúa sin haber entrado (${h.tipo}.${k})`, `${h.minuto}' ${n}`);
    }
    if (h.portero && lado(h.portero) && posDe(h.portero) !== 'POR' && !p.hechos.some((x) => x.tipo === 'guantes' && x.autor === h.portero)) mal('para uno que no es portero', `${h.tipo} ${h.portero}`);
    if (h.portero && lado(h.portero) === h.equipo && ['parada', 'penalti', 'falta_directa'].includes(h.tipo)) mal('el portero para a su propio equipo', h.tipo);
    if (h.tipo === 'jugada') {
      if (posDe(h.autor) === 'POR' && h.clase !== 'salida' && h.clase !== 'largo' && h.clase !== 'pase') mal(`portero protagoniza «${h.clase}»`, textoAccion(h));
      if (h.clase === 'salida' && posDe(h.autor) !== 'POR') mal('«sale de su área» uno que no es portero', textoAccion(h));
      if (h.defensor && lado(h.defensor) === lado(h.autor)) mal(`jugada «${h.clase}»: corta uno de su equipo`, textoAccion(h));
      if (h.sobre && h.clase !== 'salida' && lado(h.sobre) !== lado(h.autor)) mal(`jugada «${h.clase}»: el compañero es del rival`, textoAccion(h));
      if (h.sobre && h.sobre === h.autor) mal('jugada consigo mismo', textoAccion(h));
      if (h.clase === 'contra' && posDe(h.autor) === 'DEF') mal('(info) contra conducida por un defensa', textoAccion(h));
      if (h.clase === 'fuera_juego' && posDe(h.autor) === 'DEF') mal('(info) fuera de juego de un defensa', textoAccion(h));
    }
    if (h.tipo === 'corner') { if (posDe(h.autor) === 'POR') mal('córner sacado por el portero', i); if (h.rematador && lado(h.rematador) !== lado(h.autor)) mal('córner rematado por el rival', i); if (h.rematador === h.autor) mal('saca y remata el córner', textoAccion(h)); if (h.defensor && lado(h.defensor) === lado(h.autor)) mal('córner despejado por el que ataca', i); }
    if (h.tipo === 'falta') { if (h.sobre && lado(h.sobre) === lado(h.autor)) mal('falta a un compañero', i); if (posDe(h.autor) === 'POR') mal('(info) falta narrada del portero', textoAccion(h)); if (posDe(h.sobre) === 'POR' && h.zona === 'frontal') mal('falta en la frontal sobre el portero rival', textoAccion(h)); }
    if (h.tipo === 'tiro_bloqueado' && (posDe(h.autor) === 'POR' || (h.defensor && lado(h.defensor) === lado(h.autor)))) mal('tiro bloqueado raro', textoAccion(h));
    const t = textoAccion(h); if (t && /undefined|null|NaN|\{|  /.test(t)) mal('frase rota', t);
  }
  // estadísticas
  const e = p.estadisticas || {};
  for (const [k, ld] of [[0, 'local'], [1, 'visitante']]) {
    const g = p.goles.filter((x) => x.equipo === ld).length;
    if (e.tiros && e.tiros[k] < g) mal('menos tiros que goles', i);
    if (e.aPuerta && (e.aPuerta[k] < g || e.aPuerta[k] > e.tiros[k])) mal('tiros a puerta incoherentes', `${e.aPuerta[k]} de ${e.tiros[k]}, goles ${g}`);
    const tj = p.hechos.filter((x) => (x.tipo === 'amarilla' || x.tipo === 'roja') && x.equipo === ld).length;
    if (e.faltas && e.faltas[k] < tj) mal('menos faltas que tarjetas', `${e.faltas[k]} faltas, ${tj} tarjetas`);
    const par = p.hechos.filter((x) => x.tipo === 'parada' && x.equipo !== ld).length;
    if (e.paradas && e.paradas[k] < par) mal('menos paradas en la estadística que narradas', i);
  }
  // crónica
  const res = p.resumen || ''; const porJug = {}; for (const g of p.goles) porJug[g.autor] = (porJug[g.autor] || 0) + 1; const maxG = Math.max(0, ...Object.values(porJug));
  const gan = p.golesLocal > p.golesVisitante ? 'local' : p.golesVisitante > p.golesLocal ? 'visitante' : null;
  let fuePerdiendo = false; if (gan) { let d = 0; for (const g of p.goles) { d += g.equipo === gan ? 1 : -1; if (d < 0) fuePerdiendo = true; } }
  if (/hat-trick|triplete/i.test(res) && maxG < 3) mal('crónica: hat-trick sin tres goles', res);
  if (/doblete/i.test(res) && maxG < 2) mal('crónica: doblete sin dos goles', res);
  if (/remont/i.test(res) && !fuePerdiendo && gan) mal('crónica: remontada sin ir perdiendo', res);
  if (/expuls|roja/i.test(res) && !p.hechos.some((h) => h.tipo === 'roja')) mal('crónica: expulsión sin roja', res);
  if (/lesion/i.test(res) && !p.hechos.some((h) => h.tipo === 'lesion')) mal('crónica: lesión sin lesión', res);
  if (/penalti/i.test(res) && !ev.some((h) => h.tipo === 'penalti' || h.jugada === 'penalti')) mal('crónica: penalti sin penalti', res);
  if (/portería a cero|sin encajar/i.test(res) && p.golesLocal > 0 && p.golesVisitante > 0) mal('crónica: portería a cero habiendo encajado los dos', res);
  if (!gan && /victoria|ganó|se llevó los tres/i.test(res)) mal('(info) crónica de empate que habla de victoria', res);
  if (gan && /empate|reparto de puntos/i.test(res) && !/empat(ó|aba|ar)|deshizo|rompió/i.test(res)) mal('(info) crónica con ganador que habla de empate', res);
  if (!res.includes(`${p.golesLocal}-${p.golesVisitante}`)) mal('(info) la crónica no lleva el marcador', res.slice(0, 120));
}
console.log(`${total} partidos (mitad de 7, mitad de 11) · con MVP ${conMvp}`);
for (const [k, v] of Object.entries(c).sort((a, b) => b[1].n - a[1].n)) console.log(`${String(v.n).padStart(6)}  ${k}\n          ${v.ej.map((x) => JSON.stringify(x)).join('\n          ').slice(0, 520)}`);
