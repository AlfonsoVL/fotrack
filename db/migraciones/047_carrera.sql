-- Modo carrera (7 dic, rama `carrera`): clubes de amigos en los que cada participante es un futbolista.
-- Fase 1: club, futbolista, puntos (salen de los retos, no se guardan) y mejoras de atributos.
create table if not exists futrack.carrera_clubes (
  id serial primary key,
  codigo text not null unique,
  nombre text not null,
  colores jsonb not null default '["#d6202a","#ffffff"]',
  patron text not null default 'liso',
  escudo_img text,
  capitan uuid not null references futrack.jugadores(id) on delete cascade,
  estado text not null default 'inscripcion' check (estado in ('inscripcion', 'jugando', 'terminada')),
  temporada int not null default 0,
  creado_at timestamptz not null default now()
);
create table if not exists futrack.carrera_futbolistas (
  club_id int not null references futrack.carrera_clubes(id) on delete cascade,
  jugador_id uuid not null unique references futrack.jugadores(id) on delete cascade, -- un club por persona
  nombre text not null,
  posicion text not null check (posicion in ('POR', 'DEF', 'MC', 'DEL')),
  pie text not null default 'diestro' check (pie in ('diestro', 'zurdo', 'ambidiestro')),
  avatar jsonb,
  mejoras jsonb not null default '{}',
  gastados int not null default 0 check (gastados >= 0),
  unido_at timestamptz not null default now(),
  primary key (club_id, jugador_id)
);
create index if not exists carrera_futbolistas_club on futrack.carrera_futbolistas (club_id);
