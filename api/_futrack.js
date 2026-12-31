// Almacén de Neon para la lógica común (src/logica/servicio.js): álbum, equipo de la semana y ligas.
// El catálogo (futbolistas, trayectorias, clubes) solo se usa aquí, en el servidor: al navegador
// llegan los huecos del álbum con posición y época, nunca el nombre de un futbolista sin cromo.
import { createHash } from 'node:crypto';
import { db } from './_comun.js';
import { INTERES_DIAS } from '../src/logica/fichajes.js';
import { crearServicio, listaFavoritas } from '../src/logica/servicio.js';
import { hayCronista, escribirCronica } from './_cronica.js';
import { avatarDe, clubPrincipal } from '../src/logica/avatar.js';

const CRONICAS = new Map(); // clave del partido → { titular, texto }
const MAX_INTENTOS_CRONICA = 3;

let cache = null;
let cacheHasta = 0;
let cacheFirma = null;

// ── Menos transferencia desde Neon (19 dic) ──
// El plan gratuito cuenta los bytes que salen de la base. Lo que más pesaba era volver a bajar en cada petición JSON
// grandes que casi nunca cambian (las jornadas enteras de la liga, varias veces por petición, y el directo pregunta cada
// 3-4 s). Ahora cada fila grande se guarda en la memoria de la función con su versión (`xmin`, que Postgres cambia en
// cada escritura de la fila) y la consulta solo devuelve el JSON de las filas cuya versión no se conoce: el resultado es
// siempre el de la base en ese momento, pero lo que no ha cambiado no viaja. Se guarda el texto y se interpreta en cada
// llamada, así cada una recibe objetos nuevos (como antes) y puede modificarlos.
const GRANDES = new Map(); // grupo → Map(clave de fila → { v, t })
const MAX_GRUPOS = 300;
/** Las filas que ya están en memoria, como «clave:versión» (se mandan a la consulta para que no las devuelva). */
function conocidas(grupo) {
  const g = GRANDES.get(grupo);
  return g ? [...g].map(([k, x]) => `${k}:${x.v}`) : [];
}
/** `filas`: [{ k, v, t }] con `t` null en las que ya se conocían. Devuelve los JSON en el orden de la consulta (null si falta alguna). */
function fundir(grupo, filas) {
  const antes = GRANDES.get(grupo) || new Map();
  const ahora = new Map();
  for (const f of filas) {
    const k = String(f.k);
    if (f.t != null) ahora.set(k, { v: f.v, t: f.t });
    else if (antes.get(k)?.v === f.v) ahora.set(k, antes.get(k));
    else return null; // no debería pasar: la base dijo «ya la tienes» y no está
  }
  if (GRANDES.size >= MAX_GRUPOS && !GRANDES.has(grupo)) GRANDES.clear();
  GRANDES.set(grupo, ahora);
  return [...ahora.values()].map((x) => JSON.parse(x.t));
}
/** Lee filas grandes: `consulta(conocidas)` devuelve [{ k, v, t }]; si algo no cuadra, se repite pidiéndolo todo. */
async function grandes(grupo, consulta) {
  const r = fundir(grupo, await consulta(conocidas(grupo)));
  if (r) return r;
  GRANDES.delete(grupo);
  return fundir(grupo, await consulta([])) || [];
}

// ── Listas que se piden muchas veces y cambian poco (20 dic) ──
// Los cromos de un jugador, los entrenadores y miembros de una liga, sus charlas y los retos de la semana para el duelo
// se piden en casi cada petición (avisos, equipo, liga, directo…) y suman la mayor parte de lo que aún salía de Neon con
// la función caliente. Cada consulta lleva su huella (número de filas y suma de `xmin` de las filas que lee): si coincide
// con la que hay en memoria, la base no manda la lista y se usa la guardada. Siempre es lo que hay en la base en ese
// momento (si cambia una fila, cambia su xmin; si se borra o se añade, cambia la cuenta).
const FIRMADAS = new Map(); // clave → { f, t }
const MAX_FIRMADAS = 500;
/** Huella de las filas de `tabla` (con alias `alias`) que cumplen `donde`. */
const huella = (desde, donde, alias) => `select count(*) || ':' || coalesce(sum(${alias}.xmin::text::bigint), 0) from ${desde} where ${donde}`;
/** Devuelve las filas de `datos` (una consulta que usa `params`), sin bajarlas si la huella no ha cambiado. */
async function firmadas(clave, firma, datos, params) {
  const previa = FIRMADAS.get(clave);
  const n = params.length + 1;
  // sin `firma`, la huella es el md5 de la propia lista (para tablas con columnas que cambian a menudo y no se leen aquí)
  const consulta = (conocida) => db().query(firma
    ? `with h as (select (${firma}) as f)
      select h.f, case when h.f = $${n} then null else (select coalesce(json_agg(d), '[]'::json)::text from (${datos}) d) end as t from h`
    : `with h as (select coalesce(json_agg(d), '[]'::json)::text as t from (${datos}) d)
      select md5(h.t) as f, case when md5(h.t) = $${n} then null else h.t end as t from h`, [...params, conocida]);
  let [x] = await consulta(previa?.f ?? null);
  if (x.t == null && !previa) [x] = await consulta(null); // no debería pasar
  const t = x.t ?? previa.t;
  if (FIRMADAS.size >= MAX_FIRMADAS && !FIRMADAS.has(clave)) FIRMADAS.clear();
  FIRMADAS.set(clave, { f: x.f, t });
  return JSON.parse(t);
}

// Huella del catálogo: número de filas y suma de versiones de sus tablas. Si no cambia, no se vuelve a bajar.
const FIRMA_CATALOGO = `select
  (select count(*) || ':' || coalesce(sum(xmin::text::bigint), 0) from futrack.futbolistas) || '|' ||
  (select count(*) || ':' || coalesce(sum(xmin::text::bigint), 0) from futrack.trayectorias) || '|' ||
  (select count(*) || ':' || coalesce(sum(xmin::text::bigint), 0) from futrack.clubes) || '|' ||
  (select count(distinct futbolista_id) from futrack.retos) as f`;

