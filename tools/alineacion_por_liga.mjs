// Dos ligas a la vez con el servicio real sobre el almacén de la demo: cada una con su alineación, sus partidos de
// veterano y sus lesionados (28 dic 2026). Uso: node tools/alineacion_por_liga.mjs  → una línea por comprobación
const Real = Date; let ahora = Real.parse('2027-01-05T09:00:00Z');
class Falsa extends Real { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } }
globalThis.Date = Falsa;
let s0 = 7; Math.random = () => { s0 = (s0 * 1103515245 + 12345) % 2147483648; return s0 / 2147483648; };
const mem = new Map();
globalThis.window = { localStorage: { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) }, location: { search: '', hash: '' }, addEventListener() {} };
globalThis.localStorage = window.localStorage; globalThis.document = { hidden: false };
const m = await import(new URL('../src/api/mock.js', import.meta.url));
const leer = (k) => JSON.parse(mem.get(`futrack.${k}`) || 'null'); const poner = (k, v) => mem.set(`futrack.${k}`, JSON.stringify(v));
let fallos = 0;
const ok = (texto, bien, dato = '') => { if (!bien) fallos += 1; console.log(`${bien ? 'OK  ' : 'MAL '} ${texto}${bien ? '' : ` → ${JSON.stringify(dato)}`}`); };
const ids = (e) => e.casillas.map((c) => c.cromo?.jugador || null);
const ir = (iso) => { ahora = Real.parse(iso); };

// Cromos: siete nuevos cada semana y cuatro de antes, que solo pueden jugar como veteranos
const SEMANA = ['casillas', 'iniesta', 'torres', 'pirlo', 'joaquin', 'villa', 'seedorf']; const VIEJOS = ['stoichkov', 'laudrup', 'hierro', 'mendieta'];
const cromo = (jugador, fecha) => ({ id: `${jugador}|${fecha}`, jugador, rareza: VIEJOS.includes(jugador) ? 'leyenda' : 'oro', nivel: 'facil', fecha, origen: 'sobre', reto: `${fecha}|facil`, creado: `${fecha}T08:00:00Z` });
poner('demo.cromos', [...VIEJOS.map((j) => cromo(j, '2026-12-22')), ...['2027-01-04', '2027-01-11', '2027-01-18'].flatMap((f) => SEMANA.map((j) => cromo(j, f)))]);

const A = (await m.crearLiga({ nombre: 'Liga A', equipo: 'Mi equipo' })).id;
await m.empezarTemporada({ id: A });
const r1 = await m.equipo();
ok('una liga: sin `equipos` por liga', r1.equipos === null && r1.ligasSemana.length === 1);
await m.guardarEquipo({ formacion: '2-3-1', alineacion: ids(r1.equipo), tactica: 'posesion', capitan: 'iniesta' });
ok('una liga: se guarda como siempre, sin por_liga', !Object.values(leer('demo.equipos'))[0].porLiga, leer('demo.equipos'));

ahora += 60000; // los ids de la demo salen de la hora
const B = (await m.crearLiga({ nombre: 'Liga B', equipo: 'Mi equipo' })).id;
await m.empezarTemporada({ id: B });
let r = await m.equipo();
ok('entra en otra liga: parte de la alineación que tenía', JSON.stringify(ids(r.equipos[A])) === JSON.stringify(ids(r.equipos[B])) && r.equipos[B].tactica === 'posesion', r.ligasSemana);
mem.delete('futrack.demo.equipos');

