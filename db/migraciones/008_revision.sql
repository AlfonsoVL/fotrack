-- Futrack · revisión del lote 1: renumera la trayectoria de un futbolista por año
-- (a igual año, primero el club dueño y luego la cesión). Se usa al corregir tramos a mano.
create or replace function futrack._reordenar(p_futbolista text) returns void language sql as $$
  update futrack.trayectorias set orden = orden + 1000 where futbolista_id = p_futbolista;
  update futrack.trayectorias t set orden = x.n from (
    select orden, row_number() over (order by desde, cedido, hasta, orden) n from futrack.trayectorias where futbolista_id = p_futbolista
  ) x where t.futbolista_id = p_futbolista and t.orden = x.orden;
$$;
