-- Modo carrera (7 dic, rama `carrera`): amistosos de pretemporada (los últimos, con su partido).
alter table futrack.carrera_clubes add column if not exists amistosos jsonb not null default '[]';
