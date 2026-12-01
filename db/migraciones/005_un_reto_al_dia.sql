-- Futrack · un solo reto al día: al abrir un nivel, los demás quedan cerrados hasta mañana
-- (así no se pueden mirar las cuatro trayectorias y quedarse con la más fácil).
-- Las medallas de varios aciertos en un día (hat_trick, póker) pasan a otras métricas.
-- Aplicar con run_sql_transaction (una sentencia por elemento).

create or replace function futrack.empezar_reto(p_jugador uuid, p_nivel text) returns jsonb
language plpgsql as $$
declare
  v_reto int;
  v_partida int;
  v_otro text;
begin
  select id into v_reto from futrack.retos where fecha = futrack.hoy_madrid() and nivel = p_nivel;
  if v_reto is null then raise exception 'No hay reto para hoy'; end if;
  -- Un jugador no puede abrir dos niveles a la vez (dos pestañas): se serializa por jugador.
  perform pg_advisory_xact_lock(hashtext('futrack-reto-' || p_jugador::text));
  select r.nivel into v_otro from futrack.partidas pa join futrack.retos r on r.id = pa.reto_id
  where pa.jugador_id = p_jugador and r.fecha = futrack.hoy_madrid() and r.nivel <> p_nivel
  order by pa.id limit 1;
  if v_otro is not null then raise exception 'Hoy ya has elegido el nivel %', v_otro; end if;
  insert into futrack.partidas (jugador_id, reto_id) values (p_jugador, v_reto)
  on conflict (jugador_id, reto_id) do update set jugador_id = excluded.jugador_id
  returning id into v_partida;
  return futrack._estado(v_partida);
end $$;

do $$
declare d text; n text;
begin
  d := pg_get_functiondef('futrack._metricas(uuid)'::regprocedure);
  n := regexp_replace(d, $r$'aciertos_leyenda', \(select count\(\*\) from g where nivel = 'leyenda'\),$r$,
    $r$'aciertos_leyenda', (select count(*) from g where nivel = 'leyenda'), 'niveles_acertados', (select count(distinct nivel) from g),$r$);
  if n = d then raise exception '_metricas: no se encontró el punto de cambio'; end if;
  execute n;
end $$;

update futrack.logros set nombre = 'Hat-trick de leyendas', descripcion = 'Acierta tres retos Leyenda.', metrica = 'aciertos_leyenda', umbral = 3 where id = 'hat_trick';

update futrack.logros set nombre = 'Póker de ases', descripcion = 'Acierta al menos un reto de cada nivel.', metrica = 'niveles_acertados', umbral = 4 where id = 'poker';
