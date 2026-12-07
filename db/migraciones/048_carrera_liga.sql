-- Modo carrera, fase 2 (7 dic, rama `carrera`): demarcaciones con secundaria y liga contra 9 equipos automáticos.
alter table futrack.carrera_futbolistas drop constraint if exists carrera_futbolistas_posicion_check;
alter table futrack.carrera_futbolistas add constraint carrera_futbolistas_posicion_check check (posicion in ('POR', 'DFC', 'LAT', 'MCD', 'MC', 'EXT', 'MCO', 'DC'));
alter table futrack.carrera_futbolistas add column if not exists secundaria text;
alter table futrack.carrera_clubes add column if not exists inicio date;
alter table futrack.carrera_clubes add column if not exists plan jsonb;      -- {formacion, tactica, puestos (refs por sitio), roles}
alter table futrack.carrera_clubes add column if not exists rivales jsonb;   -- los 9 automáticos de la temporada
alter table futrack.carrera_clubes add column if not exists palmares jsonb not null default '[]';
create table if not exists futrack.carrera_jornadas (
  club_id int not null references futrack.carrera_clubes(id) on delete cascade,
  temporada int not null,
  numero int not null,
  fecha date not null,
  datos jsonb not null,
  primary key (club_id, temporada, numero)
);
