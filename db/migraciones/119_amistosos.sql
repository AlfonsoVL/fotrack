-- Amistosos del viernes (24 dic 2026, src/logica/amistosos.js): un partido opcional por jugador y semana contra otro
-- míster (que tiene que aceptar) o contra un equipo de la IA (`para` null). `datos` = el partido jugado, como en las
-- jornadas. `tactica_de` y `tactica_para`: la de cada uno solo para ese partido (null = la de la semana). `rival`: el de
-- la IA, {tactica, nivel} o {domingo: liga} (null = el de por defecto). Las funciones van con un bloqueo por semana, para que dos retos a la vez no dejen a nadie con dos
-- partidos, y devuelven un código que traduce servicio.js; los plazos los comprueba el servicio.
create table if not exists futrack.amistosos (
  id bigserial primary key,
  semana date not null,
  de uuid not null references futrack.jugadores(id) on delete cascade,
  para uuid references futrack.jugadores(id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aceptado', 'rechazado', 'retirado')),
  tactica_de text,
  tactica_para text,
  rival jsonb,
  datos jsonb,
  creado_at timestamptz not null default now(),
  check (para is null or para <> de)
);
create index if not exists amistosos_de on futrack.amistosos (de, semana);
create index if not exists amistosos_para on futrack.amistosos (para, semana);
alter table futrack.amistosos enable row level security;

-- ¿Tiene ya partido aceptado contra otro míster esa semana?
create or replace function futrack._amistoso_ocupado(p_jugador uuid, p_semana date) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from futrack.amistosos where semana = p_semana and estado = 'aceptado' and para is not null and p_jugador in (de, para));
$$;

-- Deja cerrado el partido entre los dos: fuera sus otros retos enviados y los de la IA, y rechazados los recibidos.
create or replace function futrack._amistoso_cerrar(p_id bigint) returns void
language plpgsql set search_path = '' as $$
declare a futrack.amistosos;
begin
  update futrack.amistosos set estado = 'aceptado' where id = p_id returning * into a;
  update futrack.amistosos set estado = case when de in (a.de, a.para) then 'retirado' else 'rechazado' end
    where semana = a.semana and id <> a.id and datos is null
      and (estado = 'pendiente' and (de in (a.de, a.para) or para in (a.de, a.para))
        or estado = 'aceptado' and para is null and de in (a.de, a.para));
end $$;

create or replace function futrack.amistoso_retar(p_de uuid, p_para uuid, p_semana date, p_tactica text, p_rival jsonb) returns text
language plpgsql set search_path = '' as $$
declare v_suyo bigint;
begin
  perform pg_advisory_xact_lock(hashtext('amistosos'), hashtext(p_semana::text));
  if futrack._amistoso_ocupado(p_de, p_semana) then return 'ya_tienes'; end if;
  if exists (select 1 from futrack.amistosos where semana = p_semana and de = p_de and datos is not null) then return 'jugado'; end if;
  if p_para is not null then
    if futrack._amistoso_ocupado(p_para, p_semana) then return 'ocupado'; end if;
    -- Ya te había retado: queda cerrado
    select id into v_suyo from futrack.amistosos where semana = p_semana and de = p_para and para = p_de and estado = 'pendiente' limit 1;
    if v_suyo is not null then
      update futrack.amistosos set tactica_para = p_tactica where id = v_suyo;
      perform futrack._amistoso_cerrar(v_suyo);
      return 'aceptado';
    end if;
  end if;
  update futrack.amistosos set estado = 'retirado'
    where semana = p_semana and de = p_de and (estado = 'pendiente' or (estado = 'aceptado' and para is null));
  insert into futrack.amistosos (semana, de, para, estado, tactica_de, rival)
    values (p_semana, p_de, p_para, case when p_para is null then 'aceptado' else 'pendiente' end, p_tactica, case when p_para is null then p_rival end);
  return 'ok';
end $$;

create or replace function futrack.amistoso_responder(p_id bigint, p_jugador uuid, p_acepta boolean) returns text
language plpgsql set search_path = '' as $$
declare a futrack.amistosos;
begin
  select * into a from futrack.amistosos where id = p_id;
  if a.id is null then return 'no'; end if;
  perform pg_advisory_xact_lock(hashtext('amistosos'), hashtext(a.semana::text));
  select * into a from futrack.amistosos where id = p_id;
  if a.id is null or a.para is distinct from p_jugador or a.estado <> 'pendiente' then return 'no'; end if;
  if not p_acepta then update futrack.amistosos set estado = 'rechazado' where id = p_id; return 'ok'; end if;
  if futrack._amistoso_ocupado(p_jugador, a.semana) then return 'ya_tienes'; end if;
  if futrack._amistoso_ocupado(a.de, a.semana) then return 'ocupado'; end if;
  perform futrack._amistoso_cerrar(p_id);
  return 'ok';
end $$;

-- Retira el reto o el partido. Si ya estaba aceptado por otro míster, el otro no se queda sin jugar: contra la IA.
create or replace function futrack.amistoso_retirar(p_jugador uuid, p_semana date) returns text
language plpgsql set search_path = '' as $$
declare a futrack.amistosos;
begin
  perform pg_advisory_xact_lock(hashtext('amistosos'), hashtext(p_semana::text));
  select * into a from futrack.amistosos where semana = p_semana and datos is null
    and ((estado = 'aceptado' and p_jugador in (de, para)) or (estado = 'pendiente' and de = p_jugador))
    order by estado limit 1;
  if a.id is null then return 'no'; end if;
  update futrack.amistosos set estado = 'retirado' where id = a.id;
  if a.estado = 'aceptado' and a.para is not null then
    insert into futrack.amistosos (semana, de, para, estado, tactica_de)
      values (p_semana, case when a.de = p_jugador then a.para else a.de end, null, 'aceptado', case when a.de = p_jugador then a.tactica_para else a.tactica_de end);
  end if;
  return 'ok';
end $$;

-- Cambia la táctica del viernes en el partido o el reto que tenga
create or replace function futrack.amistoso_tactica(p_jugador uuid, p_semana date, p_tactica text) returns text
language plpgsql set search_path = '' as $$
declare a futrack.amistosos;
begin
  perform pg_advisory_xact_lock(hashtext('amistosos'), hashtext(p_semana::text));
  select * into a from futrack.amistosos where semana = p_semana and datos is null
    and ((estado = 'aceptado' and p_jugador in (de, para)) or (estado = 'pendiente' and de = p_jugador))
    order by estado limit 1;
  if a.id is null then return 'no'; end if;
  update futrack.amistosos set tactica_de = case when de = p_jugador then p_tactica else tactica_de end,
    tactica_para = case when de = p_jugador then tactica_para else p_tactica end where id = a.id;
  return 'ok';
end $$;
