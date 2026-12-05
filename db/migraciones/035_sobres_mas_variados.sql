-- Sobres más variados (5 dic, a petición del usuario: «salen muchos repetidos, casi todos los mismos»).
-- Antes la bolsa de los sobres eran solo los futbolistas de retos ya publicados (a los 5 días del estreno, 20: 2 platas,
-- así que cada sobre de plata era Morientes o Pirès). Ahora es todo el catálogo verificado menos los que tienen reto en
-- los próximos 21 días (VENTANA) que el jugador no haya terminado: tener su cromo antes del reto sería una pista (el
-- cromo enseña sus clubes). Con el calendario por vueltas (54 por nivel), quedan unos 130 de 216. Además, los que el
-- jugador ya tiene pesan ×0,2 (PESO_REPETIDO), así que los repetidos salen mucho menos.
create or replace function futrack._bolsa_sobres(p_jugador uuid) returns setof text language sql stable as $$
  select f.id from futrack.futbolistas f
  where f.verificado
    and not exists (
      select 1 from futrack.retos r
      where r.futbolista_id = f.id and r.fecha between futrack.hoy_madrid() and futrack.hoy_madrid() + 21
        and not exists (select 1 from futrack.partidas p where p.reto_id = r.id and p.jugador_id = p_jugador and p.estado <> 'jugando'))
$$;
create or replace function futrack._elegir_sobre(p_jugador uuid, p_excluir text[], p_nivel text) returns text language sql as $$
  with t as (
    select b.id, fx.posicion, futrack._rareza_jugador(b.id) as rz,
           exists (select 1 from futrack.cromos c where c.jugador_id = p_jugador and c.futbolista_id = b.id) as tiene
    from futrack._bolsa_sobres(p_jugador) b(id) join futrack.futbolistas fx on fx.id = b.id
    where b.id <> all(p_excluir)
  ),
  odds as (
    select v.rz, v.peso from (values
      ('facil', 'bronce', 50), ('facil', 'plata', 35), ('facil', 'oro', 13), ('facil', 'leyenda', 2),
      ('normal', 'bronce', 40), ('normal', 'plata', 37), ('normal', 'oro', 19), ('normal', 'leyenda', 4),
      ('dificil', 'plata', 52), ('dificil', 'oro', 38), ('dificil', 'leyenda', 10),
      ('leyenda', 'plata', 40), ('leyenda', 'oro', 44), ('leyenda', 'leyenda', 16)) v(nivel, rz, peso)
    where v.nivel = coalesce(p_nivel, 'facil')
  ),
  calidad as (
    select coalesce(
      (select o.rz from odds o where exists (select 1 from t where t.rz = o.rz) order by -ln(1 - random()) / o.peso limit 1),
      (select t.rz from t order by random() limit 1)) as rz
  ),
  nec as (
    select count(distinct c.futbolista_id) filter (where fc.posicion = 'Portero') as por,
           count(distinct c.futbolista_id) filter (where fc.posicion = 'Defensa') as def
    from futrack.cromos c join futrack.retos rc on rc.id = c.reto_id join futrack.futbolistas fc on fc.id = c.futbolista_id
    where c.jugador_id = p_jugador and c.origen <> 'fichaje'
      and rc.fecha between date_trunc('week', futrack.hoy_madrid())::date and date_trunc('week', futrack.hoy_madrid())::date + 6
  )
  select t.id from t join calidad k on k.rz = t.rz cross join nec
  order by -ln(1 - random())
    / ((case when (t.posicion = 'Portero' and nec.por = 0) or (t.posicion = 'Defensa' and nec.def < 3) then 3 else 1 end)
       * (case when t.tiene then 0.2 else 1 end))
  limit 1
$$;
create or replace function futrack._elegir_consuelo(p_jugador uuid, p_excluir text) returns text language sql as $$
  with t as (
    select b.id, coalesce(f.media, 0) as m from futrack._bolsa_sobres(p_jugador) b(id) join futrack.futbolistas f on f.id = b.id
    where b.id <> p_excluir and futrack._rareza_jugador(b.id) = 'bronce'
  )
  select t.id from t
  order by (t.m between 76 and 80) desc, exists (select 1 from futrack.cromos c where c.jugador_id = p_jugador and c.futbolista_id = t.id), random()
  limit 1
$$;
-- El sobre de regalo con color asegurado (033) sale de la misma bolsa
do $$
declare d text;
begin
  d := pg_get_functiondef('futrack.abrir_premio(uuid, text, text)'::regprocedure);
  if strpos(d, '_bolsa_sobres') = 0 then
    d := replace(d, '(select distinct r2.futbolista_id as id from futrack.retos r2 where r2.fecha < futrack.hoy_madrid() or exists (select 1 from futrack.partidas p2 where p2.reto_id = r2.id and p2.jugador_id = p_jugador and p2.estado <> ''jugando'')) b',
      'futrack._bolsa_sobres(p_jugador) b(id)');
    if strpos(d, '_bolsa_sobres') = 0 then raise exception 'abrir_premio: no se encontró la bolsa'; end if;
    execute d;
  end if;
end $$;
