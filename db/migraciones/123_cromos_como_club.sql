-- Quien no tiene club pero sí cromos de otros días usa siempre la misma sesión: cuenta como si tuviera club (28 dic, a
-- petición del usuario). La antigüedad sale del reto más antiguo del que tiene cromo (acertado o de consolación) y espera
-- los mismos 7 días que un club nuevo; quien ya tenía cromos de dos días distintos al publicarlo, sin espera.
-- También vale para quien crea el club después: cuenta lo más antiguo de las dos cosas. Se puede aplicar antes o después
-- de desplegar.
create or replace function futrack._calendario_desde(p_jugador uuid) returns date language sql stable as $$
  select min(x.desde) from (
    select (y.creado at time zone 'Europe/Madrid')::date
      + case when y.creado < timestamptz '2026-12-28 18:45:00+01' then 0 else 7 end as desde
    from (
      select e.creado_at as creado from futrack.entrenadores e where e.jugador_id = p_jugador and btrim(e.club) <> ''
      union all
      select f.unido_at from futrack.carrera_futbolistas f where f.jugador_id = p_jugador
    ) y
    union all
    select min(r.fecha) + case when count(distinct r.fecha) filter (where r.fecha <= date '2026-12-28') >= 2 then 0 else 7 end
    from futrack.cromos c join futrack.retos r on r.id = c.reto_id
    where c.jugador_id = p_jugador and c.origen in ('reto', 'consuelo')
  ) x
$$;
