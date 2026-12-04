-- Sobre de rescate (4 dic): premio para el equipo que cierra 2 jornadas jugadas seguidas último de su liga
-- (src/logica/rescate.js). Va en futrack.premios con tipo 'rescate' y clave '<liga>|<temporada>|<jornada>'; se abre con
-- abrir_premio como los del duelo y la quiniela.
alter table futrack.premios drop constraint premios_tipo_check;
alter table futrack.premios add constraint premios_tipo_check check (tipo in ('duelo', 'quiniela', 'rescate'));
