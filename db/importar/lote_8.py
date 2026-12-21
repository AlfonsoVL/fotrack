"""Lote 8 (21 dic 2026): 50 futbolistas de todas las posiciones y niveles (7 POR, 18 DEF, 13 MC, 12 DEL).

A petición del usuario: «amplía la base con más futbolistas». En Fácil, 9 de 13 extranjeros conocidos en España
(regla del 21 dic: al menos la mitad).
A mano, como los lotes 2-7: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 21 dic 2026 (fuentes y decisiones en verificacion_lote_8.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_8.py > db/migraciones/087_lote_8.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'nec-nijmegen': ('NEC Nijmegen', 'NEC', 'Netherlands', 'NEC Nijmegen'),
    'guizhou-hengfeng': ('Guizhou Hengfeng', 'GUI', 'China', None),
    'fc-twente': ('FC Twente', 'TWE', 'Netherlands', 'Twente'),
    'esteghlal': ('Esteghlal', 'EST', 'Iran', 'Esteghlal'),
    'fk-srem': ('FK Srem', 'SRE', 'Serbia', None),
    'ofk-beograd': ('OFK Beograd', 'OFK', 'Serbia', 'OFK Beograd'),
    'preussen-munster': ('Preußen Münster', 'SCP', 'Germany', 'Preussen Munster'),
    'chieti': ('Chieti', 'CHI', 'Italy', None),
    'sassuolo': ('Sassuolo', 'SAS', 'Italy', 'Sassuolo'),
    'south-china': ('South China', 'SCA', 'Hong Kong', None),
    'bate-borisov': ('BATE Borisov', 'BAT', 'Belarus', 'BATE Borisov'),
    'canon-yaounde': ('Canon Yaoundé', 'CAN', 'Cameroon', None),
    'club-bolivar': ('Bolívar', 'BOL', 'Bolivia', 'Bolivar'),
    'reggiana': ('Reggiana', 'REG', 'Italy', 'Reggiana'),
    'racing-montevideo': ('Racing de Montevideo', 'RAC', 'Uruguay', None),
    'america-de-cali': ('América de Cali', 'AME', 'Colombia', 'America de Cali'),
    'cd-logrones': ('CD Logroñés', 'LOG', 'Spain', None),
    'ancona': ('Ancona', 'ANC', 'Italy', None),
    'alianza-lima': ('Alianza Lima', 'ALI', 'Peru', 'Alianza Lima'),
    'urawa-red-diamonds': ('Urawa Red Diamonds', 'URA', 'Japan', 'Urawa Red Diamonds'),
    'eclair-douala': ('Éclair de Douala', 'ECL', 'Cameroon', None),
    'leopard-douala': ('Léopard de Douala', 'LEO', 'Cameroon', None),
    'saint-pierroise': ('JS Saint-Pierroise', 'JSS', 'France', None),
    'putra-samarinda': ('Putra Samarinda', 'PUT', 'Indonesia', None),
    'chester-city': ('Chester City', 'CHE', 'England', None),
    'sheffield-united': ('Sheffield United', 'SHU', 'England', 'Sheffield United'),
    'wrexham': ('Wrexham', 'WRE', 'Wales', 'Wrexham'),
    'sydney-olympic': ('Sydney Olympic', 'SYO', 'Australia', None),
}

ES, BR, FR, DE, IT = ('España', '🇪🇸'), ('Brasil', '🇧🇷'), ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹')
UY, AR, PT, NL = ('Uruguay', '🇺🇾'), ('Argentina', '🇦🇷'), ('Portugal', '🇵🇹'), ('Países Bajos', '🇳🇱')
CM, HR, RS = ('Camerún', '🇨🇲'), ('Croacia', '🇭🇷'), ('Serbia', '🇷🇸')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Jasper Cillessen', 'facil', P, NL, 1989, ('Países Bajos', 65), ['Cillessen'],
     'En el Barcelona fue el portero de la Copa: jugó 17 de los 18 partidos de las ediciones de 2017 y 2018, y ganó las dos.',
     [c('nec-nijmegen', 2010, 2011), c('ajax', 2011, 2016), c('barcelona', 2016, 2019), c('valencia', 2019, 2022), c('nec-nijmegen', 2022, 2024),
      c('ud-las-palmas', 2024, 2025), c('nec-nijmegen', 2025, 2026), c('go-ahead-eagles', 2026, 2026)]),
    ('José María Giménez', 'facil', D, UY, 1995, ('Uruguay', 102), ['Giménez', 'José Giménez'],
     'Debutó en el Mundial 2014 con 19 años sustituyendo al capitán Lugano, lesionado, y Uruguay ganó 2-1 a Inglaterra.',
     [c('danubio', 2012, 2013), c('atletico', 2013, 2026), cedido('deportivo-de-a-coruna', 2026, 2026)]),
    ('Andreas Christensen', 'facil', D, ('Dinamarca', '🇩🇰'), 1996, ('Dinamarca', 81), ['Christensen'],
     'Cedido por el Chelsea, en su primer año en el Borussia Mönchengladbach fue elegido mejor jugador de la temporada, por delante del capitán Xhaka.',
     [c('chelsea', 2014, 2022), cedido('borussia-monchengladbach', 2015, 2017), c('barcelona', 2022, 2026)]),
    ('Álvaro Arbeloa', 'facil', D, ES, 1983, ('España', 56), ['Arbeloa'],
     'Ganó con España el Mundial 2010 y las Eurocopas de 2008 y 2012.',
     [c('real-madrid', 2004, 2005), c('deportivo-de-a-coruna', 2006, 2007), c('liverpool', 2007, 2009), c('real-madrid', 2009, 2016), c('west-ham-united', 2016, 2017)]),
    ('Sergio Reguilón', 'facil', D, ES, 1996, ('España', 6), ['Reguilón'],
     'Cedido por el Real Madrid al Sevilla, ganó la Europa League de 2020 y entró en el once de la temporada del torneo.',
     [c('real-madrid', 2018, 2020), cedido('sevilla', 2019, 2020), c('tottenham-hotspur', 2020, 2025), cedido('atletico', 2022, 2023), cedido('man-utd', 2023, 2024),
      cedido('brentford', 2024, 2024), c('inter-de-miami', 2025, 2026)]),
    ('Frenkie de Jong', 'facil', M, NL, 1997, ('Países Bajos', 71), ['Frenkie'],
     'En abril de 2026 jugó su partido 293 con el Barcelona y superó a Cocu como el neerlandés con más partidos en el club.',
     [c('willem-ii', 2015, 2015), c('ajax', 2016, 2019), c('barcelona', 2019, 2026)]),
    ('Aurélien Tchouaméni', 'facil', M, FR, 2000, ('Francia', 50), ['Tchouaméni'],
     'El Real Madrid pagó por él 80 millones de euros al Mónaco en 2022, que podían llegar a 100 con variables.',
     [c('fc-girondins-de-burdeos', 2018, 2020), c('monaco', 2020, 2022), c('real-madrid', 2022, 2026)]),
    ('Eduardo Camavinga', 'facil', M, FR, 2002, ('Francia', 35), ['Camavinga'],
     'Debutó con Francia en 2020 con 17 años: el debutante más joven de la selección en más de un siglo.',
     [c('stade-rennais', 2019, 2021), c('real-madrid', 2021, 2026)]),
    ('Raúl García', 'facil', M, ES, 1986, ('España', 2), ['Raúl García Escudero'],
     'Fue el primer jugador de la Liga en marcar en todos los meses de un mismo año natural.',
     [c('atletico-osasuna', 2004, 2007), c('atletico', 2007, 2015), cedido('atletico-osasuna', 2011, 2012), c('athletic-club', 2015, 2024)]),
    ('Rodrygo', 'facil', F, BR, 2001, ('Brasil', 37), ['Rodrygo Goes'],
     'Con 18 años le hizo un hat-trick al Galatasaray: fue el segundo más joven en lograrlo en la Champions.',
     [c('santos-f-c', 2017, 2019), c('real-madrid', 2019, 2026)]),
    ('Raphinha', 'facil', F, BR, 1996, ('Brasil', 44), ['Raphael Dias Belloli'],
     'En la Champions 2024-25 llegó a 20 goles y asistencias y superó el récord de una temporada que tenía Messi.',
     [c('vitoria-s-c', 2016, 2018), c('sporting-cp', 2018, 2019), c('stade-rennais', 2019, 2020), c('leeds-united-f-c', 2020, 2022), c('barcelona', 2022, 2026)]),
    ('Julián Álvarez', 'facil', F, AR, 2000, ('Argentina', 64), ['Julián'],
     'En el Mundial 2022 marcó dos goles a Croacia en la semifinal: el más joven en hacerlo desde Pelé en 1958.',
     [c('atletico-river-plate', 2018, 2022), c('manchester-city', 2022, 2024), cedido('atletico-river-plate', 2022, 2022), c('atletico', 2024, 2026)]),
    ('Gerard Deulofeu', 'facil', F, ES, 1994, ('España', 4), ['Deulofeu'],
     'Fue el primer jugador del Watford en marcar un hat-trick en la Premier League, al Cardiff en 2019.',
     [c('barcelona', 2011, 2015), cedido('everton-f-c', 2013, 2014), cedido('sevilla', 2014, 2015), c('everton-f-c', 2015, 2017), cedido('milan', 2017, 2017),
      c('barcelona', 2017, 2018), cedido('watford', 2018, 2018), c('watford', 2018, 2021), cedido('udinese', 2020, 2021), c('udinese', 2021, 2025)]),
    # ── Normal ──
    ('Sergio Romero', 'normal', P, AR, 1987, ('Argentina', 96), ['Chiquito Romero'],
     'Le llaman «Chiquito» porque, aunque mide más de 1,90, es el bajito de sus hermanos: uno de ellos es jugador de baloncesto.',
     [c('racing-club', 2006, 2007), c('az-alkmaar', 2007, 2011), c('sampdoria', 2011, 2015), cedido('monaco', 2013, 2014), c('man-utd', 2015, 2021),
      c('venezia', 2021, 2022), c('boca-juniors', 2022, 2025), c('argentinos-juniors', 2025, 2025)]),
    ('Héctor Bellerín', 'normal', D, ES, 1995, ('España', 4), ['Bellerín'],
     'En el Arsenal batió por una centésima el récord de velocidad del club que tenía Theo Walcott.',
     [c('arsenal', 2013, 2022), cedido('watford', 2013, 2014), cedido('betis', 2021, 2022), c('barcelona', 2022, 2023), c('sporting-cp', 2023, 2023),
      c('betis', 2023, 2026)]),
    ('José Gayà', 'normal', D, ES, 1995, ('España', 22), ['Gayà'],
     'Su primer título fue la Copa de 2019: dio el pase del primer gol, de Gameiro, en la final contra el Barcelona.',
     [c('valencia', 2012, 2026)]),
    ('Lucas Hernández', 'normal', D, FR, 1996, ('Francia', 42), ['Lucas Hernandez'],
     'Es hijo del exfutbolista Jean-François Hernandez y hermano mayor de Theo Hernández.',
     [c('atletico', 2014, 2019), c('fc-bayern-munich', 2019, 2023), c('psg', 2023, 2026)]),
    ('Aleix Vidal', 'normal', D, ES, 1989, ('España', 1), ['Aleix'],
     'El Barcelona lo fichó en 2015 en plena sanción de la FIFA y no pudo jugar ningún partido oficial hasta enero de 2016.',
     [c('union-deportiva-almeria', 2011, 2014), c('sevilla', 2014, 2015), c('barcelona', 2015, 2018), c('sevilla', 2018, 2021), cedido('deportivo-alaves', 2019, 2020),
      c('rcd-espanyol-de-barcelona', 2021, 2023)]),
    ('Renan Lodi', 'normal', D, BR, 1998, ('Brasil', 19), ['Lodi'],
     'Fue subcampeón de la Copa América de 2021 con Brasil.',
     [c('athletico-paranaense', 2016, 2019), c('atletico', 2019, 2023), cedido('nottingham-forest', 2022, 2023), c('olympique-de-marsella', 2023, 2024),
      c('al-hilal', 2024, 2025), c('atletico-mineiro', 2025, 2026)]),
    ('Javi García', 'normal', M, ES, 1987, ('España', 2), ['Javi García'],
     'El Real Madrid lo vendió a Osasuna con cláusula de recompra de 4 millones y la usó al año siguiente, en 2008.',
     [c('real-madrid', 2004, 2007), c('atletico-osasuna', 2007, 2008), c('real-madrid', 2008, 2009), c('s-l-benfica', 2009, 2012), c('manchester-city', 2012, 2014),
      c('zenit', 2014, 2017), c('betis', 2017, 2020), c('boavista-f-c', 2020, 2022)]),
    ('Mario Suárez', 'normal', M, ES, 1987, ('España', 3), ['Mario'],
     'Con el Atlético ganó la Europa League de 2012 y la Liga de 2014.',
     [c('atletico', 2005, 2008), cedido('valladolid', 2006, 2007), cedido('rc-celta-de-vigo', 2007, 2008), c('rcd-mallorca', 2008, 2010), c('atletico', 2010, 2015),
      c('fiorentina', 2015, 2016), c('watford', 2016, 2017), cedido('valencia', 2016, 2017), c('guizhou-hengfeng', 2017, 2018), c('rayo-vallecano', 2019, 2023)]),
    ('Carlos Soler', 'normal', M, ES, 1997, ('España', 15), ['Soler'],
     'Le marcó un hat-trick de penaltis al Real Madrid en 2020: solo dos jugadores lo habían hecho antes en la Liga.',
     [c('valencia', 2016, 2022), c('psg', 2022, 2025), cedido('west-ham-united', 2024, 2025), c('real-sociedad', 2025, 2026)]),
    ('Cristhian Stuani', 'normal', F, UY, 1986, ('Uruguay', 50), ['Stuani'],
     'En 2024, con 37 años y 342 días, fue el jugador de campo más veterano en ser titular en la Champions, contra el PSG.',
     [c('danubio', 2004, 2007), c('reggina', 2008, 2012), cedido('albacete-balompie', 2009, 2010), cedido('levante-ud', 2010, 2011), cedido('racing-de-santander', 2011, 2012),
      c('rcd-espanyol-de-barcelona', 2012, 2015), c('middlesbrough', 2015, 2017), c('girona', 2017, 2026)]),
    ('Luuk de Jong', 'normal', F, NL, 1990, ('Países Bajos', 39), ['Luuk'],
     'En 2023 fue el primer jugador en disputar siete veces la Supercopa de los Países Bajos.',
     [c('de-graafschap', 2008, 2009), c('fc-twente', 2009, 2012), c('borussia-monchengladbach', 2012, 2014), cedido('newcastle-united', 2014, 2014), c('psv-eindhoven', 2014, 2019),
      c('sevilla', 2019, 2022), cedido('barcelona', 2021, 2022), c('psv-eindhoven', 2022, 2025), c('porto', 2025, 2026)]),
    ('Munir El Haddadi', 'normal', F, ('Marruecos', '🇲🇦'), 1995, ('Marruecos', 11), ['Munir'],
     'Ha marcado con siete clubes distintos de la Liga, el récord que comparte con Carlos Aranda, Soldado y Miquel Soler.',
     [c('barcelona', 2014, 2018), cedido('valencia', 2016, 2017), cedido('deportivo-alaves', 2017, 2018), c('sevilla', 2019, 2022), c('getafe', 2022, 2023),
      c('ud-las-palmas', 2023, 2024), c('cd-leganes', 2024, 2025), c('esteghlal', 2025, 2026), c('albacete-balompie', 2026, 2026)]),
    # ── Difícil ──
    ('Asmir Begović', 'dificil', P, ('Bosnia y Herzegovina', '🇧🇦'), 1987, ('Bosnia y Herzegovina', 63), ['Begović'],
     'Le marcó un gol al Southampton desde su área a los 13 segundos, en 2013: récord del gol más lejano.',
     [c('portsmouth', 2005, 2010), c('stoke-city', 2010, 2015), c('chelsea', 2015, 2017), c('afc-bournemouth', 2017, 2021), cedido('milan', 2020, 2020),
      c('everton-f-c', 2021, 2023), c('qpr', 2023, 2024), c('leicester-city', 2025, 2026)]),
    ('Heurelho Gomes', 'dificil', P, BR, 1981, ('Brasil', 11), ['Gomes'],
     'Con dos paradas decisivas en Manchester en 2010 ayudó al Tottenham a clasificarse por primera vez para la Champions.',
     [c('cruzeiro-e-c', 2002, 2004), c('psv-eindhoven', 2004, 2008), c('tottenham-hotspur', 2008, 2014), cedido('tsg-hoffenheim', 2013, 2013), c('watford', 2014, 2020)]),
    ('Philippe Mexès', 'dificil', D, FR, 1982, ('Francia', 29), ['Mexès'],
     'Su primer gol con el Milan fue una chilena desde 20 metros al Anderlecht en la Champions de 2012.',
     [c('aj-auxerre', 1999, 2004), c('as-roma', 2004, 2011), c('milan', 2011, 2016)]),
    ('Branislav Ivanović', 'dificil', D, RS, 1984, ('Serbia', 105), ['Ivanović', 'Ivanovic'],
     'Fue capitán de Serbia desde 2012 y en el Chelsea llevaba el brazalete cuando faltaba John Terry.',
     [c('fk-srem', 2002, 2004), c('ofk-beograd', 2004, 2006), c('lokomotiv-moscu', 2006, 2008), c('chelsea', 2008, 2017), c('zenit', 2017, 2020),
      c('west-bromwich-albion', 2020, 2021)]),
    ('Christoph Metzelder', 'dificil', D, DE, 1980, ('Alemania', 47), ['Metzelder'],
     'Con 21 años jugó la final del Mundial 2002 y después se perdió una temporada entera por una lesión en el tendón de Aquiles.',
     [c('preussen-munster', 1999, 2000), c('borussia-dortmund', 2000, 2007), c('real-madrid', 2007, 2010), c('schalke-04', 2010, 2013)]),
    ('Dario Šimić', 'dificil', D, HR, 1975, ('Croacia', 100), ['Šimić', 'Simic'],
     'Fue el primer croata en llegar a 100 partidos con la selección.',
     [c('gnk-dinamo-zagreb', 1992, 1999), c('inter', 1999, 2002), c('milan', 2002, 2008), c('monaco', 2008, 2010)]),
    ('Fabio Grosso', 'dificil', D, IT, 1977, ('Italia', 48), ['Grosso'],
     'En el Mundial 2006 marcó el 1-0 a Alemania en la prórroga de la semifinal y el último penalti de la final.',
     [c('chieti', 1999, 2001), c('perugia', 2001, 2004), c('palermo-fc', 2004, 2006), c('inter', 2006, 2007), c('olympique-de-lyon', 2007, 2009), c('juventus', 2009, 2012)]),
    ('Maniche', 'dificil', M, PT, 1977, ('Portugal', 52), ['Nuno Ricardo Ribeiro'],
     'En el Mundial 2006 marcó el único gol del Portugal-Países Bajos de octavos y estuvo entre los candidatos al Balón de Oro del torneo.',
     [c('f-c-alverca', 1996, 1999), c('s-l-benfica', 1999, 2002), c('porto', 2002, 2005), c('dinamo-moscu', 2005, 2006), cedido('chelsea', 2006, 2006),
      c('atletico', 2006, 2009), cedido('inter', 2008, 2008), c('1-fc-koln', 2009, 2010), c('sporting-cp', 2010, 2011)]),
    ('Kevin-Prince Boateng', 'dificil', M, ('Ghana', '🇬🇭'), 1987, ('Ghana', 15), ['Boateng', 'Prince Boateng'],
     'Fue el segundo jugador de la historia de la Serie A en marcar un hat-trick saliendo desde el banquillo.',
     [c('hertha-bsc', 2005, 2007), c('tottenham-hotspur', 2007, 2009), cedido('borussia-dortmund', 2009, 2009), c('portsmouth', 2009, 2010), cedido('milan', 2010, 2011),
      c('milan', 2011, 2013), c('schalke-04', 2013, 2015), c('milan', 2016, 2016), c('ud-las-palmas', 2016, 2017), c('eintracht-frankfurt', 2017, 2018),
      c('sassuolo', 2018, 2019), cedido('barcelona', 2019, 2019), c('fiorentina', 2019, 2020), cedido('besiktas-j-k', 2020, 2020), c('ac-monza', 2020, 2021),
      c('hertha-bsc', 2021, 2023)]),
    ('Tiago', 'dificil', M, PT, 1981, ('Portugal', 66), ['Tiago Mendes'],
     'Sus dos goles al PSV metieron al Olympique de Lyon en los cuartos de final de la Champions 2005-06.',
     [c('s-c-braga', 1999, 2002), c('s-l-benfica', 2002, 2004), c('chelsea', 2004, 2005), c('olympique-de-lyon', 2005, 2007), c('juventus', 2007, 2011),
      cedido('atletico', 2010, 2011), c('atletico', 2011, 2017)]),
    ('Mateja Kežman', 'dificil', F, RS, 1979, ('Serbia y Montenegro', 49), ['Kežman', 'Kezman'],
     'Con el PSV marcó 105 goles en 122 partidos de liga.',
     [c('fk-partizan', 1998, 2000), c('psv-eindhoven', 2000, 2004), c('chelsea', 2004, 2005), c('atletico', 2005, 2006), c('fenerbahce-istanbul', 2006, 2009),
      cedido('psg', 2008, 2009), c('psg', 2009, 2010), cedido('zenit', 2009, 2009), c('south-china', 2011, 2011), c('bate-borisov', 2011, 2011)]),
    ('Ivica Olić', 'dificil', F, HR, 1979, ('Croacia', 104), ['Olić', 'Olic'],
     'En la semifinal de la Champions 2010 le hizo un hat-trick al Lyon con el Bayern: con la izquierda, con la derecha y de cabeza.',
     [c('marsonia', 1996, 1998), c('hertha-bsc', 1998, 2000), c('marsonia', 2000, 2001), cedido('nk-zagreb', 2001, 2002), c('gnk-dinamo-zagreb', 2002, 2003),
      c('cska-moscu', 2003, 2007), c('hamburger-sv', 2007, 2009), c('fc-bayern-munich', 2009, 2012), c('vfl-wolfsburg', 2012, 2015), c('hamburger-sv', 2015, 2016),
      c('tsv-1860-munich', 2016, 2017)]),
    # ── Leyenda ──
    ("Thomas N'Kono", 'leyenda', P, CM, 1955, ('Camerún', 63), ["N'Kono", 'Araña Negra'],
     'Buffon decidió ser portero al verlo en el Mundial 1990 y llamó a su primer hijo Louis Thomas en su honor.',
     [c('canon-yaounde', 1974, 1975), c('tonnerre-yaounde', 1975, 1976), c('canon-yaounde', 1976, 1982), c('rcd-espanyol-de-barcelona', 1982, 1990),
      c('centre-d-esports-sabadell', 1991, 1993), c('club-bolivar', 1994, 1997)]),
    ('Cláudio Taffarel', 'leyenda', P, BR, 1966, ('Brasil', 101), ['Taffarel'],
     'En la final del Mundial 1994 le paró un penalti a Massaro en la tanda que ganó Brasil a Italia.',
     [c('internacional', 1985, 1990), c('parma', 1990, 1993), c('reggiana', 1993, 1994), c('atletico-mineiro', 1995, 1998), c('galatasaray-s-k', 1998, 2001),
      c('parma', 2001, 2003)]),
    ('Ladislao Mazurkiewicz', 'leyenda', P, UY, 1945, ('Uruguay', 37), ['Mazurkiewicz'],
     'Fue elegido mejor portero del Mundial 1970, en el que Uruguay llegó a semifinales.',
     [c('racing-montevideo', 1963, 1964), c('penarol', 1965, 1971), c('atletico-mineiro', 1971, 1974), c('granada', 1974, 1976), c('cobreloa', 1977, 1978),
      c('america-de-cali', 1979, 1979), c('penarol', 1981, 1981)]),
    ('Frank de Boer', 'leyenda', D, NL, 1970, ('Países Bajos', 112), ['De Boer'],
     'Es gemelo de Ronald de Boer, con quien jugó en el Ajax, el Barcelona, el Rangers, el Al-Rayyan y la selección.',
     [c('ajax', 1988, 1999), c('barcelona', 1999, 2003), c('galatasaray-s-k', 2003, 2004), c('rangers', 2004, 2004), c('al-rayyan', 2004, 2005)]),
    ('Manuel Amoros', 'leyenda', D, FR, 1962, ('Francia', 82), ['Amoros'],
     'Ganó la Eurocopa 1984 con Francia y estuvo en el once mundial de la revista World Soccer en 1986 y 1987.',
     [c('monaco', 1980, 1989), c('olympique-de-marsella', 1989, 1993), c('olympique-de-lyon', 1993, 1995), c('olympique-de-marsella', 1995, 1996)]),
    ('Pietro Vierchowod', 'leyenda', D, IT, 1959, ('Italia', 45), ['Vierchowod'],
     'Con 40 años marcó con el Piacenza: el segundo en marcar en la Serie A a esa edad, después de Silvio Piola.',
     [c('como-1907', 1976, 1981), c('fiorentina', 1981, 1982), c('as-roma', 1982, 1983), c('sampdoria', 1983, 1995), c('juventus', 1995, 1996), c('milan', 1996, 1997),
      c('piacenza', 1997, 2000)]),
    ('Oscar Ruggeri', 'leyenda', D, AR, 1962, ('Argentina', 97), ['Ruggeri', 'El Cabezón'],
     'Le llamaban «el Cabezón»; sus 97 partidos con Argentina fueron el récord del país hasta que lo superó Simeone.',
     [c('boca-juniors', 1980, 1985), c('atletico-river-plate', 1985, 1988), c('cd-logrones', 1988, 1989), c('real-madrid', 1989, 1990), c('atletico-velez-sarsfield', 1990, 1992),
      c('ancona', 1992, 1992), c('america', 1992, 1993), c('san-lorenzo-de-almagro', 1993, 1997), c('lanus', 1997, 1997)]),
    ('Alain Giresse', 'leyenda', M, FR, 1952, ('Francia', 47), ['Giresse'],
     'Con Platini, Luis Fernández y Tigana formó el «cuadrado mágico» de la Francia campeona de la Eurocopa 1984.',
     [c('fc-girondins-de-burdeos', 1970, 1986), c('olympique-de-marsella', 1986, 1988)]),
    ('Eusebio Sacristán', 'leyenda', M, ES, 1964, ('España', 15), ['Eusebio'],
     'Jugó los 90 minutos de las finales de la Recopa de 1989 y de la Copa de Europa de 1992 con el Barcelona de Cruyff.',
     [c('valladolid', 1983, 1987), c('atletico', 1987, 1988), c('barcelona', 1988, 1995), c('rc-celta-de-vigo', 1995, 1997), c('valladolid', 1997, 2002)]),
    ('Teófilo Cubillas', 'leyenda', M, ('Perú', '🇵🇪'), 1949, ('Perú', 81), ['Cubillas', 'El Nene'],
     'Le llamaban «el Nene» por su cara de niño; ganó la Copa América de 1975 con Perú.',
     [c('alianza-lima', 1966, 1972), c('fc-basel', 1973, 1973), c('porto', 1974, 1977), c('alianza-lima', 1977, 1978), c('fort-lauderdale-strikers', 1979, 1983)]),
    ('Txiki Begiristain', 'leyenda', F, ES, 1964, ('España', 22), ['Txiki', 'Begiristain'],
     'Fue del «Dream Team» de Cruyff y luego director deportivo del Barcelona desde 2003 y del Manchester City.',
     [c('real-sociedad', 1982, 1988), c('barcelona', 1988, 1995), c('deportivo-de-a-coruna', 1995, 1997), c('urawa-red-diamonds', 1997, 1999)]),
    ('Roger Milla', 'leyenda', F, CM, 1952, ('Camerún', 77), ['Milla'],
     'Con 42 años marcó a Rusia en el Mundial 1994 y batió su propio récord de goleador más veterano de los Mundiales.',
     [c('eclair-douala', 1967, 1970), c('leopard-douala', 1970, 1974), c('tonnerre-yaounde', 1974, 1977), c('valenciennes', 1977, 1979), c('monaco', 1979, 1980),
      c('sc-bastia', 1980, 1984), c('as-saint-etienne', 1984, 1986), c('montpellier-herault', 1986, 1989), c('saint-pierroise', 1989, 1990), c('tonnerre-yaounde', 1990, 1994),
      c('madura-united-fc', 1994, 1995), c('putra-samarinda', 1995, 1996)]),
    ('Ian Rush', 'leyenda', F, ('Gales', '🏴󠁧󠁢󠁷󠁬󠁳󠁿'), 1961, ('Gales', 73), ['Rush'],
     'En 1992 superó a Roger Hunt como máximo goleador de la historia del Liverpool; también le marcó cuatro goles al Everton en un derbi.',
     [c('chester-city', 1979, 1980), c('liverpool', 1980, 1986), c('juventus', 1986, 1988), cedido('liverpool', 1986, 1987), c('liverpool', 1988, 1996),
      c('leeds-united-f-c', 1996, 1997), c('newcastle-united', 1997, 1998), cedido('sheffield-united', 1998, 1998), c('wrexham', 1998, 1999), c('sydney-olympic', 1999, 2000)]),
]

def slug(s):
    s = s.replace('ø', 'o').replace('Ø', 'O')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


q = lambda s: 'null' if s is None else "'" + str(s).replace("'", "''") + "'"
arr = lambda xs: "'{" + ','.join('"' + x.replace('"', '\\"').replace("'", "''") + '"' for x in xs) + "}'::text[]"


def ids():
    return [slug(f[0]) for f in FUTBOLISTAS]


# Media a mano (lo mejor de su carrera; misma escala que src/data/medias.js, donde también está)
MEDIA = {
    'jasper-cillessen': 82, 'jose-maria-gimenez': 85, 'andreas-christensen': 83, 'alvaro-arbeloa': 82, 'sergio-reguilon': 79, 'frenkie-de-jong': 87,
    'aurelien-tchouameni': 86, 'eduardo-camavinga': 86, 'raul-garcia': 80, 'rodrygo': 86, 'raphinha': 87, 'julian-alvarez': 87, 'gerard-deulofeu': 79,
    'sergio-romero': 80, 'hector-bellerin': 81, 'jose-gaya': 81, 'lucas-hernandez': 83, 'aleix-vidal': 77, 'renan-lodi': 79, 'javi-garcia': 78,
    'mario-suarez': 78, 'carlos-soler': 81, 'cristhian-stuani': 78, 'luuk-de-jong': 78, 'munir-el-haddadi': 77,
    'asmir-begovic': 80, 'heurelho-gomes': 79, 'philippe-mexes': 82, 'branislav-ivanovic': 85, 'christoph-metzelder': 80, 'dario-simic': 82,
    'fabio-grosso': 82, 'maniche': 83, 'kevin-prince-boateng': 80, 'tiago': 80, 'mateja-kezman': 80, 'ivica-olic': 82,
    'thomas-n-kono': 88, 'claudio-taffarel': 89, 'ladislao-mazurkiewicz': 89, 'frank-de-boer': 88, 'manuel-amoros': 87, 'pietro-vierchowod': 87,
    'oscar-ruggeri': 89, 'alain-giresse': 90, 'eusebio-sacristan': 85, 'teofilo-cubillas': 91, 'txiki-begiristain': 85, 'roger-milla': 90, 'ian-rush': 90,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 8 (21 dic 2026): 50 futbolistas (7 porteros, 18 defensas, 13 centrocampistas, 12 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_8.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_8.md).')
    for cid, (nombre, siglas, pais, busqueda) in CLUBES.items():
        print(f'insert into futrack.clubes (id, nombre, siglas, pais, busqueda) values ({q(cid)}, {q(nombre)}, {q(siglas)}, {q(pais)}, {q(busqueda)}) on conflict (id) do nothing;')
    for nombre, nivel, pos, (pais, bandera), nac, (sel, pj), alias, dato, tray in FUTBOLISTAS:
        fid = slug(nombre)
        print(f'insert into futrack.futbolistas (id, nombre, alias, posicion, pais, bandera, nacimiento, seleccion_pais, seleccion_partidos, dato, nivel, verificado) '
              f'values ({q(fid)}, {q(nombre)}, {arr(alias)}, {q(pos)}, {q(pais)}, {q(bandera)}, {nac}, {q(sel)}, {pj}, {q(dato)}, {q(nivel)}, true);')
        filas = ', '.join(f'({q(fid)}, {i}, {q(cl)}, {d}, {h}, {"true" if ced else "false"})' for i, (cl, d, h, ced) in enumerate(tray, 1))
        print(f'insert into futrack.trayectorias (futbolista_id, orden, club_id, desde, hasta, cedido) values {filas};')
    print('update futrack.futbolistas f set media = v.m from (values ' + ', '.join(f"('{k}', {v})" for k, v in MEDIA.items()) + ') v(id, m) where f.id = v.id;')
    nombres = [f[0] for f in FUTBOLISTAS]
    print('insert into futrack.nombres_buscador (nombre, clave, fama) select n, futrack.normalizar(n), 60 from unnest(' + arr(nombres) + ') n '
          'where not exists (select 1 from futrack.nombres_buscador b where b.nombre = n);')
    print('update futrack.nombres_buscador set fama = greatest(fama, 60) where nombre = any(' + arr(nombres) + ');')
