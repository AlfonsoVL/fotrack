-- Futrack · esquema inicial (Neon, Postgres 18). Se aplica con el MCP de Neon (run_sql_transaction).
-- Toda la lógica del juego vive en funciones: las funciones de Vercel (/api) solo las llaman y
-- devuelven su JSON. Así nada que resuelva el reto sale de la base de datos antes de tiempo.

create extension if not exists unaccent;
create extension if not exists pgcrypto;

create schema if not exists futrack;

-- ── Utilidades ──
create or replace function futrack.hoy_madrid() returns date
language sql stable as $$ select (now() at time zone 'Europe/Madrid')::date $$;

create or replace function futrack.normalizar(t text) returns text
language sql immutable as $$
  select btrim(regexp_replace(lower(public.unaccent('public.unaccent'::regdictionary, coalesce(t, ''))), '[^a-z0-9]+', ' ', 'g'))
$$;

-- ── Catálogo ──
create table if not exists futrack.clubes (
  id text primary key,
  nombre text not null,
  siglas text not null,
  color1 text not null default '#2a587f',
  color2 text not null default '#ffffff',
  patron text not null default 'liso' check (patron in ('liso', 'rayas', 'mitad', 'banda', 'franja')),
  escudo_url text
);

create table if not exists futrack.futbolistas (
  id text primary key,
  nombre text not null,
  alias text[] not null default '{}',
  posicion text not null,
  pais text not null,
  bandera text not null default '',
  nacimiento int not null,
  seleccion_pais text,
  seleccion_partidos int,
  dato text,
  nivel text check (nivel in ('facil', 'normal', 'dificil', 'leyenda')),
  verificado boolean not null default false
);

create table if not exists futrack.trayectorias (
  futbolista_id text not null references futrack.futbolistas(id) on delete cascade,
  orden int not null,
  club_id text not null references futrack.clubes(id),
  desde int not null,
  hasta int,
  cedido boolean not null default false,
  primary key (futbolista_id, orden)
);

-- Nombres para el autocompletado (incluye a los futbolistas del juego y muchos más).
create table if not exists futrack.nombres_buscador (
  nombre text primary key,
  clave text not null
);
create index if not exists nombres_buscador_clave on futrack.nombres_buscador (clave text_pattern_ops);

-- ── Calendario ──
create table if not exists futrack.retos (
  id serial primary key,
  fecha date not null,
  nivel text not null check (nivel in ('facil', 'normal', 'dificil', 'leyenda')),
  futbolista_id text not null references futrack.futbolistas(id),
  unique (fecha, nivel)
);

-- ── Jugadores (sesión anónima por cookie: se guarda solo el hash del token) ──
create table if not exists futrack.jugadores (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  creado_at timestamptz not null default now(),
  visto_at timestamptz not null default now()
);

create table if not exists futrack.partidas (
  id serial primary key,
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  reto_id int not null references futrack.retos(id),
  estado text not null default 'jugando' check (estado in ('jugando', 'ganado', 'perdido')),
  creada_at timestamptz not null default now(),
  terminada_at timestamptz,
  unique (jugador_id, reto_id)
);

create table if not exists futrack.intentos (
  id serial primary key,
  partida_id int not null references futrack.partidas(id) on delete cascade,
  nombre text not null,
  acierto boolean not null,
  creado_at timestamptz not null default now()
);
create index if not exists intentos_partida on futrack.intentos (partida_id, id);

create table if not exists futrack.cromos (
  id serial primary key,
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  futbolista_id text not null references futrack.futbolistas(id),
  reto_id int not null references futrack.retos(id),
  rareza text not null check (rareza in ('bronce', 'plata', 'oro', 'leyenda')),
  a_la_primera boolean not null default false,
  creado_at timestamptz not null default now(),
  unique (jugador_id, reto_id)
);

create table if not exists futrack.logros (
  id text primary key,
  nombre text not null,
  descripcion text not null,
  metrica text not null,
  umbral int not null,
  icono text not null default 'trophy',
  secreta boolean not null default false,
  orden int not null default 0
);

create table if not exists futrack.jugador_logros (
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  logro_id text not null references futrack.logros(id),
  conseguido_at timestamptz not null default now(),
  primary key (jugador_id, logro_id)
);

-- ── Sesión ──
-- Devuelve el jugador del token (lo crea si no existe). El token lo genera la función de Vercel.
create or replace function futrack.sesion(p_token text) returns uuid
language plpgsql as $$
declare
  v_hash text := encode(digest(p_token, 'sha256'), 'hex');
  v_id uuid;
