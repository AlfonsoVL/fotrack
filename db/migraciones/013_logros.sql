-- Logros (2 dic 2026): la vitrina pasa de 12 a 36 medallas en cinco categorías (retos, rachas, álbum,
-- mi club y ligas, secretas) con grado bronce/plata/oro/leyenda. Nuevas métricas en _metricas; las del
-- álbum que necesitan el catálogo (páginas completas) las calcula la API y entran por p_extra.
-- logros_vitrina(jugador, extra) evalúa, concede y devuelve la vitrina marcando las recién ganadas (nueva).
-- Las firmas de un argumento siguen (responder llama a _evaluar_logros(jugador)).

alter table futrack.logros add column if not exists categoria text not null default 'retos';
alter table futrack.logros add column if not exists grado text not null default 'oro';

insert into futrack.logros (id, nombre, descripcion, metrica, umbral, icono, secreta, orden, categoria, grado) values 
  ('debut', 'Debut con gol', 'Acierta tu primer reto.', 'aciertos', 1, 'goal', false, 1, 'retos', 'bronce'),
  ('descuento', 'Gol en el descuento', 'Acierta en el último intento.', 'en_el_descuento', 1, 'clock', false, 2, 'retos', 'bronce'),
  ('primera', 'Ojo de ojeador', 'Acierta un reto al primer intento.', 'a_la_primera', 1, 'target', false, 3, 'retos', 'plata'),
  ('dificil', 'Ratón de hemeroteca', 'Acierta un reto Difícil.', 'aciertos_dificil', 1, 'book-open', false, 4, 'retos', 'plata'),
  ('aciertos_10', 'Fijo en el once', 'Acierta 10 retos.', 'aciertos', 10, 'shirt', false, 5, 'retos', 'plata'),
  ('jugadas_25', 'Abonado de temporada', 'Juega 25 retos, aciertes o no.', 'partidas_jugadas', 25, 'calendar-check', false, 6, 'retos', 'plata'),
  ('leyenda', 'Memoria de Teletexto', 'Acierta un reto Leyenda.', 'aciertos_leyenda', 1, 'crown', false, 7, 'retos', 'oro'),
  ('poker', 'Póker de ases', 'Acierta al menos un reto de cada nivel.', 'niveles_acertados', 4, 'star', false, 8, 'retos', 'oro'),
  ('primera_5', 'Ojo de halcón', 'Acierta 5 retos al primer intento.', 'a_la_primera', 5, 'target', false, 9, 'retos', 'oro'),
  ('aciertos_50', 'Bota de oro', 'Acierta 50 retos.', 'aciertos', 50, 'boot', false, 10, 'retos', 'oro'),
  ('hat_trick', 'Hat-trick de leyendas', 'Acierta tres retos Leyenda.', 'aciertos_leyenda', 3, 'crown', false, 11, 'retos', 'leyenda'),
  ('aciertos_100', 'Centenario', 'Acierta 100 retos.', 'aciertos', 100, 'trophy', false, 12, 'retos', 'leyenda'),
  ('racha_3', 'Calentando en la banda', 'Acierta tres días seguidos.', 'mejor_racha', 3, 'flame', false, 13, 'rachas', 'bronce'),
  ('racha_7', 'Imbatible en casa', 'Acierta siete días seguidos.', 'mejor_racha', 7, 'flame', false, 14, 'rachas', 'plata'),
  ('racha_14', 'Quincena de oro', 'Acierta catorce días seguidos.', 'mejor_racha', 14, 'flame', false, 15, 'rachas', 'oro'),
  ('racha_30', 'Mes de Pichichi', 'Acierta treinta días seguidos.', 'mejor_racha', 30, 'trophy', false, 16, 'rachas', 'oro'),
  ('racha_100', 'Cien partidos invicto', 'Acierta cien días seguidos.', 'mejor_racha', 100, 'zap', false, 17, 'rachas', 'leyenda'),
  ('cromo_1', 'Mi primer cromo', 'Consigue tu primer cromo.', 'cromos_distintos', 1, 'layers-cromos', false, 18, 'album', 'bronce'),
  ('sobre_1', 'Huele a sobre nuevo', 'Abre tu primer sobre sorpresa.', 'sobres', 1, 'package', false, 19, 'album', 'bronce'),
  ('cromos_25', 'Coleccionista de barrio', 'Consigue 25 cromos distintos.', 'cromos_distintos', 25, 'layers-cromos', false, 20, 'album', 'plata'),
  ('repes_10', '¡Sile, nole!', 'Junta 10 cromos repetidos para cambiar.', 'repetidos', 10, 'repeat', false, 21, 'album', 'plata'),
  ('pagina_1', 'Página completa', 'Completa la página de un club en el álbum.', 'paginas_completas', 1, 'book-open', false, 22, 'album', 'plata'),
  ('sobres_10', 'Cliente del quiosco', 'Abre 10 sobres sorpresa.', 'sobres', 10, 'package', false, 23, 'album', 'plata'),
  ('cromo_leyenda', 'Joya de la colección', 'Consigue un cromo Leyenda.', 'cromos_leyenda', 1, 'sparkle', false, 24, 'album', 'oro'),
  ('cromos_100', 'Álbum gordo', 'Consigue 100 cromos distintos.', 'cromos_distintos', 100, 'medal', false, 25, 'album', 'oro'),
  ('paginas_5', 'Plantillas de memoria', 'Completa 5 páginas del álbum.', 'paginas_completas', 5, 'book-open', false, 26, 'album', 'leyenda'),
  ('club', 'Presidente fundador', 'Crea tu propio club.', 'club_creado', 1, 'shield', false, 27, 'club', 'bronce'),
  ('equipo_1', 'Pizarra táctica', 'Alinea tu primer equipo de la semana.', 'equipos_guardados', 1, 'clipboard', false, 28, 'club', 'bronce'),
  ('liga_unida', 'Pachanga de los jueves', 'Únete a una liga con amigos.', 'ligas_unidas', 1, 'users', false, 29, 'club', 'bronce'),
  ('liga_creada', 'Tú pones el balón', 'Crea una liga para tus amigos.', 'ligas_creadas', 1, 'flag', false, 30, 'club', 'plata'),
  ('equipo_8', 'Míster de la casa', 'Alinea tu equipo 8 semanas distintas.', 'equipos_guardados', 8, 'clipboard', false, 31, 'club', 'plata'),
  ('titulo_1', '¡Alirón!', 'Gana una temporada de liga con tus amigos.', 'titulos', 1, 'trophy', false, 32, 'club', 'oro'),
  ('titulo_3', 'Dinastía', 'Gana tres temporadas de liga.', 'titulos', 3, 'crown', false, 33, 'club', 'leyenda'),
  ('madrugada', 'Partido de madrugada', 'Acierta un reto entre las 0:00 y las 6:00.', 'de_madrugada', 1, 'moon', true, 34, 'secretas', 'plata'),
  ('fiestas', 'Turrón y fútbol', 'Acierta el reto de Nochebuena, Navidad, Nochevieja, Año Nuevo o Reyes.', 'de_fiesta', 1, 'star', true, 35, 'secretas', 'plata'),
  ('rarezas', 'Del bronce a la leyenda', 'Ten un cromo de cada rareza: bronce, plata, oro y leyenda.', 'rarezas_distintas', 4, 'medal', true, 36, 'secretas', 'oro')
