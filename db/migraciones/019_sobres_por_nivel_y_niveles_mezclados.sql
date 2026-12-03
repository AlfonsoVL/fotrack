-- Sobres por nivel y niveles mezclados (3 dic 2026, tarde).
-- Con el marco por calidad, Fácil (lleno de cracks) daba los mejores cromos: elegirlo siempre era lo que más
-- convenía. Dos arreglos a la vez:
--  1. Cuanto más difícil, más cromos: Fácil, solo el del reto; Normal, un sobre; Difícil, un sobre de plata para
--     arriba; Leyenda, dos sobres de plata para arriba (SOBRES_POR_NIVEL y SOBRE_POR_NIVEL en src/logica/equipo.js).
--  2. Cada nivel con un reparto parecido de marcos (unos 24 oros, 15 platas y 15 bronces): a Fácil van conocidos
--     de LaLiga de bronce (Tamudo, Aspas, Joaquín…), a Normal otros de Difícil (Güiza, Tristán, De la Peña…) y a
--     Difícil cracks con una trayectoria menos evidente por los escudos (Deco, Özil, Riquelme, Makélélé…).
--     Valor esperado del cromo con el sello: Fácil ~84,5, Normal ~86,6, Difícil ~87, Leyenda ~95.

-- Dos sobres en un mismo reto: el índice único solo protege el cromo del reto.
drop index if exists futrack.cromos_jugador_reto_origen;
create unique index cromos_jugador_reto_origen on futrack.cromos (jugador_id, reto_id, origen) where origen = 'reto';

-- Futbolista del sobre, sin repetir los de `p_excluir`. Difícil y Leyenda, de plata para arriba; si en la bolsa no
-- hay ninguna de las calidades del nivel (al principio del calendario), vale cualquiera.
create or replace function futrack._elegir_sobre(p_jugador uuid, p_excluir text[], p_nivel text) returns text language sql volatile as $$
  with bolsa as (
    select distinct r2.futbolista_id as id from futrack.retos r2
    where r2.futbolista_id <> all(p_excluir)
      and (r2.fecha < futrack.hoy_madrid()
           or exists (select 1 from futrack.partidas p2 where p2.reto_id = r2.id and p2.jugador_id = p_jugador and p2.estado <> 'jugando'))
  ),
  t as (select b.id, fx.posicion, futrack._rareza_jugador(b.id) as rz from bolsa b join futrack.futbolistas fx on fx.id = b.id),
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
  order by -ln(1 - random()) / case when (t.posicion = 'Portero' and nec.por = 0) or (t.posicion = 'Defensa' and nec.def < 3) then 3 else 1 end
  limit 1
$$;

create or replace function futrack.responder(p_jugador uuid, p_reto integer, p_texto text) returns jsonb language plpgsql as $$
declare pa futrack.partidas; f futrack.futbolistas; v_nivel text; v_n text := futrack.normalizar(left(p_texto, 60)); v_acierto boolean; v_usados int; v_logros jsonb := '[]'; v_sobre text; v_excluir text[];
begin
  if v_n = '' then raise exception 'Escribe un jugador'; end if;
  select * into pa from futrack.partidas where jugador_id = p_jugador and reto_id = p_reto for update;
  if pa.id is null then raise exception 'No hay partida para ese reto'; end if;
  if pa.estado <> 'jugando' then raise exception 'La partida ya ha terminado'; end if;
  if exists (select 1 from futrack.intentos where partida_id = pa.id and futrack.normalizar(nombre) = v_n) then raise exception 'Ya lo has probado'; end if;
  select r.nivel into v_nivel from futrack.retos r where r.id = p_reto;
  select fu.* into f from futrack.retos r join futrack.futbolistas fu on fu.id = r.futbolista_id where r.id = p_reto;
  v_acierto := v_n = futrack.normalizar(f.nombre) or exists (select 1 from unnest(f.alias) a where futrack.normalizar(a) = v_n);
  insert into futrack.intentos (partida_id, nombre, acierto) values (pa.id, left(btrim(p_texto), 60), v_acierto);
  select count(*) into v_usados from futrack.intentos where partida_id = pa.id;
  if v_acierto or v_usados >= 6 then
    update futrack.partidas set estado = case when v_acierto then 'ganado' else 'perdido' end, terminada_at = now() where id = pa.id;
    if v_acierto then
      insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera)
      values (p_jugador, f.id, p_reto, futrack._rareza_jugador(f.id), v_usados = 1) on conflict do nothing;
      -- Sobres según el nivel: Fácil ninguno, Normal y Difícil uno, Leyenda dos (de futbolistas distintos)
      v_excluir := array[f.id];
      for i in 1 .. case v_nivel when 'normal' then 1 when 'dificil' then 1 when 'leyenda' then 2 else 0 end loop
        v_sobre := futrack._elegir_sobre(p_jugador, v_excluir, v_nivel);
        exit when v_sobre is null;
        insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera, origen)
        values (p_jugador, v_sobre, p_reto, futrack._rareza_jugador(v_sobre), false, 'sobre');
        v_excluir := v_excluir || v_sobre;
      end loop;
    end if;
    v_logros := futrack._evaluar_logros(p_jugador);
  end if;
  return futrack._estado(pa.id, jsonb_build_object('ultimo', jsonb_build_object('acierto', v_acierto), 'logrosPartida', v_logros));
