-- Copa de la liga (6 dic 2026, src/logica/copa.js): una fila por liga y temporada con el cuadro, los invitados y las
-- rondas jugadas (los partidos, como las jornadas). El campeón recibe un premio 'copa' (sobre con cromo de oro).
create table if not exists futrack.copas (
  liga_id int not null references futrack.ligas(id) on delete cascade,
  temporada int not null,
  datos jsonb not null,
  actualizada_at timestamptz not null default now(),
  primary key (liga_id, temporada)
);
alter table futrack.copas enable row level security;
alter table futrack.premios drop constraint premios_tipo_check;
alter table futrack.premios add constraint premios_tipo_check check (tipo in ('duelo', 'quiniela', 'rescate', 'regalo', 'copa'));
