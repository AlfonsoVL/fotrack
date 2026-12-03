-- Fichajes (2 dic 2026): intercambio de cromos repetidos entre miembros de las mismas ligas.
-- La lógica (quién puede, límites, qué copia se cambia) está en src/logica/servicio.js y fichajes.js;
-- aquí, las tablas y el cambio atómico. El cromo recibido es una fila nueva con origen 'fichaje',
-- la calidad del original (calidad) y la fecha del cambio (fichado_at): en el equipo cuenta como veterano.

alter table futrack.cromos add column if not exists calidad int;
alter table futrack.cromos add column if not exists fichado_at timestamptz;
alter table futrack.cromos drop constraint if exists cromos_origen_check;
alter table futrack.cromos add constraint cromos_origen_check check (origen in ('reto', 'sobre', 'fichaje'));
-- Un jugador puede recibir dos fichajes de cromos del mismo reto: la unicidad solo vale para reto y sobre.
alter table futrack.cromos drop constraint if exists cromos_jugador_reto_origen;
create unique index if not exists cromos_jugador_reto_origen on futrack.cromos (jugador_id, reto_id, origen) where origen <> 'fichaje';

create table if not exists futrack.fichajes_ofertas (
  id serial primary key,
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  futbolista_id text not null references futrack.futbolistas(id),
  creada_at timestamptz not null default now(),
  unique (jugador_id, futbolista_id)
);

create table if not exists futrack.fichajes_propuestas (
  id serial primary key,
  de uuid not null references futrack.jugadores(id) on delete cascade,
  para uuid not null references futrack.jugadores(id) on delete cascade,
  liga_id int references futrack.ligas(id) on delete set null,
  pide text not null references futrack.futbolistas(id),
  da text not null references futrack.futbolistas(id),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada', 'caducada', 'cancelada')),
  creada_at timestamptz not null default now(),
  resuelta_at timestamptz
);
create index if not exists fichajes_propuestas_de on futrack.fichajes_propuestas (de);
create index if not exists fichajes_propuestas_para on futrack.fichajes_propuestas (para);

-- Cambio atómico: comprueba que la propuesta sigue pendiente y que los dos cromos son las copias repetidas
-- que dice el servicio; borra las dos copias y da a cada uno la del otro. Lanza error si algo no cuadra.
create or replace function futrack.fichaje_ejecutar(p_id int, p_cromo_pide int, p_cromo_da int, p_cal_pide int, p_cal_da int) returns jsonb language plpgsql as $$
declare pr futrack.fichajes_propuestas; cp futrack.cromos; cd futrack.cromos;
begin
  select * into pr from futrack.fichajes_propuestas where id = p_id for update;
  if pr.id is null or pr.estado <> 'pendiente' then raise exception 'Esa propuesta ya no está pendiente'; end if;
  perform 1 from futrack.cromos where (jugador_id = pr.para and futbolista_id = pr.pide) or (jugador_id = pr.de and futbolista_id = pr.da) for update;
  select * into cp from futrack.cromos where id = p_cromo_pide and jugador_id = pr.para and futbolista_id = pr.pide;
  select * into cd from futrack.cromos where id = p_cromo_da and jugador_id = pr.de and futbolista_id = pr.da;
  if cp.id is null or cd.id is null then raise exception 'Ese cromo ya no está disponible'; end if;
  if (select count(*) from futrack.cromos where jugador_id = pr.para and futbolista_id = pr.pide) < 2
     or (select count(*) from futrack.cromos where jugador_id = pr.de and futbolista_id = pr.da) < 2 then
    raise exception 'Ese cromo ya no está repetido';
  end if;
  delete from futrack.cromos where id in (cp.id, cd.id);
  insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera, origen, calidad, fichado_at)
  values (pr.de, cp.futbolista_id, cp.reto_id, cp.rareza, false, 'fichaje', greatest(1, least(3, p_cal_pide)), now()),
         (pr.para, cd.futbolista_id, cd.reto_id, cd.rareza, false, 'fichaje', greatest(1, least(3, p_cal_da)), now());
  update futrack.fichajes_propuestas set estado = 'aceptada', resuelta_at = now() where id = pr.id;
  -- Fuera del escaparate lo que ya no está repetido
  delete from futrack.fichajes_ofertas o where o.jugador_id in (pr.de, pr.para)
    and (select count(*) from futrack.cromos c where c.jugador_id = o.jugador_id and c.futbolista_id = o.futbolista_id) < 2;
  return jsonb_build_object('ok', true);