const once = (del, def) => ['casillas', def, null, 'iniesta', 'pirlo', 'joaquin', del];
let e = await m.guardarEquipo({ formacion: '2-3-1', alineacion: once('stoichkov', 'hierro'), tactica: 'posesion', capitan: 'iniesta', liga: A });
ok('la primera liga que se toca manda en la otra', ids(e.equipos[B])[6] === 'stoichkov' && e.equipos[B].sigue === A && !e.equipos[A].sigue, e.equipos[B].sigue);
e = await m.guardarEquipo({ formacion: '3-1-2', alineacion: ['casillas', null, null, null, 'pirlo', 'torres', 'villa'], tactica: 'contra', capitan: 'villa', suplentes: [null, null, null], liga: B });
ok('al tocar B, A no cambia', ids(e.equipos[A])[6] === 'stoichkov' && e.equipos[A].formacion === '2-3-1' && e.equipos[A].capitan === 'iniesta' && e.equipos[A].tactica === 'posesion');
ok('B tiene lo suyo', e.formacion === '3-1-2' && e.capitan === 'villa' && e.tactica === 'contra' && !e.sigue, [e.formacion, e.capitan, e.tactica]);
e = await m.guardarEquipo({ formacion: '2-3-1', alineacion: ids(e.equipos[A]), cesped: { altura: 'corto', riego: 'seco' }, comun: true, liga: A });
ok('el césped es el mismo en las dos', e.equipos[A].cesped.altura === 'corto' && e.equipos[B].cesped.altura === 'corto' && ids(e.equipos[B])[6] === 'villa');

// Amistoso con la alineación de B
let am = await m.amistoso();
if (am) {
  await m.amistosoRetar({ rival: { tactica: 'presion', nivel: 'flojo' } });
  am = await m.amistosoAlineacion({ liga: B });
  ok('amistoso: con la alineación de B', am.liga?.id === B, am.liga);
}
/** Quién salió de titular en mi último partido de esa liga, y los hechos de mi lado. */
const jugados = async (id, semana) => { const l = await m.liga({ id }); void l; const j = leer('demo.ligas').find((x) => x.id === id).jornadas.find((x) => x.semana === semana);
  const p = j.partidos.find((x) => x.local === 'yo' || x.visitante === 'yo'); if (!p) return null; const lado = p.local === 'yo' ? 'local' : 'visitante';
  return { ids: p.equipos[lado].jugadores.map((x) => x.id).filter(Boolean), suplentes: p.equipos[lado].suplentes, tactica: p.tacticas[lado], hechos: p.hechos.filter((h) => h.equipo === lado) }; };
ir('2027-01-09T09:00:00Z');
am = await m.amistoso();
ok('amistoso jugado con el once de B', am?.estado === 'jugado' && am.liga?.id === B, am && [am.estado, am.liga]);
// Se fuerza un lesionado que está en las dos alineaciones, para ver que solo falta en B
const retos = leer('demo.amistosos'); const mio = retos.find((x) => x.datos && (x.de === 'yo' || x.para === 'yo'));
mio.datos.hechos.push({ tipo: 'lesion', id: 'pirlo', autor: 'Andrea Pirlo', equipo: mio.de === 'yo' ? (mio.datos.local === 'yo' ? 'local' : 'visitante') : 'visitante', minuto: 80 });
poner('demo.amistosos', retos);
ir('2027-01-10T23:30:00Z');
const a1 = await jugados(A, '2027-01-04'); const b1 = await jugados(B, '2027-01-04');
if (a1) ok('jornada 1 en A: su once y su táctica', a1.ids.includes('stoichkov') && !a1.ids.includes('villa') && a1.tactica === 'posesion', a1);
if (b1) ok('jornada 1 en B: su once y su táctica', b1.ids.includes('villa') && !b1.ids.includes('stoichkov') && b1.tactica === 'contra', b1);
if (a1) ok('el lesionado del amistoso juega en A', a1.ids.includes('pirlo') && !a1.hechos.some((h) => h.tipo === 'lesion_amistoso'));
if (b1) ok('y se pierde la jornada en B', !b1.ids.includes('pirlo') && b1.hechos.some((h) => h.tipo === 'lesion_amistoso'), b1);

