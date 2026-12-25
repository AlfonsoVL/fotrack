// Equilibrio de los momentos clave del modo carrera: juega amistosos con el servicio real sobre un almacén mínimo.
// Uso: node tools/carrera_momentos.mjs [raíz de otro árbol] [partidos por caso] [caso]  (para comparar dos versiones; VIEJO=1 con una de
// antes del 25 dic; con un caso, solo ese, para lanzar varios a la vez)
const raiz = process.argv[2] || new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const N = Number(process.argv[3] || 1500);
const Real = Date; let ahora = Real.parse('2027-02-01T09:00:00Z');
class Falsa extends Real { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } }
globalThis.Date = Falsa;
const { crearServicio } = await import(`${raiz}/src/logica/servicio.js`);
const { TIPOS, resolverMomento } = await import(`${raiz}/src/logica/carreraMomentos.js`);
const { DEMARCACIONES, ATRIBUTOS } = await import(`${raiz}/src/logica/carrera.js`);
const ONCE = ['POR', 'LAT', 'DFC', 'DFC', 'LAT', 'MCD', 'MC', 'MCO', 'EXT', 'EXT', 'DC'];
const CASOS = {
  'club de 11': ONCE, 'club de 16': [...ONCE, 'DFC', 'MCD', 'MC', 'DC', 'LAT'], 'club de 4': ['DFC', 'MCD', 'EXT', 'DC'],
  '2 defensas': ['DFC', 'MCD'], '2 delanteros': ['DC', 'DC'], 'club de 1 portero': ['POR'],
};
const SOLO = process.argv[4];
const media = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const n2 = (x) => x.toFixed(2);
for (const [nombre, plantilla] of Object.entries(CASOS)) {
  if (SOLO && nombre !== SOLO) continue;
  for (const sube of [0, 12]) {
    let club; const mejoras = Object.fromEntries(ATRIBUTOS.map((a) => [a, 3 + sube]));
    const almacen = new Proxy({ carreraDe: async () => ({ club, futbolistas }), actualizarCarreraClub: async (id, c) => { Object.assign(club, c); }, carreraDecisiones: async () => [] },
      { get: (o, k) => o[k] || (async () => []) });
    const futbolistas = plantilla.map((posicion, i) => ({ jugador: `j${i}`, nombre: `Jugador ${String.fromCharCode(65 + i)}`, posicion, secundaria: null, pais: 'ES', pie: 'diestro', mejoras, gastados: 0, reparto: {}, estilo: null, unido: '2027-01-01T00:00:00Z' }));
    const s = crearServicio(almacen, { reloj: () => new Date() });
    const gf = []; const gc = []; const pts = []; const cuenta = {}; const fallos = [];
    for (let k = 0; k < N; k += 1) {
      club = { id: 1000 + k, nombre: 'Prueba FC', capitan: 'j0', estado: 'inscripcion', temporada: 0, plan: null, palmares: [], amistosos: [], colores: ['#0a7d3c', '#ffffff'] };
      // Cada partido, un estilo distinto (rota las opciones de cada situación)
      futbolistas.forEach((f, i) => { const ts = Object.keys(TIPOS); f.estilo = ts.map((t) => `${t}:${TIPOS[t].opciones[(k + i) % TIPOS[t].opciones.length].id}`).join('|'); });
      if (process.env.VIEJO) futbolistas.forEach((f, i) => { const t = TIPOS[{ POR: 'salida', DFC: 'corte', MCD: 'corte', LAT: 'banda', EXT: 'banda', MC: 'pase', MCO: 'pase', DC: 'remate' }[f.posicion]]; f.estilo = t.opciones[(k + i) % 3].id; });
      await s.amistosoCarrera('j0', { nivel: 'medio' }); const m = structuredClone(club.amistosos[0].pend.momentos);
      ahora += 3600000; await s.carrera('j0');
      const p = club.amistosos[0].partido; const mio = p.local === 'club'; ahora += 60000;
      const [a, b] = mio ? [p.golesLocal, p.golesVisitante] : [p.golesVisitante, p.golesLocal];
      gf.push(a); gc.push(b); pts.push(a > b ? 3 : a === b ? 1 : 0);
      for (const x of m) cuenta[x.tipo] = (cuenta[x.tipo] || 0) + 1;
      for (const f of new Set(m.map((x) => x.ref))) { const su = m.filter((x) => x.ref === f); if (!process.env.VIEJO && su.length === 2 && su[0].tipo === su[1].tipo) fallos.push('repite'); }
      for (const x of m.filter((y) => y.tras)) { const c = m.find((y) => y.id === x.tras); if (!c || c.tipo !== 'corner' || x.minuto <= c.minuto || x.minuto > c.minuto + 2) fallos.push('cobertura'); }
      if (new Set(m.map((x) => x.minuto)).size !== m.length) fallos.push('minuto');
      for (const x of [...p.goles, ...p.hechos].filter((y) => y.momento)) if (/[{}]|undefined|null/.test(x.frase)) fallos.push(x.frase);
      for (const g of p.goles.filter((y) => y.momento && y.asistencia)) if (!g.frase.includes(g.autor)) fallos.push(`autor: ${g.frase}`);
    }
    console.log(`${nombre} (+${sube}): ${n2(media(gf))}-${n2(media(gc))} · ${n2(media(pts))} puntos · fallos ${fallos.length} ${[...new Set(fallos)].slice(0, 3).join(' / ')}${sube ? '' : ` · ${JSON.stringify(cuenta)}`}`);
  }
}
// Cuánto da cada opción por sí sola (sin escala), con el nivel igualado, 15 por encima y 15 por debajo
if (!process.env.VIEJO && !SOLO) {
  console.log('\nOpción: goles a favor − goles en contra con nivel −15 / 0 / +15');
  for (const [t, def] of Object.entries(TIPOS)) {
    console.log(`${def.nombre}: ${def.opciones.map((o) => `${o.nombre} ${[50, 65, 80].map((v) => {
      let b = 0; const T = 6000; const at = Object.fromEntries(ATRIBUTOS.map((a) => [a, v]));
      const comp = [{ nombre: 'C', pos: 'DEL', carrera: at }];
      for (let i = 0; i < T; i += 1) { const r = resolverMomento({ id: `x${i}`, tipo: t }, o.id, { semilla: 's', atributos: at, mediaRival: 65, nombre: 'J', companeros: comp, cubre: { nombre: 'M', pos: 'MC', carrera: at } }).resultado; b += r === 'gol' ? 1 : r === 'gol_rival' ? -1 : 0; }
      return n2(b / T);
    }).join('/')}`).join(' · ')}`);
  }
}
// Rueda: cuántas veces sale cada situación por posición en una temporada de 18 jornadas
const { tipoRotado } = await import(`${raiz}/src/logica/carreraMomentos.js`);
if (tipoRotado && !SOLO) for (const d of DEMARCACIONES) console.log(d, Array.from({ length: 6 }, (_, k) => [0, 1].map((p) => tipoRotado('s', k + 1, 'a', d, p)).join('+')).join(' | '));
