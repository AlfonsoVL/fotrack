-- Retos libres (28 dic): quien no tiene club juega otros cuatro futbolistas, para que mirar los retos en una ventana
-- privada no sirva en la cuenta de siempre.
-- · Juega el calendario de siempre quien tiene club (Mi equipo) o futbolista en el modo carrera desde hace 7 días
--   o más. Los clubes que ya existían al publicarlo no esperan.
-- · El reto libre de cada nivel se elige al azar la primera vez que alguien lo pide ese día: nunca hay retos libres
--   futuros en la tabla, así que las migraciones de calendario (por fecha y nivel) siguen valiendo tal cual.
-- · Quien ya ha empezado un reto hoy sigue con el suyo, aunque cree el club después.
-- Se puede aplicar antes o después de desplegar. Aplicar todo en una transacción.

alter table futrack.retos add column if not exists libre boolean not null default false;

alter table futrack.retos drop constraint if exists retos_fecha_nivel_key;

create unique index if not exists retos_calendario_fecha_nivel on futrack.retos (fecha, nivel) where not libre;

create unique index if not exists retos_libres_fecha_nivel on futrack.retos (fecha, nivel) where libre;

create or replace view futrack.retos_calendario as
  select id, fecha, nivel, futbolista_id from futrack.retos where not libre;

-- Desde qué día juega el calendario de siempre: 7 días después de crear el club (o su futbolista de carrera); los
-- creados antes de publicar esto, sin espera. null = no tiene club
create or replace function futrack._calendario_desde(p_jugador uuid) returns date language sql stable as $$
  select min((x.creado at time zone 'Europe/Madrid')::date
    + case when x.creado < timestamptz '2026-12-28 18:45:00+01' then 0 else 7 end)
  from (
    select e.creado_at as creado from futrack.entrenadores e where e.jugador_id = p_jugador and btrim(e.club) <> ''
    union all
    select c.unido_at from futrack.carrera_futbolistas c where c.jugador_id = p_jugador
  ) x
$$;

-- Para el aviso del inicio: null si juega el calendario; si no, {motivo: sin_club | espera, desde}. Con el reto de hoy
-- empezado, manda el que está jugando
create or replace function futrack.reto_libre(p_jugador uuid) returns jsonb language sql stable as $$
  select case
    when d.desde <= futrack.hoy_madrid() then null
    when exists (
      select 1 from futrack.partidas pa join futrack.retos r on r.id = pa.reto_id
      where pa.jugador_id = p_jugador and r.fecha = futrack.hoy_madrid() and not r.libre) then null
    else jsonb_build_object('motivo', case when d.desde is null then 'sin_club' else 'espera' end, 'desde', d.desde) end
  from (select futrack._calendario_desde(p_jugador) as desde) d
$$;

-- El reto libre de hoy de un nivel; si aún no existe, lo elige: nadie que salga en el calendario 30 días antes o
-- después, ni en otro reto libre de los últimos 30
create or replace function futrack._reto_libre_hoy(p_nivel text) returns integer language plpgsql as $$
declare v_id integer; v_f text; v_hoy date := futrack.hoy_madrid();
begin
  select id into v_id from futrack.retos where fecha = v_hoy and nivel = p_nivel and libre;
  if v_id is not null then return v_id; end if;
  select f.id into v_f from futrack.futbolistas f
  where f.verificado and f.nivel = p_nivel
    and not exists (select 1 from futrack.retos r where r.futbolista_id = f.id and r.fecha between v_hoy - 30 and v_hoy + 30)
  order by random() limit 1;
  if v_f is null then return null; end if;
  insert into futrack.retos (fecha, nivel, futbolista_id, libre) values (v_hoy, p_nivel, v_f, true)
  on conflict (fecha, nivel) where libre do nothing;
  select id into v_id from futrack.retos where fecha = v_hoy and nivel = p_nivel and libre;
  return v_id;
end $$;

create or replace function futrack.empezar_reto(p_jugador uuid, p_nivel text) returns jsonb language plpgsql as $$
declare
  v_reto int;
  v_partida int;
  v_otro text;
begin
  perform pg_advisory_xact_lock(hashtext('futrack-reto-' || p_jugador::text));
  -- Con un reto ya empezado hoy, se sigue con ese (sea libre o no) y los demás niveles están cerrados
  select pa.id, r.nivel into v_partida, v_otro from futrack.partidas pa join futrack.retos r on r.id = pa.reto_id
  where pa.jugador_id = p_jugador and r.fecha = futrack.hoy_madrid()
  order by pa.id limit 1;
  if v_partida is not null then
    if v_otro <> p_nivel then raise exception 'Hoy ya has elegido el nivel %', v_otro; end if;
    return futrack._estado(v_partida);
  end if;
  if futrack._calendario_desde(p_jugador) <= futrack.hoy_madrid() then
    select id into v_reto from futrack.retos_calendario where fecha = futrack.hoy_madrid() and nivel = p_nivel;
  else
    v_reto := futrack._reto_libre_hoy(p_nivel);
  end if;
  if v_reto is null then raise exception 'No hay reto para hoy'; end if;
  insert into futrack.partidas (jugador_id, reto_id) values (p_jugador, v_reto) returning id into v_partida;
  return futrack._estado(v_partida);
end $$;

create or replace function futrack._reto_de(p_fecha date, p_nivel text) returns text language sql stable as $$
  select futbolista_id from futrack.retos_calendario where fecha = p_fecha and nivel = p_nivel
$$;

-- programar_retos solo mira y escribe el calendario; _estado dice si el reto es libre
do $m$
declare d text;
begin
  d := pg_get_functiondef('futrack.programar_retos(date, integer, boolean)'::regprocedure);
  if strpos(d, 'retos_calendario') = 0 then
    if strpos(d, 'on conflict (fecha, nivel) do update') = 0 or strpos(d, 'from futrack.retos r') = 0 then
      raise exception 'programar_retos: no es la versión esperada';
    end if;
    d := replace(d, 'from futrack.retos r', 'from futrack.retos_calendario r');
    d := replace(d, 'join futrack.retos r', 'join futrack.retos_calendario r');
    d := replace(d, 'on conflict (fecha, nivel) do update', 'on conflict (fecha, nivel) where not libre do update');
    execute d;
  end if;
  d := pg_get_functiondef('futrack._estado(integer, jsonb)'::regprocedure);
  if strpos(d, 're.libre') = 0 then
    if strpos(d, '''fecha'', re.fecha,') = 0 then raise exception '_estado: no es la versión esperada'; end if;
    execute replace(d, '''fecha'', re.fecha,', '''fecha'', re.fecha, ''libre'', re.libre,');
  end if;
end $m$;
