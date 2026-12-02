-- El equipo de la liga es el club del míster (2 dic 2026): quien ya ha creado su club juega en todas sus
-- ligas con ese nombre (y su escudo, que la app saca de entrenadores). Desde ahora, guardar el club
-- renombra también su equipo en las ligas (almacen.renombrarEquipo); esto pone al día los que ya había.
update futrack.liga_miembros m set equipo = e.club
from futrack.entrenadores e
where e.jugador_id = m.jugador_id and coalesce(e.nombre, '') <> '' and coalesce(e.club, '') <> '' and m.equipo is distinct from e.club;
