-- 053 · Modo carrera (7 dic, rama `carrera`): habilidades especiales desbloqueables y medallas del modo.
alter table futrack.carrera_futbolistas add column if not exists especiales jsonb;

-- Medallas del modo carrera: categoría nueva entre «Mi club y ligas» y las secretas
update futrack.logros set orden = orden + 12 where categoria = 'secretas';
insert into futrack.logros (id, nombre, descripcion, metrica, umbral, icono, secreta, orden, categoria, grado) values
  ('carrera_debut', 'Debut en el barro', 'Juega tu primer partido de liga en el modo carrera.', 'carrera_partidos', 1, 'shirt', false, 43, 'carrera', 'bronce'),
  ('carrera_gol', 'Mi primer gol', 'Marca tu primer gol de liga en el modo carrera.', 'carrera_goles', 1, 'goal', false, 44, 'carrera', 'bronce'),
  ('carrera_momentos_10', 'Sangre fría', 'Gana 10 momentos clave.', 'carrera_momentos', 10, 'target', false, 45, 'carrera', 'plata'),
  ('carrera_partidos_50', 'Fijo para el míster', 'Juega 50 partidos de liga en el modo carrera.', 'carrera_partidos', 50, 'calendar-check', false, 46, 'carrera', 'plata'),
  ('carrera_especial', 'Tocado por los dioses', 'Desbloquea una habilidad especial de tu futbolista.', 'carrera_especiales', 1, 'sparkle', false, 47, 'carrera', 'plata'),
  ('carrera_internacional', 'La llamada del seleccionador', 'Juega con tu selección.', 'carrera_internacional', 1, 'flag', false, 48, 'carrera', 'plata'),
  ('carrera_ascenso', 'Subidón', 'Sube de categoría con tu club.', 'carrera_ascensos', 1, 'trending-up', false, 49, 'carrera', 'plata'),
  ('carrera_goles_25', 'Killer de vestuario', 'Marca 25 goles de liga en el modo carrera.', 'carrera_goles', 25, 'boot', false, 50, 'carrera', 'oro'),
  ('carrera_pichichi', 'Pichichi de barrio', 'Sé el máximo goleador de la liga en una temporada.', 'carrera_pichichi', 1, 'target', false, 51, 'carrera', 'oro'),
  ('carrera_mejor', 'El mejor del vestuario', 'Sé el mejor jugador de tu club en una temporada.', 'carrera_mejor', 1, 'star', false, 52, 'carrera', 'oro'),
  ('carrera_campeon', '¡Alirón!', 'Gana la liga con tu club.', 'carrera_titulos', 1, 'trophy', false, 53, 'carrera', 'oro'),
  ('carrera_primera', 'De Regional a Primera', 'Llega a Primera con tu club.', 'carrera_primera', 1, 'crown', false, 54, 'carrera', 'leyenda')
on conflict (id) do nothing;

-- Lista blanca de métricas extra: las de antes y las del modo carrera (las calcula la API, `metricasDeCarrera`)
create or replace function futrack._metricas(p_jugador uuid, p_extra jsonb) returns jsonb language sql stable as $$
  select futrack._metricas(p_jugador) || coalesce((select jsonb_object_agg(k, v) from jsonb_each(coalesce(p_extra, '{}'::jsonb)) e(k, v)
    where k in ('paginas_completas', 'porterias_cero', 'goleadas_jornada', 'manitas', 'remontadas', 'carrera_ascensos', 'carrera_especiales', 'carrera_goles', 'carrera_internacional', 'carrera_mejor', 'carrera_momentos', 'carrera_partidos', 'carrera_pichichi', 'carrera_primera', 'carrera_titulos') and jsonb_typeof(v) = 'number'), '{}'::jsonb)
$$;
