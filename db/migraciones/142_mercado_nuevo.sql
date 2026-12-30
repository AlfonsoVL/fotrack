-- Mercado nuevo (30 dic, a petición del usuario; antes solo se cambiaban repetidos y casi no hay): se cambia cualquier
-- cromo, uno por uno, dos por uno o tres por uno. El cromo fichado llega sin sello ni estrellas (media de base) y cuenta como
-- cromo de la semana en que llega, menos si ya se tuvo antes (entonces, veterano y con sus partidos gastados).
-- APLICAR ANTES DE DESPLEGAR: solo añade columnas, tablas y una función; la versión anterior sigue funcionando.

-- null = fichado antes de este cambio (veterano y con su sello); true = cuenta como cromo de la semana; false = recuperado
alter table futrack.cromos add column if not exists fresco boolean;

-- Varios por uno: `pide` y `da` siguen siendo el primero de cada lado
alter table futrack.fichajes_propuestas add column if not exists pide_mas text[] not null default '{}';
alter table futrack.fichajes_propuestas add column if not exists da_mas text[] not null default '{}';

-- Los que se han cambiado siguen pegados en el álbum (no se pueden alinear) y, si vuelven, vuelven como veteranos
create table if not exists futrack.cromos_cedidos (
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  futbolista_id text not null references futrack.futbolistas(id),
  cedido_at timestamptz not null default now(),
  primary key (jugador_id, futbolista_id)
);
-- «No se cambia»
create table if not exists futrack.fichajes_protegidos (
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  futbolista_id text not null references futrack.futbolistas(id),
  primary key (jugador_id, futbolista_id)
);
-- «Me interesa»: `de` quiere un cromo de `para` (caduca a los 7 días, INTERES_DIAS en src/logica/fichajes.js)
create table if not exists futrack.fichajes_interes (
  de uuid not null references futrack.jugadores(id) on delete cascade,
  para uuid not null references futrack.jugadores(id) on delete cascade,
  futbolista_id text not null references futrack.futbolistas(id),
  creado_at timestamptz not null default now(),
  primary key (de, para, futbolista_id)
);
create index if not exists fichajes_interes_para on futrack.fichajes_interes (para);
-- «Busco»: por tipo, nunca por nombre
create table if not exists futrack.fichajes_busco (
  id serial primary key,
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  pos text check (pos in ('POR', 'DEF', 'MC', 'DEL')),
  rareza text check (rareza in ('bronce', 'plata', 'oro', 'leyenda')),
  pais text,
  creado_at timestamptz not null default now(),
  check (pos is not null or rareza is not null or pais is not null)
);
create index if not exists fichajes_busco_jugador on futrack.fichajes_busco (jugador_id);

-- Cierra una propuesta: `p_pide` son cromos de quien la recibe y `p_da`, de quien la envió. Atómica.
create or replace function futrack.fichaje_cerrar(p_id integer, p_pide integer[], p_da integer[], p_max integer) returns jsonb language plpgsql as $$
declare pr futrack.fichajes_propuestas; v_reto int;
  v_lunes timestamptz := (date_trunc('week', now() at time zone 'Europe/Madrid')) at time zone 'Europe/Madrid';
