// Genera db/semilla/001_demo.sql desde los datos de src/data y el catálogo de medallas.
// Uso: node db/generar_semilla.mjs > db/semilla/001_demo.sql
// Cada sentencia va en una línea que acaba en «;» (el MCP de Neon ejecuta una por llamada).
import { CLUBES } from '../src/data/clubes.js';
import { JUGADORES, NOMBRES_BUSCADOR } from '../src/data/jugadores-demo.js';
import { LOGROS } from '../src/api/logros-catalogo.js';

const q = (v) => (v === null || v === undefined ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${(a || []).map(q).join(',')}]::text[]`;
const out = [];

out.push(`insert into futrack.clubes (id, nombre, siglas, color1, color2, patron) values ${Object.entries(CLUBES)
  .map(([id, c]) => `(${[id, c.nombre, c.siglas, c.colores[0], c.colores[1], c.patron].map(q).join(',')})`).join(',')}
 on conflict (id) do update set nombre = excluded.nombre, siglas = excluded.siglas, color1 = excluded.color1, color2 = excluded.color2, patron = excluded.patron;`);

out.push(`insert into futrack.futbolistas (id, nombre, alias, posicion, pais, bandera, nacimiento, seleccion_pais, seleccion_partidos, dato, nivel) values ${JUGADORES
  .map((j) => `(${[q(j.id), q(j.nombre), arr(j.alias), q(j.posicion), q(j.nacionalidad.pais), q(j.nacionalidad.bandera), q(j.nacimiento), q(j.seleccion?.pais), q(j.seleccion?.partidos), q(j.dato), q(j.nivel)].join(',')})`).join(',')}
 on conflict (id) do update set nombre = excluded.nombre, alias = excluded.alias, posicion = excluded.posicion, pais = excluded.pais, bandera = excluded.bandera, nacimiento = excluded.nacimiento, seleccion_pais = excluded.seleccion_pais, seleccion_partidos = excluded.seleccion_partidos, dato = excluded.dato, nivel = excluded.nivel;`);

out.push(`delete from futrack.trayectorias where futbolista_id in (${JUGADORES.map((j) => q(j.id)).join(',')});`);
out.push(`insert into futrack.trayectorias (futbolista_id, orden, club_id, desde, hasta, cedido) values ${JUGADORES
  .flatMap((j) => j.trayectoria.map((t, i) => `(${[j.id, i + 1, t.club, t.desde, t.hasta, !!t.cedido].map(q).join(',')})`)).join(',')};`);

out.push(`insert into futrack.nombres_buscador (nombre, clave) select n, futrack.normalizar(n) from unnest(${arr([...new Set(NOMBRES_BUSCADOR)])}) n on conflict (nombre) do nothing;`);

out.push(`insert into futrack.logros (id, nombre, descripcion, metrica, umbral, icono, secreta, orden, categoria, grado) values ${LOGROS
  .map((l, i) => `(${[l.id, l.nombre, l.descripcion, l.metrica, l.umbral, l.icono, !!l.secreta, i + 1, l.categoria, l.grado].map(q).join(',')})`).join(',')}
 on conflict (id) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, metrica = excluded.metrica, umbral = excluded.umbral, icono = excluded.icono, secreta = excluded.secreta, orden = excluded.orden, categoria = excluded.categoria, grado = excluded.grado;`);

out.push(`select futrack.programar_retos(date '2026-11-30', 120);`);

console.log('-- Generado por db/generar_semilla.mjs. Datos de ejemplo SIN VERIFICAR (ver CLAUDE.md).');
console.log(out.map((s) => s.replace(/\n/g, '')).join('\n'));