async function catalogo() {
  if (cache && Date.now() < cacheHasta) return cache;
  const sql = db();
  const [{ f: firma }] = await sql.query(FIRMA_CATALOGO);
  if (cache && firma === cacheFirma) { cacheHasta = Date.now() + 5 * 60 * 1000; return cache; }
  const [futbolistas, tramos, clubes] = await Promise.all([
    sql.query('select id, nombre, posicion, nivel, pais, bandera, nacimiento, seleccion_pais, seleccion_partidos, ataque, creacion, defensa, porteria, media, avatar from futrack.futbolistas f where f.verificado or exists (select 1 from futrack.retos r where r.futbolista_id = f.id)'),
    sql.query(`select t.futbolista_id, t.club_id, t.desde, t.hasta, t.cedido from futrack.trayectorias t join futrack.futbolistas f on f.id = t.futbolista_id
      where f.verificado or exists (select 1 from futrack.retos r where r.futbolista_id = f.id) order by t.futbolista_id, t.orden`),
    sql.query('select id, nombre, siglas, color1, color2, color3, camiseta, patron, escudo_url, pais from futrack.clubes'),
  ]);
  const f = {};
  for (const x of futbolistas) {
    const fijados = { ataque: x.ataque, creacion: x.creacion, defensa: x.defensa, porteria: x.porteria };
    f[x.id] = {
      id: x.id, nombre: x.nombre, posicion: x.posicion, nivel: x.nivel, nacimiento: x.nacimiento,
      nacionalidad: { pais: x.pais, bandera: x.bandera },
      seleccion: { pais: x.seleccion_pais, partidos: x.seleccion_partidos },
      atributos: Object.values(fijados).some((v) => v != null) ? fijados : null,
      media: x.media ?? null,
      avatar: x.avatar || null,
      trayectoria: [],
    };
  }
  for (const t of tramos) f[t.futbolista_id]?.trayectoria.push({ club: t.club_id, desde: t.desde, hasta: t.hasta, cedido: t.cedido });
  const c = Object.fromEntries(clubes.map((x) => [x.id, { nombre: x.nombre, siglas: x.siglas, colores: x.color3 ? [x.color1, x.color2, x.color3] : [x.color1, x.color2], camiseta: x.camiseta || null, patron: x.patron, url: x.escudo_url, pais: x.pais }]));
  cache = { futbolistas: f, clubes: c };
  cacheFirma = firma;
  cacheHasta = Date.now() + 5 * 60 * 1000;
  return cache;
}

