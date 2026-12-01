-- Futrack · temporadas de liga: el creador empieza la temporada (ida y vuelta); al acabar, campeón al palmarés.
-- Quien entra con la temporada empezada guarda en `ventaja` el balance del último en ese momento.
alter table futrack.ligas add column if not exists estado text not null default 'inscripcion' check (estado in ('inscripcion', 'jugando', 'terminada'));

alter table futrack.ligas add column if not exists temporada int not null default 0;

alter table futrack.ligas add column if not exists inicio date;

alter table futrack.ligas add column if not exists total int not null default 0;

alter table futrack.ligas add column if not exists palmares jsonb not null default '[]';

alter table futrack.liga_miembros add column if not exists ventaja jsonb;

-- Las ligas de antes pasan a «temporada 1 en juego» desde la semana en que se crearon.
update futrack.ligas l set estado = 'jugando', temporada = 1, inicio = date_trunc('week', l.creada_at at time zone 'Europe/Madrid')::date, total = (select case when count(*) < 2 then 0 when count(*) % 2 = 1 then 2 * count(*) else 2 * (count(*) - 1) end from futrack.liga_miembros m where m.liga_id = l.id) where l.temporada = 0 and exists (select 1 from futrack.jornadas j where j.liga_id = l.id);
