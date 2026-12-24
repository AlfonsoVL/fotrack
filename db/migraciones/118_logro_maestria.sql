-- 118 · Medalla por conseguir una maestría del entrenador (24 dic, a petición del usuario).
-- La maestría va dentro de `entrenadores.habilidades` (sin columnas nuevas); la métrica `maestrias` la calcula la API.
update futrack.logros set orden = orden + 1 where orden >= 38 and not exists (select 1 from futrack.logros where id = 'maestria');
insert into futrack.logros (id, nombre, descripcion, metrica, umbral, icono, secreta, orden, categoria, grado) values
  ('maestria', 'Cum laude en banquillos', 'Lleva una habilidad de tu entrenador al nivel 5 y consigue su maestría.', 'maestrias', 1, 'medal', false, 38, 'club', 'oro')
on conflict (id) do nothing;

create or replace function futrack._metricas(p_jugador uuid, p_extra jsonb) returns jsonb language sql stable as $$
  select futrack._metricas(p_jugador) || coalesce((select jsonb_object_agg(k, v) from jsonb_each(coalesce(p_extra, '{}'::jsonb)) e(k, v)
    where k in ('paginas_completas', 'maestrias', 'porterias_cero', 'goleadas_jornada', 'manitas', 'remontadas', 'carrera_ascensos', 'carrera_especiales', 'carrera_goles', 'carrera_internacional', 'carrera_mejor', 'carrera_momentos', 'carrera_partidos', 'carrera_pichichi', 'carrera_primera', 'carrera_titulos') and jsonb_typeof(v) = 'number'), '{}'::jsonb)
$$;
