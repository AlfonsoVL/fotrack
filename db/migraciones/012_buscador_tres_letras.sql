-- El buscador sugiere a partir de 3 letras (con 2, entre ~20.000 nombres, la lista casi nunca acierta). 2 dic 2026.
create or replace function futrack.buscar_jugadores(p_q text) returns jsonb language sql stable as $$
  with q as (select futrack.normalizar(left(p_q, 60)) as n)
  select coalesce(jsonb_agg(jsonb_build_object('id', replace(b.clave, ' ', '-'), 'nombre', b.nombre) order by b.orden), '[]')
  from (
    select nb.nombre, nb.clave, row_number() over (order by
        case when nb.clave like q.n || '%' then 0 when nb.clave like '% ' || q.n || '%' then 1 else 2 end,
        nb.fama desc, length(nb.nombre), nb.nombre) as orden
    from futrack.nombres_buscador nb, q
    where length(q.n) >= 3 and (nb.clave like q.n || '%' or nb.clave like '% ' || q.n || '%' or (length(q.n) >= 4 and nb.clave like '%' || q.n || '%'))
    order by orden limit 8
  ) b
$$;
