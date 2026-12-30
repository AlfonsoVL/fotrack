-- 141 · 16 logros nuevos (30 dic 2026, elegidos por el usuario): partidos de liga, copa, duelo, quiniela, charlas,
-- amistosos, asistencias, reciclaje y retos. Aplicarla DESPUÉS de desplegar (la app antigua no tiene sus dibujos ni métricas).

insert into futrack.logros (id, nombre, descripcion, metrica, umbral, icono, secreta, orden, categoria, grado) values
  ('leyenda_primera', 'Esto lo sabía mi padre', 'Acierta 5 retos Leyenda al primer intento (cuentan desde el 29 de diciembre).', 'leyenda_a_la_primera', 5, 'crown', false, 11, 'retos', 'oro'),
  ('sin_salir_20', 'Sin chuletas', 'Acierta 20 retos sin salir de la app (cuentan desde el 29 de diciembre).', 'aciertos_sin_salir', 20, 'shield', false, 7, 'retos', 'plata'),
  ('reciclaje_5', 'Contenedor amarillo', 'Recicla cromos 5 veces.', 'reciclajes', 5, 'repeat', false, 27, 'album', 'plata'),
  ('cromos_250', 'Enciclopedia andante', 'Consigue cromos de 250 futbolistas distintos.', 'cromos_distintos', 250, 'book-open', false, 31, 'album', 'leyenda'),
  ('amistoso_1', 'Ensayo general', 'Juega un amistoso de viernes.', 'amistosos_jugados', 1, 'shirt', false, 48, 'club', 'bronce'),
  ('hat_trick_equipo', 'Balón a casa', 'Un jugador tuyo marca 3 goles en un partido de liga.', 'hat_tricks', 1, 'boot', false, 49, 'club', 'plata'),
  ('bocina', 'Sobre la bocina', 'Gana un partido de liga con un gol a partir del minuto 85.', 'goles_bocina', 1, 'clock', false, 50, 'club', 'plata'),
  ('asistidos_25', 'Tiki-taka', 'Tu equipo marca 25 goles con asistencia en partidos de liga (cuentan desde el 30 de diciembre).', 'goles_asistidos', 25, 'users', false, 51, 'club', 'plata'),
  ('duelo_1', 'El listo de la clase', 'Gana el duelo de retos de una semana en tu liga.', 'duelos_ganados', 1, 'star', false, 52, 'club', 'plata'),
  ('charlas_10', 'Partido a partido', 'Da 10 charlas al vestuario.', 'charlas', 10, 'handshake', false, 53, 'club', 'plata'),
  ('quiniela_exacta', 'El pulpo Paul', 'Acierta el marcador exacto en la quiniela del domingo.', 'quinielas_exactas', 1, 'target', false, 54, 'club', 'oro'),
  ('invicto_5', 'Aquí no gana nadie', 'Encadena 5 partidos seguidos sin perder en una liga.', 'racha_invicto', 5, 'shield', false, 55, 'club', 'oro'),
  ('copa_1', 'Rey de copas', 'Gana la Copa de la liga.', 'copas', 1, 'trophy', false, 56, 'club', 'oro'),
  ('carrera_asistencias_10', 'Medio gol es tuyo', 'Da 10 asistencias de liga en el modo carrera.', 'carrera_asistencias', 10, 'handshake', false, 60, 'carrera', 'plata'),
  ('uno_menos', 'Con uno menos', 'Gana un partido de liga con un expulsado.', 'victorias_con_roja', 1, 'flame', true, 73, 'secretas', 'oro'),
  ('consuelo_5', 'El que no se consuela', 'Junta 5 cromos de consolación.', 'consuelos', 5, 'package', true, 74, 'secretas', 'bronce')
on conflict (id) do nothing;

