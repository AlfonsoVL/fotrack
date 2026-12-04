-- Estadio del club y césped de cada semana (4 dic). El clima no se guarda: sale de una semilla por liga y domingo.
alter table futrack.entrenadores add column if not exists estadio text check (estadio in ('ancho', 'normal', 'estrecho'));
alter table futrack.equipos_semana add column if not exists cesped jsonb;
