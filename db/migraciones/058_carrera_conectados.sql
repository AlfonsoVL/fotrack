-- Conectados al directo de la carrera (13 dic): última vez que cada futbolista sondeó el directo.
alter table futrack.carrera_futbolistas add column if not exists visto_at timestamptz;
