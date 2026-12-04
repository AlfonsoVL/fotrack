-- Lanzador de faltas y penaltis de la semana (4 dic, balón parado): id del futbolista; null = automático (el mejor a
-- balón parado del once, `lanzadorAuto` en src/logica/liga.js).
alter table futrack.equipos_semana add column lanzador text;
