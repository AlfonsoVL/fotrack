-- Cromo de consolación (4 dic, a petición del usuario): quien falla el reto se lleva un cromo de bronce con el sello
-- «Consolación» (−6 de media: NIVEL_EXTRA.consuelo en src/logica/atributos.js). Se elige entre los bronces de 76 a 80 de
-- retos ya pasados o terminados por el jugador (nunca el del reto fallado ni uno por jugar), así queda en 70-74: mejor que
-- un canterano (60) y nunca mejor que el peor cromo que da un acierto en Fácil (Salva Ballesta, 74, con 1 estrella).
-- Primero los que el jugador no tiene; si no hay bronces de 76-80, cualquier bronce (68-69).
alter table futrack.cromos drop constraint cromos_origen_check;
alter table futrack.cromos add constraint cromos_origen_check check (origen in ('reto', 'sobre', 'fichaje', 'premio', 'consuelo'));
create or replace function futrack._elegir_consuelo(p_jugador uuid, p_excluir text) returns text language sql as $$
  with bolsa as (
    select distinct r2.futbolista_id as id from futrack.retos r2
    where r2.futbolista_id <> p_excluir
      and (r2.fecha < futrack.hoy_madrid()
           or exists (select 1 from futrack.partidas p2 where p2.reto_id = r2.id and p2.jugador_id = p_jugador and p2.estado <> 'jugando'))
  ),
  t as (select b.id, coalesce(f.media, 0) as m from bolsa b join futrack.futbolistas f on f.id = b.id where futrack._rareza_jugador(b.id) = 'bronce')
  select t.id from t
  order by (t.m between 76 and 80) desc, exists (select 1 from futrack.cromos c where c.jugador_id = p_jugador and c.futbolista_id = t.id), random()
  limit 1
$$;
do $$
declare d text;
begin
  d := pg_get_functiondef('futrack.responder(uuid, integer, text)'::regprocedure);
  if strpos(d, '_elegir_consuelo') = 0 then
    d := replace(d, E'      end loop;\n    end if;\n    v_logros := futrack._evaluar_logros(p_jugador);',
      E'      end loop;\n    else\n      v_sobre := futrack._elegir_consuelo(p_jugador, f.id);\n      if v_sobre is not null then\n        insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera, origen)\n        values (p_jugador, v_sobre, p_reto, futrack._rareza_jugador(v_sobre), false, ''consuelo'');\n      end if;\n    end if;\n    v_logros := futrack._evaluar_logros(p_jugador);');
    if strpos(d, '_elegir_consuelo') = 0 then raise exception 'responder: no se encontró el sitio del consuelo'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('futrack._estado(integer, jsonb)'::regprocedure);
  if strpos(d, '''consuelo''') = 0 then
    d := replace(d, E'''[]''::jsonb)); end if; v_stats',
      E'''[]''::jsonb), ''consuelo'', (select jsonb_build_object(''jugador'', cc.futbolista_id, ''rareza'', cc.rareza) from futrack.cromos cc where cc.jugador_id = pa.jugador_id and cc.reto_id = re.id and cc.origen = ''consuelo'' order by cc.id limit 1)); end if; v_stats');
    if strpos(d, '''consuelo''') = 0 then raise exception '_estado: no se encontró el sitio del consuelo'; end if;
    execute d;
  end if;
end $$;
