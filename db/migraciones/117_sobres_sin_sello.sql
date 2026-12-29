-- Sobres sin el extra del reto (24 dic): los cromos de sobre abiertos desde el lunes 28 dic 2026 no suman el sello del nivel
-- (SOBRES_SIN_SELLO_DESDE en src/logica/atributos.js). Un fichaje conserva el reto del cromo original pero no su origen, así
-- que uno de estos cromos ganaría el sello al cambiarse: pasa con el último reto Fácil (+0), como los reciclados.
-- Se puede aplicar antes o después de desplegar: no cambia nada de los cromos anteriores a esa fecha.
create or replace function futrack._reto_fichaje(c futrack.cromos) returns integer language sql stable as $$
  select case when c.origen in ('sobre', 'premio') and c.creado_at >= timestamptz '2026-12-28 00:00:00 Europe/Madrid'
    then coalesce((select r.id from futrack.retos r where r.nivel = 'facil' and r.fecha <= futrack.hoy_madrid() order by r.fecha desc limit 1), c.reto_id)
    else c.reto_id end
$$;

do $m$
declare d text;
begin
  d := pg_get_functiondef('futrack.fichaje_ejecutar(int, int, int, int, int)'::regprocedure);
  if strpos(d, '_reto_fichaje') = 0 then
    if strpos(d, 'cp.futbolista_id, cp.reto_id,') = 0 or strpos(d, 'cd.futbolista_id, cd.reto_id,') = 0 then
      raise exception 'fichaje_ejecutar: no se encontró el reto del cromo';
    end if;
    d := replace(d, 'cp.futbolista_id, cp.reto_id,', 'cp.futbolista_id, futrack._reto_fichaje(cp),');
    d := replace(d, 'cd.futbolista_id, cd.reto_id,', 'cd.futbolista_id, futrack._reto_fichaje(cd),');
    execute d;
  end if;
end $m$;