begin
  if p_token is null or length(p_token) < 32 then raise exception 'Sesión no válida'; end if;
  update futrack.jugadores set visto_at = now() where token_hash = v_hash returning id into v_id;
  if v_id is null then
    insert into futrack.jugadores (token_hash) values (v_hash)
    on conflict (token_hash) do update set visto_at = now()
    returning id into v_id;
  end if;
  return v_id;
end $$;

-- ── Estadísticas y métricas ──
create or replace function futrack.mis_estadisticas(p_jugador uuid) returns jsonb
language plpgsql stable as $$
declare
  v_hoy date := futrack.hoy_madrid();
  r jsonb;
begin
  with p as (
    select r.fecha, r.nivel, pa.estado, (select count(*) from futrack.intentos i where i.partida_id = pa.id) as n
    from futrack.partidas pa join futrack.retos r on r.id = pa.reto_id
    where pa.jugador_id = p_jugador and pa.estado <> 'jugando'
  ),
  -- Racha global: días seguidos con al menos un acierto
  dias as (select distinct fecha from p where estado = 'ganado'),
  islas as (select fecha, fecha - (row_number() over (order by fecha))::int as g from dias),
  tramos as (select min(fecha) as ini, max(fecha) as fin, count(*) as largo from islas group by g),
  -- Racha por nivel: aciertos seguidos en días consecutivos (un fallo o un día sin jugar la corta)
  pn as (select nivel, fecha, estado = 'ganado' as ok from p),
  pn_islas as (
    select nivel, fecha, fecha - (row_number() over (partition by nivel order by fecha))::int as g
    from pn where ok
  ),
  pn_tramos as (select nivel, max(fecha) as fin, count(*) as largo from pn_islas group by nivel, g),
  niveles as (select unnest(array['facil', 'normal', 'dificil', 'leyenda']) as nivel)
  select jsonb_build_object(
    'jugadas', (select count(*) from p),
    'ganadas', (select count(*) from p where estado = 'ganado'),
    'porcentaje', coalesce((select round(100.0 * count(*) filter (where estado = 'ganado') / nullif(count(*), 0)) from p), 0),
    'racha', coalesce((select largo from tramos where fin >= v_hoy - 1 order by fin desc limit 1), 0),
    'mejorRacha', coalesce((select max(largo) from tramos), 0),
    'medallas', (select count(*) from futrack.jugador_logros where jugador_id = p_jugador),
    'porNivel', (select jsonb_object_agg(nv.nivel, jsonb_build_object(
        'jugadas', (select count(*) from p where p.nivel = nv.nivel),
        'ganadas', (select count(*) from p where p.nivel = nv.nivel and estado = 'ganado'),
        -- la racha sigue viva si el último acierto es de hoy o de ayer y no hay fallo después
        'racha', coalesce((select t.largo from pn_tramos t where t.nivel = nv.nivel and t.fin >= v_hoy - 1
                             and not exists (select 1 from p x where x.nivel = nv.nivel and x.estado = 'perdido' and x.fecha > t.fin)
                           order by t.fin desc limit 1), 0),
        'mejorRacha', coalesce((select max(t.largo) from pn_tramos t where t.nivel = nv.nivel), 0),
        'distribucion', (select jsonb_agg(coalesce((select count(*) from p where p.nivel = nv.nivel and
              case when k = 7 then estado = 'perdido' else estado = 'ganado' and n = k end), 0) order by k)
            from generate_series(1, 7) k)
      )) from niveles nv)
  ) into r;
  return r;
end $$;

create or replace function futrack._metricas(p_jugador uuid) returns jsonb
language sql stable as $$
  with g as (
    select pa.id, r.fecha, r.nivel, pa.terminada_at,
           (select count(*) from futrack.intentos i where i.partida_id = pa.id) as n
    from futrack.partidas pa join futrack.retos r on r.id = pa.reto_id
    where pa.jugador_id = p_jugador and pa.estado = 'ganado'
  )
  select jsonb_build_object(
    'aciertos', (select count(*) from g),
    'mejor_racha', (futrack.mis_estadisticas(p_jugador) ->> 'mejorRacha')::int,
    'a_la_primera', (select count(*) from g where n = 1),
    'en_el_descuento', (select count(*) from g where n = 6),
    'max_aciertos_dia', coalesce((select max(c) from (select count(*) c from g group by fecha) x), 0),
    'aciertos_dificil', (select count(*) from g where nivel = 'dificil'),
    'aciertos_leyenda', (select count(*) from g where nivel = 'leyenda'),
    'de_madrugada', (select count(*) from g where extract(hour from terminada_at at time zone 'Europe/Madrid') < 6)
  )