end $$;

-- La de un solo excluido queda por compatibilidad (la usaba responder hasta hoy).
create or replace function futrack._elegir_sobre(p_jugador uuid, p_excluir text, p_nivel text) returns text language sql volatile as $$
  select futrack._elegir_sobre(p_jugador, array[p_excluir], p_nivel)
$$;

-- _estado: además de `sobre` (el primero, para los navegadores con la versión de antes) manda `sobres`.
-- (Se aplica con replace sobre la definición actual; ver el bloque do de abajo.)
do $$
declare v_def text;
begin
  v_def := pg_get_functiondef('futrack._estado(integer, jsonb)'::regprocedure);
  if position('''sobres''' in v_def) = 0 then
    v_def := replace(v_def,
      $r$'sobre', (select jsonb_build_object('jugador', cs.futbolista_id, 'rareza', cs.rareza)
                from futrack.cromos cs where cs.jugador_id = pa.jugador_id and cs.reto_id = re.id and cs.origen = 'sobre'))$r$,
      $r$'sobre', (select jsonb_build_object('jugador', cs.futbolista_id, 'rareza', cs.rareza)
                from futrack.cromos cs where cs.jugador_id = pa.jugador_id and cs.reto_id = re.id and cs.origen = 'sobre' order by cs.id limit 1),
      'sobres', coalesce((select jsonb_agg(jsonb_build_object('jugador', cs.futbolista_id, 'rareza', cs.rareza) order by cs.id)
                from futrack.cromos cs where cs.jugador_id = pa.jugador_id and cs.reto_id = re.id and cs.origen = 'sobre'), '[]'::jsonb))$r$);
    if position('''sobres''' in v_def) = 0 then raise exception 'No se ha encontrado el sobre en _estado'; end if;
    execute v_def;
  end if;
end $$;

-- Niveles mezclados
update futrack.futbolistas f set nivel = c.nuevo from (values
  ('raul-tamudo', 'facil'), ('iago-aspas', 'facil'), ('joaquin', 'facil'), ('kiko-narvaez', 'facil'), ('alfonso-perez', 'facil'),
  ('salva-ballesta', 'facil'), ('michu', 'facil'), ('mista', 'facil'), ('roberto-soldado', 'facil'), ('nolito', 'facil'),
  ('dani-guiza', 'normal'), ('ismael-urzaiz', 'normal'), ('javi-moreno', 'normal'), ('diego-tristan', 'normal'), ('albert-luque', 'normal'),
  ('bojan-krkic', 'normal'), ('jordi-cruyff', 'normal'), ('ivan-de-la-pena', 'normal'), ('marcos-senna', 'normal'),
  ('mauricio-pochettino', 'normal'), ('seydou-keita', 'normal'), ('ever-banega', 'normal'), ('fernando-gago', 'normal'),
  ('deco', 'dificil'), ('mesut-ozil', 'dificil'), ('michael-owen', 'dificil'), ('radamel-falcao', 'dificil'), ('angel-di-maria', 'dificil'),
  ('david-beckham', 'dificil'), ('dani-alves', 'dificil'), ('samuel-eto-o', 'dificil'), ('arjen-robben', 'dificil'), ('roberto-carlos', 'dificil'),
  ('claude-makelele', 'dificil'), ('edgar-davids', 'dificil'), ('lilian-thuram', 'dificil'), ('marcel-desailly', 'dificil'),
  ('michael-ballack', 'dificil'), ('patrick-vieira', 'dificil'), ('juan-roman-riquelme', 'dificil'), ('rui-costa', 'dificil'),
  ('javier-zanetti', 'dificil'), ('fabio-cannavaro', 'dificil'), ('bastian-schweinsteiger', 'dificil'),
  ('sami-khedira', 'dificil'), ('pablo-aimar', 'dificil')
) c(id, nuevo) where f.id = c.id;

-- Calendario: desde mañana se vuelven a elegir los días que nadie ha jugado, con los niveles nuevos.
select futrack.programar_retos('2026-12-04', 116, true);