begin
  select * into pr from futrack.fichajes_propuestas where id = p_id for update;
  if pr.id is null or pr.estado <> 'pendiente' then raise exception 'Esa propuesta ya no está pendiente'; end if;
  -- Un solo cambio a la vez por jugador (siempre en el mismo orden, para no bloquearse entre sí)
  perform 1 from futrack.jugadores where id in (pr.de, pr.para) order by id for update;
  if exists (select 1 from (values (pr.de, coalesce(array_length(p_pide, 1), 0)), (pr.para, coalesce(array_length(p_da, 1), 0))) x(j, n)
      where x.n + (select coalesce(sum(case when f.de = x.j then 1 + cardinality(f.pide_mas) else 1 + cardinality(f.da_mas) end), 0)
        from futrack.fichajes_propuestas f where f.estado = 'aceptada' and f.resuelta_at >= v_lunes and (f.de = x.j or f.para = x.j)) > p_max) then
    raise exception 'Uno de los dos equipos ya ha llegado al máximo de cromos de esta semana';
  end if;
  perform 1 from futrack.cromos where id = any(p_pide || p_da) order by id for update;
  if (select array_agg(futbolista_id order by futbolista_id) from futrack.cromos where id = any(p_pide) and jugador_id = pr.para)
       is distinct from (select array_agg(x order by x) from unnest(pr.pide || pr.pide_mas) x)
     or (select array_agg(futbolista_id order by futbolista_id) from futrack.cromos where id = any(p_da) and jugador_id = pr.de)
       is distinct from (select array_agg(x order by x) from unnest(pr.da || pr.da_mas) x) then
    raise exception 'Ese cromo ya no está disponible';
  end if;
  if exists (select 1 from futrack.cromos m join futrack.cromos s on s.futbolista_id = m.futbolista_id
      where m.id = any(p_pide || p_da) and s.jugador_id = case when m.jugador_id = pr.de then pr.para else pr.de end) then
    raise exception 'Uno de los dos equipos ya tiene ese cromo';
  end if;
  -- El reto de un fichado es el último Fácil (+0), como en los reciclados: nunca recupera un sello
  select r.id into v_reto from futrack.retos r where r.nivel = 'facil' and r.fecha <= futrack.hoy_madrid() order by r.fecha desc limit 1;
  with fuera as (delete from futrack.cromos where id = any(p_pide || p_da) returning jugador_id, futbolista_id, rareza)
  insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera, origen, calidad, fichado_at, fresco)
  select x.nuevo, x.futbolista_id, v_reto, x.rareza, false, 'fichaje', 1, now(),
    not exists (select 1 from futrack.cromos_cedidos c where c.jugador_id = x.nuevo and c.futbolista_id = x.futbolista_id)
  from (select case when jugador_id = pr.de then pr.para else pr.de end as nuevo, futbolista_id, rareza from fuera) x;
  insert into futrack.cromos_cedidos (jugador_id, futbolista_id)
  select pr.para, x from unnest(pr.pide || pr.pide_mas) x union all select pr.de, x from unnest(pr.da || pr.da_mas) x
  on conflict (jugador_id, futbolista_id) do update set cedido_at = now();
  update futrack.fichajes_propuestas set estado = 'aceptada', resuelta_at = now() where id = pr.id;
  delete from futrack.fichajes_ofertas o where o.jugador_id in (pr.de, pr.para)
    and not exists (select 1 from futrack.cromos c where c.jugador_id = o.jugador_id and c.futbolista_id = o.futbolista_id);
  delete from futrack.fichajes_interes i where (i.de, i.futbolista_id) in (select pr.de, x from unnest(pr.pide || pr.pide_mas) x union all select pr.para, x from unnest(pr.da || pr.da_mas) x);
  return jsonb_build_object('ok', true);
end $$;

-- Al reciclar, el escaparate ya no exige que el cromo esté repetido
do $m$
declare d text := pg_get_functiondef('futrack.reciclar(uuid, integer[], text)'::regprocedure);
begin
  if strpos(d, 'c.origen <> ''consuelo'') < 2') > 0 then
    execute replace(d, 'and c.origen <> ''consuelo'') < 2', ') < 1');
  elsif strpos(d, ') < 1') = 0 then raise exception 'reciclar: no se encontró el escaparate'; end if;
end $m$;

-- Logros: los futbolistas cambiados siguen contando como conseguidos
do $m$
declare d text := pg_get_functiondef('futrack._metricas(uuid)'::regprocedure);
  a text := '(select count(distinct futbolista_id) from c),'; b text := '(select count(distinct futbolista_id) from c where rareza = ''leyenda'')';
begin
  if strpos(d, 'cromos_cedidos') = 0 then
    if strpos(d, a) = 0 or strpos(d, b) = 0 then raise exception '_metricas: no se encontraron los cromos distintos'; end if;
    d := replace(d, a, '(select count(*) from (select futbolista_id from c union select x.futbolista_id from futrack.cromos_cedidos x where x.jugador_id = p_jugador) u),');
    d := replace(d, b, '(select count(*) from (select futbolista_id from c where rareza = ''leyenda'' union select x.futbolista_id from futrack.cromos_cedidos x where x.jugador_id = p_jugador and futrack._rareza_jugador(x.futbolista_id) = ''leyenda'') u)');
    execute d;
  end if;
end $m$;
