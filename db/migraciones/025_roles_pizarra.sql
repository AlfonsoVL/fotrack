-- Roles de la pizarra (4 dic): un rol por sitio de la formación (central/lateral, pivote/mixto/llegador, referencia/falso9).
alter table futrack.equipos_semana add column if not exists roles jsonb;
