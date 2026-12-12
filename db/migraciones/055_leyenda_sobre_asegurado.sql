-- Leyenda: acertar tarde asegura un sobre (12 dic 2026, a petición del usuario; rama `quimica`).
-- Antes (migración 026): 1-2 intentos → 2 sobres, 3-4 → 1, 5-6 → ninguno. Ahora 5-6 → 1, para que acertar tarde en
-- Leyenda no dé menos que acertar en Difícil. Misma tabla en `SOBRES_LEYENDA_POR_INTENTO` (src/logica/equipo.js).
-- Se aplica al pasar la rama a producción. Cambia solo esas líneas de futrack.responder y futrack._estado; si no se
-- encuentran, falla y no toca nada.
do $$
declare
  v_def text;
  v_nuevo text;
begin
  select pg_get_functiondef('futrack.responder(uuid, integer, text)'::regprocedure) into v_def;
  v_nuevo := replace(v_def,
    '(case when v_usados <= 2 then 2 when v_usados <= 4 then 1 else 0 end)',
    '(case when v_usados <= 2 then 2 else 1 end)');
  if v_nuevo = v_def then raise exception 'No se ha podido cambiar futrack.responder'; end if;
  execute v_nuevo;

  select pg_get_functiondef('futrack._estado(integer, jsonb)'::regprocedure) into v_def;
  v_nuevo := replace(v_def, '''[2,2,1,1,0,0]''::jsonb', '''[2,2,1,1,1,1]''::jsonb');
  if v_nuevo = v_def then raise exception 'No se ha podido cambiar futrack._estado'; end if;
  execute v_nuevo;
end $$;
