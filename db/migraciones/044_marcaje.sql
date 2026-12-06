-- Marcaje al hombre (6 dic, a petición del usuario): id del futbolista titular que se pega al mejor jugador de campo
-- del rival; null = sin marcaje.
alter table futrack.equipos_semana add column if not exists marcaje text;
