-- Buscador con miles de futbolistas (2 dic 2026): `fama` (artículos en Wikipedia, de Wikidata) para ordenar las
-- sugerencias. Primero lo que empieza igual (nombre completo, luego una palabra), después los más famosos.
-- Los nombres los carga GET /api/admin/nombres (api/admin/nombres.js).
alter table futrack.nombres_buscador add column if not exists fama int not null default 0;
create or replace function futrack.buscar_jugadores(p_q text) returns jsonb language sql stable as $$
  with q as (select futrack.normalizar(left(p_q, 60)) as n)
  select coalesce(jsonb_agg(jsonb_build_object('id', replace(b.clave, ' ', '-'), 'nombre', b.nombre) order by b.orden), '[]')
  from (
    select nb.nombre, nb.clave, row_number() over (order by
        case when nb.clave like q.n || '%' then 0 when nb.clave like '% ' || q.n || '%' then 1 else 2 end,
        nb.fama desc, length(nb.nombre), nb.nombre) as orden
    from futrack.nombres_buscador nb, q
    where length(q.n) >= 2 and (nb.clave like q.n || '%' or nb.clave like '% ' || q.n || '%' or (length(q.n) >= 4 and nb.clave like '%' || q.n || '%'))
    order by orden limit 8
  ) b
$$;
