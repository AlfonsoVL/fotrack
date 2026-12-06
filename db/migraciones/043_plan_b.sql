-- Plan B (6 dic, decidido con el usuario): regla opcional de la semana para cambiar de táctica durante el partido.
-- { tactica, cuando: perdiendo|empatando|ganando, minuto: 61|76 }; null = sin plan B.
alter table futrack.equipos_semana add column if not exists plan_b jsonb;
