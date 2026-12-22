-- Santos Inocentes (28 dic 2026; lógica en src/logica/inocentes.js). Una fila por jugador que abrió su sobre, con los
-- personajes que trajo. Aparte de `cromos` a propósito: nada de esto cuenta en el juego. Aplicar antes de fusionar.
create table futrack.inocentes (
  jugador_id uuid primary key references futrack.jugadores(id) on delete cascade,
  personajes text[] not null,
  abierto_at timestamptz not null default now()
);

alter table futrack.inocentes enable row level security;
