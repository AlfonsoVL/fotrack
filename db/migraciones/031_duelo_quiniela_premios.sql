-- Duelo de retos y quiniela del domingo (4 dic, decididos con el usuario; lógica en src/logica/duelo.js).
-- quinielas: pronóstico de cada entrenador para su partido de cada liga y semana (signo G/E/P y marcador opcional).
-- premios: sobres ganados en el duelo de retos (tipo 'duelo', clave '<liga>|<semana>') o por acertar el marcador exacto
-- de la quiniela (tipo 'quiniela'); se abren una sola vez con abrir_premio (como el del jugador de la semana).
create table futrack.quinielas (
  liga_id integer not null references futrack.ligas(id) on delete cascade,
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  semana date not null,
  signo text not null check (signo in ('G', 'E', 'P')),
  mios smallint check (mios between 0 and 9),
  suyos smallint check (suyos between 0 and 9),
  actualizado_at timestamptz not null default now(),
  primary key (liga_id, jugador_id, semana)
);

alter table futrack.quinielas enable row level security;

create table futrack.premios (
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  tipo text not null check (tipo in ('duelo', 'quiniela')),
  clave text not null,
  datos jsonb not null default '{}'::jsonb,
  sobre_abierto boolean not null default false,
  sobre_cromo_id integer,
  sobre_abierto_at timestamptz,
  creado_at timestamptz not null default now(),
  primary key (jugador_id, tipo, clave)
);

alter table futrack.premios enable row level security;

-- Abre un premio (una sola vez): sobre como el de un reto Normal, con el reto Normal del día (el domingo tras el cierre,
-- el del lunes) y origen 'premio'. Devuelve el futbolista o null.
create or replace function futrack.abrir_premio(p_jugador uuid, p_tipo text, p_clave text) returns text language plpgsql as $$
declare v_f text; v_reto integer; v_cromo integer; v_dia date; v_ahora timestamp := now() at time zone 'Europe/Madrid';
begin
  perform 1 from futrack.premios where jugador_id = p_jugador and tipo = p_tipo and clave = p_clave and not sobre_abierto for update;
  if not found then return null; end if;
  v_dia := case when extract(isodow from v_ahora) = 7 and v_ahora::time >= time '20:00' then v_ahora::date + 1 else v_ahora::date end;
  select r.id into v_reto from futrack.retos r where r.nivel = 'normal' and r.fecha <= v_dia order by r.fecha desc limit 1;
  v_f := futrack._elegir_sobre(p_jugador, array[]::text[], 'normal');
  if v_f is null or v_reto is null then return null; end if;
  insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera, origen)
    values (p_jugador, v_f, v_reto, futrack._rareza_jugador(v_f), false, 'premio') returning id into v_cromo;
  update futrack.premios set sobre_abierto = true, sobre_cromo_id = v_cromo, sobre_abierto_at = now()
    where jugador_id = p_jugador and tipo = p_tipo and clave = p_clave;
  return v_f;
end $$;
