-- Leyenda más difícil (4 dic, decidido por el usuario; vale para los retos desde el 5 dic 2026):
--  A. Los sobres dependen de cuánto se tarde: 1-2 intentos → 2 sobres, 3-4 → 1, 5-6 → ninguno (solo el cromo).
--  B. Cada fallo destapa solo el siguiente escudo; las pistas de texto empiezan en el 4.º fallo (posición, y en el 5.º
--     la nacionalidad).
-- Se cambian solo esas líneas de futrack._estado y futrack.responder (las de la migración 019); si no se encuentran,
-- la migración falla y no toca nada. _estado manda además en `reto`: pistasDesde (fallo con la primera pista) y
-- sobresPorIntentos (sobres según el intento del acierto, de 1 a 6) para que la pantalla lo explique.
do $$
declare
  v_def text;
  v_nuevo text;
begin
  -- _estado: pistas y datos para la pantalla
  select pg_get_functiondef('futrack._estado(integer, jsonb)'::regprocedure) into v_def;
  v_nuevo := replace(v_def,
    'v_pistas := case when v_terminada then 5 else least(5, v_fallos) end;',
    'v_pistas := case when v_terminada then 5 when re.nivel = ''leyenda'' and re.fecha >= date ''2026-12-05'' then greatest(0, least(5, v_fallos - 3)) else least(5, v_fallos) end;');
  v_nuevo := replace(v_nuevo,
    '''numero'', re.fecha - date ''2026-11-30'' + 1)',
    '''numero'', re.fecha - date ''2026-11-30'' + 1, ''pistasDesde'', case when re.nivel = ''leyenda'' and re.fecha >= date ''2026-12-05'' then 4 else 1 end, ''sobresPorIntentos'', case when re.nivel = ''leyenda'' and re.fecha >= date ''2026-12-05'' then ''[2,2,1,1,0,0]''::jsonb else null end)');
  if v_nuevo = v_def or position('pistasDesde' in v_nuevo) = 0 or position('v_fallos - 3' in v_nuevo) = 0 then
    raise exception 'No se ha podido cambiar futrack._estado';
  end if;
  execute v_nuevo;

  -- responder: sobres según el intento del acierto en Leyenda
  select pg_get_functiondef('futrack.responder(uuid, integer, text)'::regprocedure) into v_def;
  v_nuevo := replace(v_def,
    'declare pa futrack.partidas; f futrack.futbolistas; v_nivel text;',
    'declare pa futrack.partidas; f futrack.futbolistas; v_nivel text; v_fecha date;');
  v_nuevo := replace(v_nuevo,
    'select r.nivel into v_nivel from futrack.retos r where r.id = p_reto;',
    'select r.nivel, r.fecha into v_nivel, v_fecha from futrack.retos r where r.id = p_reto;');
  v_nuevo := replace(v_nuevo,
    'for i in 1 .. case v_nivel when ''normal'' then 1 when ''dificil'' then 1 when ''leyenda'' then 2 else 0 end loop',
    'for i in 1 .. case when v_nivel = ''leyenda'' and v_fecha >= date ''2026-12-05'' then (case when v_usados <= 2 then 2 when v_usados <= 4 then 1 else 0 end) when v_nivel in (''normal'', ''dificil'') then 1 when v_nivel = ''leyenda'' then 2 else 0 end loop');
  if v_nuevo = v_def or position('v_fecha >= date' in v_nuevo) = 0 or position('v_usados <= 2' in v_nuevo) = 0 then
    raise exception 'No se ha podido cambiar futrack.responder';
  end if;
  execute v_nuevo;
end $$;
