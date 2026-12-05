-- 042 · Medallas de los partidos de liga (5 dic 2026, idea del usuario: «máxima goleada de la jornada o portería a 0»).
-- Las métricas las calcula la API con las jornadas terminadas (src/logica/logrosLiga.js) y entran como extra en la vitrina.

-- Las secretas siguen al final de la vitrina
update futrack.logros set orden = orden + 5 where categoria = 'secretas';

insert into futrack.logros (id, nombre, descripcion, metrica, umbral, icono, secreta, orden, categoria, grado) values
  ('porteria_1', 'Echar el candado', 'Deja tu portería a cero en un partido de liga.', 'porterias_cero', 1, 'goal', false, 38, 'club', 'bronce'),
  ('remontada_1', 'Remontada de época', 'Gana un partido de liga en el que ibas perdiendo.', 'remontadas', 1, 'repeat', false, 39, 'club', 'plata'),
  ('goleada_jornada', 'El rodillo', 'Firma la mayor goleada de una jornada de tu liga (ganando por 3 o más).', 'goleadas_jornada', 1, 'flame', false, 40, 'club', 'plata'),
  ('porteria_10', 'Muro de hormigón', 'Deja tu portería a cero en 10 partidos de liga.', 'porterias_cero', 10, 'shield', false, 41, 'club', 'oro'),
  ('manita', 'La manita', 'Gana un partido de liga por 5 goles o más.', 'manitas', 1, 'zap', false, 42, 'club', 'oro')
on conflict (id) do nothing;

-- Lista blanca de métricas extra: las del álbum y, desde hoy, las de los partidos de liga
create or replace function futrack._metricas(p_jugador uuid, p_extra jsonb) returns jsonb language sql stable as $$
  select futrack._metricas(p_jugador) || coalesce((select jsonb_object_agg(k, v) from jsonb_each(coalesce(p_extra, '{}'::jsonb)) e(k, v)
    where k in ('paginas_completas', 'porterias_cero', 'goleadas_jornada', 'manitas', 'remontadas') and jsonb_typeof(v) = 'number'), '{}'::jsonb)
$$;
