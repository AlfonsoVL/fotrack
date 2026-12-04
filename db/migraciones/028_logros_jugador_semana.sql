-- Medallas del jugador de la semana (4 dic, a petición del usuario): tener uno, 5 y 10. Métrica `jugadores_semana`
-- (semanas con jugador de la semana, tabla de la migración 027). Van en «Mi club y ligas», detrás de «Míster de la casa».
update futrack.logros set orden = orden + 3 where orden >= 33;

insert into futrack.logros (id, nombre, descripcion, metrica, umbral, icono, secreta, orden, categoria, grado) values
  ('jsemana_1', 'Chupando cámara', 'Ten tu primer jugador de la semana.', 'jugadores_semana', 1, 'medal', false, 33, 'club', 'bronce'),
  ('jsemana_5', 'Fábrica de cracks', 'Consigue 5 jugadores de la semana.', 'jugadores_semana', 5, 'medal', false, 34, 'club', 'plata'),
  ('jsemana_10', 'Balón de Oro de barrio', 'Consigue 10 jugadores de la semana.', 'jugadores_semana', 10, 'medal', false, 35, 'club', 'oro');

-- _metricas: añade jugadores_semana (se cambia solo esa línea; si no se encuentra, falla y no toca nada)
do $$
declare v_def text; v_nuevo text;
begin
  select pg_get_functiondef('futrack._metricas(uuid)'::regprocedure) into v_def;
  v_nuevo := replace(v_def, $r$'ligas_creadas', (select count(*) from futrack.ligas l where l.creador = p_jugador),$r$,
    $r$'ligas_creadas', (select count(*) from futrack.ligas l where l.creador = p_jugador),
    'jugadores_semana', (select count(*) from futrack.jugadores_semana js where js.jugador_id = p_jugador and js.futbolista_id is not null),$r$);
  if v_nuevo = v_def then raise exception 'No se ha podido cambiar futrack._metricas'; end if;
  execute v_nuevo;
end $$;
