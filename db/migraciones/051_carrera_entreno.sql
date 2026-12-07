-- Modo carrera (7 dic, rama `carrera`): entrenamiento específico de cada jugador ({atributo, intensidad}).
alter table futrack.carrera_futbolistas add column if not exists entreno jsonb;
