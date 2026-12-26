-- Quiniela de quien descansa (26 dic, a petición del usuario): pronostica otro partido de su liga.
-- local_id = equipo local del partido pronosticado (null = el partido propio, como siempre). Con él, signo, mios y suyos
-- son los del local: G gana el local, E empate, P gana el visitante.
-- Aplicar ANTES de desplegar (el código nuevo lee la columna; el de antes la ignora).
alter table futrack.quinielas add column if not exists local_id uuid references futrack.jugadores(id) on delete cascade;