-- El orden de la vitrina, el del catálogo (src/api/logros-catalogo.js)
update futrack.logros l set orden = x.orden from (values
  ('debut', 1),
  ('descuento', 2),
  ('primera', 3),
  ('dificil', 4),
  ('aciertos_10', 5),
  ('jugadas_25', 6),
  ('sin_salir_20', 7),
  ('leyenda', 8),
  ('poker', 9),
  ('primera_5', 10),
  ('leyenda_primera', 11),
  ('aciertos_50', 12),
  ('hat_trick', 13),
  ('aciertos_100', 14),
  ('racha_3', 15),
  ('racha_7', 16),
  ('racha_14', 17),
  ('racha_30', 18),
  ('racha_100', 19),
  ('cromo_1', 20),
  ('sobre_1', 21),
  ('cromos_25', 22),
  ('repes_10', 23),
  ('pagina_1', 24),
  ('sobres_10', 25),
  ('fichaje_1', 26),
  ('reciclaje_5', 27),
  ('cromo_leyenda', 28),
  ('cromos_100', 29),
  ('paginas_5', 30),
  ('cromos_250', 31),
  ('club', 32),
  ('equipo_1', 33),
  ('liga_unida', 34),
  ('liga_creada', 35),
  ('equipo_8', 36),
  ('jsemana_1', 37),
  ('jsemana_5', 38),
  ('jsemana_10', 39),
  ('titulo_1', 40),
  ('titulo_3', 41),
  ('maestria', 42),
  ('porteria_1', 43),
  ('remontada_1', 44),
  ('goleada_jornada', 45),
  ('porteria_10', 46),
  ('manita', 47),
  ('amistoso_1', 48),
  ('hat_trick_equipo', 49),
  ('bocina', 50),
  ('asistidos_25', 51),
  ('duelo_1', 52),
  ('charlas_10', 53),
  ('quiniela_exacta', 54),
  ('invicto_5', 55),
  ('copa_1', 56),
  ('carrera_debut', 57),
  ('carrera_gol', 58),
  ('carrera_momentos_10', 59),
  ('carrera_asistencias_10', 60),
  ('carrera_partidos_50', 61),
  ('carrera_especial', 62),
  ('carrera_internacional', 63),
  ('carrera_ascenso', 64),
  ('carrera_goles_25', 65),
  ('carrera_pichichi', 66),
  ('carrera_mejor', 67),
  ('carrera_campeon', 68),
  ('carrera_primera', 69),
  ('madrugada', 70),
  ('fiestas', 71),
  ('rarezas', 72),
  ('uno_menos', 73),
  ('consuelo_5', 74)
) x(id, orden) where l.id = x.id and l.orden <> x.orden;

-- Métricas nuevas que salen de la base. `salio` solo se apunta desde el 29 dic y la consolación existe desde el 5 dic
-- (cada fallo da un cromo; se cuentan los fallos y no los cromos, porque los cromos se pueden reciclar).
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('futrack._metricas(uuid)'::regprocedure);
  if position('leyenda_a_la_primera' in d) > 0 then return; end if;
  n := replace(d, 'select pa.id, r.fecha, r.nivel, pa.terminada_at,', 'select pa.id, r.fecha, r.nivel, pa.terminada_at, pa.salio,');
  if n = d then raise exception '_metricas: no se encontró el primer punto de cambio'; end if;
  d := n;
  n := replace(d, '''aciertos_dificil'',', $m$'leyenda_a_la_primera', (select count(*) from g where nivel = 'leyenda' and n = 1 and fecha >= '2026-12-29'),
    'aciertos_sin_salir', (select count(*) from g where not salio and fecha >= '2026-12-29'),
    'consuelos', (select count(*) from futrack.partidas pa join futrack.retos r on r.id = pa.reto_id where pa.jugador_id = p_jugador and pa.estado = 'perdido' and r.fecha >= '2026-12-05'),
    'reciclajes', (select count(*) from futrack.reciclajes re where re.jugador_id = p_jugador),
    'charlas', (select count(*) from futrack.charlas ch where ch.jugador_id = p_jugador),
    'amistosos_jugados', (select count(*) from futrack.amistosos am where am.datos is not null and (am.de = p_jugador or am.para = p_jugador)
      and now() >= (am.semana + time '20:05' + interval '4 days') at time zone 'Europe/Madrid'),
    'duelos_ganados', (select count(*) from futrack.premios pr where pr.jugador_id = p_jugador and pr.tipo = 'duelo'),
    'quinielas_exactas', (select count(*) from futrack.premios pr where pr.jugador_id = p_jugador and pr.tipo = 'quiniela'),
    'copas', (select count(*) from futrack.premios pr where pr.jugador_id = p_jugador and pr.tipo = 'copa'),
    'aciertos_dificil',$m$);
  if n = d then raise exception '_metricas: no se encontró el segundo punto de cambio'; end if;
  execute n;
end $$;

-- Lista blanca de métricas que calcula la API
create or replace function futrack._metricas(p_jugador uuid, p_extra jsonb) returns jsonb language sql stable as $$
  select futrack._metricas(p_jugador) || coalesce((select jsonb_object_agg(k, v) from jsonb_each(coalesce(p_extra, '{}'::jsonb)) e(k, v)
    where k in ('paginas_completas', 'maestrias', 'porterias_cero', 'goleadas_jornada', 'manitas', 'remontadas', 'hat_tricks', 'goles_bocina', 'goles_asistidos', 'victorias_con_roja', 'racha_invicto', 'carrera_ascensos', 'carrera_asistencias', 'carrera_especiales', 'carrera_goles', 'carrera_internacional', 'carrera_mejor', 'carrera_momentos', 'carrera_partidos', 'carrera_pichichi', 'carrera_primera', 'carrera_titulos') and jsonb_typeof(v) = 'number'), '{}'::jsonb)
$$;
