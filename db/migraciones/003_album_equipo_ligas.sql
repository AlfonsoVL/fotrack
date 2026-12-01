-- Futrack · álbum, equipo de la semana y ligas de amigos.
-- La lógica (álbum, química, simulación de partidos) está en src/logica y la ejecutan las funciones
-- de Vercel; aquí solo se guarda el estado.
alter table futrack.futbolistas add column if not exists ataque int;
alter table futrack.futbolistas add column if not exists creacion int;
alter table futrack.futbolistas add column if not exists defensa int;
alter table futrack.futbolistas add column if not exists porteria int;
create table if not exists futrack.equipos_semana (jugador_id uuid not null references futrack.jugadores(id) on delete cascade, semana date not null, formacion text not null, alineacion jsonb not null default '[]', actualizado_at timestamptz not null default now(), primary key (jugador_id, semana));
create table if not exists futrack.ligas (id serial primary key, codigo text not null unique, nombre text not null, creador uuid references futrack.jugadores(id) on delete set null, creada_at timestamptz not null default now());
create table if not exists futrack.liga_miembros (liga_id int not null references futrack.ligas(id) on delete cascade, jugador_id uuid not null references futrack.jugadores(id) on delete cascade, equipo text not null, unido_at timestamptz not null default now(), primary key (liga_id, jugador_id));
create index if not exists liga_miembros_jugador on futrack.liga_miembros (jugador_id);
create table if not exists futrack.jornadas (liga_id int not null references futrack.ligas(id) on delete cascade, semana date not null, datos jsonb not null, jugada_at timestamptz not null default now(), primary key (liga_id, semana));
-- Avatares (piezas en public/avatares/sprite.svg): aspecto opcional por futbolista
-- { piel: 0-5, pelo, colorPelo, barba, cabeza: 1-3, cinta }. Sin valor, se elige solo.
alter table futrack.futbolistas add column if not exists avatar jsonb;
