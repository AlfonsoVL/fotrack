// Temporada entera de la liga de cromos (con copa) y del modo carrera con el servicio real sobre el almacén de la demo,
// reloj y azar fijos. Uso: node tools/temporada_completa.mjs [raíz de otro árbol]  → resumen + huella (la misma en dos ramas = mismos resultados)
import { createHash } from 'node:crypto';
const raiz = process.argv[2] || new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const Real = Date; let ahora = Real.parse('2027-01-04T09:00:00Z');
class Falsa extends Real { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } }
globalThis.Date = Falsa;
let s0 = 20261219; Math.random = () => { s0 = (s0 * 1103515245 + 12345) % 2147483648; return s0 / 2147483648; };
const mem = new Map();
globalThis.window = { localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) }, location: { search: '', hash: '' }, addEventListener() {} };
globalThis.localStorage = window.localStorage; globalThis.document = { hidden: false };
const mock = await import(`${raiz}/src/api/mock.js`);
const dia = 86400000; const ir = (iso) => { ahora = Real.parse(iso); };
const sumar = (iso, d) => new Real(Real.parse(iso) + d * dia).toISOString().slice(0, 10);
const huella = createHash('sha256'); const apunta = (x) => huella.update(JSON.stringify(x));
const errores = [];
const seguro = async (nombre, fn) => { try { return await fn(); } catch (e) { errores.push(`${nombre}: ${e?.message}`); return null; } };

// ── Liga de cromos ──
const l = await mock.crearLiga({ nombre: 'Prueba', equipo: 'Mi equipo' }); const id = l.id;
await mock.empezarTemporada({ id });
const ligas = JSON.parse(mem.get('futrack.demo.ligas'));
const mia = Array.isArray(ligas) ? ligas.find((x) => x.id === id) : ligas[id];
const total = Number(process.argv[3] || 22); mia.total = total; mem.set('futrack.demo.ligas', JSON.stringify(ligas));
const inicio = mia.inicio; let v = null; let copa = null;
for (let k = 0; k < total; k += 1) {
  const lunes = sumar(inicio, 7 * k);
  ir(`${sumar(lunes, 2)}T20:30:00Z`); // miércoles tras la copa
  await seguro(`liga mié ${k + 1}`, () => mock.liga({ id }));
  ir(`${sumar(lunes, 6)}T18:30:00Z`); // domingo, previa (19:30 Madrid)
  await seguro(`previa ${k + 1}`, () => mock.directo({ id }));
  ir(`${sumar(lunes, 6)}T19:02:00Z`); // en directo
  const dv = await seguro(`directo ${k + 1}`, () => mock.directo({ id }));
  if (dv && !dv.partidos?.length) errores.push(`directo ${k + 1}: sin partidos`);
  ir(`${sumar(lunes, 6)}T21:30:00Z`); // terminada
  v = await seguro(`liga dom ${k + 1}`, () => mock.liga({ id }));
  await seguro(`avisos ${k + 1}`, () => mock.avisos());
  await seguro(`equipo ${k + 1}`, () => mock.equipo());
  await seguro(`premios ${k + 1}`, () => mock.premios());
}
ir(`${sumar(inicio, 7 * total + 1)}T10:00:00Z`);
v = await mock.liga({ id }); copa = v.copa;
const js = v.jornadas || [];
const partidos = js.flatMap((j) => j.partidos || []);
apunta(js.map((j) => (j.partidos || []).map((p) => [p.equipos?.local?.nombre, p.golesLocal, p.golesVisitante, p.equipos?.visitante?.nombre, p.goles, (p.hechos || []).length, p.mvp?.nombre, p.resumen])));
apunta(v.clasificacion.map((f) => [f.equipo, f.pts, f.pj, f.gf, f.gc])); apunta(copa?.rondas?.map((r) => r.partidos) || null); apunta(v.palmares || null);
console.log(`LIGA  estado ${v.estado} · jornadas ${js.length} · partidos ${partidos.length}`);
console.log('  clasificación:', v.clasificacion.map((f) => `${f.equipo} ${f.pts}`).join(' · '));
console.log('  copa:', copa ? (copa.rondas || []).map((r) => `${r.nombre || r.titulo || 'ronda'}:${(r.partidos || []).filter((p) => p.golesLocal != null).length}`).join(' ') + ` · campeón ${copa.campeon?.nombre || copa.final?.campeon || JSON.stringify(copa.campeon)}` : 'sin copa');
console.log('  palmarés:', JSON.stringify(v.palmares?.[v.palmares.length - 1] || null).slice(0, 260));

// ── Modo carrera ──
ir('2027-06-07T09:00:00Z');
await mock.crearCarrera({ club: { nombre: 'Prueba FC', colores: ['#0a7d3c', '#ffffff'], patron: 'liso' }, futbolista: { nombre: 'Tester', posicion: 'DC', pie: 'derecho' } });
let c = await mock.empezarCarrera();
const fechas = (c.liga?.calendario || []).map((j) => j.fecha);
console.log(`CARRERA jornadas previstas ${fechas.length} · primera ${fechas[0]} · última ${fechas[fechas.length - 1]}`);
for (const f of fechas) {
  const t = Real.parse(`${String(f).slice(0, 10)}T19:00:00Z`); // 21:00 de Madrid (horario de verano)
  ahora = t + 60000; const dv = await seguro(`carrera directo ${f}`, () => mock.carreraDirecto());
  if (dv && !dv.directo) errores.push(`carrera ${f}: sin directo a los 60 s`);
  ahora = t + 150000; await seguro(`carrera directo 45' ${f}`, () => mock.carreraDirecto());
  ahora = t + 20 * 60000; c = await seguro(`carrera ${f}`, () => mock.carrera()) || c;
}
ahora += 2 * dia; c = await mock.carrera();
const cal = c.liga?.calendario || [];
apunta(cal.map((j) => (j.partidos || []).map((p) => [p.local, p.golesLocal, p.golesVisitante, p.visitante])));
apunta((c.liga?.clasificacion || []).map((f) => [f.equipo || f.nombre, f.pts, f.pj, f.gf, f.gc])); apunta(c.club?.palmares || c.palmares || null);
console.log(`  estado ${c.club?.estado} · jugadas ${cal.filter((j) => (j.partidos || []).some((p) => p.golesLocal != null)).length}`);
console.log('  clasificación:', (c.liga?.clasificacion || []).map((f) => `${f.equipo || f.nombre} ${f.pts}`).join(' · '));
console.log('ERRORES:', errores.length, errores.slice(0, 8));
console.log('HUELLA', huella.digest('hex').slice(0, 16));
