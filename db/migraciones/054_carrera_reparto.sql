-- 054 · Modo carrera (8 dic, rama `carrera`): reparto inicial de puntos al crear el futbolista (ya sumado en `mejoras`).
alter table futrack.carrera_futbolistas add column if not exists reparto jsonb;
