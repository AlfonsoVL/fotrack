-- 009: calendario sin patrones.
-- programar_retos(desde, dias, rehacer) elige, día a día y nivel a nivel, un futbolista verificado:
--   · Por vueltas: en cada vuelta salen todos los verificados del nivel una vez (la vuelta empieza cada
--     n días contando desde el 30 nov 2026, n = verificados del nivel) y nadie repite antes de n/2 días
--     aunque cambie la vuelta. Regla fija.
--   · Penalización por parecerse a los días anteriores del mismo nivel: misma nacionalidad que ayer
--     (45; 250 si serían tres días seguidos); club en común con ayer (80), anteayer (50) o hace tres días (15); misma
--     posición que ayer (25; 200 si serían tres seguidas) o que anteayer (20, contra el
--     vaivén delantero-centrocampista); misma inicial (20) o década de nacimiento
--     (15) que ayer; y, el mismo día en otro nivel, misma nacionalidad o club en común (10 cada uno).
--   · Cuotas, para que lo difícil de colocar no se quede para el final de la vuelta: se resta
--     150 × (parte de su país entre los que faltan por salir en la vuelta) y
--     100 × (parte de los que faltan con los que comparte club).
--   · Azar estable: 0-60 puntos según md5(id + fecha), para que no salga un ritmo fijo (España y
--     extranjero, o delantero y centrocampista, en días alternos adelantarían las pistas).
--   · Desempate: el que lleva más tiempo sin salir y, después, md5(id + fecha), estable y sin orden
--     alfabético.
-- Con rehacer = true vuelve a elegir los días ya programados que nadie ha jugado. Los niveles sin
-- futbolistas verificados se dejan como están.

create or replace function futrack._comparten_club(a text, b text) returns boolean
language sql stable as $$
  select a is not null and b is not null and exists (
    select 1 from futrack.trayectorias x join futrack.trayectorias y on y.club_id = x.club_id
    where x.futbolista_id = a and y.futbolista_id = b)
$$;

create or replace function futrack._reto_de(p_fecha date, p_nivel text) returns text
language sql stable as $$
  select futbolista_id from futrack.retos where fecha = p_fecha and nivel = p_nivel
$$;

drop function if exists futrack.programar_retos(date, integer);

create or replace function futrack.programar_retos(p_desde date, p_dias integer, p_rehacer boolean default false)
returns integer language plpgsql as $$
declare
  v_n int := 0; d date; nv text; v_total int; v_ventana int; v_vuelta date; v_id text;
  v1 text; v2 text; v3 text;
  p1 futrack.futbolistas; p2 futrack.futbolistas;
begin
  create temp table if not exists _pares (a text, b text, primary key (a, b)) on commit drop;
  truncate _pares;
  insert into _pares select distinct x.futbolista_id, y.futbolista_id
    from futrack.trayectorias x join futrack.trayectorias y on y.club_id = x.club_id
    where x.futbolista_id <> y.futbolista_id;

  for d in select generate_series(p_desde, p_desde + p_dias - 1, interval '1 day')::date loop
    foreach nv in array array['facil', 'normal', 'dificil', 'leyenda'] loop
      if exists (select 1 from futrack.retos r where r.fecha = d and r.nivel = nv) then
        continue when not p_rehacer;
        continue when exists (select 1 from futrack.partidas p join futrack.retos r on r.id = p.reto_id
                              where r.fecha = d and r.nivel = nv);
      end if;
      select count(*) into v_total from futrack.futbolistas where nivel = nv and verificado;
      continue when v_total = 0;
      v_ventana := greatest(1, v_total / 2);
      v_vuelta := d - ((d - date '2026-11-30') % v_total);
      v1 := futrack._reto_de(d - 1, nv); v2 := futrack._reto_de(d - 2, nv); v3 := futrack._reto_de(d - 3, nv);
      select * into p1 from futrack.futbolistas where id = v1;
      select * into p2 from futrack.futbolistas where id = v2;

      with c as (
        select f.id, f.pais,
          exists (select 1 from futrack.retos r where r.nivel = nv and r.futbolista_id = f.id
                  and r.fecha between least(v_vuelta, d - v_ventana) and d - 1) as reciente,
          exists (select 1 from futrack.retos r where r.nivel = nv and r.futbolista_id = f.id
                  and r.fecha between v_vuelta and d - 1) as en_vuelta,
          (case when f.pais = p1.pais then 45 + (case when p1.pais = p2.pais then 205 else 0 end) else 0 end)
          + (case when exists (select 1 from _pares where a = f.id and b = v1) then 80 else 0 end)
          + (case when exists (select 1 from _pares where a = f.id and b = v2) then 50 else 0 end)
          + (case when exists (select 1 from _pares where a = f.id and b = v3) then 15 else 0 end)
          + (case when f.posicion = p1.posicion then 25 + (case when p1.posicion = p2.posicion then 175 else 0 end) when f.posicion = p2.posicion then 20 else 0 end)
          + (case when left(f.nombre, 1) = left(p1.nombre, 1) then 20 else 0 end)
          + (case when f.nacimiento / 10 = p1.nacimiento / 10 then 15 else 0 end)
          + (select coalesce(sum((case when o.pais = f.pais then 10 else 0 end)
                               + (case when exists (select 1 from _pares where a = f.id and b = o.id) then 10 else 0 end)), 0)
             from futrack.retos r join futrack.futbolistas o on o.id = r.futbolista_id
             where r.fecha = d and r.nivel <> nv) as penal,
          (select max(r.fecha) from futrack.retos r where r.nivel = nv and r.futbolista_id = f.id and r.fecha < d) as ultima
        from futrack.futbolistas f
        where f.nivel = nv and f.verificado
      ), q as (
        select c.*,
          (count(*) filter (where not en_vuelta) over (partition by pais))::numeric
            / greatest(1, count(*) filter (where not en_vuelta) over ()) as cuota_pais,
          (select count(*) from c c2 join _pares on a = c.id and b = c2.id where not c2.en_vuelta)::numeric
            / greatest(1, (select count(*) from c c2 where not c2.en_vuelta)) as cuota_club
        from c
      )
      select q.id into v_id from q
      order by q.reciente,
        q.penal - 150 * q.cuota_pais - 100 * q.cuota_club
          + ('x' || substr(md5(q.id || d::text || 'azar'), 1, 4))::bit(16)::int % 61,
        q.ultima nulls first, md5(q.id || d::text)
      limit 1;

      insert into futrack.retos (fecha, nivel, futbolista_id) values (d, nv, v_id)
      on conflict (fecha, nivel) do update set futbolista_id = excluded.futbolista_id;
      v_n := v_n + 1;
    end loop;
  end loop;
  return v_n;
end $$;
