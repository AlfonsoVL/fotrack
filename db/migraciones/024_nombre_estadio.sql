-- Nombre del estadio (4 dic): libre, lo pone el míster en Mi club; sale en el directo, la ficha del partido y el rival del domingo.
alter table futrack.entrenadores add column if not exists estadio_nombre text check (char_length(estadio_nombre) <= 40);
