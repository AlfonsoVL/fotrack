-- Táctica por liga (16 dic 2026, a petición del usuario): quien juega en 2 o más ligas puede poner en cada una su
-- táctica, su plan B y su marcaje; la alineación es la misma en todas.
-- por_liga = { "ligas": { "<liga_id>": { "tactica", "planB", "marcaje" } }, "usadas": [tácticas jugadas esa semana] }
-- null = las decisiones generales en todas las ligas (como hasta ahora).
alter table futrack.equipos_semana add column if not exists por_liga jsonb;