on conflict (id) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, metrica = excluded.metrica, umbral = excluded.umbral,
  icono = excluded.icono, secreta = excluded.secreta, orden = excluded.orden, categoria = excluded.categoria, grado = excluded.grado;

create or replace function futrack._metricas(p_jugador uuid) returns jsonb language sql stable as $$
  with g as (
    select pa.id, r.fecha, r.nivel, pa.terminada_at, (select count(*) from futrack.intentos i where i.partida_id = pa.id) as n
    from futrack.partidas pa join futrack.retos r on r.id = pa.reto_id
    where pa.jugador_id = p_jugador and pa.estado = 'ganado'
  ),
  c as (select futbolista_id, rareza, origen from futrack.cromos where jugador_id = p_jugador),
  mis as (select liga_id, equipo from futrack.liga_miembros where jugador_id = p_jugador)
  select jsonb_build_object(
    'aciertos', (select count(*) from g),
    'mejor_racha', (futrack.mis_estadisticas(p_jugador) ->> 'mejorRacha')::int,
    'a_la_primera', (select count(*) from g where n = 1),
    'en_el_descuento', (select count(*) from g where n = 6),
    'max_aciertos_dia', coalesce((select max(k) from (select count(*) k from g group by fecha) x), 0),
    'aciertos_dificil', (select count(*) from g where nivel = 'dificil'),
    'aciertos_leyenda', (select count(*) from g where nivel = 'leyenda'),
    'niveles_acertados', (select count(distinct nivel) from g),
    'de_madrugada', (select count(*) from g where extract(hour from terminada_at at time zone 'Europe/Madrid') < 6),
    'de_fiesta', (select count(*) from g where to_char(fecha, 'MM-DD') in ('12-24', '12-25', '12-31', '01-01', '01-06')),
    'partidas_jugadas', (select count(*) from futrack.partidas pa where pa.jugador_id = p_jugador and pa.estado in ('ganado', 'perdido')),
    'cromos_distintos', (select count(distinct futbolista_id) from c),
    'cromos_leyenda', (select count(distinct futbolista_id) from c where rareza = 'leyenda'),
    'rarezas_distintas', (select count(distinct rareza) from c),
    'sobres', (select count(*) from c where origen = 'sobre'),
    'repetidos', (select count(*) - count(distinct futbolista_id) from c),
    'equipos_guardados', (select count(*) from futrack.equipos_semana e where e.jugador_id = p_jugador
      and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(e.alineacion) = 'array' then e.alineacion else '[]'::jsonb end) x where x <> 'null'::jsonb)),
    'club_creado', (select count(*) from futrack.entrenadores en where en.jugador_id = p_jugador and coalesce(en.nombre, '') <> '' and coalesce(en.club, '') <> ''),
    'ligas_unidas', (select count(*) from mis),
    'ligas_creadas', (select count(*) from futrack.ligas l where l.creador = p_jugador),
    'titulos', (select count(*) from mis join futrack.ligas l on l.id = mis.liga_id
      cross join jsonb_array_elements(case when jsonb_typeof(l.palmares) = 'array' then l.palmares else '[]'::jsonb end) x
      where x ->> 'campeon' = mis.equipo)
  )
