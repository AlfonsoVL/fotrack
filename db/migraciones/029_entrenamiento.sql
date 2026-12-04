-- Entrenamiento de la semana (4 dic, decidido con el usuario): táctica entrenada e intensidad (suave · normal · intensa).
-- null = sin elegir: normal, de la táctica que se juega esa semana (entrenamientoLimpio en src/logica/manager.js).
alter table futrack.equipos_semana add column entrenamiento jsonb;
