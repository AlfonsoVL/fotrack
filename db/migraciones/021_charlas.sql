-- Charla del entrenador tras cada partido de liga (3 dic): una por equipo y jornada. Mueve la moral de su equipo
-- en esa liga (la moral se calcula en src/logica/moral.js con los resultados de la temporada y estas charlas).
create table if not exists futrack.charlas (
  liga_id int not null references futrack.ligas(id) on delete cascade,
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  semana date not null,
  opcion text not null,
  efecto int not null,
  reaccion text,
  creada_at timestamptz not null default now(),
  primary key (liga_id, jugador_id, semana)
);
