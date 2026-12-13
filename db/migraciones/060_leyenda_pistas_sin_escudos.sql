-- Leyenda: si ya no quedan escudos por destapar, cada fallo abre una pista (13 dic, aviso de un jugador).
-- Con la migración 026 las pistas de texto llegaban en el 4.º fallo pase lo que pase; con una trayectoria de 2 o 3
-- clubes (Gento, Juanito, Zubizarreta… 45 retos de Leyenda) había fallos que no destapaban nada. Ahora los fallos
-- «gastados» en escudos son como mucho total − 1: con 3 clubes la primera pista llega en el 3.er fallo y con 2, en el 2.º.
-- Con 4 clubes o más, igual que antes.
do $$
declare
  v_def text;
  v_nuevo text;
begin
  select pg_get_functiondef('futrack._estado(integer, jsonb)'::regprocedure) into v_def;
  v_nuevo := replace(v_def,
    'greatest(0, least(5, v_fallos - 3))',
    'greatest(0, least(5, v_fallos - least(3, v_total - 1)))');
  if v_nuevo = v_def then
    raise exception 'No se ha podido cambiar futrack._estado';
  end if;
  execute v_nuevo;
end $$;
