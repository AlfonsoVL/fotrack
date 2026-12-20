// Mide qué consultas a Neon pesan más con la función «caliente» (segunda llamada a cada acción).
// Uso: DATABASE_URL=<rama de pruebas de Neon> node tools/medir_transferencia.mjs
// Nunca contra producción: algunas acciones escriben (premios, jugador de la semana, jornadas al día).
import { db } from '../api/_comun.js';
import { servicio } from '../api/_futrack.js';

const sql = db();
const q = sql.query.bind(sql);
let registrar = null;
sql.query = async (texto, params) => {
  const r = await q(texto, params);
  if (registrar) registrar(texto, JSON.stringify(r).length);
  return r;
};

const ligas = (await q('select distinct liga_id::int l from futrack.liga_miembros order by 1')).map((x) => x.l);
const miembros = await q('select liga_id::int l, jugador_id::text j from futrack.liga_miembros order by liga_id, unido_at');
const carrera = await q('select jugador_id::text j from futrack.carrera_futbolistas order by unido_at limit 3');
const jugadores = [...new Set([...ligas.flatMap((l) => miembros.filter((m) => m.l === l).slice(0, 2).map((m) => m.j)), ...carrera.map((x) => x.j)])];

const casos = [];
for (const j of jugadores) {
  for (const m of ['ligas', 'avisos', 'premios', 'fichajes', 'equipo', 'album', 'coleccion', 'entrenador', 'carrera', 'carreraDirecto']) casos.push([j, m, {}]);
  for (const l of ligas) if (miembros.some((m) => m.l === l && m.j === j)) casos.push([j, 'liga', { id: l }], [j, 'directo', { id: l }]);
}

const porConsulta = new Map();
const porAccion = new Map();
let total = 0;
for (const pasada of [1, 2]) {
  for (const [j, m, d] of casos) {
    registrar = pasada === 2 ? (texto, bytes) => {
      const clave = texto.replace(/\s+/g, ' ').trim().slice(0, 110);
      const x = porConsulta.get(clave) || { n: 0, bytes: 0, acciones: new Set() };
      x.n++; x.bytes += bytes; x.acciones.add(m);
      porConsulta.set(clave, x);
      porAccion.set(m, (porAccion.get(m) || 0) + bytes);
      total += bytes;
    } : null;
    try { await servicio[m](j, d); } catch { /* «aún no hay jornada», «no juegas en carrera»… */ }
  }
}
registrar = null;
console.log(`jugadores ${jugadores.length} · llamadas ${casos.length} · bytes en caliente ${total}`);
console.log('\nPor acción:');
for (const [m, b] of [...porAccion].sort((a, b) => b[1] - a[1])) console.log(String(b).padStart(9), m);
console.log('\nPor consulta (las 25 que más pesan):');
for (const [k, x] of [...porConsulta].sort((a, b) => b[1].bytes - a[1].bytes).slice(0, 25)) {
  console.log(String(x.bytes).padStart(9), String(x.n).padStart(4) + '×', `[${[...x.acciones].join(',')}]`, k);
}