// Semana 2: los mismos; semana 3: a Stoichkov se le han acabado los partidos en A (leyenda: 2), en B está entero
ir('2027-01-12T09:00:00Z');
await m.guardarEquipo({ formacion: '2-3-1', alineacion: once('stoichkov', 'hierro'), tactica: 'posesion', liga: A });
await m.guardarEquipo({ formacion: '2-3-1', alineacion: once('villa', null), tactica: 'contra', suplentes: [null, null, null], liga: B });
ir('2027-01-17T23:30:00Z');
const a2 = await jugados(A, '2027-01-11'); await jugados(B, '2027-01-11');
ir('2027-01-19T09:00:00Z');
r = await m.equipo();
const jugadosA = [a1, a2].filter(Boolean).length;
const agotados = (id) => r.equipos[id].veteranosAgotados.map((x) => x.id);
if (jugadosA === 2) ok('dos partidos en A: agotado en A y no en B', agotados(A).includes('stoichkov') && !agotados(B).includes('stoichkov'), [agotados(A), agotados(B)]);
const enB = (await m.candidatos({ formacion: '2-3-1', alineacion: once('villa', null), indice: 6, liga: B })).find((c) => c.cromo.jugador === 'stoichkov');
ok('en B le quedan sus 2 partidos', enB?.quedan === 2, enB?.quedan);
e = await m.guardarEquipo({ formacion: '2-3-1', alineacion: once('stoichkov', 'hierro'), tactica: 'posesion', liga: B });
ok('A sigue a B, pero sin el agotado', ids(e.equipos[B])[6] === 'stoichkov' && !ids(e.equipos[A]).includes('stoichkov') && ids(e.equipos[A])[6], ids(e.equipos[A]));
const c = await m.copiarAlineacion({ de: B, liga: A });
ok('copiar de B a A avisa de quien no puede', c.faltan >= 1 && !c.equipo.equipos[A].sigue && !ids(c.equipo).includes('stoichkov'), c.faltan);

// Favoritas y errores
const f = await m.guardarFavorita({ liga: B });
await m.guardarEquipo({ formacion: '2-2-2', alineacion: [], tactica: 'autobus', liga: B });
const rec = await m.recuperarFavorita({ id: f.id, liga: B });
ok('favorita de B puesta en B', rec.equipo.liga === B && ids(rec.equipo)[6] === 'stoichkov' && rec.faltan === 0, rec.faltan);
// Canteranos del banquillo con la posición elegida (30 dic)
const conCantera = await m.guardarEquipo({ formacion: '2-3-1', alineacion: once('villa', 'hierro'), suplentes: ['torres', 'cantera:DEF', 'cantera:POR', null], liga: B });
const posB = (x) => x.banquillo.map((b) => `${b.cromo ? '' : 'c'}${b.elegido ? '!' : ''}${b.pos}`).join(' ');
ok('banquillo con canteranos elegidos', posB(conCantera) === 'DEL c!DEF c!POR cMC', posB(conCantera));
ok('sin nombres repetidos', new Set(conCantera.banquillo.map((b) => b.nombre || b.cromo.nombre)).size === 4);
const favC = await m.guardarFavorita({ liga: B });
await m.guardarEquipo({ formacion: '2-3-1', alineacion: once('villa', 'hierro'), suplentes: ['cantera:XX', null, null, null], liga: B });
ok('una posición que no existe se ignora', !(await m.equipo()).equipos[B].banquillo.some((b) => b.elegido));
ok('la favorita recuerda los canteranos', posB((await m.recuperarFavorita({ id: favC.id, liga: B })).equipo) === 'DEL c!DEF c!POR cMC');
await m.copiarAlineacion({ de: B, liga: A });
ok('copiar a otra liga, también', posB((await m.equipo()).equipos[A]) === 'DEL c!DEF c!POR cMC', posB((await m.equipo()).equipos[A]));
ok('una liga ajena se rechaza', await m.guardarEquipo({ formacion: '2-3-1', alineacion: [], liga: 'no' }).then(() => false, () => true));
ok('como mucho 3 veteranos en cada una', Object.values(rec.equipo.equipos).every((x) => (x.veteranos || 0) <= x.maxVeteranos));
await m.guardarEquipo({ formacion: '2-3-1', alineacion: once('villa', 'hierro'), suplentes: ['cantera:DEF', 'cantera:DEF', 'cantera:POR', null], liga: B });
ir('2027-01-24T23:30:00Z');
const conChavales = await jugados(B, '2027-01-18');
ok('al partido van con la posición elegida', conChavales?.suplentes.map((x) => x.pos).join() === 'DEF,DEF,POR,MC' && new Set(conChavales.suplentes.map((x) => x.nombre)).size === 4, conChavales?.suplentes);
console.log(fallos ? `${fallos} fallos` : 'Todo bien'); process.exit(fallos ? 1 : 0);