$$;

-- Solo entran las métricas que calcula la API (las del álbum); el resto viene siempre de la base.
create or replace function futrack._metricas(p_jugador uuid, p_extra jsonb) returns jsonb language sql stable as $$
  select futrack._metricas(p_jugador) || coalesce((select jsonb_object_agg(k, v) from jsonb_each(coalesce(p_extra, '{}'::jsonb)) e(k, v)
    where k in ('paginas_completas') and jsonb_typeof(v) = 'number'), '{}'::jsonb)
$$;

create or replace function futrack._evaluar_logros(p_jugador uuid, p_extra jsonb) returns jsonb language plpgsql as $$
declare m jsonb := futrack._metricas(p_jugador, p_extra); nuevos jsonb;
begin
  with ins as (
    insert into futrack.jugador_logros (jugador_id, logro_id)
    select p_jugador, l.id from futrack.logros l where coalesce((m ->> l.metrica)::int, 0) >= l.umbral
    on conflict do nothing
    returning logro_id, conseguido_at
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'nombre', l.nombre, 'descripcion', l.descripcion, 'icono', l.icono,
    'grado', l.grado, 'categoria', l.categoria, 'conseguido_at', ins.conseguido_at) order by l.orden), '[]')
  into nuevos from ins join futrack.logros l on l.id = ins.logro_id;
  return nuevos;
end $$;

create or replace function futrack._evaluar_logros(p_jugador uuid) returns jsonb language sql as $$
  select futrack._evaluar_logros(p_jugador, '{}'::jsonb)
$$;

create or replace function futrack.mis_logros(p_jugador uuid, p_extra jsonb) returns jsonb language sql stable as $$
  with m as (select futrack._metricas(p_jugador, p_extra) as m)
  select coalesce(jsonb_agg(case when l.secreta and jl.conseguido_at is null
      then jsonb_build_object('id', l.id, 'nombre', '???', 'descripcion', 'Medalla secreta', 'icono', 'circle-help', 'secreta', true,
        'categoria', l.categoria, 'grado', l.grado, 'conseguido_at', null)
      else jsonb_build_object('id', l.id, 'nombre', l.nombre, 'descripcion', l.descripcion, 'icono', l.icono, 'umbral', l.umbral,
        'secreta', l.secreta, 'categoria', l.categoria, 'grado', l.grado,
        'progreso', least(coalesce((m.m ->> l.metrica)::int, 0), l.umbral), 'conseguido_at', jl.conseguido_at)
    end order by l.orden), '[]')
  from futrack.logros l cross join m
  left join futrack.jugador_logros jl on jl.logro_id = l.id and jl.jugador_id = p_jugador
$$;

create or replace function futrack.mis_logros(p_jugador uuid) returns jsonb language sql stable as $$
  select futrack.mis_logros(p_jugador, '{}'::jsonb)
$$;

create or replace function futrack.logros_vitrina(p_jugador uuid, p_extra jsonb) returns jsonb language plpgsql as $$
declare ids text[];
begin
  select coalesce(array_agg(x ->> 'id'), '{}') into ids from jsonb_array_elements(futrack._evaluar_logros(p_jugador, p_extra)) x;
  return (select coalesce(jsonb_agg(case when l ->> 'id' = any(ids) then l || '{"nueva": true}'::jsonb else l end order by o), '[]')
    from jsonb_array_elements(futrack.mis_logros(p_jugador, p_extra)) with ordinality t(l, o));
end $$;
