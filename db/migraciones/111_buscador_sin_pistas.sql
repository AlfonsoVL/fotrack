-- Buscador de los retos sin pistas (23 dic 2026, aviso del usuario: «solo aparecen los jugadores que están en el reto
-- y ayuda bastante»). Los futbolistas del juego llevaban una fama puesta a mano (60, más que casi todos) y la lista solo
-- enseñaba 8 nombres por fama, así que salían casi siempre ellos primero. Ahora: 30 nombres, en orden alfabético, y la
-- fama es siempre la real. Además, nadie sale dos veces («Rodri» y «Rodri Hernández»).

-- 1. El mismo futbolista con otro nombre: ese nombre cuenta como acierto y sale de la lista
create temp table repetidos (id text, nombre text) on commit drop;
insert into repetidos values
  ('adriano', 'Adriano Leite Ribeiro'), ('alberto-moreno', 'Alberto Moreno Pérez'), ('alisson', 'Alisson Becker'),
  ('brahim-diaz', 'Brahim Abdelkader Díaz'), ('claudio-lopez', 'Claudio Javier López'), ('denilson', 'Denílson de Oliveira'),
  ('diego-lopez', 'Diego López Rodríguez'), ('ederson', 'Ederson Moraes'), ('eusebio', 'Eusébio da Silva Ferreira'),
  ('fabian-ruiz', 'Fabián Ruiz Peña'), ('falcao', 'Paulo Roberto Falcão'), ('filipe-luis', 'Filipe Luís Kasmirski'),
  ('frank-lampard', 'Frank Watson  Lampard'), ('gustavo-lopez', 'Gustavo Adrián López'), ('heurelho-gomes', 'Heurelho da Silva Gomes'),
  ('hugo-sanchez', 'Hugo Sánchez Márquez'), ('isco', 'Isco Alarcón'), ('ivan-de-la-pena', 'Iván de la Peña López'),
  ('joaquin', 'Joaquín Sánchez Rodríguez'), ('jorginho', 'Jorge Luiz Frello'), ('jose-gaya', 'José Luis Gayà Peña'),
  ('jose-gaya', 'José Luis Gayà'), ('juanfran', 'Juanfran Torres'), ('juanito', 'Juanito Gómez'), ('koke', 'Koke Resurrección'),
  ('luis-arconada', 'Luis Miguel Arconada'), ('luis-enrique', 'Luis Enrique Martínez García'), ('luis-garcia', 'Luis García Sanz'),
  ('marcos-alonso', 'Marcos Alonso Mendoza'), ('mario-gomez', 'Mario Gómez García'), ('mario-hermoso', 'Mario Hermoso Canseco'),
  ('maxwell', 'Maxwell Scherrer Cabelino Andrade'), ('miranda', 'João Miranda de Souza Filho'), ('nacho', 'Nacho Fernández Iglesias'),
  ('nahuel-molina', 'Nahuel Molina Lucero'), ('pedri', 'Pedri González'), ('pedro-rodriguez', 'Pedro Rodríguez Ledesma'),
  ('radamel-falcao', 'Radamel Falcao García'), ('rafael-marquez', 'Rafael Márquez Álvarez'), ('raul-garcia', 'Raúl García Escudero'),
  ('raul-gonzalez', 'Raúl González Blanco'), ('rodri', 'Rodri Hernández'), ('rodrigo-moreno', 'Rodrigo Moreno Machado'),
  ('rodrygo', 'Rodrygo Goes'), ('sergio-canales', 'Sergio Canales Madrazo'), ('tiago', 'Tiago Mendes'),
  ('vicente-rodriguez', 'Vicente Rodríguez Guillén'), ('walter-pandiani', 'Walter Gerardo Pandiani'), ('dani-alves', 'Daniel Alves'),
  ('frederic-kanoute', 'Federico Kanouté'), ('jordi-alba', 'Jorge Alba'), ('dani-carvajal', 'Daniel Carvajal'),
  ('marcelo', 'Marcelo Vieira'), ('danilo', 'Danilo Luiz da Silva'), ('paco-buyo', 'Francisco Buyo'),
  ('ruud-van-nistelrooy', 'Ruud van Nistelrooij'), ('arthur', 'Arthur Melo'), ('jose-francisco-molina', 'Molina'),
  ('alexander-hleb', 'Aliaksandr Hleb'), ('freddie-ljungberg', 'Fredrik Ljungberg'), ('valeri-karpin', 'Valery Karpin'),
  ('gigi-riva', 'Luigi Riva'), ('laszlo-kubala', 'Ladislao Kubala'), ('chicharito-hernandez', 'Javier Hernández'),
  ('ronaldo-nazario', 'Ronaldo'), ('kiko-narvaez', 'Kiko'), ('michel', 'Míchel González'),
  -- Encontrados con los datos de Wikidata (mismo nombre o alias y mismo año de nacimiento)
  ('arthur', 'Arthur Henrique Ramos de Oliveira Melo'), ('blaise-matuidi', 'Blase Matuidi'), ('chicharito-hernandez', 'Javier Hernández Balcázar'),
  ('fabinho', 'Fábio Henrique Tavares'), ('julio-cesar', 'Júlio César Soares Espíndola'), ('junior', 'Leovegildo Lins da Gama Júnior'),
  ('marquinhos', 'Marcos Aoás Corrêa'), ('olivier-giroud', 'Oliver Giroud'), ('roberto-rivellino', 'Roberto Rivelino'),
  ('yeremy-pino', 'Yéremi Pino'), ('alex-baena', 'Alejandro Baena Rodríguez'), ('djene', 'Dakonam Djene'),
  ('ezequiel-garay', 'Alan Ezequiel Garay'), ('oleg-blokhin', 'Oleh Blojín'), ('preben-elkjaer', 'Preben Elkjær Larsen'),
  ('thomas-partey', 'Yakubu Partey'), ('dani-vivian', 'Daniel Vivian'), ('manolo-sanchis', 'Manuel Sanchís Hontiyuelo');
