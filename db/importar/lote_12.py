"""Lote 12 (23 dic 2026): 50 futbolistas (6 POR, 14 DEF, 15 MC, 15 DEL), 2 españoles.

A petición del usuario: «haz otra tanda de jugadores».
A mano, como los lotes 2-11: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 23 dic 2026 (fuentes y decisiones en verificacion_lote_12.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_12.py > db/migraciones/107_lote_12.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'rkc-waalwijk': ('RKC Waalwijk', 'RKC', 'Netherlands', 'Waalwijk'),
    'estrela-amadora': ('Estrela da Amadora', 'EST', 'Portugal', None),
    'arezzo': ('Arezzo', 'ARE', 'Italy', 'Arezzo'),
    'krasnaya-presnya': ('Krasnaya Presnya', 'KPR', 'Russia', None),
    'xinjiang-tianshan': ('Xinjiang Tianshan', 'XIN', 'China', None),
    'extremadura-ud': ('Extremadura UD', 'EXT', 'Spain', None),
    'hai-phong': ('Hải Phòng', 'HPH', 'Vietnam', 'Hai Phong'),
    'calabar-rovers': ('Calabar Rovers', 'CAL', 'Nigeria', None),
    'sharks': ('Sharks FC', 'SHA', 'Nigeria', None),
    'xv-de-jau': ('XV de Jaú', 'XVJ', 'Brazil', 'XV de Jau'),
    'ceara': ('Ceará', 'CEA', 'Brazil', 'Ceara'),
    'fc-volendam': ('FC Volendam', 'VOL', 'Netherlands', 'Volendam'),
    'sport-tallinn': ('Sport Tallinn', 'SPT', 'Estonia', None),
    'fakel-voronezh': ('Fakel Voronezh', 'FAK', 'Russia', 'Fakel Voronezh'),
    'river-plate-montevideo': ('River Plate de Montevideo', 'RPM', 'Uruguay', 'River Plate Montevideo'),
    'bella-vista': ('Bella Vista', 'CBV', 'Uruguay', 'Bella Vista'),
    'velez-mostar': ('Velež Mostar', 'VEL', 'Bosnia and Herzegovina', 'Velez Mostar'),
    'electroputere-craiova': ('Electroputere Craiova', 'ELE', 'Romania', None),
    'fc-zurich': ('FC Zürich', 'FCZ', 'Switzerland', 'Zurich'),
    'cherbourg': ('Cherbourg', 'CHE', 'France', 'Cherbourg'),
    'rondinella': ('Rondinella', 'RON', 'Italy', None),
    'pistoiese': ('Pistoiese', 'PIS', 'Italy', 'Pistoiese'),
    'chievo': ('Chievo', 'CHI', 'Italy', 'Chievo'),
    'malinas': ('Malinas', 'KVM', 'Belgium', 'Mechelen'),
    'tennis-borussia-berlin': ('Tennis Borussia Berlin', 'TEB', 'Germany', 'Tennis Borussia Berlin'),
    'jef-united': ('JEF United Ichihara', 'JEF', 'Japan', 'JEF United'),
    'brummell-sendai': ('Brummell Sendai', 'BRU', 'Japan', None),
    'stockport-county': ('Stockport County', 'STO', 'England', 'Stockport'),
    'cork-celtic': ('Cork Celtic', 'COR', 'Ireland', None),
    'hibernian': ('Hibernian', 'HIB', 'Scotland', 'Hibernian'),
    'san-jose-earthquakes': ('San Jose Earthquakes', 'SJE', 'USA', 'San Jose Earthquakes'),
    'yokohama-flugels': ('Yokohama Flügels', 'YFL', 'Japan', None),
    'legnano': ('Legnano', 'LEG', 'Italy', 'Legnano'),
    'vasas': ('Vasas', 'VAS', 'Hungary', 'Vasas'),
    'pro-patria': ('Pro Patria', 'PRO', 'Italy', 'Pro Patria'),
    'toronto-city': ('Toronto City', 'TCI', 'Canada', None),
    'toronto-falcons': ('Toronto Falcons', 'TFA', 'Canada', None),
}

ES, AR, BR, UY = ('España', '🇪🇸'), ('Argentina', '🇦🇷'), ('Brasil', '🇧🇷'), ('Uruguay', '🇺🇾')
FR, DE, IT, PT = ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹'), ('Portugal', '🇵🇹')
NL, BE, RU, RO = ('Países Bajos', '🇳🇱'), ('Bélgica', '🇧🇪'), ('Rusia', '🇷🇺'), ('Rumanía', '🇷🇴')
EN, NI, RS, BA = ('Inglaterra', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'), ('Irlanda del Norte', '🇬🇧'), ('Serbia', '🇷🇸'), ('Bosnia y Herzegovina', '🇧🇦')
TR, SN, NG = ('Turquía', '🇹🇷'), ('Senegal', '🇸🇳'), ('Nigeria', '🇳🇬')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Germán Burgos', 'facil', P, AR, 1969, ('Argentina', 35), ['Burgos', 'Mono Burgos', 'German Burgos'],
     'En un derbi contra el Real Madrid le paró un penalti a Figo con la nariz y siguió jugando sangrando.',
     [c('ferro-carril-oeste', 1989, 1994), c('atletico-river-plate', 1994, 1999), c('rcd-mallorca', 1999, 2001), c('atletico', 2001, 2004)]),
    ('Juliano Belletti', 'facil', D, BR, 1976, ('Brasil', 23), ['Belletti'],
     'Solo marcó un gol con el Barça, y fue el que ganó la final de la Champions de 2006.',
     [c('cruzeiro-e-c', 1994, 1996), c('sao-paulo-fc', 1996, 2002), cedido('atletico-mineiro', 1999, 1999), c('villarreal', 2002, 2004),
      c('barcelona', 2004, 2007), c('chelsea', 2007, 2010), c('fluminense', 2010, 2011)]),
    ('Giovanni van Bronckhorst', 'facil', D, NL, 1975, ('Países Bajos', 106), ['Van Bronckhorst', 'Gio', 'Gio van Bronckhorst'],
     'Fue el único jugador que participó en todos los partidos de la Champions 2005-06, que ganó con el Barça.',
     [c('feyenoord-rotterdam', 1993, 1998), cedido('rkc-waalwijk', 1993, 1994), c('rangers', 1998, 2001), c('arsenal', 2001, 2003),
      c('barcelona', 2003, 2007), c('feyenoord-rotterdam', 2007, 2010)]),
    ('Jorge Andrade', 'facil', D, PT, 1978, ('Portugal', 51), ['Andrade'],
     'En unas semifinales de la Champions lo expulsaron por darle una patada amistosa a su amigo Deco.',
     [c('estrela-amadora', 1997, 2000), c('porto', 2000, 2002), c('deportivo-de-a-coruna', 2002, 2007), c('juventus', 2007, 2009)]),
    ('Amedeo Carboni', 'facil', D, IT, 1965, ('Italia', 18), ['Carboni'],
     'En el vestuario del Valencia lo llamaban «Yayo»: siguió jugando en Primera con más de 40 años.',
     [c('arezzo', 1983, 1986), cedido('bari', 1985, 1986), c('empoli', 1986, 1987), c('parma', 1987, 1988), c('sampdoria', 1988, 1990),
      c('as-roma', 1990, 1997), c('valencia', 1997, 2006)]),
    ('Diego Simeone', 'facil', M, AR, 1970, ('Argentina', 106), ['Simeone', 'Cholo Simeone', 'El Cholo'],
     'Lo de «Cholo» se lo puso a los 14 años un entrenador, porque le recordaba a otro Simeone que jugó en Boca.',
     [c('atletico-velez-sarsfield', 1987, 1990), c('pisa-sc', 1990, 1992), c('sevilla', 1992, 1994), c('atletico', 1994, 1997),
      c('inter', 1997, 1999), c('lazio', 1999, 2003), c('atletico', 2003, 2005), c('racing-club', 2005, 2006)]),
    ('Phillip Cocu', 'facil', M, NL, 1970, ('Países Bajos', 101), ['Cocu', 'Philip Cocu'],
     'En 2004 dejó el Barça siendo el extranjero con más partidos de Liga en la historia del club.',
     [c('az-alkmaar', 1988, 1990), c('sbv-vitesse', 1990, 1995), c('psv-eindhoven', 1995, 1998), c('barcelona', 1998, 2004),
      c('psv-eindhoven', 2004, 2007), c('al-jazira-club', 2007, 2008)]),
    ('Aleksandr Mostovoi', 'facil', M, RU, 1968, ('Rusia', 50), ['Mostovoi', 'Alexander Mostovoi'],
     'En Vigo lo llamaban «el Zar de Balaídos», tanto por su fútbol como por su carácter.',
     [c('krasnaya-presnya', 1985, 1986), c('spartak-moscu', 1986, 1991), c('s-l-benfica', 1992, 1994), cedido('stade-malherbe-caen', 1993, 1994),
      c('rc-estrasburgo', 1994, 1996), c('rc-celta-de-vigo', 1996, 2004), c('deportivo-alaves', 2005, 2005)]),
    ('Axel Witsel', 'facil', M, BE, 1989, ('Bélgica', 140), ['Witsel'],
     'Ganó la Bota de Oro belga en 2008, con 19 años.',
     [c('standard-lieja', 2006, 2011), c('s-l-benfica', 2011, 2012), c('zenit', 2012, 2016), c('tianjin-tianhai', 2017, 2018),
      c('borussia-dortmund', 2018, 2022), c('atletico', 2022, 2025), c('girona', 2025, 2026), c('ogc-niza', 2026, 2026)]),
    ('José Antonio Reyes', 'facil', M, ES, 1983, ('España', 21), ['Reyes', 'Jose Antonio Reyes'],
     'Ganó cinco veces la Europa League: dos con el Atlético y tres con el Sevilla.',
     [c('sevilla', 2000, 2004), c('arsenal', 2004, 2007), cedido('real-madrid', 2006, 2007), c('atletico', 2007, 2012),
      cedido('s-l-benfica', 2008, 2009), c('sevilla', 2012, 2016), c('rcd-espanyol-de-barcelona', 2016, 2017), c('cordoba', 2018, 2018),
      c('xinjiang-tianshan', 2018, 2018), c('extremadura-ud', 2019, 2019)]),
    ('Denílson', 'facil', F, BR, 1977, ('Brasil', 61), ['Denilson', 'Denilson de Oliveira', 'Denílson de Oliveira'],
     'En 1998 el Betis lo convirtió en el fichaje más caro del mundo.',
     [c('sao-paulo-fc', 1994, 1998), c('betis', 1998, 2005), cedido('flamengo', 2000, 2000), c('fc-girondins-de-burdeos', 2005, 2006),
      c('al-nassr', 2006, 2007), c('fc-dallas', 2007, 2007), c('sociedade-esportiva-palmeiras', 2008, 2008), c('hai-phong', 2009, 2009)]),
    ('Finidi George', 'facil', F, NG, 1971, ('Nigeria', 62), ['Finidi'],
     'Fue titular del Ajax en dos finales de la Champions seguidas y ganó la de 1995.',
     [c('calabar-rovers', 1989, 1989), c('iwuanyanwu-nationale', 1990, 1990), c('sharks', 1991, 1993), c('ajax', 1993, 1996), c('betis', 1996, 2000),
      c('rcd-mallorca', 2000, 2001), c('ipswich-town', 2001, 2003), c('rcd-mallorca', 2004, 2004)]),
    ('Simão Sabrosa', 'facil', F, PT, 1979, ('Portugal', 85), ['Simão', 'Simao', 'Simao Sabrosa'],
     'En abril de 2009 marcó el gol 4.000 del Atlético en la Liga.',
     [c('sporting-cp', 1997, 1999), c('barcelona', 1999, 2001), c('s-l-benfica', 2001, 2007), c('atletico', 2007, 2010),
      c('besiktas-j-k', 2011, 2012), c('rcd-espanyol-de-barcelona', 2012, 2014), c('northeast-united', 2015, 2015)]),
    # ── Normal ──
    ('Bodo Illgner', 'normal', P, DE, 1967, ('Alemania', 54), ['Illgner'],
     'En Italia 90 fue el primer portero que acabó una final de un Mundial sin encajar un gol.',
     [c('1-fc-koln', 1986, 1996), c('real-madrid', 1996, 2001)]),
    ('Vítor Baía', 'normal', P, PT, 1969, ('Portugal', 80), ['Vitor Baia', 'Baía', 'Baia'],
     'En las semifinales de la UEFA de 2003, que ganó con el Oporto, le paró un penalti al Lazio.',
     [c('porto', 1988, 1996), c('barcelona', 1996, 1999), cedido('porto', 1999, 1999), c('porto', 1999, 2007)]),
    ('Edmílson', 'normal', D, BR, 1976, ('Brasil', 39), ['Edmilson', 'Edmílson Gomes'],
     'Su único gol con Brasil lo marcó en el Mundial de 2002, contra Costa Rica, y acabó campeón.',
     [c('xv-de-jau', 1993, 1994), c('sao-paulo-fc', 1995, 2000), c('olympique-de-lyon', 2000, 2004), c('barcelona', 2004, 2008),
      c('villarreal', 2008, 2008), c('sociedade-esportiva-palmeiras', 2009, 2009), c('zaragoza', 2010, 2011), c('ceara', 2011, 2011)]),
    ('Michael Reiziger', 'normal', D, NL, 1973, ('Países Bajos', 72), ['Reiziger'],
     'Jugó 249 partidos oficiales con el Barça en siete años, después de ganar la Champions con el Ajax.',
     [c('ajax', 1990, 1996), cedido('fc-volendam', 1992, 1993), cedido('groningen', 1993, 1994), c('milan', 1996, 1997), c('barcelona', 1997, 2004),
      c('middlesbrough', 2004, 2005), c('psv-eindhoven', 2005, 2007)]),
    ('Adil Rami', 'normal', D, FR, 1985, ('Francia', 36), ['Rami'],
     'En el Lille, compañeros y aficionados lo llamaban «Shrek».',
     [c('lille-osc', 2006, 2011), c('valencia', 2011, 2014), cedido('milan', 2014, 2014), c('milan', 2014, 2015), c('sevilla', 2015, 2017),
      c('olympique-de-marsella', 2017, 2019), c('fenerbahce-istanbul', 2019, 2020), c('boavista-f-c', 2020, 2021), c('troyes', 2021, 2023)]),
    ('Julien Escudé', 'normal', D, FR, 1979, ('Francia', 13), ['Escude', 'Escudé', 'Julien Escude'],
     'El Sevilla lo fichó en enero de 2006 por un millón y medio de euros y se quedó seis años.',
     [c('as-cannes', 1998, 1999), c('stade-rennais', 1999, 2003), c('ajax', 2003, 2006), c('sevilla', 2006, 2012), c('besiktas-j-k', 2012, 2014)]),
    ('Valeri Karpin', 'normal', M, RU, 1969, ('Rusia', 72), ['Karpin', 'Valery Karpin'],
     'Marcó el primer gol de la selección rusa tras la desaparición de la URSS, contra México en 1992.',
     [c('sport-tallinn', 1986, 1988), c('cska-moscu', 1988, 1988), c('fakel-voronezh', 1989, 1989), c('spartak-moscu', 1990, 1994),
      c('real-sociedad', 1994, 1996), c('valencia', 1996, 1997), c('rc-celta-de-vigo', 1997, 2002), c('real-sociedad', 2002, 2005)]),
    ('Gustavo Poyet', 'normal', M, UY, 1967, ('Uruguay', 26), ['Poyet', 'Gus Poyet'],
     'En 2013, ya como técnico, fue el primer uruguayo en dirigir a un equipo de la Premier.',
     [c('grenoble', 1988, 1989), c('river-plate-montevideo', 1989, 1990), c('bella-vista', 1990, 1990), c('zaragoza', 1990, 1997),
      c('chelsea', 1997, 2001), c('tottenham-hotspur', 2001, 2004)]),
    ('Steve McManaman', 'normal', M, EN, 1972, ('Inglaterra', 37), ['McManaman', 'Macca'],
     'Fue el primer inglés que ganó la Copa de Europa con un club que no era inglés.',
     [c('liverpool', 1990, 1999), c('real-madrid', 1999, 2003), c('manchester-city', 2003, 2005)]),
    ('Antonio Cassano', 'normal', F, IT, 1982, ('Italia', 39), ['Cassano'],
     'En Italia lo apodaron «la joya de Bari Vecchia», por el barrio donde se crio.',
     [c('bari', 1999, 2001), c('as-roma', 2001, 2006), c('real-madrid', 2006, 2008), cedido('sampdoria', 2007, 2008), c('sampdoria', 2008, 2011),
      c('milan', 2011, 2012), c('inter', 2012, 2013), c('parma', 2013, 2015), c('sampdoria', 2015, 2017)]),
    ('Meho Kodro', 'normal', F, BA, 1967, ('Bosnia y Herzegovina', 13), ['Kodro'],
     'Marcó 105 goles en Primera; dos de ellos, en un clásico que el Barça ganó 3-0 al Madrid.',
     [c('velez-mostar', 1985, 1991), c('real-sociedad', 1991, 1995), c('barcelona', 1995, 1996), c('c-d-tenerife', 1996, 2000),
      cedido('deportivo-alaves', 1999, 2000), c('maccabi-tel-aviv', 2000, 2001)]),
    ('Adrian Ilie', 'normal', F, RO, 1974, ('Rumanía', 55), ['Ilie'],
     'En el Valencia, Ranieri lo apodó «la Cobra», porque era letal como una cobra.',
     [c('electroputere-craiova', 1992, 1993), c('fcsb', 1993, 1996), c('galatasaray-s-k', 1996, 1997), c('valencia', 1998, 2002),
      c('deportivo-alaves', 2002, 2004), cedido('besiktas-j-k', 2004, 2004), c('fc-zurich', 2004, 2005)]),
    # ── Difícil ──
    ('Rüştü Reçber', 'dificil', P, TR, 1973, ('Turquía', 120), ['Rustu', 'Rüştü', 'Rustu Recber'],
     'Es el futbolista con más partidos en la historia de la selección turca.',
     [c('antalyaspor', 1991, 1993), c('fenerbahce-istanbul', 1993, 2003), cedido('antalyaspor', 1993, 1994), c('barcelona', 2003, 2006),
      cedido('fenerbahce-istanbul', 2004, 2006), c('fenerbahce-istanbul', 2006, 2007), c('besiktas-j-k', 2007, 2012)]),
    ('Édouard Mendy', 'dificil', P, SN, 1992, ('Senegal', 60), ['Mendy', 'Edouard Mendy'],
     'A los 22 años estaba en el paro, sin equipo; años después ganó la Champions con el Chelsea.',
     [c('cherbourg', 2011, 2014), c('stade-de-reims', 2016, 2019), c('stade-rennais', 2019, 2020), c('chelsea', 2020, 2023),
      c('al-ahli-yeda', 2023, 2026)]),
    ('Marquinhos', 'dificil', D, BR, 1994, ('Brasil', 112), ['Marcos Aoás', 'Marquinhos Correa'],
     'En mayo de 2026 superó a Roberto Carlos como el brasileño con más partidos en la Champions.',
     [c('s-c-corinthians-paulista', 2012, 2013), cedido('as-roma', 2012, 2013), c('as-roma', 2013, 2013), c('psg', 2013, 2026)]),
    ('William Saliba', 'dificil', D, FR, 2001, ('Francia', 38), ['Saliba'],
     'Pasó por tres cesiones en Francia antes de debutar con el Arsenal, que lo había fichado en 2019.',
     [c('as-saint-etienne', 2018, 2019), c('arsenal', 2019, 2026), cedido('as-saint-etienne', 2019, 2020), cedido('ogc-niza', 2021, 2021),
      cedido('olympique-de-marsella', 2021, 2022)]),
    ('Alessandro Bastoni', 'dificil', D, IT, 1999, ('Italia', 48), ['Bastoni'],
     'El Inter pagó 31 millones por él cuando tenía 18 años y apenas había jugado en Primera.',
     [c('atalanta-bc', 2016, 2017), c('inter', 2017, 2026), cedido('atalanta-bc', 2017, 2018), cedido('parma', 2018, 2019)]),
    ('Andrea Barzagli', 'dificil', D, IT, 1981, ('Italia', 73), ['Barzagli'],
     'Campeón del mundo en 2006: entró contra Australia tras la expulsión de Materazzi.',
     [c('rondinella', 1998, 2000), c('pistoiese', 2000, 2000), c('rondinella', 2001, 2001), cedido('ascoli', 2001, 2003), c('chievo', 2003, 2004),
      c('palermo-fc', 2004, 2008), c('vfl-wolfsburg', 2008, 2011), c('juventus', 2011, 2019)]),
    ('Fabinho', 'dificil', M, BR, 1993, ('Brasil', 36), ['Fabinho Tavares'],
     'En el Liverpool lo apodaron «el Faro» por su visión y su lectura del juego.',
     [cedido('real-madrid', 2013, 2013), cedido('monaco', 2013, 2015), c('monaco', 2015, 2018), c('liverpool', 2018, 2023),
      c('al-ittihad', 2023, 2026), c('trabzonspor', 2026, 2026)]),
    ('Dimitri Payet', 'dificil', M, FR, 1987, ('Francia', 38), ['Payet'],
     'Nació en la isla de Reunión, en el océano Índico, y volvió allí a jugar antes de triunfar en Francia.',
     [c('fc-nantes', 2005, 2007), c('as-saint-etienne', 2007, 2011), c('lille-osc', 2011, 2013), c('olympique-de-marsella', 2013, 2015),
      c('west-ham-united', 2015, 2017), c('olympique-de-marsella', 2017, 2023), c('cr-vasco-da-gama', 2023, 2025)]),
    ('Phil Foden', 'dificil', M, EN, 2000, ('Inglaterra', 49), ['Foden'],
     'En mayo de 2018 fue el futbolista más joven en recibir una medalla de campeón de la Premier.',
     [c('manchester-city', 2017, 2026)]),
    ('Roberto Firmino', 'dificil', F, BR, 1991, ('Brasil', 55), ['Firmino', 'Bobby Firmino'],
     'Fue el primero en marcar delante de la nueva grada principal de Anfield, en 2016.',
     [c('figueirense', 2009, 2011), c('tsg-hoffenheim', 2011, 2015), c('liverpool', 2015, 2023), c('al-ahli-yeda', 2023, 2025),
      c('al-sadd', 2025, 2026)]),
    ('Kai Havertz', 'dificil', F, DE, 1999, ('Alemania', 65), ['Havertz'],
     'Marcó el único gol de la final de la Champions de 2021.',
     [c('bayer-04-leverkusen', 2016, 2020), c('chelsea', 2020, 2023), c('arsenal', 2023, 2026)]),
    ('Leroy Sané', 'dificil', F, DE, 1996, ('Alemania', 80), ['Sane', 'Sané', 'Leroy Sane'],
     'Se llama Leroy por Claude Le Roy, un entrenador que tuvo su padre, también futbolista.',
     [c('schalke-04', 2014, 2016), c('manchester-city', 2016, 2020), c('fc-bayern-munich', 2020, 2025), c('galatasaray-s-k', 2025, 2026)]),
    ('Bukayo Saka', 'dificil', F, EN, 2001, ('Inglaterra', 59), ['Saka'],
     'Fue el primer nacido en 2001 que jugó en la Premier League.',
     [c('arsenal', 2018, 2026)]),
    # ── Leyenda ──
    ("Michel Preud'homme", 'leyenda', P, BE, 1959, ('Bélgica', 58), ['Preudhomme', "Preud'homme", 'Michel Preudhomme'],
     'En el Mundial de 1994 ganó el primer Premio Yashin al mejor portero.',
     [c('standard-lieja', 1977, 1986), c('malinas', 1986, 1994), c('s-l-benfica', 1994, 1999)]),
    ('Giuseppe Bergomi', 'leyenda', D, IT, 1963, ('Italia', 81), ['Bergomi', 'Beppe Bergomi'],
     'Ganó el Mundial de 1982 con 18 años y jugó siempre en el mismo club.',
     [c('inter', 1979, 1999)]),
    ('Karl-Heinz Schnellinger', 'leyenda', D, DE, 1939, ('Alemania', 47), ['Schnellinger'],
     'Jugó cuatro Mundiales con Alemania, de 1958 a 1970.',
     [c('1-fc-koln', 1958, 1963), c('mantova', 1963, 1964), c('as-roma', 1964, 1965), c('milan', 1965, 1974),
      c('tennis-borussia-berlin', 1974, 1975)]),
    ('Matthias Sammer', 'leyenda', M, DE, 1967, ('Alemania', 51), ['Sammer'],
     'Ganó el Balón de Oro de 1996, el primero para un defensa desde Beckenbauer.',
     [c('dynamo-dresden', 1985, 1990), c('vfb-stuttgart', 1990, 1992), c('inter', 1992, 1993), c('borussia-dortmund', 1993, 1998)]),
    ('Sandro Mazzola', 'leyenda', M, IT, 1942, ('Italia', 70), ['Mazzola'],
     'Su padre, Valentino, fue la estrella del Torino; él hizo toda su carrera en el Inter.',
     [c('inter', 1960, 1977)]),
    ('Enzo Scifo', 'leyenda', M, BE, 1966, ('Bélgica', 84), ['Scifo', 'Vincenzo Scifo'],
     'Con 18 años y 115 días fue el más joven en jugar una Eurocopa hasta entonces, la de 1984.',
     [c('r-s-c-anderlecht', 1983, 1987), c('inter', 1987, 1988), c('fc-girondins-de-burdeos', 1988, 1989), c('aj-auxerre', 1989, 1991),
      c('torino', 1991, 1993), c('monaco', 1993, 1997), c('r-s-c-anderlecht', 1997, 2000), c('charleroi', 2000, 2004)]),
    ('Pierre Littbarski', 'leyenda', M, DE, 1960, ('Alemania', 73), ['Littbarski', 'Litti'],
     'Perdió las finales de los Mundiales de 1982 y 1986 y ganó el de 1990.',
     [c('1-fc-koln', 1978, 1986), c('racing-club-de-france', 1986, 1987), c('1-fc-koln', 1987, 1993), c('jef-united', 1993, 1994),
      c('brummell-sendai', 1996, 1997)]),
    ('George Best', 'leyenda', F, NI, 1946, ('Irlanda del Norte', 37), ['Best'],
     'En 1970 marcó seis goles en un partido de la FA Cup contra el Northampton.',
     [c('man-utd', 1963, 1974), c('stockport-county', 1975, 1975), c('cork-celtic', 1975, 1976), c('los-angeles-aztecs', 1976, 1976),
      c('fulham', 1976, 1977), c('los-angeles-aztecs', 1977, 1978), c('fort-lauderdale-strikers', 1978, 1979), c('hibernian', 1979, 1980),
      c('san-jose-earthquakes', 1980, 1981), c('afc-bournemouth', 1982, 1983)]),
    ('Paulo Futre', 'leyenda', F, PT, 1966, ('Portugal', 41), ['Futre'],
     'Debutó con Portugal a los 17 años y 204 días, un récord en su selección.',
     [c('sporting-cp', 1983, 1984), c('porto', 1984, 1987), c('atletico', 1987, 1993), c('s-l-benfica', 1993, 1993),
      c('olympique-de-marsella', 1993, 1993), c('reggiana', 1993, 1995), c('milan', 1995, 1996), c('west-ham-united', 1996, 1997),
      c('atletico', 1997, 1998), c('yokohama-flugels', 1998, 1998)]),
    ('Gigi Riva', 'leyenda', F, IT, 1944, ('Italia', 42), ['Riva', 'Luigi Riva'],
     'Marcó 35 goles con Italia, más que nadie en la historia de la selección.',
     [c('legnano', 1962, 1963), c('cagliari', 1963, 1976)]),
    ('Dragan Džajić', 'leyenda', F, RS, 1946, ('Yugoslavia', 85), ['Dzajic', 'Džajić', 'Dragan Dzajic'],
     'En la semifinal de la Eurocopa de 1968 eliminó a Inglaterra con una vaselina a Banks en el 87.',
     [c('fk-crvena-zvezda', 1963, 1975), c('sc-bastia', 1975, 1977), c('fk-crvena-zvezda', 1977, 1978)]),
    ('László Kubala', 'leyenda', F, ES, 1927, ('España', 19), ['Kubala', 'Laszlo Kubala', 'Ladislao Kubala'],
     'Jugó con tres selecciones: Checoslovaquia, Hungría y España.',
     [c('ferencvaros', 1945, 1946), c('slovan-bratislava', 1946, 1948), c('vasas', 1948, 1949), c('pro-patria', 1949, 1950),
      c('barcelona', 1951, 1961), c('toronto-city', 1963, 1963), c('rcd-espanyol-de-barcelona', 1963, 1965), c('fc-zurich', 1966, 1967),
      c('toronto-falcons', 1967, 1967)]),
]


def slug(s):
    s = s.replace('ø', 'o').replace('Ø', 'O').replace('ı', 'i').replace('æ', 'ae')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


q = lambda s: 'null' if s is None else "'" + str(s).replace("'", "''") + "'"
arr = lambda xs: "'{" + ','.join('"' + x.replace('"', '\\"').replace("'", "''") + '"' for x in xs) + "}'::text[]"


def ids():
    return [slug(f[0]) for f in FUTBOLISTAS]


# Media a mano (lo mejor de su carrera; misma escala que src/data/medias.js, donde también está)
MEDIA = {
    'german-burgos': 80, 'juliano-belletti': 82, 'giovanni-van-bronckhorst': 85, 'jorge-andrade': 84, 'amedeo-carboni': 82, 'diego-simeone': 86,
    'phillip-cocu': 86, 'aleksandr-mostovoi': 85, 'axel-witsel': 83, 'jose-antonio-reyes': 85, 'denilson': 83, 'finidi-george': 84,
    'simao-sabrosa': 84, 'bodo-illgner': 85, 'vitor-baia': 85, 'edmilson': 84, 'michael-reiziger': 82, 'adil-rami': 81,
    'julien-escude': 82, 'valeri-karpin': 84, 'gustavo-poyet': 83, 'steve-mcmanaman': 85, 'antonio-cassano': 84, 'meho-kodro': 82,
    'adrian-ilie': 83, 'rustu-recber': 84, 'edouard-mendy': 84, 'marquinhos': 89, 'william-saliba': 87, 'alessandro-bastoni': 87,
    'andrea-barzagli': 85, 'fabinho': 85, 'dimitri-payet': 85, 'phil-foden': 88, 'roberto-firmino': 86, 'kai-havertz': 85,
    'leroy-sane': 86, 'bukayo-saka': 89, 'michel-preud-homme': 89, 'giuseppe-bergomi': 89, 'karl-heinz-schnellinger': 88, 'matthias-sammer': 91,
    'sandro-mazzola': 91, 'enzo-scifo': 87, 'pierre-littbarski': 88, 'george-best': 95, 'paulo-futre': 90, 'gigi-riva': 92,
    'dragan-dzajic': 91, 'laszlo-kubala': 94,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 12 (23 dic 2026): 50 futbolistas (6 porteros, 14 defensas, 15 centrocampistas, 15 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_12.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_12.md).')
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
