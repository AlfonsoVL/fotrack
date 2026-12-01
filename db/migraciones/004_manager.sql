-- Futrack · modo mánager: entrenador y club propio, habilidades, táctica y capitán por semana,
-- calidad del cromo (por intentos, se calcula en src/logica/atributos.js) y sobre de regalo al acertar.
-- Aplicar con run_sql_transaction (una sentencia por elemento). Los cambios de funciones buscan el
-- texto con regexp (\s+) porque en Neon los cuerpos se guardaron en una sola línea.

create table if not exists futrack.entrenadores (jugador_id uuid primary key references futrack.jugadores(id) on delete cascade, nombre text not null, club text not null, colores jsonb not null default '["#d6202a","#ffffff"]', patron text not null default 'liso', habilidades jsonb not null default '{}', creado_at timestamptz not null default now(), actualizado_at timestamptz not null default now());

alter table futrack.equipos_semana add column if not exists tactica text;

alter table futrack.equipos_semana add column if not exists capitan text;

alter table futrack.cromos add column if not exists origen text not null default 'reto' check (origen in ('reto', 'sobre'));

alter table futrack.cromos drop constraint if exists cromos_jugador_id_reto_id_key;

alter table futrack.cromos add constraint cromos_jugador_reto_origen unique (jugador_id, reto_id, origen);

-- responder: al acertar, además del cromo del reto, un sobre con un cromo al azar de un reto ya
-- pasado o que el jugador ya ha terminado (nunca de uno por jugar: no destripa retos).
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('futrack.responder(uuid, int, text)'::regprocedure);
  n := regexp_replace(d, $r$on conflict do nothing;\s+end if;\s+v_logros := futrack\._evaluar_logros\(p_jugador\);$r$, $r$      on conflict do nothing;
      insert into futrack.cromos (jugador_id, futbolista_id, reto_id, rareza, a_la_primera, origen)
      select p_jugador, x.futbolista_id, p_reto,
             case when q.z < 0.55 then 'bronce' when q.z < 0.85 then 'plata' when q.z < 0.97 then 'oro' else 'leyenda' end, false, 'sobre'
      from (select distinct r2.futbolista_id from futrack.retos r2
            where r2.futbolista_id <> f.id
              and (r2.fecha < futrack.hoy_madrid()
                   or exists (select 1 from futrack.partidas p2 where p2.reto_id = r2.id and p2.jugador_id = p_jugador and p2.estado <> 'jugando'))) x
      cross join (select random() as z) q
      order by random() limit 1
      on conflict do nothing;
    end if;
    v_logros := futrack._evaluar_logros(p_jugador);$r$);
  if n = d then raise exception 'responder: no se encontró el punto de cambio'; end if;
  execute n;
end $$;

-- _estado: el cromo del final es el del reto (origen 'reto') y se añade el sobre.
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('futrack._estado(int, jsonb)'::regprocedure);
  n := regexp_replace(d, $r$from futrack\.cromos cr where cr\.jugador_id = pa\.jugador_id and cr\.reto_id = re\.id\)\);$r$,
    $r$from futrack.cromos cr where cr.jugador_id = pa.jugador_id and cr.reto_id = re.id and cr.origen = 'reto'),
      'sobre', (select jsonb_build_object('jugador', cs.futbolista_id, 'rareza', cs.rareza)
                from futrack.cromos cs where cs.jugador_id = pa.jugador_id and cs.reto_id = re.id and cs.origen = 'sobre'));$r$);
  if n = d then raise exception '_estado: no se encontró el punto de cambio'; end if;
  execute n;
end $$;

do $$
declare d text; n text;
begin
  d := pg_get_functiondef('futrack.mis_cromos(uuid)'::regprocedure);
  n := regexp_replace(d, $r$'aLaPrimera', c\.a_la_primera, 'fecha', r\.fecha\)$r$, $r$'aLaPrimera', c.a_la_primera, 'origen', c.origen, 'fecha', r.fecha)$r$);
  if n = d then raise exception 'mis_cromos: no se encontró el punto de cambio'; end if;
  execute n;
end $$;