const fecha = (col) => `to_char(${col} at time zone 'Europe/Madrid', 'YYYY-MM-DD')`;
const instante = (col) => `to_char(${col} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;

export const almacen = {
  catalogo,
  async cromos(jugador) {
    return firmadas(`cromos|${jugador}`, huella('futrack.cromos c', 'c.jugador_id = $1', 'c'), `select c.id::text, c.futbolista_id as jugador, c.rareza, c.a_la_primera as "aLaPrimera",
        case when c.origen in ('fichaje', 'reciclaje') then to_char((c.fichado_at at time zone 'Europe/Madrid')::date, 'YYYY-MM-DD') else to_char(r.fecha, 'YYYY-MM-DD') end as fecha,
        c.origen, c.calidad as "calidadFija", c.sin_extra as "sinExtra", c.fresco, r.nivel, ${instante('c.creado_at')} as creado,
        case when c.origen <> 'reto' then null else
        (select count(*)::int from futrack.partidas pa join futrack.intentos i on i.partida_id = pa.id where pa.reto_id = c.reto_id and pa.jugador_id = c.jugador_id) end as intentos
      from futrack.cromos c join futrack.retos r on r.id = c.reto_id where c.jugador_id = $1 order by c.id`, [jugador]);
  },
  /** Futbolistas que ha cambiado en el mercado (siguen pegados en el álbum): [{ futbolista, fecha }]. */
  async cedidos(jugador) {
    return db().query(`select futbolista_id as futbolista, ${fecha('cedido_at')} as fecha from futrack.cromos_cedidos where jugador_id = $1`, [jugador]);
  },
  async entrenador(jugador) {
    const [x] = await db().query('select nombre, club, colores, patron, habilidades, estadio, estadio_nombre as "estadioNombre", escudo_img as "escudoImg", avatar from futrack.entrenadores where jugador_id = $1', [jugador]);
    return x || null;
  },
  /** Los entrenadores de varios jugadores en una consulta: Map(jugador → entrenador), con el mismo contenido que `entrenador`. */
  async entrenadores(jugadores) {
    if (!jugadores.length) return new Map();
    const lista = [...new Set(jugadores)].sort();
    const filas = await firmadas(`entrenadores|${lista.join(',')}`, huella('futrack.entrenadores e', 'e.jugador_id = any($1::uuid[])', 'e'),
      `select jugador_id::text as jugador, nombre, club, colores, patron, habilidades, estadio, estadio_nombre as "estadioNombre", escudo_img as "escudoImg", avatar
      from futrack.entrenadores where jugador_id = any($1::uuid[])`, [lista]);
    return new Map(filas.map(({ jugador, ...e }) => [jugador, e]));
  },
  async guardarEntrenador(jugador, d) {
    await db().query(`insert into futrack.entrenadores (jugador_id, nombre, club, colores, patron, habilidades, estadio, estadio_nombre) values ($1, $2, $3, $4::jsonb, $5, $6::jsonb, $7, $8)
      on conflict (jugador_id) do update set nombre = excluded.nombre, club = excluded.club, colores = excluded.colores,
        patron = excluded.patron, habilidades = excluded.habilidades, estadio = excluded.estadio, estadio_nombre = excluded.estadio_nombre, actualizado_at = now()`,
    [jugador, d.nombre, d.club, JSON.stringify(d.colores), d.patron, JSON.stringify(d.habilidades || {}), d.estadio || null, d.estadioNombre || null]);
  },
  async equipoGuardado(jugador, lunes) {
    const [x] = await db().query('select formacion, alineacion, tactica, capitan, suplentes, cesped, roles, entrenamiento, lanzador, plan_b as "planB", marcaje, por_liga as "porLiga" from futrack.equipos_semana where jugador_id = $1 and semana = $2', [jugador, lunes]);
    return x || null;
  },
  async guardarEquipo(jugador, lunes, formacion, alineacion, tactica, capitan, suplentes = null, cesped = null, roles = null, entrenamiento = null, lanzador = null, planB = null, marcaje = null, porLiga = null) {
    await db().query(`insert into futrack.equipos_semana (jugador_id, semana, formacion, alineacion, tactica, capitan, suplentes, cesped, roles, entrenamiento, lanzador, plan_b, marcaje, por_liga) values ($1, $2, $3, $4::jsonb, $5, $6, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb, $11, $12::jsonb, $13, $14::jsonb)
      on conflict (jugador_id, semana) do update set formacion = excluded.formacion, alineacion = excluded.alineacion,
        tactica = excluded.tactica, capitan = excluded.capitan, suplentes = excluded.suplentes, cesped = excluded.cesped, roles = excluded.roles, entrenamiento = excluded.entrenamiento, lanzador = excluded.lanzador, plan_b = excluded.plan_b, marcaje = excluded.marcaje, por_liga = excluded.por_liga, actualizado_at = now()`,
    [jugador, lunes, formacion, JSON.stringify(alineacion), tactica || null, capitan || null, suplentes ? JSON.stringify(suplentes) : null, cesped ? JSON.stringify(cesped) : null, roles ? JSON.stringify(roles) : null, entrenamiento ? JSON.stringify(entrenamiento) : null, lanzador || null, planB ? JSON.stringify(planB) : null, marcaje || null, porLiga ? JSON.stringify(porLiga) : null]);
  },
  /** Táctica de cada semana con equipo guardado (para la familiaridad). */
  async tacticasUsadas(jugador) {
    return db().query(`select to_char(semana, 'YYYY-MM-DD') as semana, tactica, entrenamiento, por_liga as "porLiga" from futrack.equipos_semana where jugador_id = $1 order by semana`, [jugador]);
  },
  async favoritas(jugador) {
    const [x] = await db().query(`select datos, ${fecha('guardada_at')} as guardada from futrack.alineaciones_favoritas where jugador_id = $1`, [jugador]);
    return x ? listaFavoritas(x.datos, x.guardada) : [];
  },
  async guardarFavoritas(jugador, lista) {
    if (!lista.length) { await db().query('delete from futrack.alineaciones_favoritas where jugador_id = $1', [jugador]); return; }
    await db().query(`insert into futrack.alineaciones_favoritas (jugador_id, datos) values ($1, $2::jsonb)
      on conflict (jugador_id) do update set datos = excluded.datos, guardada_at = now()`, [jugador, JSON.stringify({ lista })]);
  },
  async ligasDe(jugador) {
    return db().query(`select l.id, l.codigo, l.nombre, ${fecha('l.creada_at')} as creada, l.creador::text as creador, l.estado, l.temporada, to_char(l.inicio, 'YYYY-MM-DD') as inicio, l.total, l.palmares, l.escudo_img as "escudoImg" from futrack.ligas l
      join futrack.liga_miembros m on m.liga_id = l.id where m.jugador_id = $1 order by m.unido_at`, [jugador]);
  },
  async ligaPorCodigo(codigo) {
    const [x] = await db().query(`select l.id, l.codigo, l.nombre, ${fecha('l.creada_at')} as creada, l.creador::text as creador, l.estado, l.temporada, to_char(l.inicio, 'YYYY-MM-DD') as inicio, l.total, l.palmares, l.escudo_img as "escudoImg" from futrack.ligas l where l.codigo = $1`, [codigo]);
    return x || null;
  },
  // ── Avisos al móvil (13 dic, migración 056) ──
  async guardarPush(jugador, { endpoint, p256dh, auth, tipos = null }) {
    // tipos null = sin cambiar los que hubiera (o todos si es nueva)
    await db().query(`insert into futrack.push_suscripciones (endpoint, jugador_id, p256dh, auth, tipos) values ($1, $2, $3, $4, $5)
      on conflict (endpoint) do update set jugador_id = excluded.jugador_id, p256dh = excluded.p256dh, auth = excluded.auth, fallos = 0,
        tipos = coalesce(excluded.tipos, futrack.push_suscripciones.tipos)`, [endpoint, jugador, p256dh, auth, tipos]);
  },
  /** Tipos de una suscripción del jugador: undefined si no existe, null = todos. */
  async tiposPush(endpoint, jugador) {
    const [x] = await db().query('select tipos from futrack.push_suscripciones where endpoint = $1 and jugador_id = $2', [endpoint, jugador]);
    return x ? x.tipos : undefined;
  },
  async guardarTiposPush(endpoint, jugador, tipos) {
    const r = await db().query('update futrack.push_suscripciones set tipos = $3 where endpoint = $1 and jugador_id = $2 returning endpoint', [endpoint, jugador, tipos]);
    return r.length > 0;
  },
  async borrarPush(endpoint, jugador = null) {
    await db().query(`delete from futrack.push_suscripciones where endpoint = $1${jugador ? ' and jugador_id = $2' : ''}`, jugador ? [endpoint, jugador] : [endpoint]);
  },
  async pushDe(jugadores) {
    if (!jugadores.length) return [];
    return db().query('select endpoint, jugador_id::text as jugador, p256dh, auth, tipos from futrack.push_suscripciones where jugador_id = any($1::uuid[])', [jugadores]);
  },
  async resultadoPush(endpoint, ok) {
    await db().query(ok ? 'update futrack.push_suscripciones set ultimo_ok = now(), fallos = 0 where endpoint = $1'
      : 'update futrack.push_suscripciones set fallos = fallos + 1 where endpoint = $1', [endpoint]);
  },
  /** Apunta un aviso; true si es la primera vez (para no repetirlo). */
  async marcarAviso(clave) {
    const r = await db().query('insert into futrack.push_enviados (clave) values ($1) on conflict do nothing returning clave', [clave]);
    return r.length > 0;
  },
  async clavePushPrivada() {
    const r = await db().query('select privada from futrack.push_claves where id = 1');
    return r[0]?.privada || null;
  },
  /** Turno del reloj de avisos: true si la última pasada fue hace 4 min o más (y apunta esta). */
  async turnoAvisos() {
    const r = await db().query(`insert into futrack.push_enviados (clave, enviado_at) values ('reloj', now())
      on conflict (clave) do update set enviado_at = now() where futrack.push_enviados.enviado_at < now() - interval '4 minutes' returning clave`);
    return r.length > 0;
  },
  async ligasJugando() {
    return db().query(`select l.id, l.codigo, l.nombre, ${fecha('l.creada_at')} as creada, l.creador::text as creador, l.estado, l.temporada, to_char(l.inicio, 'YYYY-MM-DD') as inicio, l.total, l.palmares, l.escudo_img as "escudoImg" from futrack.ligas l where l.estado = 'jugando'`);
  },
  async carrerasJugando() {
    return (await db().query("select id from futrack.carrera_clubes where estado = 'jugando'")).map((x) => x.id);
  },
  async liga(id) {
    const n = Number.parseInt(id, 10);
    if (!Number.isFinite(n)) return null;
    const [x] = await db().query(`select l.id, l.codigo, l.nombre, ${fecha('l.creada_at')} as creada, l.creador::text as creador, l.estado, l.temporada, to_char(l.inicio, 'YYYY-MM-DD') as inicio, l.total, l.palmares, l.escudo_img as "escudoImg" from futrack.ligas l where l.id = $1`, [n]);
    return x || null;
  },
  async crearLiga(jugador, nombre, codigo, equipo) {
    const [l] = await db().query(`insert into futrack.ligas (codigo, nombre, creador) values ($1, $2, $3)
      returning id, codigo, nombre, ${fecha('creada_at')} as creada, creador::text as creador, estado, temporada, null::text as inicio, total, palmares`, [codigo, nombre, jugador]);
    await db().query('insert into futrack.liga_miembros (liga_id, jugador_id, equipo) values ($1, $2, $3)', [l.id, jugador, equipo]);
    return l;
  },
  async unirse(ligaId, jugador, equipo, ventaja = null) {
    await db().query('insert into futrack.liga_miembros (liga_id, jugador_id, equipo, ventaja) values ($1, $2, $3, $4::jsonb) on conflict do nothing',
      [ligaId, jugador, equipo, ventaja ? JSON.stringify(ventaja) : null]);
  },
  // ── Modo carrera (7 dic, migración 047) ──
  async carreraClub(id) {
    const n = Number.parseInt(id, 10);
    if (!Number.isFinite(n)) return null;
    // plan, rivales, palmarés y amistosos (con sus partidos) pesan y casi nunca cambian: solo viajan si la fila ha cambiado
    let club = null;
    const [g] = await grandes(`club|${n}`, async (ya) => {
      const [x] = await db().query(`select id, codigo, nombre, colores, patron, escudo_img as "escudoImg", capitan::text as capitan, estado, temporada, to_char(inicio, 'YYYY-MM-DD') as inicio,
          xmin::text as v, case when ('c:' || xmin::text) = any($2::text[]) then null
            else jsonb_build_object('plan', plan, 'rivales', rivales, 'palmares', palmares, 'amistosos', amistosos)::text end as t
        from futrack.carrera_clubes where id = $1`, [n, ya]);
      if (!x) return [];
      const { v, t, ...resto } = x;
      club = resto;
      return [{ k: 'c', v, t }];
    });
    if (!club) return null;
    Object.assign(club, g);
    // visto_at cambia cada pocos segundos en el directo (y no se lee aquí): la huella es el md5 de la lista
    const futbolistas = await firmadas(`carreraFutbolistas|${n}`, null, `select jugador_id::text as jugador, nombre, posicion, secundaria, pais, pie, avatar, mejoras, gastados, estilo, energia, entrenamiento, entreno, especiales, reparto, ${instante('unido_at')} as unido
      from futrack.carrera_futbolistas where club_id = $1 order by unido_at`, [n]);
    return { club, futbolistas };
  },
  async carreraDe(jugador) {
    const [x] = await db().query('select club_id from futrack.carrera_futbolistas where jugador_id = $1', [jugador]);
    return x ? this.carreraClub(x.club_id) : null;
  },
  /** Apunta que `jugador` está mirando el directo (como mucho una escritura cada 5 s) y devuelve hace cuántos segundos se vio a cada uno del club. */
  async carreraVisto(clubId, jugador, marcar = true) {
    return db().query(`with u as (update futrack.carrera_futbolistas set visto_at = now()
        where $3::boolean and jugador_id = $2 and (visto_at is null or visto_at < now() - interval '5 seconds') returning jugador_id)
      select jugador_id::text as jugador, extract(epoch from now() - visto_at)::int as hace from futrack.carrera_futbolistas where club_id = $1`, [clubId, jugador, marcar]);
  },
  async carreraPorCodigo(codigo) {
    const [c] = await db().query(`select id, codigo, nombre, colores, patron, escudo_img as "escudoImg", capitan::text as capitan, estado, temporada, to_char(inicio, 'YYYY-MM-DD') as inicio, plan, rivales, palmares, amistosos
      from futrack.carrera_clubes where codigo = $1`, [codigo]);
    return c || null;
  },
  async crearCarrera(jugador, c, f) {
    await db().query(`with club as (
        insert into futrack.carrera_clubes (codigo, nombre, colores, patron, capitan) values ($1, $2, $3::jsonb, $4, $5) returning id)
      insert into futrack.carrera_futbolistas (club_id, jugador_id, nombre, posicion, pie, avatar, secundaria, pais, reparto, mejoras)
        select id, $5, $6, $7, $8, $9::jsonb, $10, $11, $12::jsonb, coalesce($13::jsonb, '{}'::jsonb) from club`,
    [c.codigo, c.nombre, JSON.stringify(c.colores), c.patron, jugador, f.nombre, f.posicion, f.pie, f.avatar ? JSON.stringify(f.avatar) : null, f.secundaria, f.pais || null,
      f.reparto ? JSON.stringify(f.reparto) : null, f.mejoras ? JSON.stringify(f.mejoras) : null]);
  },
  async unirseCarrera(clubId, jugador, f) {
    await db().query(`insert into futrack.carrera_futbolistas (club_id, jugador_id, nombre, posicion, pie, avatar, secundaria, pais, reparto, mejoras)
      values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9::jsonb, coalesce($10::jsonb, '{}'::jsonb))
      on conflict do nothing`, [clubId, jugador, f.nombre, f.posicion, f.pie, f.avatar ? JSON.stringify(f.avatar) : null, f.secundaria, f.pais || null,
      f.reparto ? JSON.stringify(f.reparto) : null, f.mejoras ? JSON.stringify(f.mejoras) : null]);
  },
  async guardarFutbolistaCarrera(jugador, f) {
    await db().query(`update futrack.carrera_futbolistas set nombre = $2, posicion = $3, pie = $4, avatar = $5::jsonb, secundaria = $6, pais = $7,
      reparto = coalesce($8::jsonb, reparto), mejoras = coalesce($9::jsonb, mejoras) where jugador_id = $1`,
      [jugador, f.nombre, f.posicion, f.pie, f.avatar ? JSON.stringify(f.avatar) : null, f.secundaria, f.pais || null,
        f.reparto ? JSON.stringify(f.reparto) : null, f.mejoras ? JSON.stringify(f.mejoras) : null]);
  },
  async carreraJornadas(clubId, temporada) {
    return grandes(`carrera|${clubId}|${temporada}`, (ya) => db().query(`select numero::text as k, xmin::text as v,
        case when (numero::text || ':' || xmin::text) = any($3::text[]) then null else datos::text end as t
      from futrack.carrera_jornadas where club_id = $1 and temporada = $2 order by numero`, [clubId, temporada, ya]));
  },
  /** Guarda la jornada si no estaba: true si la ha insertado esta llamada (para aplicar el entrenamiento una sola vez). */
  async guardarCarreraJornada(clubId, temporada, numero, fecha, datos) {
    const x = await db().query(`insert into futrack.carrera_jornadas (club_id, temporada, numero, fecha, datos) values ($1, $2, $3, $4, $5::jsonb)
      on conflict do nothing returning 1`, [clubId, temporada, numero, fecha, JSON.stringify(datos)]);
    return x.length > 0;
  },
  /** Suma `n` a un atributo (como mucho 99 de valor lo controla el servicio). */
  async sumarMejoraCarrera(jugador, atributo, n) {
    await db().query(`update futrack.carrera_futbolistas set mejoras = jsonb_set(mejoras, array[$2::text], to_jsonb(round(coalesce((mejoras->>$2)::numeric, 0) + $3::numeric, 2)))
      where jugador_id = $1`, [jugador, atributo, n]);
  },
  async actualizarCarreraJornada(clubId, temporada, numero, datos) {
    await db().query('update futrack.carrera_jornadas set datos = $4::jsonb where club_id = $1 and temporada = $2 and numero = $3', [clubId, temporada, numero, JSON.stringify(datos)]);
  },
  async carreraDecisiones(clubId, temporada, numero) {
    return db().query('select jugador_id::text as jugador, datos from futrack.carrera_decisiones where club_id = $1 and temporada = $2 and numero = $3', [clubId, temporada, numero]);
  },
  async guardarCarreraDecision(clubId, temporada, numero, jugador, datos) {
    await db().query(`insert into futrack.carrera_decisiones (club_id, temporada, numero, jugador_id, datos) values ($1, $2, $3, $4, $5::jsonb)
      on conflict (club_id, temporada, numero, jugador_id) do update set datos = excluded.datos, actualizado_at = now()`, [clubId, temporada, numero, jugador, JSON.stringify(datos)]);
  },
  async guardarPreferenciasCarrera(jugador, { estilo, energia, entrenamiento, entreno }) {
    await db().query('update futrack.carrera_futbolistas set estilo = $2, energia = $3, entrenamiento = $4, entreno = $5::jsonb where jugador_id = $1',
      [jugador, estilo, energia, entrenamiento, entreno ? JSON.stringify(entreno) : null]);
  },
  async guardarHabilidadesCarrera(jugador, lista) {
    await db().query('update futrack.carrera_futbolistas set especiales = $2::jsonb where jugador_id = $1', [jugador, JSON.stringify(lista)]);
  },
  async salirCarrera(jugador) {
    await db().query('delete from futrack.carrera_futbolistas where jugador_id = $1', [jugador]);
  },
  async borrarCarreraClub(id) {
    await db().query('delete from futrack.carrera_clubes where id = $1', [id]);
  },
  /** Cambios del club: estado, temporada, inicio, plan, rivales, palmares (solo las claves que vengan). */
  async actualizarCarreraClub(id, cambios) {
    const COLS = { estado: 'estado', temporada: 'temporada', inicio: 'inicio', plan: 'plan', rivales: 'rivales', palmares: 'palmares', amistosos: 'amistosos', capitan: 'capitan', escudoImg: 'escudo_img' };
    const JSONB = new Set(['plan', 'rivales', 'palmares', 'amistosos']);
    const claves = Object.keys(cambios).filter((k) => COLS[k]);
    if (!claves.length) return;
    const sets = claves.map((k, i) => `${COLS[k]} = $${i + 2}${JSONB.has(k) ? '::jsonb' : ''}`).join(', ');
    await db().query(`update futrack.carrera_clubes set ${sets} where id = $1`, [id, ...claves.map((k) => (JSONB.has(k) ? JSON.stringify(cambios[k]) : cambios[k]))]);
  },
  /** Mejora con bloqueo optimista: solo si los gastados siguen siendo los que se leyeron. */
  async mejorarCarrera(jugador, mejoras, antes, despues) {
    const x = await db().query('update futrack.carrera_futbolistas set mejoras = $2::jsonb, gastados = $4 where jugador_id = $1 and gastados = $3 returning 1',
      [jugador, JSON.stringify(mejoras), antes, despues]);
    return x.length > 0;
  },
  // ── Fichajes ──
  async ofertas(jugadores) {
    if (!jugadores.length) return [];
    return db().query(`select id, jugador_id::text as jugador, futbolista_id as futbolista, ${instante('creada_at')} as creada
      from futrack.fichajes_ofertas where jugador_id = any($1::uuid[]) order by creada_at desc`, [jugadores]);
  },
  async ponerOferta(jugador, futbolista) {
    await db().query('insert into futrack.fichajes_ofertas (jugador_id, futbolista_id) values ($1, $2) on conflict do nothing', [jugador, futbolista]);
  },
  async quitarOferta(jugador, futbolista) {
    await db().query('delete from futrack.fichajes_ofertas where jugador_id = $1 and futbolista_id = $2', [jugador, futbolista]);
  },
  async propuestas(jugador) {
    return db().query(`select id, de::text as de, para::text as para, liga_id as liga, pide || pide_mas as pide, da || da_mas as da, estado,
        ${instante('creada_at')} as creada, ${instante('resuelta_at')} as resuelta
      from futrack.fichajes_propuestas where de = $1 or para = $1 order by creada_at desc limit 200`, [jugador]);
  },
  async propuesta(id) {
    const n = Number.parseInt(id, 10);
    if (!Number.isFinite(n)) return null;
    const [x] = await db().query(`select id, de::text as de, para::text as para, liga_id as liga, pide || pide_mas as pide, da || da_mas as da, estado,
        ${instante('creada_at')} as creada, ${instante('resuelta_at')} as resuelta from futrack.fichajes_propuestas where id = $1`, [n]);
    return x || null;
  },
  async crearPropuesta({ de, para, liga, pide, da }) {
    const [x] = await db().query('insert into futrack.fichajes_propuestas (de, para, liga_id, pide, da, pide_mas, da_mas) values ($1, $2, $3, $4, $5, $6, $7) returning id', [de, para, liga || null, pide[0], da[0], pide.slice(1), da.slice(1)]);
    return x.id;
  },
  async marcarPropuesta(id, estado) {
    await db().query("update futrack.fichajes_propuestas set estado = $2, resuelta_at = now() where id = $1 and estado = 'pendiente'", [id, estado]);
  },
  /** `pide` y `da`: ids de los cromos que entrega cada uno. */
  async cerrarFichaje(id, { pide, da, max }) {
    await db().query('select futrack.fichaje_cerrar($1, $2, $3, $4)', [id, pide.map(Number), da.map(Number), max]);
  },
  async protegidos(jugadores) {
    if (!jugadores.length) return [];
    return db().query('select jugador_id::text as jugador, futbolista_id as futbolista from futrack.fichajes_protegidos where jugador_id = any($1::uuid[])', [jugadores]);
  },
  async proteger(jugador, futbolista, si) {
    await db().query(si ? 'insert into futrack.fichajes_protegidos (jugador_id, futbolista_id) values ($1, $2) on conflict do nothing'
      : 'delete from futrack.fichajes_protegidos where jugador_id = $1 and futbolista_id = $2', [jugador, futbolista]);
  },
  /** «Me interesa» de los últimos INTERES_DIAS, los suyos y los que le llegan: [{ de, para, futbolista }]. */
  async interes(jugador) {
    return db().query(`select de::text as de, para::text as para, futbolista_id as futbolista from futrack.fichajes_interes
      where (de = $1 or para = $1) and creado_at > now() - make_interval(days => $2) order by creado_at desc`, [jugador, INTERES_DIAS]);
  },
  async ponerInteres(de, para, futbolista, si) {
    if (si) await db().query('insert into futrack.fichajes_interes (de, para, futbolista_id) values ($1, $2, $3) on conflict (de, para, futbolista_id) do update set creado_at = now()', [de, para, futbolista]);
    else await db().query('delete from futrack.fichajes_interes where de = $1 and para = $2 and futbolista_id = $3', [de, para, futbolista]);
  },
  async buscos(jugadores) {
    if (!jugadores.length) return [];
    return db().query('select id, jugador_id::text as jugador, pos, rareza, pais from futrack.fichajes_busco where jugador_id = any($1::uuid[]) order by id desc', [jugadores]);
  },
  async ponerBusco(jugador, { pos, rareza, pais }) {
    await db().query('insert into futrack.fichajes_busco (jugador_id, pos, rareza, pais) values ($1, $2, $3, $4)', [jugador, pos, rareza, pais]);
  },
  async quitarBusco(jugador, id) {
    await db().query('delete from futrack.fichajes_busco where jugador_id = $1 and id = $2', [jugador, Number.parseInt(id, 10) || 0]);
  },
  /** Futbolistas con reto en los próximos 21 días que ese jugador no ha terminado (como futrack._bolsa_sobres): su cromo sería una pista. */
  async ocultos(jugadores) {
    const r = new Map(jugadores.map((j) => [j, new Set()]));
    if (!jugadores.length) return r;
    const filas = await db().query(`select j.id::text as jugador, array_agg(distinct r.futbolista_id) as ids
      from unnest($1::uuid[]) j(id) join futrack.retos r on r.fecha between futrack.hoy_madrid() and futrack.hoy_madrid() + 21
      where not exists (select 1 from futrack.partidas p where p.reto_id = r.id and p.jugador_id = j.id and p.estado <> 'jugando')
      group by j.id`, [jugadores]);
    for (const x of filas) r.set(x.jugador, new Set(x.ids));
    return r;
  },
  // ── Escudos subidos (migración 040): la imagen va en `imagenes` con su hash como clave (la URL no dice de quién es) ──
  async guardarImagen(jugador, base64, tipo) {
    const clave = createHash('sha256').update(base64).digest('hex').slice(0, 32);
    const [n] = await db().query("select count(*)::int as n from futrack.imagenes where jugador_id = $1 and creado_at > now() - interval '1 day'", [jugador]);
    if (n.n >= 20) throw Object.assign(new Error('Has subido demasiadas imágenes hoy: prueba mañana'), { tipo: 'limite', estado: 429 });
    await db().query('insert into futrack.imagenes (clave, jugador_id, tipo, datos) values ($1, $2, $3, $4) on conflict (clave) do nothing', [clave, jugador, tipo, base64]);
    return clave;
  },
  async guardarAvatar(jugador, avatar) {
    await db().query('update futrack.entrenadores set avatar = $2::jsonb, actualizado_at = now() where jugador_id = $1', [jugador, JSON.stringify(avatar)]);
  },
  async guardarEscudoClub(jugador, clave) {
    await db().query('update futrack.entrenadores set escudo_img = $2, actualizado_at = now() where jugador_id = $1', [jugador, clave]);
  },
  async guardarEscudoLiga(ligaId, clave) {
    await db().query('update futrack.ligas set escudo_img = $2 where id = $1', [ligaId, clave]);
  },
  // ── Reciclaje (migración 039) ──
  async reciclajes(jugador) {
    return db().query(`select ${instante('creado_at')} as creado from futrack.reciclajes where jugador_id = $1 order by creado_at desc limit 20`, [jugador]);
  },
  async reciclar(jugador, cromoIds, rareza) {
    const ids = cromoIds.map((x) => Number.parseInt(x, 10));
    if (ids.some((x) => !Number.isFinite(x))) return null;
    const [x] = await db().query('select futrack.reciclar($1, $2::int[], $3) as f', [jugador, ids, rareza]);
    return x?.f || null;
  },
  async renombrarEquipo(jugador, nombre) {
    await db().query('update futrack.liga_miembros set equipo = $2 where jugador_id = $1', [jugador, nombre]);
  },
  async quitarMiembro(ligaId, jugador) {
    await db().query('delete from futrack.liga_miembros where liga_id = $1 and jugador_id = $2', [ligaId, jugador]);
  },
  async miembros(ligaId) {
    return firmadas(`miembros|${ligaId}`, huella('futrack.liga_miembros m', 'm.liga_id = $1', 'm'),
      `select jugador_id::text as jugador, equipo, ${fecha('unido_at')} as unido, ventaja from futrack.liga_miembros where liga_id = $1 order by unido_at`, [ligaId]);
  },
  async actualizarLiga(id, c) {
    await db().query(`update futrack.ligas set estado = coalesce($2, estado), temporada = coalesce($3, temporada), inicio = coalesce($4::date, inicio),
      total = coalesce($5, total), palmares = coalesce($6::jsonb, palmares) where id = $1`,
    [id, c.estado ?? null, c.temporada ?? null, c.inicio ?? null, c.total ?? null, c.palmares ? JSON.stringify(c.palmares) : null]);
  },
  async borrarVentajas(id) {
    await db().query('update futrack.liga_miembros set ventaja = null where liga_id = $1', [id]);
  },
  async jornadas(ligaId) {
    return grandes(`jornadas|${ligaId}`, (ya) => db().query(`select semana::text as k, xmin::text as v,
        case when (semana::text || ':' || xmin::text) = any($2::text[]) then null else datos::text end as t
      from futrack.jornadas where liga_id = $1 order by semana`, [ligaId, ya]));
  },
  async charlas(ligaId) {
    return firmadas(`charlas|${ligaId}`, huella('futrack.charlas c', 'c.liga_id = $1', 'c'),
      `select jugador_id::text as jugador, to_char(semana, 'YYYY-MM-DD') as semana, opcion, efecto, reaccion
      from futrack.charlas where liga_id = $1`, [ligaId]);
  },
  async guardarCharla(ligaId, jugador, semana, { opcion, efecto, reaccion }) {
    const r = await db().query(`insert into futrack.charlas (liga_id, jugador_id, semana, opcion, efecto, reaccion) values ($1, $2, $3, $4, $5, $6)
      on conflict do nothing returning 1`, [ligaId, jugador, semana, opcion, efecto, reaccion || null]);
    return r.length > 0;
  },
  /** Si hoy le toca el reto libre (migración 121): {motivo: 'sin_club' | 'espera', desde} o null (el reto de siempre). */
  async retoLibre(jugador) {
    const [x] = await db().query('select futrack.reto_libre($1) as libre', [jugador]);
    return x?.libre || null;
  },
  // Duelo de retos y quiniela (migración 031)
  /** Retos terminados de varios jugadores entre dos fechas: [{ jugador, fecha, nivel, estado, intentos }]. */
  async retosDeJugadores(jugadores, desde, hasta) {
    if (!jugadores.length) return [];
    const lista = [...new Set(jugadores)].sort();
    const donde = `p.jugador_id = any($1::uuid[]) and r.fecha between $2 and $3 and p.estado in ('ganado', 'perdido')`;
    return firmadas(`retos|${desde}|${hasta}|${lista.join(',')}`, huella('futrack.partidas p join futrack.retos r on r.id = p.reto_id', donde, 'p'),
      `select p.jugador_id as jugador, to_char(r.fecha, 'YYYY-MM-DD') as fecha, r.nivel, p.estado,
        (select count(*)::int from futrack.intentos i where i.partida_id = p.id) as intentos
      from futrack.partidas p join futrack.retos r on r.id = p.reto_id where ${donde}`, [lista, desde, hasta]);
  },
  /** Puesto por retos acertados entre todos los que jugaron alguno en esas fechas (resumen del año): { puesto, de }. */
  async puestoAciertos(jugador, desde, hasta) {
    const [x] = await db().query(`with t as (select p.jugador_id, count(*) filter (where p.estado = 'ganado') as n
        from futrack.partidas p join futrack.retos r on r.id = p.reto_id
        where r.fecha between $2 and $3 and p.estado in ('ganado', 'perdido') group by 1)
      select (select count(*)::int + 1 from t where n > yo.n) as puesto, (select count(*)::int from t) as de from t yo where yo.jugador_id = $1`, [jugador, desde, hasta]);
    return x || null;
  },
  /** Quinielas con marcador de una liga (todas las semanas): para los sobres de cada jornada (6 dic). */
  async quinielasLiga(ligaId) {
    return db().query(`select jugador_id::text as jugador, to_char(semana, 'YYYY-MM-DD') as semana, signo, mios, suyos, local_id::text as local from futrack.quinielas
      where liga_id = $1 and mios is not null`, [ligaId]);
  },
  async quinielasDe(jugador) {
    return db().query(`select liga_id as liga, to_char(semana, 'YYYY-MM-DD') as semana, signo, mios, suyos, local_id::text as local from futrack.quinielas where jugador_id = $1`, [jugador]);
  },
  async guardarQuiniela(ligaId, jugador, semana, q) {
    await db().query(`insert into futrack.quinielas (liga_id, jugador_id, semana, signo, mios, suyos, local_id) values ($1, $2, $3, $4, $5, $6, $7)
      on conflict (liga_id, jugador_id, semana) do update set signo = excluded.signo, mios = excluded.mios, suyos = excluded.suyos, local_id = excluded.local_id, actualizado_at = now()`,
    [ligaId, jugador, semana, q.signo, q.mios, q.suyos, q.local || null]);
  },
  async premios(jugador) {
    return db().query(`select tipo, clave, datos, sobre_abierto as "sobreAbierto", creado_at as creado, sobre_cromo_id::text as "sobreCromo", sobre_abierto_at as "abiertoAt" from futrack.premios where jugador_id = $1 order by creado_at`, [jugador]);
  },
  async darPremio(jugador, tipo, clave, datos) {
    await db().query(`insert into futrack.premios (jugador_id, tipo, clave, datos) values ($1, $2, $3, $4::jsonb) on conflict do nothing`, [jugador, tipo, clave, JSON.stringify(datos || {})]);
  },
  async abrirPremio(jugador, tipo, clave) {
    const [x] = await db().query('select futrack.abrir_premio($1, $2, $3) as f', [jugador, tipo, clave]);
    return x?.f || null;
  },
  // Santos Inocentes (migración 100): el personaje del sobre abierto, o null
  async inocente(jugador) {
    const [x] = await db().query('select personaje from futrack.inocentes where jugador_id = $1', [jugador]);
    return x?.personaje || null;
  },
  async guardarInocente(jugador, personaje) {
    await db().query('insert into futrack.inocentes (jugador_id, personaje) values ($1, $2) on conflict do nothing', [jugador, personaje]);
  },
  // Jugador de la semana (migración 027): una fila por entrenador y semana; futbolista null = no jugó con cromos
  async jugadoresSemana(jugador) {
    return db().query(`select to_char(semana, 'YYYY-MM-DD') as semana, futbolista_id as futbolista, datos, sobre_abierto as "sobreAbierto"
      from futrack.jugadores_semana where jugador_id = $1 order by semana`, [jugador]);
  },
  async guardarJugadorSemana(jugador, semana, datos) {
    await db().query(`insert into futrack.jugadores_semana (jugador_id, semana, futbolista_id, datos) values ($1, $2, $3, $4::jsonb)
      on conflict do nothing`, [jugador, semana, datos?.futbolista || null, JSON.stringify(datos || {})]);
  },
  /** Abre el sobre del jugador de la semana (una sola vez); devuelve el futbolista que sale o null. */
  async abrirSobreSemana(jugador, semana) {
    const [x] = await db().query('select futrack.abrir_sobre_semana($1, $2) as f', [jugador, semana]);
    return x?.f || null;
  },
  // Copa de la liga (migración 046)
  async copa(ligaId, temporada) {
    const [x] = await grandes(`copa|${ligaId}|${temporada}`, (ya) => db().query(`select 'c' as k, xmin::text as v,
        case when ('c:' || xmin::text) = any($3::text[]) then null else datos::text end as t
      from futrack.copas where liga_id = $1 and temporada = $2`, [ligaId, temporada, ya]));
    return x || null;
  },
  async guardarCopa(ligaId, temporada, datos) {
    await db().query(`insert into futrack.copas (liga_id, temporada, datos) values ($1, $2, $3::jsonb)
      on conflict (liga_id, temporada) do update set datos = excluded.datos, actualizada_at = now()`, [ligaId, temporada, JSON.stringify(datos)]);
  },
  // Amistosos del viernes (migración 119)
  async amistososDe(jugador, semana) {
    return grandes(`amistosos|${jugador}|${semana}`, (ya) => db().query(`select a.id::text as k, a.xmin::text as v,
        case when (a.id || ':' || a.xmin::text) = any($3::text[]) then null
          else json_build_object('id', a.id::text, 'de', a.de, 'para', a.para, 'estado', a.estado, 'tacticaDe', a.tactica_de, 'tacticaPara', a.tactica_para,
            'rival', a.rival, 'datos', a.datos)::text end as t
      from futrack.amistosos a where a.semana = $2 and (a.de = $1 or a.para = $1) and a.estado in ('pendiente', 'aceptado') order by a.id`, [jugador, semana, ya]));
  },
  async amistososOcupados(semana) {
    const filas = await db().query("select de::text as de, para::text as para from futrack.amistosos where semana = $1 and estado = 'aceptado' and para is not null", [semana]);
    return filas.flatMap((x) => [x.de, x.para]);
  },
  /** Tácticas jugadas en los amistosos: [{ semana, tactica }] (familiaridad). */
  async ensayosAmistoso(jugador) {
    return db().query(`select to_char(semana, 'YYYY-MM-DD') as semana, datos->'equipos'->(case when datos->>'local' = $1 then 'local' else 'visitante' end)->>'tactica' as tactica
      from futrack.amistosos where datos is not null and (de = $1::uuid or para = $1::uuid)`, [jugador]);
  },
  async tacticaAmistoso(jugador, semana, tactica) {
    const [x] = await db().query('select futrack.amistoso_tactica($1, $2, $3) as r', [jugador, semana, tactica]);
    return x.r;
  },
  async retarAmistoso(de, para, semana, tactica, rival) {
    const [x] = await db().query('select futrack.amistoso_retar($1, $2, $3, $4, $5::jsonb) as r', [de, para, semana, tactica, rival ? JSON.stringify(rival) : null]);
    return x.r;
  },
  async responderAmistoso(id, jugador, acepta) {
    const [x] = await db().query('select futrack.amistoso_responder($1, $2, $3) as r', [id, jugador, acepta]);
    return x.r;
  },
  async retirarAmistoso(jugador, semana) {
    const [x] = await db().query('select futrack.amistoso_retirar($1, $2) as r', [jugador, semana]);
    return x.r;
  },
  async amistosoContraIA(id) {
    await db().query("update futrack.amistosos set para = null, estado = 'aceptado' where id = $1 and estado = 'pendiente'", [id]);
  },
  async guardarAmistoso(id, datos) {
    await db().query('update futrack.amistosos set datos = $2::jsonb where id = $1 and datos is null', [id, JSON.stringify(datos)]);
  },
  // Crónicas escritas (migración 085): se escriben una vez y no cambian, así que se recuerdan en memoria
  async leerCronica(clave) {
    if (CRONICAS.has(clave)) return CRONICAS.get(clave);
    const [x] = await db().query(`select titular, texto, intentos >= ${MAX_INTENTOS_CRONICA} and pedida_at < now() - interval '60 seconds' as agotada
      from futrack.cronicas where clave = $1`, [clave]);
    if (x?.texto) { if (CRONICAS.size >= 500) CRONICAS.clear(); CRONICAS.set(clave, x); }
    return x || null;
  },
  /** Titulares ya escritos cuyas claves empiezan por `prefijo` (los partidos de una jornada). */
  async titularesCronica(prefijo) {
    return db().query('select clave, titular from futrack.cronicas where starts_with(clave, $1) and texto is not null', [prefijo]);
  },
  /** null si no hay modelo configurado; true si le toca a esta petición escribirla: nadie la ha pedido o la última lleva más de un minuto sin salir. */
  async reservarCronica(clave) {
    if (!hayCronista()) return null;
    const filas = await db().query(`insert into futrack.cronicas (clave) values ($1)
      on conflict (clave) do update set intentos = cronicas.intentos + 1, pedida_at = now()
        where cronicas.texto is null and cronicas.intentos < ${MAX_INTENTOS_CRONICA} and cronicas.pedida_at < now() - interval '60 seconds'
      returning 1`, [clave]);
    return filas.length > 0;
  },
  /** Si el modelo falla, null: la pantalla se queda con la crónica de siempre y se reintenta otro día. */
  async escribirCronica(p, contexto) {
    try { return await escribirCronica(p, contexto); } catch (e) { console.error('[futrack] crónica', e?.status || '', e?.message); return null; }
  },
  async guardarCronica(clave, c) {
    await db().query(`update futrack.cronicas set titular = $2, texto = $3, modelo = $4, tokens_entrada = $5, tokens_salida = $6
      where clave = $1`, [clave, c.titular, c.texto, c.modelo, c.entrada, c.salida]);
  },
  async guardarJornada(ligaId, semana, datos) {
    await db().query('insert into futrack.jornadas (liga_id, semana, datos) values ($1, $2, $3::jsonb) on conflict do nothing', [ligaId, semana, JSON.stringify(datos)]);
  },
};

export const servicio = crearServicio(almacen);

/** Añade el avatar (con la camiseta del club donde más años jugó) al futbolista del final de partida (solo existe con la partida terminada). */
export async function conAvatar(estado) {
  const id = estado?.final?.jugador?.id;
  if (!id) return estado;
  const cat = await catalogo();
  const f = cat.futbolistas[id];
  if (!f) return estado;
  estado.final.jugador.avatar = avatarDe(f, cat.clubes[clubPrincipal(f)]);
  return estado;
}