update futrack.futbolistas f set alias = coalesce(f.alias, '{}') || r.nuevos
  from (select r.id, array_agg(r.nombre) nuevos from repetidos r join futrack.futbolistas x on x.id = r.id
    where not exists (select 1 from unnest(coalesce(x.alias, '{}')) a where futrack.normalizar(a) = futrack.normalizar(r.nombre)) group by r.id) r
  where f.id = r.id;
-- La fama real la tenía el nombre repetido: pasa al del juego
update futrack.nombres_buscador nb set fama = m.fama
  from (select futrack.normalizar(f.nombre) as clave, max(o.fama) as fama from repetidos r join futrack.futbolistas f on f.id = r.id
    join futrack.nombres_buscador o on o.clave = futrack.normalizar(r.nombre) where o.fama > 0 group by 1) m
  where nb.clave = m.clave;
delete from futrack.nombres_buscador nb using repetidos r where nb.clave = futrack.normalizar(r.nombre)
  and not exists (select 1 from futrack.futbolistas f where futrack.normalizar(f.nombre) = nb.clave);

-- Nombres mal puestos en Wikidata a Ferland Mendy y a Guillermo Ochoa
delete from futrack.nombres_buscador where nombre in ('Fernando Medina', 'El Arrebato');

-- 2. El mismo nombre escrito con y sin tildes: queda el del juego, con la fama que no es la puesta a mano
update futrack.nombres_buscador nb set fama = d.fama
  from (select clave, coalesce(max(fama) filter (where fama <> 60), 60) as fama from futrack.nombres_buscador group by clave having count(*) > 1) d
  where nb.clave = d.clave;
