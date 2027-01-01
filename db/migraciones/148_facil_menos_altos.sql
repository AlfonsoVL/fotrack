-- 1 ene 2027 (Alfonso: «que no pasen de 92 los cromos de Fácil y que no salgan tan altos con tanta frecuencia»).
-- 1) Los dos únicos de Fácil con más de 92 de media pasan a Leyenda. Sus cromos ya ganados se conservan (misma media y
--    sello; su color pasa a leyenda, porque sale del nivel del futbolista).
-- 2) Calendario: en Fácil, 88 o más de media como mucho una vez cada 12 días (hasta el 9 ene salían 4 en una semana).
--    Del 3 al 9 ene entran futbolistas que nadie tiene; el resto son intercambios de días. Sin retos libres ni jugados.
update futrack.futbolistas set nivel = 'leyenda' where id in ('lionel-messi', 'cristiano-ronaldo') and nivel = 'facil';
update futrack.cromos set rareza = 'leyenda' where futbolista_id in ('lionel-messi', 'cristiano-ronaldo');
update futrack.retos r set futbolista_id = v.nuevo
from (values
  ('2027-01-03', 'facil', 'karim-benzema', 'alexander-sorloth'),
  ('2027-01-06', 'facil', 'cristiano-ronaldo', 'youssef-en-nesyri'),
  ('2027-01-08', 'facil', 'raul-gonzalez', 'juan-foyth'),
  ('2027-01-09', 'facil', 'luis-suarez', 'joao-felix'),
  ('2027-01-24', 'facil', 'xavi-hernandez', 'ruben-neves'),
  ('2027-02-01', 'facil', 'ruben-neves', 'xavi-hernandez'),
  ('2027-02-21', 'facil', 'pedri', 'papu-gomez'),
  ('2027-02-26', 'facil', 'achraf-hakimi', 'denzel-dumfries'),
  ('2027-02-28', 'facil', 'papu-gomez', 'pedri'),
  ('2027-03-03', 'facil', 'antoine-griezmann', 'dejan-kulusevski'),
  ('2027-03-12', 'facil', 'denzel-dumfries', 'achraf-hakimi'),
  ('2027-03-30', 'leyenda', 'johnny-rep', 'cristiano-ronaldo'),
  ('2027-04-10', 'facil', 'dejan-kulusevski', 'antoine-griezmann'),
  ('2027-04-14', 'facil', 'lamine-yamal', 'marc-casado'),
  ('2027-04-16', 'leyenda', 'preben-elkjaer', 'lionel-messi'),
  ('2027-04-23', 'facil', 'marc-casado', 'lamine-yamal'),
  ('2027-05-06', 'facil', 'emre-can', 'marco-reus'),
  ('2027-05-12', 'facil', 'marco-reus', 'emre-can'),
  ('2027-05-15', 'facil', 'toni-kroos', 'thiago-almada'),
  ('2027-05-18', 'facil', 'thiago-almada', 'toni-kroos'),
  ('2027-05-22', 'facil', 'casillas', 'teun-koopmeiners'),
  ('2027-05-31', 'facil', 'teun-koopmeiners', 'casillas')
) as v(fecha, nivel, antes, nuevo)
where r.fecha = v.fecha::date and r.nivel = v.nivel and not r.libre and r.futbolista_id = v.antes
  and not exists (select 1 from futrack.partidas p where p.reto_id = r.id);
