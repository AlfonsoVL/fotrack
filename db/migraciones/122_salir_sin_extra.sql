-- Salir de la app más de 15 s durante el reto quita el extra del nivel al cromo acertado (28 dic, a petición del usuario).
-- El navegador lo cuenta (src/lib/juegoLimpio.js) y lo manda con cada respuesta; queda en la partida aunque la siguiente no
-- lo diga. Los cromos que ya existen no cambian. Aplicar ANTES de desplegar: el código nuevo lee cromos.sin_extra; el de
-- antes sigue funcionando (llama a responder con tres argumentos).
alter table futrack.partidas add column if not exists salio boolean not null default false;
alter table futrack.cromos add column if not exists sin_extra boolean not null default false;

do $m$
declare d text;
begin
  if to_regprocedure('futrack.responder(uuid, int, text)') is not null then
    d := pg_get_functiondef('futrack.responder(uuid, int, text)'::regprocedure);
    if strpos(d, 'p_texto text)') = 0 or strpos(d, 'select r.nivel, r.fecha into v_nivel, v_fecha') = 0
       or strpos(d, 'reto_id, rareza, a_la_primera)') = 0 or strpos(d, 'v_usados = 1) on conflict') = 0 then
      raise exception 'responder: no es la versión esperada';
    end if;
    d := replace(d, 'p_texto text)', 'p_texto text, p_salio boolean DEFAULT false)');
    d := replace(d, 'select r.nivel, r.fecha into v_nivel, v_fecha',
      'if p_salio and not pa.salio then update futrack.partidas set salio = true where id = pa.id; pa.salio := true; end if;' || chr(10) || '  select r.nivel, r.fecha into v_nivel, v_fecha');
    d := replace(d, 'reto_id, rareza, a_la_primera)', 'reto_id, rareza, a_la_primera, sin_extra)');
    d := replace(d, 'v_usados = 1) on conflict', 'v_usados = 1, pa.salio) on conflict');
    drop function futrack.responder(uuid, int, text);
    execute d;
  end if;

  -- El fichaje lleva la misma copia a otro equipo: tampoco recupera el extra
  d := pg_get_functiondef('futrack.fichaje_ejecutar(int, int, int, int, int)'::regprocedure);
  if strpos(d, 'sin_extra') = 0 then
    if strpos(d, 'calidad, fichado_at)') = 0 or strpos(d, 'p_cal_pide)), now())') = 0 or strpos(d, 'p_cal_da)), now())') = 0 then
      raise exception 'fichaje_ejecutar: no es la versión esperada';
    end if;
    d := replace(d, 'calidad, fichado_at)', 'calidad, fichado_at, sin_extra)');
    d := replace(d, 'p_cal_pide)), now())', 'p_cal_pide)), now(), cp.sin_extra)');
    d := replace(d, 'p_cal_da)), now())', 'p_cal_da)), now(), cd.sin_extra)');
    execute d;
  end if;
end $m$;
