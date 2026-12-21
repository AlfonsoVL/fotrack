-- Crónicas de los partidos escritas con IA (21 dic 2026, api/_cronica.js): una fila por partido terminado, aparte de las
-- jornadas para no reescribir su JSON (cambiaría su xmin y todos volverían a bajarlo). `texto` null = se está
-- escribiendo o falló; `intentos` limita cuántas veces se llama al modelo por partido.
create table if not exists futrack.cronicas (
  clave text primary key,
  titular text,
  texto text,
  modelo text,
  tokens_entrada int,
  tokens_salida int,
  intentos int not null default 1,
  pedida_at timestamptz not null default now()
);
alter table futrack.cronicas enable row level security;
