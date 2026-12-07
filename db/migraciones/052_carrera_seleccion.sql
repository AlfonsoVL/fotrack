-- Modo carrera (7 dic, rama `carrera`): país del futbolista para las convocatorias de su selección.
alter table futrack.carrera_futbolistas add column if not exists pais text;