end $$;

-- Medalla «Mercado de invierno» (primer fichaje) y su métrica.
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('futrack._metricas(uuid)'::regprocedure);
  n := replace(d, $r$'titulos', ($r$, $r$'fichajes', (select count(*) from futrack.fichajes_propuestas fp where fp.estado = 'aceptada' and (fp.de = p_jugador or fp.para = p_jugador)),
    'titulos', ($r$);
  if n = d then raise exception '_metricas: no se encontró el punto de cambio'; end if;
  execute n;
end $$;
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
  ('fichaje_1', 'Mercado de invierno', 'Cierra tu primer fichaje con un equipo de tu liga.', 'fichajes', 1, 'handshake', false, 24, 'album', 'plata'),
  ('cromo_leyenda', 'Joya de la colección', 'Consigue un cromo Leyenda.', 'cromos_leyenda', 1, 'sparkle', false, 25, 'album', 'oro'),
  ('cromos_100', 'Álbum gordo', 'Consigue 100 cromos distintos.', 'cromos_distintos', 100, 'medal', false, 26, 'album', 'oro'),
  ('paginas_5', 'Plantillas de memoria', 'Completa 5 páginas del álbum.', 'paginas_completas', 5, 'book-open', false, 27, 'album', 'leyenda'),
  ('club', 'Presidente fundador', 'Crea tu propio club.', 'club_creado', 1, 'shield', false, 28, 'club', 'bronce'),
  ('equipo_1', 'Pizarra táctica', 'Alinea tu primer equipo de la semana.', 'equipos_guardados', 1, 'clipboard', false, 29, 'club', 'bronce'),
  ('liga_unida', 'Pachanga de los jueves', 'Únete a una liga con amigos.', 'ligas_unidas', 1, 'users', false, 30, 'club', 'bronce'),
  ('liga_creada', 'Tú pones el balón', 'Crea una liga para tus amigos.', 'ligas_creadas', 1, 'flag', false, 31, 'club', 'plata'),
  ('equipo_8', 'Míster de la casa', 'Alinea tu equipo 8 semanas distintas.', 'equipos_guardados', 8, 'clipboard', false, 32, 'club', 'plata'),
  ('titulo_1', '¡Alirón!', 'Gana una temporada de liga con tus amigos.', 'titulos', 1, 'trophy', false, 33, 'club', 'oro'),
  ('titulo_3', 'Dinastía', 'Gana tres temporadas de liga.', 'titulos', 3, 'crown', false, 34, 'club', 'leyenda'),
  ('madrugada', 'Partido de madrugada', 'Acierta un reto entre las 0:00 y las 6:00.', 'de_madrugada', 1, 'moon', true, 35, 'secretas', 'plata'),
  ('fiestas', 'Turrón y fútbol', 'Acierta el reto de Nochebuena, Navidad, Nochevieja, Año Nuevo o Reyes.', 'de_fiesta', 1, 'star', true, 36, 'secretas', 'plata'),
  ('rarezas', 'Del bronce a la leyenda', 'Ten un cromo de cada rareza: bronce, plata, oro y leyenda.', 'rarezas_distintas', 4, 'medal', true, 37, 'secretas', 'oro')
on conflict (id) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, metrica = excluded.metrica, umbral = excluded.umbral,
  icono = excluded.icono, secreta = excluded.secreta, orden = excluded.orden, categoria = excluded.categoria, grado = excluded.grado;
