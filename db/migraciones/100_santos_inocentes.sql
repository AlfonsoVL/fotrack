-- Santos Inocentes (28 dic 2026; lógica en src/logica/inocentes.js). Un sobre abierto por fila, con los personajes que trajo.
-- Aparte de `cromos` a propósito: nada de esto cuenta en el juego. Aplicar antes de fusionar (el código no la usa hasta el 28).
create table futrack.inocentes (
  jugador_id uuid not null references futrack.jugadores(id) on delete cascade,
  sobre text not null check (sobre in ('entrada', 'reto')),
  personajes text[] not null,
  abierto_at timestamptz not null default now(),
  primary key (jugador_id, sobre)
);

alter table futrack.inocentes enable row level security;
