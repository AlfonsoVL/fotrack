-- Modo carrera, fase 3 (7 dic, rama `carrera`): decisiones antes y durante el partido.
alter table futrack.carrera_futbolistas add column if not exists estilo text;
alter table futrack.carrera_futbolistas add column if not exists energia text not null default 'normal';
alter table futrack.carrera_futbolistas add column if not exists entrenamiento text not null default 'normal';
create table if not exists futrack.carrera_decisiones (
  club_id int not null references futrack.carrera_clubes(id) on delete cascade,
  temporada int not null,
  numero int not null,
  jugador_id uuid not null,
  datos jsonb not null default '{}',
  actualizado_at timestamptz not null default now(),
  primary key (club_id, temporada, numero, jugador_id)
);