$$;

create or replace function futrack._evaluar_logros(p_jugador uuid) returns jsonb
language plpgsql as $$
declare
  m jsonb := futrack._metricas(p_jugador);
  nuevos jsonb;
begin
  with ins as (
    insert into futrack.jugador_logros (jugador_id, logro_id)
    select p_jugador, l.id from futrack.logros l
    where coalesce((m ->> l.metrica)::int, 0) >= l.umbral
    on conflict do nothing
    returning logro_id, conseguido_at
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre, 'descripcion', l.descripcion,
           'icono', l.icono, 'conseguido_at', ins.conseguido_at) order by l.orden), '[]')
    into nuevos
  from ins join futrack.logros l on l.id = ins.logro_id;
  return nuevos;
end $$;

create or replace function futrack.mis_logros(p_jugador uuid) returns jsonb
language sql stable as $$
  with m as (select futrack._metricas(p_jugador) as m)
  select coalesce(jsonb_agg(
    case when l.secreta and jl.conseguido_at is null then
      jsonb_build_object('id', l.id, 'nombre', '???', 'descripcion', 'Medalla secreta', 'icono', 'circle-help', 'secreta', true, 'conseguido_at', null)
    else
      jsonb_build_object('id', l.id, 'nombre', l.nombre, 'descripcion', l.descripcion, 'icono', l.icono, 'umbral', l.umbral,
        'secreta', l.secreta, 'progreso', least(coalesce((m.m ->> l.metrica)::int, 0), l.umbral), 'conseguido_at', jl.conseguido_at)
    end order by l.orden), '[]')
  from futrack.logros l
  cross join m
  left join futrack.jugador_logros jl on jl.logro_id = l.id and jl.jugador_id = p_jugador
$$;

-- ── Pintado del estado de una partida (solo lo visible) ──
create or replace function futrack._escudo(c futrack.clubes, con_nombre boolean) returns jsonb
language sql immutable as $$
  select jsonb_strip_nulls(jsonb_build_object('siglas', c.siglas, 'colores', jsonb_build_array(c.color1, c.color2),
    'patron', c.patron, 'url', c.escudo_url, 'nombre', case when con_nombre then c.nombre end))
$$;

create or replace function futrack._estado(p_partida int, p_extra jsonb default '{}') returns jsonb
language plpgsql stable as $$
declare
  pa futrack.partidas;
  re futrack.retos;
  f futrack.futbolistas;
  v_fallos int;
  v_total int;
  v_visibles int;
  v_pistas int;
  v_terminada boolean;
  v_tramos jsonb;
  v_pistas_json jsonb;
  v_final jsonb := null;
  v_stats jsonb;
  v_intentos jsonb;
