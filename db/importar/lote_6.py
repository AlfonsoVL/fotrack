"""Lote 6 (21 dic 2026): 50 futbolistas de todas las posiciones y niveles (9 POR, 19 DEF, 12 MC, 10 DEL).

A petición del usuario: «sigue adelante con otra tanda de futbolistas».
A mano, como los lotes 2-5: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 21 dic 2026 (fuentes y decisiones en verificacion_lote_6.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur tras la retirada,
cesiones marcadas (detrás del club dueño), clubes sin ningún partido fuera, en activo = hasta 2026.

Uso: python3 db/importar/lote_6.py > db/migraciones/076_lote_6.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'rustavi': ('Rustavi', 'RUS', 'Georgia', None),
    'locomotive-tbilisi': ('Locomotive Tbilisi', 'LOC', 'Georgia', None),
    'forest-green-rovers': ('Forest Green Rovers', 'FGR', 'England', 'Forest Green'),
    'rochdale': ('Rochdale', 'ROC', 'England', 'Rochdale'),
    'le-havre': ('Le Havre', 'HAC', 'France', 'Le Havre'),
    'central-coast-mariners': ('Central Coast Mariners', 'CCM', 'Australia', 'Central Coast Mariners'),
    'fc-copenhague': ('FC Copenhague', 'FCK', 'Denmark', 'FC Copenhagen'),
    'deportivo-pasto': ('Deportivo Pasto', 'PAS', 'Colombia', 'Deportivo Pasto'),
    'independiente-santa-fe': ('Independiente Santa Fe', 'ISF', 'Colombia', 'Independiente Santa Fe'),
    'tijuana': ('Tijuana', 'TIJ', 'Mexico', 'Tijuana'),
    'rosenborg': ('Rosenborg', 'RBK', 'Norway', 'Rosenborg'),
    'bodo-glimt': ('Bodø/Glimt', 'BOD', 'Norway', 'Bodo Glimt'),
    'kaa-gent': ('KAA Gent', 'GNT', 'Belgium', 'Gent'),
    'columbus-crew': ('Columbus Crew', 'CLB', 'United States', 'Columbus Crew'),
    'perth-glory': ('Perth Glory', 'PER', 'Australia', 'Perth Glory'),
    'plaza-colonia': ('Plaza Colonia', 'PLA', 'Uruguay', 'Plaza Colonia'),
    'bk-hacken': ('BK Häcken', 'HAC', 'Sweden', 'Hacken'),
    'america-mineiro': ('América Mineiro', 'AMG', 'Brazil', 'America Mineiro'),
    'talleres-cordoba': ('Talleres de Córdoba', 'TAL', 'Argentina', 'Talleres'),
    'sparta-rotterdam': ('Sparta Rotterdam', 'SPA', 'Netherlands', 'Sparta Rotterdam'),
    'fc-utrecht': ('FC Utrecht', 'UTR', 'Netherlands', 'Utrecht'),
    'paok': ('PAOK', 'PAO', 'Greece', 'PAOK'),
    'quilmes': ('Quilmes', 'QUI', 'Argentina', 'Quilmes'),
    'volgar-astrakhan': ('Volgar Astrakhan', 'VOL', 'Russia', None),
    'oster': ('Östers IF', 'OST', 'Sweden', 'Oster'),
    'tampa-bay-mutiny': ('Tampa Bay Mutiny', 'TBM', 'United States', None),
    'dws': ('DWS', 'DWS', 'Netherlands', None),
    'portland-timbers': ('Portland Timbers', 'POR', 'United States', None),
    'zawisza-bydgoszcz': ('Zawisza Bydgoszcz', 'ZAW', 'Poland', None),
    'widzew-lodz': ('Widzew Łódź', 'WID', 'Poland', 'Widzew Lodz'),
}

ES, BR, FR, DE, IT = ('España', '🇪🇸'), ('Brasil', '🇧🇷'), ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹')
EN = ('Inglaterra', '🏴\U000e0067\U000e0062\U000e0065\U000e006e\U000e0067\U000e007f')
NL, UY, AR = ('Países Bajos', '🇳🇱'), ('Uruguay', '🇺🇾'), ('Argentina', '🇦🇷')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Giorgi Mamardashvili', 'facil', P, ('Georgia', '🇬🇪'), 2000, ('Georgia', 44), ['Mamardashvili'],
     'En la Eurocopa 2024 fue el portero con más paradas de la fase de grupos: 20, siete más que ningún otro.',
     [cedido('rustavi', 2019, 2020), cedido('locomotive-tbilisi', 2020, 2021), c('valencia', 2021, 2025), c('liverpool', 2025, 2026)]),
    ('Robert Sánchez', 'facil', P, ES, 1997, ('España', 2), ['Robert Lynch Sánchez'],
     'Nació en Cartagena, pero debutó como profesional en Inglaterra, cedido por el Brighton al Forest Green Rovers.',
     [c('brighton-hove-albion', 2018, 2023), cedido('forest-green-rovers', 2018, 2019), cedido('rochdale', 2019, 2020), c('chelsea', 2023, 2026),
      cedido('como-1907', 2026, 2026)]),
    ('Marc Bartra', 'facil', D, ES, 1991, ('España', 14), ['Bartra'],
     'Iba en el autobús del Dortmund cuando lo atacaron con explosivos en abril de 2017: se rompió el radio del brazo.',
     [c('barcelona', 2010, 2016), c('borussia-dortmund', 2016, 2018), c('betis', 2018, 2022), c('trabzonspor', 2022, 2023), c('betis', 2023, 2026)]),
    ('Alejandro Balde', 'facil', D, ES, 2003, ('España', 7), ['Balde'],
     'Nació en Barcelona, de madre dominicana y padre de Guinea-Bisáu, y llegó a La Masia con ocho años desde el Espanyol.',
     [c('barcelona', 2021, 2026)]),
    ('Pau Cubarsí', 'facil', D, ES, 2007, ('España', 25), ['Cubarsí'],
     'Debutó en las eliminatorias de la Champions contra el Napoli con 17 años y 50 días: nadie lo había hecho tan joven.',
     [c('barcelona', 2023, 2026)]),
    ('Alberto Moreno', 'facil', D, ES, 1992, ('España', 5), ['Moreno'],
     'Formó parte del Sevilla que ganó la Europa League de 2014 y después fichó por el Liverpool por unos 12 millones de libras.',
     [c('sevilla', 2012, 2014), c('liverpool', 2014, 2019), c('villarreal', 2019, 2024), c('como-1907', 2024, 2026), c('rcd-mallorca', 2026, 2026)]),
    ('Ferland Mendy', 'facil', D, FR, 1995, ('Francia', 10), ['Mendy'],
     'Con 15 años pasó un tiempo en silla de ruedas tras una operación de cadera y le dijeron que quizá no volvería a jugar.',
     [c('le-havre', 2015, 2017), c('olympique-de-lyon', 2017, 2019), c('real-madrid', 2019, 2026)]),
    ('Dani Ceballos', 'facil', M, ES, 1996, ('España', 13), ['Ceballos'],
     'Fue elegido mejor jugador del Europeo sub-21 de 2017, aunque empezó el torneo en el banquillo.',
     [c('betis', 2014, 2017), c('real-madrid', 2017, 2026), cedido('arsenal', 2019, 2021), c('betis', 2026, 2026)]),
    ('Fabián Ruiz', 'facil', M, ES, 1996, ('España', 54), ['Fabián'],
     'Ganó con España la Liga de Naciones de 2023 y fue una de las piezas clave de la Eurocopa 2024.',
     [c('betis', 2014, 2018), cedido('elche', 2017, 2017), c('ssc-napoli', 2018, 2022), c('psg', 2022, 2026)]),
    ('Gavi', 'facil', M, ES, 2004, ('España', 32), ['Pablo Martín Páez Gavira', 'Pablo Gavi'],
     'En 2022 ganó el Golden Boy y el Trofeo Kopa al mejor jugador joven del mundo.',
     [c('barcelona', 2021, 2026)]),
    ('Brahim Díaz', 'facil', F, ('Marruecos', '🇲🇦'), 1999, ('Marruecos', 36), ['Brahim'],
     'Jugó un partido con España y luego eligió Marruecos: en la Copa África 2025 fue el máximo goleador y el primero en marcar en cinco partidos seguidos.',
     [c('manchester-city', 2016, 2019), c('real-madrid', 2019, 2026), cedido('milan', 2020, 2023)]),
    ('Ayoze Pérez', 'facil', F, ES, 1993, ('España', 5), ['Ayoze'],
     'Su primer gol con el Leicester llegó en un 0-9 en Southampton, en el que hizo un hat-trick.',
     [c('c-d-tenerife', 2012, 2014), c('newcastle-united', 2014, 2019), c('leicester-city', 2019, 2023), c('betis', 2023, 2024), c('villarreal', 2024, 2026)]),
    ('Yeremy Pino', 'facil', F, ES, 2002, ('España', 28), ['Yeremy'],
     'Fue titular en la final de la Europa League de 2021 con 18 años y 218 días: el español más joven en empezar una gran final europea, por delante de Casillas.',
     [c('villarreal', 2020, 2025), c('crystal-palace', 2025, 2026)]),
    # ── Normal ──
    ('Gerónimo Rulli', 'normal', P, AR, 1992, ('Argentina', 10), ['Rulli'],
     'En la final de la Europa League de 2021 marcó el penalti decisivo y paró el de De Gea en una tanda que acabó 11-10.',
     [c('estudiantes-de-la-plata', 2011, 2014), c('real-sociedad', 2014, 2020), cedido('montpellier-herault', 2019, 2020), c('villarreal', 2020, 2023),
      c('ajax', 2023, 2024), c('olympique-de-marsella', 2024, 2026)]),
    ('Mathew Ryan', 'normal', P, ('Australia', '🇦🇺'), 1992, ('Australia', 105), ['Mat Ryan', 'Ryan'],
     'Ganó con Australia la Copa de Asia de 2015 y fue elegido mejor portero del torneo.',
     [c('blacktown-city-fc', 2009, 2010), c('central-coast-mariners', 2010, 2013), c('club-brujas', 2013, 2015), c('valencia', 2015, 2017),
      cedido('krc-genk', 2017, 2017), c('brighton-hove-albion', 2017, 2021), cedido('arsenal', 2021, 2021), c('real-sociedad', 2021, 2022),
      c('fc-copenhague', 2022, 2023), c('az-alkmaar', 2023, 2024), c('r-c-lens', 2025, 2025), c('levante-ud', 2025, 2026)]),
    ('Aïssa Mandi', 'normal', D, ('Argelia', '🇩🇿'), 1991, ('Argelia', 123), ['Mandi'],
     'Ganó con Argelia la Copa África de 2019 y ha pasado de los 120 partidos con su selección.',
     [c('stade-de-reims', 2009, 2016), c('betis', 2016, 2021), c('villarreal', 2021, 2024), c('lille-osc', 2024, 2026), c('levante-ud', 2026, 2026)]),
    ('Juan Foyth', 'normal', D, AR, 1998, ('Argentina', 22), ['Foyth'],
     'Ganó la Europa League con el Villarreal en 2021 y el Mundial con Argentina en 2022.',
     [c('estudiantes-de-la-plata', 2016, 2017), c('tottenham-hotspur', 2017, 2021), c('villarreal', 2020, 2026)]),
    ('Nahuel Molina', 'normal', D, AR, 1998, ('Argentina', 65), ['Molina'],
     'Su primer gol con Argentina fue en los cuartos del Mundial 2022 contra Países Bajos, camino del título.',
     [c('boca-juniors', 2016, 2020), cedido('defensa-y-justicia', 2018, 2018), cedido('atletico-rosario-central', 2019, 2019), c('udinese', 2020, 2022),
      c('atletico', 2022, 2026), c('as-roma', 2026, 2026)]),
    ('Germán Pezzella', 'normal', D, AR, 1991, ('Argentina', 42), ['Pezzella'],
     'Fue el capitán de la Fiorentina desde la temporada 2018-19 hasta su vuelta al Betis.',
     [c('atletico-river-plate', 2011, 2015), c('betis', 2015, 2017), c('fiorentina', 2017, 2021), c('betis', 2021, 2024), c('atletico-river-plate', 2024, 2026),
      c('penarol', 2026, 2026)]),
    ('Yerry Mina', 'normal', D, ('Colombia', '🇨🇴'), 1994, ('Colombia', 55), ['Mina'],
     'En el Mundial 2018 marcó tres goles, todos de cabeza: comparte el récord de goles de un defensa en un mismo Mundial.',
     [c('deportivo-pasto', 2013, 2014), c('independiente-santa-fe', 2014, 2016), c('sociedade-esportiva-palmeiras', 2016, 2017), c('barcelona', 2018, 2018),
      c('everton-f-c', 2018, 2023), c('fiorentina', 2023, 2024), c('cagliari', 2024, 2026)]),
    ('Thomas Lemar', 'normal', M, FR, 1995, ('Francia', 27), ['Lemar'],
     'Campeón del mundo con Francia en 2018, el año en que el Atlético lo fichó del Mónaco.',
     [c('stade-malherbe-caen', 2013, 2015), c('monaco', 2015, 2018), c('atletico', 2018, 2026), cedido('girona', 2025, 2026), cedido('elche', 2026, 2026)]),
    ('Rodrigo De Paul', 'normal', M, AR, 1994, ('Argentina', 95), ['De Paul'],
     'Ganó con Argentina la Copa América de 2021 y el Mundial de 2022.',
     [c('racing-club', 2012, 2014), c('valencia', 2014, 2016), cedido('racing-club', 2016, 2016), c('udinese', 2016, 2021), c('atletico', 2021, 2025),
      c('inter-de-miami', 2025, 2026)]),
    ('Guido Rodríguez', 'normal', M, AR, 1994, ('Argentina', 30), ['Guido'],
     'Jugó los 120 minutos de la final de la Copa del Rey de 2022 que el Betis le ganó al Valencia.',
     [c('atletico-river-plate', 2014, 2016), cedido('defensa-y-justicia', 2016, 2016), c('tijuana', 2016, 2017), c('america', 2017, 2020), c('betis', 2020, 2024),
      c('west-ham-united', 2024, 2026), c('valencia', 2026, 2026)]),
    ('Alexander Sørloth', 'normal', F, ('Noruega', '🇳🇴'), 1995, ('Noruega', 78), ['Sørloth', 'Sorloth'],
     'En mayo de 2024 le marcó cuatro goles al Real Madrid en un 4-4 con el Villarreal.',
     [c('rosenborg', 2013, 2015), cedido('bodo-glimt', 2015, 2015), c('groningen', 2016, 2017), c('fc-midtjylland', 2017, 2018), c('crystal-palace', 2018, 2020),
      cedido('kaa-gent', 2019, 2019), cedido('trabzonspor', 2019, 2020), c('rb-leipzig', 2020, 2023), cedido('real-sociedad', 2021, 2023), c('villarreal', 2023, 2024),
      c('atletico', 2024, 2026)]),
    ('Lucas Ocampos', 'normal', F, AR, 1994, ('Argentina', 12), ['Ocampos'],
     'Ganó dos Europa League con el Sevilla.',
     [c('atletico-river-plate', 2011, 2012), c('monaco', 2012, 2015), c('olympique-de-marsella', 2015, 2019), cedido('genoa-cfc', 2016, 2017),
      cedido('milan', 2017, 2017), c('sevilla', 2019, 2024), cedido('ajax', 2022, 2023), c('monterrey', 2024, 2026)]),
    # ── Difícil ──
    ('Shay Given', 'dificil', P, ('Irlanda', '🇮🇪'), 1976, ('Irlanda', 134), ['Given'],
     'Es el segundo jugador con más partidos con Irlanda, 134, solo por detrás de Robbie Keane.',
     [c('blackburn-rovers', 1994, 1997), cedido('swindon-town', 1996, 1996), cedido('sunderland', 1996, 1996), c('newcastle-united', 1997, 2009),
      c('manchester-city', 2009, 2011), c('aston-villa', 2011, 2015), cedido('middlesbrough', 2013, 2014), c('stoke-city', 2015, 2017)]),
    ('Brad Friedel', 'dificil', P, ('Estados Unidos', '🇺🇸'), 1971, ('Estados Unidos', 82), ['Friedel'],
     'Llegó a 250 partidos de liga seguidos en la Premier sin perderse ninguno.',
     [c('galatasaray-s-k', 1995, 1996), c('columbus-crew', 1996, 1997), c('liverpool', 1997, 2000), c('blackburn-rovers', 2000, 2008), c('aston-villa', 2008, 2011),
      c('tottenham-hotspur', 2011, 2015)]),
    ('Jamie Carragher', 'dificil', D, EN, 1978, ('Inglaterra', 38), ['Carragher', 'Carra'],
     'Jugó 737 partidos con el Liverpool, el que más en la era de la Premier League.',
     [c('liverpool', 1996, 2013)]),
    ('Gary Neville', 'dificil', D, EN, 1975, ('Inglaterra', 85), ['Neville'],
     'Jugó toda su carrera en el Manchester United, cinco años como capitán, y no marcó ningún gol en sus 85 partidos con Inglaterra.',
     [c('man-utd', 1992, 2011)]),
    ('William Gallas', 'dificil', D, FR, 1977, ('Francia', 84), ['Gallas'],
     'Nació el mismo día y el mismo año que Thierry Henry: el 17 de agosto de 1977.',
     [c('stade-malherbe-caen', 1995, 1997), c('olympique-de-marsella', 1997, 2001), c('chelsea', 2001, 2006), c('arsenal', 2006, 2010),
      c('tottenham-hotspur', 2010, 2013), c('perth-glory', 2013, 2014)]),
    ('Diego Lugano', 'dificil', D, UY, 1980, ('Uruguay', 95), ['Lugano'],
     'Capitán de Uruguay en dos Mundiales, fue elegido mejor capitán del de 2010, en el que su selección quedó cuarta.',
     [c('nacional', 1999, 2003), cedido('plaza-colonia', 2001, 2002), c('sao-paulo-fc', 2003, 2006), c('fenerbahce-istanbul', 2006, 2011), c('psg', 2011, 2013),
      cedido('malaga', 2013, 2013), c('west-bromwich-albion', 2013, 2014), c('bk-hacken', 2015, 2015), c('cerro-porteno', 2015, 2015), c('sao-paulo-fc', 2016, 2017)]),
    ('Alessandro Costacurta', 'dificil', D, IT, 1966, ('Italia', 59), ['Costacurta', 'Billy'],
     'En su último partido con el Milan, en 2007 y con 41 años, marcó de penalti y fue el goleador más veterano de la historia de la Serie A.',
     [c('milan', 1986, 2007), cedido('ac-monza', 1986, 1987)]),
    ('Gilberto Silva', 'dificil', M, BR, 1976, ('Brasil', 89), ['Gilberto'],
     'Formó parte de los «Invencibles» del Arsenal, que ganaron la Premier 2003-04 sin perder un partido.',
     [c('america-mineiro', 1997, 2000), c('atletico-mineiro', 2000, 2002), c('arsenal', 2002, 2008), c('panathinaikos', 2008, 2011), c('gremio', 2011, 2013),
      c('atletico-mineiro', 2013, 2014)]),
    ('Javier Pastore', 'dificil', M, AR, 1989, ('Argentina', 29), ['Pastore', 'El Flaco'],
     'Ganó cinco ligas francesas con el PSG.',
     [c('talleres-cordoba', 2007, 2008), c('atletico-huracan', 2008, 2009), c('palermo-fc', 2009, 2011), c('psg', 2011, 2018), c('as-roma', 2018, 2021),
      c('elche', 2021, 2023), c('qatar-sc', 2023, 2023)]),
    ('Kevin Strootman', 'dificil', M, NL, 1990, ('Países Bajos', 46), ['Strootman'],
     'Una lesión de rodilla con la Roma en marzo de 2014 le dejó sin el Mundial de Brasil.',
     [c('sparta-rotterdam', 2008, 2011), c('fc-utrecht', 2011, 2011), c('psv-eindhoven', 2011, 2013), c('as-roma', 2013, 2018), c('olympique-de-marsella', 2018, 2023),
      cedido('genoa-cfc', 2021, 2021), cedido('cagliari', 2021, 2022), cedido('genoa-cfc', 2022, 2023), c('genoa-cfc', 2023, 2024)]),
    ('Hakan Şükür', 'dificil', F, ('Turquía', '🇹🇷'), 1971, ('Turquía', 112), ['Hakan Sukur', 'Şükür'],
     'Marcó el gol más rápido de la historia de los Mundiales: a los 10,8 segundos, contra Corea del Sur en 2002.',
     [c('sakaryaspor', 1987, 1990), c('bursaspor', 1990, 1992), c('galatasaray-s-k', 1992, 1995), c('torino', 1995, 1995), c('galatasaray-s-k', 1995, 2000),
      c('inter', 2000, 2002), c('parma', 2002, 2002), c('blackburn-rovers', 2002, 2003), c('galatasaray-s-k', 2003, 2008)]),
    ('Dimitar Berbatov', 'dificil', F, ('Bulgaria', '🇧🇬'), 1981, ('Bulgaria', 78), ['Berbatov'],
     'Marcó cinco goles al Blackburn en un 7-1 en 2010: el primer jugador no inglés que hizo cinco en un partido de la Premier.',
     [c('cska-sofia', 1998, 2001), c('bayer-04-leverkusen', 2001, 2006), c('tottenham-hotspur', 2006, 2008), c('man-utd', 2008, 2012), c('fulham', 2012, 2014),
      c('monaco', 2014, 2015), c('paok', 2015, 2016), c('kerala-blasters', 2017, 2018)]),
    # ── Leyenda ──
    ('Ubaldo Fillol', 'leyenda', P, AR, 1950, ('Argentina', 58), ['Fillol', 'El Pato'],
     'Campeón del mundo en 1978 y elegido mejor portero del torneo; Maradona dijo que fue el mejor portero que había visto.',
     [c('quilmes', 1968, 1971), c('racing-club', 1971, 1973), c('atletico-river-plate', 1973, 1983), c('argentinos-juniors', 1983, 1984), c('flamengo', 1984, 1985),
      c('atletico', 1985, 1986), c('racing-club', 1986, 1989), c('atletico-velez-sarsfield', 1989, 1991)]),
    ('Rinat Dasayev', 'leyenda', P, ('Rusia', '🇷🇺'), 1957, ('Unión Soviética', 91), ['Dasayev', 'Dasaev'],
     'La IFFHS lo eligió mejor portero del mundo en 1988, el año en que llegó al Sevilla.',
     [c('volgar-astrakhan', 1976, 1977), c('spartak-moscu', 1977, 1988), c('sevilla', 1988, 1991)]),
    ('Thomas Ravelli', 'leyenda', P, ('Suecia', '🇸🇪'), 1959, ('Suecia', 143), ['Ravelli'],
     'Paró dos penaltis a Rumanía en la tanda de cuartos del Mundial 1994.',
     [c('oster', 1976, 1988), c('ifk-goteborg', 1989, 1997), c('tampa-bay-mutiny', 1998, 1998), c('oster', 1999, 1999)]),
    ('Nílton Santos', 'leyenda', D, BR, 1925, ('Brasil', 75), ['Nilton Santos', 'A Enciclopédia'],
     'Le llamaban «A Enciclopédia» por lo mucho que sabía de fútbol, y jugó toda su carrera en el Botafogo.',
     [c('botafogo', 1948, 1964)]),
    ('Djalma Santos', 'leyenda', D, BR, 1929, ('Brasil', 98), ['Djalma'],
     'En el Mundial 1958 solo jugó la final y aun así entró en el once ideal del torneo.',
     [c('portuguesa', 1948, 1959), c('sociedade-esportiva-palmeiras', 1959, 1968), c('athletico-paranaense', 1968, 1971)]),
    ('Berti Vogts', 'leyenda', D, DE, 1946, ('Alemania', 96), ['Vogts', 'Der Terrier'],
     'Le llamaban «el Terrier» y fue el encargado de marcar a Cruyff en la final del Mundial 1974.',
     [c('borussia-monchengladbach', 1965, 1979)]),
    ('Antonio Maceda', 'leyenda', D, ES, 1957, ('España', 36), ['Maceda'],
     'Marcó dos goles en el histórico 12-1 a Malta que clasificó a España para la Eurocopa 1984.',
     [c('sporting-gijon', 1976, 1985), c('real-madrid', 1985, 1988)]),
    ('Glenn Hoddle', 'leyenda', M, EN, 1957, ('Inglaterra', 53), ['Hoddle'],
     'Ya retirado, fue el seleccionador de Inglaterra en el Mundial 1998, del que la eliminó Argentina en los penaltis.',
     [c('tottenham-hotspur', 1975, 1987), c('monaco', 1987, 1991), c('swindon-town', 1991, 1993), c('chelsea', 1993, 1995)]),
    ('Falcão', 'leyenda', M, BR, 1953, ('Brasil', 31), ['Paulo Roberto Falcão', 'Paulo Roberto Falcao'],
     'La afición de la Roma le llamó «el octavo rey de Roma».',
     [c('internacional', 1972, 1980), c('as-roma', 1980, 1985), c('sao-paulo-fc', 1985, 1986)]),
    ('Bryan Robson', 'leyenda', M, EN, 1957, ('Inglaterra', 90), ['Robson', 'Captain Marvel'],
     'Le marcó a Francia a los 27 segundos en el Mundial 1982, en San Mamés.',
     [c('west-bromwich-albion', 1975, 1981), c('man-utd', 1981, 1994), c('middlesbrough', 1994, 1997)]),
    ('Uwe Seeler', 'leyenda', F, DE, 1936, ('Alemania', 72), ['Seeler', 'Uns Uwe'],
     'Jugó los mismos cuatro Mundiales que Pelé: 1958, 1962, 1966 y 1970.',
     [c('hamburger-sv', 1953, 1972)]),
    ('Rob Rensenbrink', 'leyenda', F, NL, 1947, ('Países Bajos', 46), ['Rensenbrink'],
     'Su penalti a Escocia en el Mundial 1978 fue el gol número 1.000 de la historia de los Mundiales.',
     [c('dws', 1965, 1969), c('club-brujas', 1969, 1971), c('r-s-c-anderlecht', 1971, 1980), c('portland-timbers', 1980, 1980), c('toulouse-fc', 1981, 1982)]),
    ('Zbigniew Boniek', 'leyenda', F, ('Polonia', '🇵🇱'), 1956, ('Polonia', 80), ['Boniek'],
     'Gianni Agnelli le llamó «Bello di notte» por lo bien que jugaba en las noches europeas con la Juventus.',
     [c('zawisza-bydgoszcz', 1973, 1975), c('widzew-lodz', 1975, 1982), c('juventus', 1982, 1985), c('as-roma', 1985, 1988)]),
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
    'giorgi-mamardashvili': 84, 'robert-sanchez': 79, 'marc-bartra': 80, 'alejandro-balde': 82, 'pau-cubarsi': 85, 'alberto-moreno': 78,
    'ferland-mendy': 83, 'dani-ceballos': 81, 'fabian-ruiz': 85, 'gavi': 86, 'brahim-diaz': 84, 'ayoze-perez': 79, 'yeremy-pino': 82,
    'geronimo-rulli': 80, 'mathew-ryan': 79, 'aissa-mandi': 79, 'juan-foyth': 80, 'nahuel-molina': 82, 'german-pezzella': 79,
    'yerry-mina': 80, 'thomas-lemar': 83, 'rodrigo-de-paul': 85, 'guido-rodriguez': 80, 'alexander-sorloth': 83, 'lucas-ocampos': 81,
    'shay-given': 85, 'brad-friedel': 83, 'jamie-carragher': 86, 'gary-neville': 85, 'william-gallas': 85, 'diego-lugano': 83,
    'alessandro-costacurta': 87, 'gilberto-silva': 85, 'javier-pastore': 84, 'kevin-strootman': 82, 'hakan-sukur': 85, 'dimitar-berbatov': 86,
    'ubaldo-fillol': 90, 'rinat-dasayev': 90, 'thomas-ravelli': 86, 'nilton-santos': 93, 'djalma-santos': 92, 'berti-vogts': 88,
    'antonio-maceda': 85, 'glenn-hoddle': 89, 'falcao': 91, 'bryan-robson': 89, 'uwe-seeler': 92, 'rob-rensenbrink': 89, 'zbigniew-boniek': 89,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 6 (21 dic 2026): 50 futbolistas (9 porteros, 19 defensas, 12 centrocampistas, 10 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_6.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_6.md).')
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
