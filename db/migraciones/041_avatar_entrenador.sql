-- Avatar del entrenador (5 dic, a petición del usuario): piezas del retrato elegidas por el jugador
-- ({ piel, cara, pelo, colorPelo, barba, ropa, colores [3], escudo }; se limpia con avatarEntrenadorLimpio en
-- src/logica/avatarEntrenador.js). Null = aún no lo ha hecho.
alter table futrack.entrenadores add column if not exists avatar jsonb;