begin
  select * into pa from futrack.partidas where id = p_partida;
  select * into re from futrack.retos where id = pa.reto_id;
  select * into f from futrack.futbolistas where id = re.futbolista_id;
  v_terminada := pa.estado <> 'jugando';
  select count(*) filter (where not acierto),
         coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'acierto', acierto) order by id), '[]')
    into v_fallos, v_intentos
  from futrack.intentos where partida_id = pa.id;
  select count(*) into v_total from futrack.trayectorias where futbolista_id = f.id;
  v_visibles := case when re.nivel = 'leyenda' and not v_terminada then least(v_total, 1 + v_fallos) else v_total end;
  v_pistas := case when v_terminada then 5 else least(5, v_fallos) end;

  select coalesce(jsonb_agg(
    case
      when re.nivel = 'facil' then jsonb_build_object('escudo', futrack._escudo(c, true), 'cedido', t.cedido, 'club', c.nombre, 'desde', t.desde, 'hasta', t.hasta)
      when re.nivel = 'normal' then jsonb_build_object('escudo', futrack._escudo(c, false), 'cedido', t.cedido, 'desde', t.desde, 'hasta', t.hasta)
      when re.nivel = 'dificil' then jsonb_build_object('escudo', futrack._escudo(c, false), 'cedido', t.cedido)
      else jsonb_build_object('escudo', futrack._escudo(c, false), 'cedido', false)
    end order by t.orden), '[]')
  into v_tramos
  from futrack.trayectorias t join futrack.clubes c on c.id = t.club_id
  where t.futbolista_id = f.id and t.orden <= (select orden from futrack.trayectorias x where x.futbolista_id = f.id order by orden offset v_visibles - 1 limit 1);

  v_pistas_json := jsonb_build_array(
    case when v_pistas >= 1 then jsonb_build_object('tipo', 'posicion', 'etiqueta', 'Posición', 'valor', f.posicion)
         else jsonb_build_object('tipo', 'posicion', 'etiqueta', 'Posición', 'bloqueada', true) end,
    case when v_pistas >= 2 then jsonb_build_object('tipo', 'nacionalidad', 'etiqueta', 'Nacionalidad', 'valor', f.pais, 'bandera', f.bandera)
         else jsonb_build_object('tipo', 'nacionalidad', 'etiqueta', 'Nacionalidad', 'bloqueada', true) end,
    case when v_pistas >= 3 then jsonb_build_object('tipo', 'decada', 'etiqueta', 'Década de nacimiento', 'valor', 'Años ' || right(((f.nacimiento / 10) * 10)::text, 2))
         else jsonb_build_object('tipo', 'decada', 'etiqueta', 'Década de nacimiento', 'bloqueada', true) end,
    case when v_pistas >= 4 then jsonb_build_object('tipo', 'seleccion', 'etiqueta', 'Selección', 'valor', coalesce(f.seleccion_pais || ' · ' || f.seleccion_partidos || ' partidos', 'Sin partidos internacionales'))
         else jsonb_build_object('tipo', 'seleccion', 'etiqueta', 'Selección', 'bloqueada', true) end,
    case when v_pistas >= 5 then jsonb_build_object('tipo', 'iniciales', 'etiqueta', 'Iniciales',
           'valor', (select string_agg(left(w, 1) || '.', ' ') from unnest(string_to_array(f.nombre, ' ')) w))
         else jsonb_build_object('tipo', 'iniciales', 'etiqueta', 'Iniciales', 'bloqueada', true) end
  );

  if v_terminada then
    v_final := jsonb_build_object(
      'jugador', jsonb_build_object(
        'id', f.id, 'nombre', f.nombre, 'posicion', f.posicion, 'nacimiento', f.nacimiento,
        'nacionalidad', jsonb_build_object('pais', f.pais, 'bandera', f.bandera),
        'seleccion', jsonb_build_object('pais', f.seleccion_pais, 'partidos', f.seleccion_partidos),
        'trayectoria', (select jsonb_agg(jsonb_build_object('escudo', futrack._escudo(c, true), 'cedido', t.cedido,
            'club', c.nombre, 'desde', t.desde, 'hasta', t.hasta) order by t.orden)
          from futrack.trayectorias t join futrack.clubes c on c.id = t.club_id where t.futbolista_id = f.id)),
      'dato', f.dato,
      'cromo', (select jsonb_build_object('jugador', cr.futbolista_id, 'rareza', cr.rareza, 'aLaPrimera', cr.a_la_primera)
                from futrack.cromos cr where cr.jugador_id = pa.jugador_id and cr.reto_id = re.id));
  end if;

  v_stats := futrack.mis_estadisticas(pa.jugador_id);
  return jsonb_build_object(
    'reto', jsonb_build_object('id', re.id, 'nivel', re.nivel, 'fecha', re.fecha, 'numero', re.fecha - date '2026-11-30' + 1),
    'estado', pa.estado,
    'max', 6,
    'intentos', v_intentos,
    'trayectoria', v_tramos,
    'clubesOcultos', case when re.nivel = 'leyenda' and not v_terminada then null else 0 end,
    'pistas', v_pistas_json,
    'final', v_final,
    'racha', v_stats -> 'racha',
    'mejorRacha', v_stats -> 'mejorRacha'
  ) || p_extra;
end $$;

-- ── API del juego ──
create or replace function futrack.empezar_reto(p_jugador uuid, p_nivel text) returns jsonb
language plpgsql as $$
declare
  v_reto int;
  v_partida int;
begin
  select id into v_reto from futrack.retos where fecha = futrack.hoy_madrid() and nivel = p_nivel;
  if v_reto is null then raise exception 'No hay reto para hoy'; end if;
  insert into futrack.partidas (jugador_id, reto_id) values (p_jugador, v_reto)
  on conflict (jugador_id, reto_id) do update set jugador_id = excluded.jugador_id
  returning id into v_partida;
  return futrack._estado(v_partida);
end $$;

create or replace function futrack.responder(p_jugador uuid, p_reto int, p_texto text) returns jsonb
language plpgsql as $$
declare
  pa futrack.partidas;
  f futrack.futbolistas;
  v_nivel text;
  v_n text := futrack.normalizar(left(p_texto, 60));
  v_acierto boolean;
  v_usados int;
  v_logros jsonb := '[]';
