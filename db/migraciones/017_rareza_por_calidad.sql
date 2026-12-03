-- Rareza = calidad del futbolista; el nivel del reto es un sello aparte (3 dic 2026).
-- Antes el color del cromo salía del nivel del reto (fácil bronce … leyenda), y un Iniesta de plata podía
-- valer más que un Güiza de oro. Ahora el color sale de la media base del futbolista (oro desde 81, plata
-- desde 77, bronce por debajo; las leyendas retiradas, leyenda) y el nivel del reto (retos.nivel por el
-- reto_id del cromo) suma a la media en la app (NIVEL_EXTRA en src/logica/atributos.js).
-- El sobre sale mejor cuanto más difícil el nivel jugado (SOBRE_POR_NIVEL en src/logica/equipo.js).

-- Réplica de la fórmula de src/logica/atributos.js (atributos + media + rarezaJugador). Si se cambia allí, cambiarla aquí.
create or replace function futrack._rareza_jugador(p_id text) returns text language sql stable as $$
  with f as (select * from futrack.futbolistas where id = p_id),
  b as (
    select f.*,
      case f.posicion when 'Delantero' then array[82, 66, 32, 8] when 'Defensa' then array[44, 60, 82, 8]
        when 'Portero' then array[8, 42, 46, 82] else array[68, 82, 58, 8] end as base,
      case f.posicion when 'Delantero' then array[0.6, 0.3, 0.1, 0] when 'Defensa' then array[0.1, 0.2, 0.7, 0]
        when 'Portero' then array[0, 0.1, 0.1, 0.8] else array[0.25, 0.5, 0.25, 0] end as peso,
      case when f.nivel = 'leyenda' then 14::numeric else least(12::numeric, coalesce(f.seleccion_partidos, 0)::numeric / 160 * 8
        + 1.6 * (select count(distinct t.club_id) from futrack.trayectorias t where t.futbolista_id = f.id and not t.cedido
                 and t.club_id in ('barcelona', 'real-madrid', 'atletico', 'milan', 'inter', 'juventus', 'man-utd', 'liverpool',
                                   'arsenal', 'chelsea', 'psg', 'ajax', 'valencia', 'lazio', 'porto'))) end as prest
    from f
  ),
  a as (
    select b.nivel, b.peso,
      array[coalesce(b.ataque, greatest(1, least(99, round(b.base[1] + case when b.base[1] > 50 then b.prest else b.prest / 3 end)))),
            coalesce(b.creacion, greatest(1, least(99, round(b.base[2] + case when b.base[2] > 50 then b.prest else b.prest / 3 end)))),
            coalesce(b.defensa, greatest(1, least(99, round(b.base[3] + case when b.base[3] > 50 then b.prest else b.prest / 3 end)))),
            coalesce(b.porteria, greatest(1, least(99, round(b.base[4] + case when b.base[4] > 50 then b.prest else b.prest / 3 end))))] as v
    from b
  )
  select case when a.nivel = 'leyenda' then 'leyenda'
    else (select case when m >= 81 then 'oro' when m >= 77 then 'plata' else 'bronce' end
          from (select greatest(1, least(99, round(a.v[1] * a.peso[1] + a.v[2] * a.peso[2] + a.v[3] * a.peso[3] + a.v[4] * a.peso[4]))) as m) x) end
  from a
$$;

-- Futbolista del sobre: calidad según el nivel jugado (solo entre las que hay en la bolsa) y, dentro, el triple
-- de probabilidad para un portero si esa semana no tienes ninguno o un defensa si tienes menos de 3.
create or replace function futrack._elegir_sobre(p_jugador uuid, p_excluir text, p_nivel text) returns text language sql volatile as $$
  with bolsa as (
    select distinct r2.futbolista_id as id from futrack.retos r2
    where r2.futbolista_id <> p_excluir
      and (r2.fecha < futrack.hoy_madrid()
           or exists (select 1 from futrack.partidas p2 where p2.reto_id = r2.id and p2.jugador_id = p_jugador and p2.estado <> 'jugando'))
  ),
  t as (select b.id, fx.posicion, futrack._rareza_jugador(b.id) as rz from bolsa b join futrack.futbolistas fx on fx.id = b.id),
  odds as (
    select v.rz, v.peso from (values
      ('facil', 'bronce', 50), ('facil', 'plata', 35), ('facil', 'oro', 13), ('facil', 'leyenda', 2),
      ('normal', 'bronce', 40), ('normal', 'plata', 37), ('normal', 'oro', 19), ('normal', 'leyenda', 4),
      ('dificil', 'bronce', 28), ('dificil', 'plata', 37), ('dificil', 'oro', 28), ('dificil', 'leyenda', 7),
      ('leyenda', 'bronce', 18), ('leyenda', 'plata', 34), ('leyenda', 'oro', 36), ('leyenda', 'leyenda', 12)) v(nivel, rz, peso)
    where v.nivel = coalesce(p_nivel, 'facil')
  ),
  calidad as (select o.rz from odds o where exists (select 1 from t where t.rz = o.rz) order by -ln(1 - random()) / o.peso limit 1),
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

-- responder: el cromo del reto lleva la rareza de su futbolista y el sobre sale con _elegir_sobre según el nivel.
create or replace function futrack.responder(p_jugador uuid, p_reto integer, p_texto text) returns jsonb language plpgsql as $$
declare pa futrack.partidas; f futrack.futbolistas; v_nivel text; v_n text := futrack.normalizar(left(p_texto, 60)); v_acierto boolean; v_usados int; v_logros jsonb := '[]'; v_sobre text;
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
      v_sobre := futrack._elegir_sobre(p_jugador, f.id, v_nivel);
      if v_sobre is not null then
        insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera, origen)
        values (p_jugador, v_sobre, p_reto, futrack._rareza_jugador(v_sobre), false, 'sobre') on conflict do nothing;
      end if;
    end if;
    v_logros := futrack._evaluar_logros(p_jugador);
  end if;
  return futrack._estado(pa.id, jsonb_build_object('ultimo', jsonb_build_object('acierto', v_acierto), 'logrosPartida', v_logros));
end $$;

-- Los cromos que ya había pasan a la rareza de su futbolista (su nivel sigue en retos.nivel por reto_id).
update futrack.cromos c set rareza = futrack._rareza_jugador(c.futbolista_id) where c.rareza is distinct from futrack._rareza_jugador(c.futbolista_id);
