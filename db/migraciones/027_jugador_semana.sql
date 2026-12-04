-- Jugador de la semana (4 dic, decidido con el usuario): cada domingo, la mejor nota del entrenador en sus partidos
-- de liga (src/logica/notas.js) se lleva un galón (recuerdo en la carta, no suma media) y el entrenador, 1 sobre de
-- regalo (como el de un reto Normal: sello +2, calidad 1★, cuenta como cromo de la semana en que se abre).
-- Una fila por entrenador y semana (lunes); futbolista null = esa semana no jugó con cromos (para no recalcular).
-- El cromo del sobre va con origen 'premio' para no mezclarse con los sobres del reto de ese día (`_estado`).
create table futrack.jugadores_semana (
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  semana date not null,
  futbolista_id text references futrack.futbolistas(id) on delete set null,
  datos jsonb not null default '{}'::jsonb,
  sobre_abierto boolean not null default false,
  sobre_cromo_id integer,
  sobre_abierto_at timestamptz,
  creado_at timestamptz not null default now(),
  primary key (jugador_id, semana)
);

alter table futrack.jugadores_semana enable row level security;

alter table futrack.cromos drop constraint cromos_origen_check;

alter table futrack.cromos add constraint cromos_origen_check check (origen = any (array['reto', 'sobre', 'fichaje', 'premio']));

-- Abre el sobre de una semana (una sola vez): elige el cromo como un sobre de reto Normal y lo pega con el reto Normal
-- del día (sello +2). El domingo después del cierre (20:00) usa el reto del lunes: el cromo cuenta para el equipo que
-- se está preparando. Devuelve el futbolista o null si ya estaba abierto, no hay premio o no hay cromo que dar.
create or replace function futrack.abrir_sobre_semana(p_jugador uuid, p_semana date) returns text language plpgsql as $$
declare v_f text; v_reto integer; v_cromo integer; v_dia date; v_ahora timestamp := now() at time zone 'Europe/Madrid';
begin
  perform 1 from futrack.jugadores_semana where jugador_id = p_jugador and semana = p_semana and futbolista_id is not null and not sobre_abierto for update;
  if not found then return null; end if;
  v_dia := case when extract(isodow from v_ahora) = 7 and v_ahora::time >= time '20:00' then v_ahora::date + 1 else v_ahora::date end;
  select r.id into v_reto from futrack.retos r where r.nivel = 'normal' and r.fecha <= v_dia order by r.fecha desc limit 1;
  v_f := futrack._elegir_sobre(p_jugador, array[]::text[], 'normal');
  if v_f is null or v_reto is null then return null; end if;
  insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera, origen)
    values (p_jugador, v_f, v_reto, futrack._rareza_jugador(v_f), false, 'premio') returning id into v_cromo;
  update futrack.jugadores_semana set sobre_abierto = true, sobre_cromo_id = v_cromo, sobre_abierto_at = now()
    where jugador_id = p_jugador and semana = p_semana;
  return v_f;
end $$;