begin
  if v_n = '' then raise exception 'Escribe un jugador'; end if;
  select * into pa from futrack.partidas where jugador_id = p_jugador and reto_id = p_reto for update;
  if pa.id is null then raise exception 'No hay partida para ese reto'; end if;
  if pa.estado <> 'jugando' then raise exception 'La partida ya ha terminado'; end if;
  if exists (select 1 from futrack.intentos where partida_id = pa.id and futrack.normalizar(nombre) = v_n) then
    raise exception 'Ya lo has probado';
  end if;
  select r.nivel into v_nivel from futrack.retos r where r.id = p_reto;
  select fu.* into f from futrack.retos r join futrack.futbolistas fu on fu.id = r.futbolista_id where r.id = p_reto;
  v_acierto := v_n = futrack.normalizar(f.nombre) or exists (select 1 from unnest(f.alias) a where futrack.normalizar(a) = v_n);
  insert into futrack.intentos (partida_id, nombre, acierto) values (pa.id, left(btrim(p_texto), 60), v_acierto);
  select count(*) into v_usados from futrack.intentos where partida_id = pa.id;

  if v_acierto or v_usados >= 6 then
    update futrack.partidas set estado = case when v_acierto then 'ganado' else 'perdido' end, terminada_at = now() where id = pa.id;
    if v_acierto then
      insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera)
      values (p_jugador, f.id, p_reto,
              case v_nivel when 'facil' then 'bronce' when 'normal' then 'plata' when 'dificil' then 'oro' else 'leyenda' end,
              v_usados = 1)
      on conflict do nothing;
    end if;
    v_logros := futrack._evaluar_logros(p_jugador);
  end if;
  return futrack._estado(pa.id, jsonb_build_object('ultimo', jsonb_build_object('acierto', v_acierto), 'logrosPartida', v_logros));
end $$;

create or replace function futrack.estados_hoy(p_jugador uuid) returns jsonb
language sql stable as $$
  select coalesce(jsonb_object_agg(r.nivel, jsonb_build_object('estado', pa.estado,
           'intentos', (select count(*) from futrack.intentos i where i.partida_id = pa.id))), '{}')
  from futrack.retos r join futrack.partidas pa on pa.reto_id = r.id and pa.jugador_id = p_jugador
  where r.fecha = futrack.hoy_madrid()
$$;

create or replace function futrack.mis_cromos(p_jugador uuid) returns jsonb
language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object('jugador', c.futbolista_id, 'nombre', f.nombre, 'rareza', c.rareza,
           'aLaPrimera', c.a_la_primera, 'fecha', r.fecha) order by c.id), '[]')
  from futrack.cromos c join futrack.futbolistas f on f.id = c.futbolista_id join futrack.retos r on r.id = c.reto_id
  where c.jugador_id = p_jugador
$$;

create or replace function futrack.buscar_jugadores(p_q text) returns jsonb
language sql stable as $$
  with q as (select futrack.normalizar(left(p_q, 60)) as n)
  select coalesce(jsonb_agg(jsonb_build_object('id', replace(b.clave, ' ', '-'), 'nombre', b.nombre) order by b.nombre), '[]')
  from (
    select nb.* from futrack.nombres_buscador nb, q
    where length(q.n) >= 2 and (nb.clave like q.n || '%' or nb.clave like '% ' || q.n || '%' or (length(q.n) >= 4 and nb.clave like '%' || q.n || '%'))
    order by nb.nombre limit 8
  ) b
$$;

-- ── Calendario: rellena los días que falten rotando los futbolistas de cada nivel ──
create or replace function futrack.programar_retos(p_desde date, p_dias int) returns int
language plpgsql as $$
declare
  v_n int := 0;
  d date;
  nv text;
  v_pool text[];
begin
  for d in select generate_series(p_desde, p_desde + p_dias - 1, interval '1 day')::date loop
    foreach nv in array array['facil', 'normal', 'dificil', 'leyenda'] loop
      select array_agg(id order by id) into v_pool from futrack.futbolistas where nivel = nv;
      continue when v_pool is null;
      insert into futrack.retos (fecha, nivel, futbolista_id)
      values (d, nv, v_pool[1 + ((d - date '2026-01-01') % array_length(v_pool, 1))])
      on conflict (fecha, nivel) do nothing;
      if found then v_n := v_n + 1; end if;
    end loop;
  end loop;
  return v_n;
end $$;
