-- Sobre que «rellena huecos» (2 dic 2026): el cromo del sobre de regalo sale con el triple de
-- probabilidad si es portero y esa semana (de lunes a domingo, por la fecha del reto, como en el
-- equipo) aún no tienes ninguno, o si es defensa y tienes menos de 3. Sorteo ponderado con
-- -ln(1 - random()) / peso (Efraimidis-Spirakis). La rareza sigue igual (55/30/12/3 %).
-- Misma regla en la demo: sobreRellenaHuecos en src/logica/equipo.js.
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('futrack.responder(uuid, int, text)'::regprocedure);
  n := regexp_replace(d, $r$\) x\s+cross join \(select random\(\) as z\) q\s+order by random\(\) limit 1$r$, $r$) x
      join futrack.futbolistas fx on fx.id = x.futbolista_id
      cross join (select random() as z) q
      cross join (select count(distinct c.futbolista_id) filter (where fc.posicion = 'Portero') as por,
                         count(distinct c.futbolista_id) filter (where fc.posicion = 'Defensa') as def
                  from futrack.cromos c join futrack.retos rc on rc.id = c.reto_id join futrack.futbolistas fc on fc.id = c.futbolista_id
                  where c.jugador_id = p_jugador and rc.fecha between date_trunc('week', futrack.hoy_madrid())::date and date_trunc('week', futrack.hoy_madrid())::date + 6) nec
      order by -ln(1 - random()) / case when (fx.posicion = 'Portero' and nec.por = 0) or (fx.posicion = 'Defensa' and nec.def < 3) then 3 else 1 end
      limit 1$r$);
  if n = d then raise exception 'responder: no se encontró el punto de cambio'; end if;
  execute n;
end $$;
