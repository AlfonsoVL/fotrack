-- Banquillo (3 dic 2026): dos suplentes por equipo de la semana. null = automático (el mejor defensivo y el mejor
-- del medio o el ataque que no juegan; banquilloAutomatico en src/logica/equipo.js). Los cambios, las tarjetas
-- y las sanciones se calculan en la simulación (src/logica/liga.js y servicio.js), no en la base de datos.
alter table futrack.equipos_semana add column if not exists suplentes jsonb;
