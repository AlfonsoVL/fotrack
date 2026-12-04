-- Alineación favorita (4 dic): una por jugador. Guarda formación, once, banquillo, capitán y táctica para
-- recuperarlos después de probar cambios. Los que ya no estén en la plantilla de la semana se cubren con la automática.
create table if not exists futrack.alineaciones_favoritas (
  jugador_id uuid primary key references futrack.jugadores(id) on delete cascade,
  datos jsonb not null,
  guardada_at timestamptz not null default now()
);