delete from futrack.nombres_buscador nb using (
    select b.nombre, row_number() over (partition by b.clave
      order by exists (select 1 from futrack.futbolistas f where f.nombre = b.nombre) desc, b.nombre) as n
    from futrack.nombres_buscador b) d
  where d.nombre = nb.nombre and d.n > 1;
drop index if exists futrack.nombres_buscador_clave;
create unique index nombres_buscador_clave on futrack.nombres_buscador (clave text_pattern_ops);

-- 3. Alta de los nombres de un lote. Pone en la lista el nombre de cada futbolista (si ya estaba, solo cambia cómo se
-- escribe) y quita los demás nombres suyos que están en sus alias. Devuelve lo que hay que mirar a mano: nombres de la
-- lista que contienen el suyo y pueden ser la misma persona («Koke» y «Koke Resurrección»).
create or replace function futrack.alta_nombres(p_ids text[]) returns table (futbolista text, nombre text, estado text)
language plpgsql as $$
begin
  return query
    with quitados as (
      delete from futrack.nombres_buscador nb using futrack.futbolistas f, unnest(f.alias) a
        where f.id = any(p_ids) and nb.clave = futrack.normalizar(a) and nb.clave <> futrack.normalizar(f.nombre)
          -- solo nombres con apellido y que no sean de otro futbolista del juego: «Toni» o «Mané» pueden ser otro
          and nb.clave like '% %' and not exists (select 1 from futrack.futbolistas o where futrack.normalizar(o.nombre) = nb.clave)
        returning f.id, nb.nombre, nb.fama),
    altas as (
      insert into futrack.nombres_buscador as b (nombre, clave, fama)
        select f.nombre, futrack.normalizar(f.nombre), coalesce((select max(q.fama) from quitados q where q.id = f.id), 30)
        from futrack.futbolistas f where f.id = any(p_ids)
        on conflict (clave) do update set nombre = excluded.nombre, fama = greatest(b.fama, case when excluded.fama <> 30 then excluded.fama else 0 end)
        returning b.nombre, xmax = 0 as nueva)
    select f.id, a.nombre, case when a.nueva then 'nuevo' else 'ya estaba' end from altas a join futrack.futbolistas f on f.nombre = a.nombre and f.id = any(p_ids)
    union all select q.id, q.nombre, 'repetido: quitado' from quitados q
    union all select f.id, nb.nombre, '¿es el mismo? revisar' from futrack.futbolistas f
      join futrack.nombres_buscador nb on string_to_array(nb.clave, ' ') @> string_to_array(futrack.normalizar(f.nombre), ' ')
      where f.id = any(p_ids) and nb.clave <> futrack.normalizar(f.nombre)
        and not exists (select 1 from futrack.futbolistas o where futrack.normalizar(o.nombre) = nb.clave)
        and not exists (select 1 from quitados q where q.nombre = nb.nombre)
    order by 1, 3;
end $$;

-- 4. La búsqueda: 30 nombres. Se eligen por nombre exacto, por palabra que empieza así y por fama; se enseñan en orden
-- alfabético (primero los que empiezan por lo escrito), que no dice nada de quién está en el juego.
create or replace function futrack.buscar_jugadores(p_q text) returns jsonb language sql stable as $$
  with q as (select futrack.normalizar(left(p_q, 60)) as n),
  elegidos as (
    select nb.nombre, nb.clave, nb.clave like q.n || '%' as empieza
    from futrack.nombres_buscador nb, q
    where length(q.n) >= 3 and (nb.clave like q.n || '%' or nb.clave like '% ' || q.n || '%' or (length(q.n) >= 4 and nb.clave like '%' || q.n || '%'))
    order by nb.clave = q.n desc, (nb.clave like q.n || '%' or nb.clave like '% ' || q.n || '%') desc, nb.fama desc, nb.clave
    limit 30)
  select coalesce(jsonb_agg(jsonb_build_object('id', replace(e.clave, ' ', '-'), 'nombre', e.nombre) order by e.empieza desc, e.clave), '[]')
  from elegidos e
$$;
