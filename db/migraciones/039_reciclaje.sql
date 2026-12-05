-- Reciclaje de cromos (5 dic, idea del usuario; lógica en src/logica/reciclaje.js y servicio.js: reciclaje, reciclar).
-- Entregas 1-3 cromos sobrantes (copias repetidas o cromos de consolación) y te llevas uno nuevo de la rareza que decide
-- el servidor (1×1 mismo color o uno menos, 2×1 plata, 3×1 oro o leyenda). Como mucho 2 por semana (de lunes a domingo).
-- El cromo nuevo: origen 'reciclaje', 1 estrella, `fichado_at` = ahora (en el equipo cuenta como veterano desde ese día,
-- igual que un fichaje) y el `reto_id` del último reto Fácil (sello sin extra, también si luego se cambia en fichajes).
alter table futrack.cromos drop constraint cromos_origen_check;
alter table futrack.cromos add constraint cromos_origen_check check (origen in ('reto', 'sobre', 'fichaje', 'premio', 'consuelo', 'reciclaje'));
create table if not exists futrack.reciclajes (
  id serial primary key,
  jugador_id uuid not null,
  entregados jsonb not null,
  futbolista_id text not null,
  rareza text not null,
  cromo_id int,
  creado_at timestamptz not null default now()
);
create index if not exists reciclajes_jugador on futrack.reciclajes (jugador_id, creado_at);
alter table futrack.reciclajes enable row level security;
create or replace function futrack.reciclar(p_jugador uuid, p_cromos int[], p_rareza text) returns text language plpgsql as $$
declare v_n int := coalesce(array_length(p_cromos, 1), 0); v_ids text[]; v_entregados jsonb; v_f text; v_reto int; v_cromo int;
  v_lunes timestamptz := (date_trunc('week', now() at time zone 'Europe/Madrid')) at time zone 'Europe/Madrid';
begin
  if p_rareza not in ('bronce', 'plata', 'oro', 'leyenda') then raise exception 'Rareza no válida'; end if;
  if v_n < 1 or v_n > 3 or v_n <> (select count(distinct x) from unnest(p_cromos) x) then raise exception 'Elige de 1 a 3 cromos'; end if;
  perform 1 from futrack.cromos where jugador_id = p_jugador for update;
  if (select count(*) from futrack.reciclajes where jugador_id = p_jugador and creado_at >= v_lunes) >= 2 then
    raise exception 'Ya has reciclado 2 veces esta semana';
  end if;
  if (select count(*) from futrack.cromos where id = any(p_cromos) and jugador_id = p_jugador) <> v_n then
    raise exception 'Ese cromo ya no está en tu álbum';
  end if;
  -- Solo sobrantes: de cada futbolista tiene que quedar otra copia que no sea de consolación (los de consolación, siempre)
  if exists (select 1 from futrack.cromos c where c.id = any(p_cromos) and c.origen <> 'consuelo'
             and not exists (select 1 from futrack.cromos o where o.jugador_id = p_jugador and o.futbolista_id = c.futbolista_id
                             and o.origen <> 'consuelo' and o.id <> all(p_cromos))) then
    raise exception 'Solo se reciclan copias repetidas y cromos de consolación';
  end if;
  select array_agg(distinct futbolista_id), jsonb_agg(jsonb_build_object('id', id, 'futbolista', futbolista_id, 'origen', origen, 'rareza', rareza))
    into v_ids, v_entregados from futrack.cromos where id = any(p_cromos);
  delete from futrack.cromos where id = any(p_cromos);
  -- De la bolsa de los sobres (nunca uno con reto en los próximos 21 días sin jugar), de esa rareza y que no tenga
  select b.id into v_f from futrack._bolsa_sobres(p_jugador) b(id)
  where futrack._rareza_jugador(b.id) = p_rareza and b.id <> all(v_ids)
  order by exists (select 1 from futrack.cromos c where c.jugador_id = p_jugador and c.futbolista_id = b.id), random()
  limit 1;
  if v_f is null then v_f := futrack._elegir_sobre(p_jugador, v_ids, 'normal'); end if;
  select r.id into v_reto from futrack.retos r where r.nivel = 'facil' and r.fecha <= futrack.hoy_madrid() order by r.fecha desc limit 1;
  if v_f is null or v_reto is null then raise exception 'No se ha podido reciclar'; end if;
  insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera, origen, calidad, fichado_at)
  values (p_jugador, v_f, v_reto, futrack._rareza_jugador(v_f), false, 'reciclaje', 1, now()) returning id into v_cromo;
  insert into futrack.reciclajes (jugador_id, entregados, futbolista_id, rareza, cromo_id) values (p_jugador, v_entregados, v_f, p_rareza, v_cromo);
  -- Fuera del escaparate de fichajes lo que ya no está repetido
  delete from futrack.fichajes_ofertas o where o.jugador_id = p_jugador
    and (select count(*) from futrack.cromos c where c.jugador_id = o.jugador_id and c.futbolista_id = o.futbolista_id and c.origen <> 'consuelo') < 2;
  return v_f;
end $$;
-- El sobre que rellena huecos no cuenta los reciclados como cromos de la semana (son veteranos, como los fichajes)
do $$
declare d text;
begin
  d := pg_get_functiondef('futrack._elegir_sobre(uuid, text[], text)'::regprocedure);
  if strpos(d, '''reciclaje''') = 0 then
    d := replace(d, 'c.origen <> ''fichaje''', 'c.origen not in (''fichaje'', ''reciclaje'')');
    if strpos(d, '''reciclaje''') = 0 then raise exception '_elegir_sobre: no se encontró el filtro de fichajes'; end if;
    execute d;
  end if;
end $$;
