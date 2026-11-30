-- Futrack · escudos reales desde TheSportsDB.
-- busqueda: nombre con el que se busca el club en TheSportsDB; pais: país del club en TheSportsDB (para
-- desempatar); escudo_equipo: equipo que se eligió (para revisar que es el correcto).
alter table futrack.clubes add column if not exists busqueda text;
alter table futrack.clubes add column if not exists pais text;
alter table futrack.clubes add column if not exists escudo_equipo text;
update futrack.clubes c set busqueda = v.b, pais = v.p from (values
  ('barcelona','Barcelona','Spain'),('real-madrid','Real Madrid','Spain'),('atletico','Atletico Madrid','Spain'),
  ('valencia','Valencia','Spain'),('sevilla','Sevilla','Spain'),('betis','Real Betis','Spain'),('malaga','Malaga','Spain'),
  ('villarreal','Villarreal','Spain'),('zaragoza','Real Zaragoza','Spain'),('sporting-gijon','Sporting Gijon','Spain'),
  ('valladolid','Real Valladolid','Spain'),('castellon','Castellon','Spain'),
  ('liverpool','Liverpool','England'),('chelsea','Chelsea','England'),('arsenal','Arsenal','England'),
  ('man-utd','Manchester United','England'),('middlesbrough','Middlesbrough','England'),('bolton','Bolton Wanderers','England'),
  ('milan','AC Milan','Italy'),('inter','Inter Milan','Italy'),('juventus','Juventus','Italy'),('lazio','Lazio','Italy'),
  ('parma','Parma','Italy'),('fiorentina','Fiorentina','Italy'),('sampdoria','Sampdoria','Italy'),('brescia','Brescia','Italy'),
  ('reggina','Reggina','Italy'),('psg','Paris SG','France'),('monaco','Monaco','France'),
  ('ajax','Ajax','Netherlands'),('groningen','Groningen','Netherlands'),('malmo','Malmo FF','Sweden'),('brondby','Brondby','Denmark'),
  ('cska-sofia','CSKA Sofia','Bulgaria'),('sporting-cp','Sporting CP','Portugal'),('porto','FC Porto','Portugal'),
  ('gremio','Gremio','Brazil'),('flamengo','Flamengo','Brazil'),('atletico-mineiro','Atletico Mineiro','Brazil'),
  ('fluminense','Fluminense','Brazil'),('botafogo','Botafogo','Brazil'),('internacional','Internacional','Brazil'),
  ('independiente','Independiente','Argentina'),('penarol','Penarol','Uruguay'),('queretaro','Queretaro','Mexico'),
  ('vissel-kobe','Vissel Kobe','Japan'),('sagan-tosu','Sagan Tosu','Japan'),('cerezo-osaka','Cerezo Osaka','Japan'),
  ('kashiwa','Kashiwa Reysol','Japan'),('emirates','Emirates Club','United Arab Emirates'),('al-nassr','Al Nassr','Saudi Arabia'),
  ('al-rayyan','Al Rayyan','Qatar'),('mumbai-city','Mumbai City','India'),('kitchee','Kitchee','Hong Kong'),
  ('melbourne-city','Melbourne City','Australia'),('nycfc','New York City','USA'),('ny-red-bulls','New York Red Bulls','USA'),
  ('la-galaxy','LA Galaxy','USA'),('chicago-fire','Chicago Fire','USA'),('dc-united','DC United','USA')
) as v(id, b, p) where c.id = v.id;
