"""Lote 9 (22 dic 2026): 50 futbolistas de las cinco grandes ligas de Europa (7 POR, 17 DEF, 14 MC, 12 DEL).

A petición del usuario: «añade más futbolistas de las 5 grandes ligas de Europa, pero menos españoles»; ninguno es español.
A mano, como los lotes 2-8: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 22 dic 2026 (fuentes y decisiones en verificacion_lote_9.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_9.py > db/migraciones/091_lote_9.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'cukaricki': ('Čukarički', 'CUK', 'Serbia', 'Cukaricki'),
    'queens-park': ("Queen's Park", 'QUE', 'Scotland', 'Queens Park'),
    'dundee-united': ('Dundee United', 'DUN', 'Scotland', 'Dundee United'),
    'hull-city': ('Hull City', 'HUL', 'England', 'Hull City'),
    'gd-ribeirao': ('GD Ribeirão', 'RIB', 'Portugal', None),
    'reading': ('Reading', 'REA', 'England', 'Reading'),
    'nuorese': ('Nuorese', 'NUO', 'Italy', None),
    'sef-torres': ('Torres', 'TOR', 'Italy', None),
    'cremonese': ('Cremonese', 'CRE', 'Italy', 'Cremonese'),
    'fc-augsburg': ('Augsburgo', 'FCA', 'Germany', 'Augsburg'),
    'pyunik': ('Pyunik', 'PYU', 'Armenia', 'Pyunik'),
    'shakhtar-donetsk': ('Shakhtar Donetsk', 'SHA', 'Ukraine', 'Shakhtar Donetsk'),
    'waldhof-mannheim': ('Waldhof Mannheim', 'SVW', 'Germany', 'Waldhof Mannheim'),
    'fc-halifax-town': ('Halifax Town', 'HAL', 'England', 'Halifax Town'),
    'fleetwood-town': ('Fleetwood Town', 'FLE', 'England', 'Fleetwood Town'),
    'sambonifacese': ('Sambonifacese', 'SAM', 'Italy', None),
    'union-berlin': ('Union Berlín', 'FCU', 'Germany', 'Union Berlin'),
    'fc-winterthur': ('Winterthur', 'WIN', 'Switzerland', 'Winterthur'),
    'stromsgodset': ('Strømsgodset', 'SIF', 'Norway', 'Stromsgodset'),
    'msk-zilina': ('Žilina', 'ZIL', 'Slovakia', 'Zilina'),
    'grenoble': ('Grenoble', 'GRE', 'France', 'Grenoble'),
    'istres': ('Istres', 'IST', 'France', None),
    'tours': ('Tours', 'TFC', 'France', None),
    'dijon': ('Dijon', 'DFC', 'France', 'Dijon'),
    'kickers-offenbach': ('Kickers Offenbach', 'OFC', 'Germany', 'Kickers Offenbach'),
    'fatih-karagumruk': ('Fatih Karagümrük', 'KAR', 'Turkey', 'Karagumruk'),
    'borovo': ('Borovo', 'BOR', 'Croatia', None),
    'vojvodina': ('Vojvodina', 'VOJ', 'Serbia', 'Vojvodina'),
    '1-fc-nurnberg': ('Núremberg', 'FCN', 'Germany', 'Nurnberg'),
    'siena': ('Siena', 'SIE', 'Italy', None),
    'grosseto': ('Grosseto', 'GRO', 'Italy', None),
    'paris-fc': ('Paris FC', 'PFC', 'France', 'Paris FC'),
}

BR, FR, DE, IT, EN = ('Brasil', '🇧🇷'), ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹'), ('Inglaterra', '🏴󠁧󠁢󠁥󠁮󠁧󠁿')
AR, PT, CH, RS, TR = ('Argentina', '🇦🇷'), ('Portugal', '🇵🇹'), ('Suiza', '🇨🇭'), ('Serbia', '🇷🇸'), ('Turquía', '🇹🇷')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Gianluigi Donnarumma', 'facil', P, IT, 1999, ('Italia', 89), ['Donnarumma', 'Gigio'],
     'Debutó con Italia con 17 años y 189 días, sustituyendo a Buffon al descanso: el portero más joven de la historia de la selección.',
     [c('milan', 2015, 2021), c('psg', 2021, 2025), c('manchester-city', 2025, 2026)]),
    ('Ederson', 'facil', P, BR, 1993, ('Brasil', 32), ['Ederson Moraes'],
     'En 2018 batió el récord Guinness del saque de volea más largo: más de 75 metros.',
     [c('gd-ribeirao', 2011, 2013), c('rio-ave', 2013, 2015), c('s-l-benfica', 2015, 2017), c('manchester-city', 2017, 2025), c('fenerbahce-istanbul', 2025, 2026)]),
    ('Achraf Hakimi', 'facil', D, ('Marruecos', '🇲🇦'), 1998, ('Marruecos', 105), ['Achraf', 'Hakimi'],
     'Nacido en Madrid, eliminó a España del Mundial 2022 con un penalti a lo Panenka en la tanda de octavos.',
     [c('real-madrid', 2017, 2020), cedido('borussia-dortmund', 2018, 2020), c('inter', 2020, 2021), c('psg', 2021, 2026)]),
    ('Theo Hernández', 'facil', D, FR, 1997, ('Francia', 49), ['Theo', 'Theo Hernandez'],
     'En 2022 corrió 95 metros con el balón para marcar al Atalanta; una semana después, el Milan ganó la liga tras 11 años.',
     [cedido('deportivo-alaves', 2016, 2017), c('real-madrid', 2017, 2019), cedido('real-sociedad', 2018, 2019), c('milan', 2019, 2025), c('al-hilal', 2025, 2026)]),
    ('David Alaba', 'facil', D, ('Austria', '🇦🇹'), 1992, ('Austria', 117), ['Alaba'],
     'Ha sido elegido futbolista austriaco del año diez veces, seis de ellas seguidas entre 2011 y 2016.',
     [c('fc-bayern-munich', 2010, 2021), cedido('tsg-hoffenheim', 2011, 2011), c('real-madrid', 2021, 2026), c('udinese', 2026, 2026)]),
    ('João Cancelo', 'facil', D, PT, 1994, ('Portugal', 78), ['Cancelo'],
     'En 2026 fue el primer jugador en ganar la liga en cuatro de las cinco grandes ligas: solo le falta la francesa.',
     [c('s-l-benfica', 2014, 2015), cedido('valencia', 2014, 2015), c('valencia', 2015, 2018), cedido('inter', 2017, 2018), c('juventus', 2018, 2019),
      c('manchester-city', 2019, 2024), cedido('fc-bayern-munich', 2023, 2023), cedido('barcelona', 2023, 2024), c('al-hilal', 2024, 2026), cedido('barcelona', 2026, 2026),
      c('barcelona', 2026, 2026)]),
    ('Trent Alexander-Arnold', 'facil', D, EN, 1998, ('Inglaterra', 37), ['Alexander-Arnold', 'Trent'],
     'Fue el jugador más joven en ser titular en dos finales seguidas de la Champions, las de 2018 y 2019.',
     [c('liverpool', 2016, 2025), c('real-madrid', 2025, 2026)]),
    ('Martin Ødegaard', 'facil', M, ('Noruega', '🇳🇴'), 1998, ('Noruega', 79), ['Ødegaard', 'Odegaard'],
     'Es el debutante más joven del Real Madrid: 16 años y 157 días, saliendo por Cristiano Ronaldo en 2015.',
     [c('stromsgodset', 2014, 2015), c('real-madrid', 2015, 2021), cedido('sc-heerenveen', 2017, 2018), cedido('sbv-vitesse', 2018, 2019), cedido('real-sociedad', 2019, 2020),
      cedido('arsenal', 2021, 2021), c('arsenal', 2021, 2026)]),
    ('Philippe Coutinho', 'facil', M, BR, 1992, ('Brasil', 68), ['Coutinho'],
     'El primer día que fue capitán del Liverpool marcó su primer hat-trick con el club, en un 7-0 al Spartak de Moscú.',
     [c('inter', 2008, 2013), cedido('cr-vasco-da-gama', 2008, 2010), cedido('rcd-espanyol-de-barcelona', 2012, 2012), c('liverpool', 2013, 2018), c('barcelona', 2018, 2022),
      cedido('fc-bayern-munich', 2019, 2020), cedido('aston-villa', 2022, 2022), c('aston-villa', 2022, 2025), cedido('al-duhail', 2023, 2024),
      cedido('cr-vasco-da-gama', 2024, 2025), c('cr-vasco-da-gama', 2025, 2026), c('santos-f-c', 2026, 2026)]),
    ('İlkay Gündoğan', 'facil', M, DE, 1990, ('Alemania', 82), ['Gündoğan', 'Gundogan'],
     'Marcó el gol más rápido de una final de la FA Cup: a los 12 segundos, contra el Manchester United en 2023.',
     [c('1-fc-nurnberg', 2009, 2011), c('borussia-dortmund', 2011, 2016), c('manchester-city', 2016, 2023), c('barcelona', 2023, 2024), c('manchester-city', 2024, 2025),
      c('galatasaray-s-k', 2025, 2026)]),
    ('Arda Güler', 'facil', M, TR, 2005, ('Turquía', 38), ['Güler', 'Guler'],
     'En marzo de 2026 le marcó al Elche desde su propio campo, a 68 metros de la portería.',
     [c('fenerbahce-istanbul', 2021, 2023), c('real-madrid', 2023, 2026)]),
    ('Ousmane Dembélé', 'facil', F, FR, 1997, ('Francia', 71), ['Dembélé'],
     'Ganó el Balón de Oro de 2025 tras ser el máximo goleador de la liga francesa y ganar la Champions con el PSG.',
     [c('stade-rennais', 2015, 2016), c('borussia-dortmund', 2016, 2017), c('barcelona', 2017, 2023), c('psg', 2023, 2026)]),
    ('João Félix', 'facil', F, PT, 1999, ('Portugal', 63), ['Félix'],
     'Costó 126 millones de euros con 19 años y ese mismo 2019 ganó el Golden Boy al mejor jugador joven de Europa.',
     [c('s-l-benfica', 2018, 2019), c('atletico', 2019, 2024), cedido('chelsea', 2023, 2023), cedido('barcelona', 2023, 2024), c('chelsea', 2024, 2025),
      cedido('milan', 2025, 2025), c('al-nassr', 2025, 2026)]),
    # ── Normal ──
    ('Mike Maignan', 'normal', P, FR, 1995, ('Francia', 53), ['Maignan'],
     'Nació en la Guayana Francesa; en la liga que ganó el Lille en 2021 dejó la portería a cero en 21 partidos.',
     [c('lille-osc', 2015, 2021), c('milan', 2021, 2026)]),
    ('Emiliano Martínez', 'normal', P, AR, 1992, ('Argentina', 71), ['Dibu Martínez', 'Dibu'],
     'En la final del Mundial 2022 le sacó un mano a mano a Kolo Muani en el 123 y después paró un penalti en la tanda.',
     [c('arsenal', 2012, 2020), cedido('sheffield-wednesday', 2013, 2014), cedido('wolverhampton-wanderers-f-c', 2015, 2016), cedido('getafe', 2017, 2018),
      cedido('reading', 2019, 2019), c('aston-villa', 2020, 2026), c('chelsea', 2026, 2026)]),
    ('Rúben Dias', 'normal', D, PT, 1997, ('Portugal', 85), ['Dias'],
     'En 2021 fue elegido mejor jugador de Inglaterra por la prensa: el primer defensa que lo ganaba desde 1989.',
     [c('s-l-benfica', 2017, 2020), c('manchester-city', 2020, 2026)]),
    ('Kyle Walker', 'normal', D, EN, 1990, ('Inglaterra', 96), ['Walker'],
     'En la Champions de 2019 acabó de portero contra el Atalanta, tras la expulsión de Bravo, y paró una falta.',
     [c('sheffield-united', 2008, 2009), c('tottenham-hotspur', 2009, 2017), cedido('sheffield-united', 2009, 2010), cedido('qpr', 2010, 2011), cedido('aston-villa', 2011, 2011),
      c('manchester-city', 2017, 2025), cedido('milan', 2025, 2025), c('burnley', 2025, 2026)]),
    ('Andrew Robertson', 'normal', D, ('Escocia', '🏴󠁧󠁢󠁳󠁣󠁴󠁿'), 1994, ('Escocia', 103), ['Robertson', 'Andy Robertson'],
     "Con 18 años jugaba a tiempo parcial en el Queen's Park y atendía el teléfono de venta de entradas en Hampden Park.",
     [c('queens-park', 2012, 2013), c('dundee-united', 2013, 2014), c('hull-city', 2014, 2017), c('liverpool', 2017, 2026), c('tottenham-hotspur', 2026, 2026)]),
    ('Declan Rice', 'normal', M, EN, 1999, ('Inglaterra', 82), ['Rice'],
     'En 2025 le marcó dos faltas directas al Real Madrid: nadie lo había hecho en una eliminatoria de la Champions.',
     [c('west-ham-united', 2017, 2023), c('arsenal', 2023, 2026)]),
    ('Jorginho', 'normal', M, IT, 1991, ('Italia', 57), ['Jorge Luiz Frello', 'Jorginho Frello'],
     'Nacido en Brasil e internacional con Italia, fue el primero en marcar de penalti diez goles seguidos en la Premier League.',
     [c('hellas-verona', 2010, 2014), cedido('sambonifacese', 2010, 2011), c('ssc-napoli', 2014, 2018), c('chelsea', 2018, 2023), c('arsenal', 2023, 2025), c('flamengo', 2025, 2026)]),
    ('Bernardo Silva', 'normal', M, PT, 1994, ('Portugal', 116), ['Bernardo'],
     'Fue el mejor jugador de la primera Liga de Naciones, en 2019: dio el pase del gol de la final.',
     [c('s-l-benfica', 2013, 2015), cedido('monaco', 2014, 2015), c('monaco', 2015, 2017), c('manchester-city', 2017, 2026), c('real-madrid', 2026, 2026)]),
    ('Joshua Kimmich', 'normal', M, DE, 1995, ('Alemania', 118), ['Kimmich'],
     'Es capitán de Alemania desde septiembre de 2024, tras la retirada de Gündoğan de la selección.',
     [c('rb-leipzig', 2013, 2015), c('fc-bayern-munich', 2015, 2026)]),
    ('Son Heung-min', 'normal', F, ('Corea del Sur', '🇰🇷'), 1992, ('Corea del Sur', 153), ['Son'],
     'Es el jugador con más goles y con más partidos de la historia de la selección de Corea del Sur.',
     [c('hamburger-sv', 2010, 2013), c('bayer-04-leverkusen', 2013, 2015), c('tottenham-hotspur', 2015, 2025), c('los-angeles', 2025, 2026)]),
    ('Sadio Mané', 'normal', F, ('Senegal', '🇸🇳'), 1992, ('Senegal', 134), ['Mané'],
     'Tiene el hat-trick más rápido de la Premier League: 2 minutos y 56 segundos, con el Southampton en 2015.',
     [c('fc-metz', 2011, 2012), c('fc-red-bull-salzburg', 2012, 2014), c('southampton', 2014, 2016), c('liverpool', 2016, 2022), c('fc-bayern-munich', 2022, 2023),
      c('al-nassr', 2023, 2026)]),
    ('Paulo Dybala', 'normal', F, AR, 1993, ('Argentina', 40), ['Dybala', 'La Joya'],
     'Celebra los goles con la «máscara» del gladiador: un mensaje, según contó él mismo, más que una celebración.',
     [c('instituto-atletico-central-cordoba', 2011, 2012), c('palermo-fc', 2012, 2015), c('juventus', 2015, 2022), c('as-roma', 2022, 2026)]),
    ('Pierre-Emerick Aubameyang', 'normal', F, ('Gabón', '🇬🇦'), 1989, ('Gabón', 86), ['Aubameyang'],
     'En 2015 fue el primero en marcar en los seis primeros partidos de una Bundesliga, y siguió hasta los ocho.',
     [cedido('dijon', 2008, 2009), cedido('lille-osc', 2009, 2010), cedido('monaco', 2010, 2011), c('as-saint-etienne', 2011, 2013), c('borussia-dortmund', 2013, 2018),
      c('arsenal', 2018, 2022), c('barcelona', 2022, 2022), c('chelsea', 2022, 2023), c('olympique-de-marsella', 2023, 2024), c('al-qadsiah', 2024, 2025),
      c('olympique-de-marsella', 2025, 2026), c('deportivo-de-a-coruna', 2026, 2026)]),
    # ── Difícil ──
    ('Salvatore Sirigu', 'dificil', P, IT, 1987, ('Italia', 28), ['Sirigu'],
     'Con el PSG fue elegido mejor portero de la liga francesa dos años seguidos, en 2013 y 2014.',
     [c('palermo-fc', 2006, 2011), cedido('cremonese', 2007, 2008), cedido('ancona', 2008, 2009), c('psg', 2011, 2017), cedido('sevilla', 2016, 2017),
      cedido('atletico-osasuna', 2017, 2017), c('torino', 2017, 2021), c('genoa-cfc', 2021, 2022), c('fatih-karagumruk', 2024, 2024), c('palermo-fc', 2024, 2025)]),
    ('Gregor Kobel', 'dificil', P, CH, 1997, ('Suiza', 31), ['Kobel'],
     'En el Mundial 2026 paró un penalti decisivo a Colombia y Suiza llegó a cuartos por primera vez desde 1954.',
     [c('tsg-hoffenheim', 2016, 2020), cedido('fc-augsburg', 2019, 2019), cedido('vfb-stuttgart', 2019, 2020), c('vfb-stuttgart', 2020, 2021), c('borussia-dortmund', 2021, 2026)]),
    ('Leonardo Bonucci', 'dificil', D, IT, 1987, ('Italia', 121), ['Bonucci'],
     'Marcó en la final de la Eurocopa 2020 con 34 años y 71 días: el goleador más veterano de una final.',
     [c('inter', 2005, 2009), cedido('treviso', 2007, 2009), cedido('pisa-sc', 2009, 2009), c('bari', 2009, 2010), c('juventus', 2010, 2017), c('milan', 2017, 2018),
      c('juventus', 2018, 2023), c('union-berlin', 2023, 2024), c('fenerbahce-istanbul', 2024, 2024)]),
    ('Milan Škriniar', 'dificil', D, ('Eslovaquia', '🇸🇰'), 1995, ('Eslovaquia', 92), ['Škriniar', 'Skriniar'],
     'Es capitán del Fenerbahçe y de la selección de Eslovaquia, y antes lo fue del Inter.',
     [c('msk-zilina', 2012, 2016), c('sampdoria', 2016, 2017), c('inter', 2017, 2023), c('psg', 2023, 2025), cedido('fenerbahce-istanbul', 2025, 2025),
      c('fenerbahce-istanbul', 2025, 2026)]),
    ('Manuel Akanji', 'dificil', D, CH, 1995, ('Suiza', 92), ['Akanji'],
     'Su hermana Sarah también fue futbolista, en el Winterthur, y es política en Suiza.',
     [c('fc-winterthur', 2014, 2015), c('fc-basel', 2015, 2018), c('borussia-dortmund', 2018, 2022), c('manchester-city', 2022, 2026), cedido('inter', 2025, 2026),
      c('inter', 2026, 2026)]),
    ('Raphaël Guerreiro', 'dificil', D, PT, 1993, ('Portugal', 65), ['Guerreiro'],
     'Nacido en Francia, de padre portugués y madre francesa, ganó con Portugal la Eurocopa 2016 en Francia.',
     [c('stade-malherbe-caen', 2012, 2013), c('f-c-lorient', 2013, 2016), c('borussia-dortmund', 2016, 2023), c('fc-bayern-munich', 2023, 2026)]),
    ('Aleksandar Kolarov', 'dificil', D, RS, 1985, ('Serbia', 94), ['Kolarov'],
     'Es el segundo jugador de la historia que marcó con los dos equipos en el derbi de Roma.',
     [c('cukaricki', 2004, 2006), c('ofk-beograd', 2006, 2007), c('lazio', 2007, 2010), c('manchester-city', 2010, 2017), c('as-roma', 2017, 2020), c('inter', 2020, 2022)]),
    ('Marco Verratti', 'dificil', M, IT, 1992, ('Italia', 55), ['Verratti'],
     'Llegó al PSG desde la segunda división italiana y ganó nueve ligas francesas, un récord cuando se marchó.',
     [c('pescara', 2008, 2012), c('psg', 2012, 2023), c('al-arabi-sc', 2023, 2025), c('al-duhail', 2025, 2026)]),
    ('Henrikh Mkhitaryan', 'dificil', M, ('Armenia', '🇦🇲'), 1989, ('Armenia', 95), ['Mkhitaryan'],
     'Fue el primer armenio en ganar un gran título europeo: la Europa League de 2017, con gol suyo en la final.',
     [c('pyunik', 2006, 2009), c('metalurg-donetsk', 2009, 2010), c('shakhtar-donetsk', 2010, 2013), c('borussia-dortmund', 2013, 2016), c('man-utd', 2016, 2018),
      c('arsenal', 2018, 2020), cedido('as-roma', 2019, 2020), c('as-roma', 2020, 2022), c('inter', 2022, 2026)]),
    ('Hakan Çalhanoğlu', 'dificil', M, TR, 1994, ('Turquía', 110), ['Çalhanoğlu', 'Calhanoglu'],
     'En 2023 igualó a Şükrü Gülesin como máximo goleador turco de la Serie A, con 36 goles.',
     [c('karlsruher-sc', 2011, 2013), c('hamburger-sv', 2013, 2014), c('bayer-04-leverkusen', 2014, 2017), c('milan', 2017, 2021), c('inter', 2021, 2026)]),
    ('Olivier Giroud', 'dificil', F, FR, 1986, ('Francia', 137), ['Giroud'],
     'Ganó el premio Puskás al mejor gol de 2017 por uno de «escorpión» al Crystal Palace.',
     [c('grenoble', 2005, 2008), cedido('istres', 2007, 2008), c('tours', 2008, 2010), c('montpellier-herault', 2010, 2012), cedido('tours', 2010, 2010), c('arsenal', 2012, 2018),
      c('chelsea', 2018, 2021), c('milan', 2021, 2024), c('los-angeles', 2024, 2025), c('lille-osc', 2025, 2026)]),
    ('Jamie Vardy', 'dificil', F, EN, 1987, ('Inglaterra', 26), ['Vardy'],
     'El Leicester lo fichó del fútbol no profesional; el año que ganaron la Premier marcó en 11 jornadas seguidas.',
     [c('fc-halifax-town', 2010, 2011), c('fleetwood-town', 2011, 2012), c('leicester-city', 2012, 2025), c('cremonese', 2025, 2026), c('burnley', 2026, 2026)]),
    ('Ciro Immobile', 'dificil', F, IT, 1990, ('Italia', 57), ['Immobile'],
     'En 2020 ganó la Bota de Oro con 36 goles e igualó el récord de Higuaín en una temporada de la Serie A.',
     [c('juventus', 2009, 2012), cedido('siena', 2010, 2011), cedido('grosseto', 2011, 2011), cedido('pescara', 2011, 2012), c('genoa-cfc', 2012, 2013), c('torino', 2013, 2014),
      c('borussia-dortmund', 2014, 2016), cedido('sevilla', 2015, 2016), cedido('torino', 2016, 2016), c('lazio', 2016, 2024), c('besiktas-j-k', 2024, 2025),
      c('bologna-f-c-1909', 2025, 2026), c('paris-fc', 2026, 2026)]),
    # ── Leyenda ──
    ('Angelo Peruzzi', 'leyenda', P, IT, 1970, ('Italia', 31), ['Peruzzi'],
     'Fue portero titular de Italia en la Eurocopa 1996 y campeón del mundo en 2006 como suplente de Buffon.',
     [c('as-roma', 1987, 1991), cedido('hellas-verona', 1989, 1990), c('juventus', 1991, 1999), c('inter', 1999, 2000), c('lazio', 2000, 2007)]),
    ('Jürgen Kohler', 'leyenda', D, DE, 1965, ('Alemania', 105), ['Kohler'],
     'Ganó con Alemania el Mundial de 1990 y la Eurocopa de 1996.',
     [c('waldhof-mannheim', 1983, 1987), c('1-fc-koln', 1987, 1989), c('fc-bayern-munich', 1989, 1991), c('juventus', 1991, 1995), c('borussia-dortmund', 1995, 2002)]),
    ('Ciro Ferrara', 'leyenda', D, IT, 1967, ('Italia', 49), ['Ferrara'],
     'Napolitano de nacimiento, sumó 500 partidos de liga justos: 247 con el Nápoles y 253 con la Juventus.',
     [c('ssc-napoli', 1984, 1994), c('juventus', 1994, 2005)]),
    ('Siniša Mihajlović', 'leyenda', D, RS, 1969, ('Yugoslavia', 63), ['Mihajlović', 'Mihajlovic'],
     'Marcó 28 goles de falta en la Serie A, un récord, y tres de ellos en el mismo partido, a la Sampdoria en 1998.',
     [c('borovo', 1986, 1988), c('vojvodina', 1988, 1990), c('fk-crvena-zvezda', 1990, 1992), c('as-roma', 1992, 1994), c('sampdoria', 1994, 1998), c('lazio', 1998, 2004),
      c('inter', 2004, 2006)]),
    ('Stuart Pearce', 'leyenda', D, EN, 1962, ('Inglaterra', 78), ['Pearce', 'Psycho'],
     'Le llamaban «Psycho»; con 37 años y 137 días fue el tercer jugador de campo más veterano de Inglaterra.',
     [c('coventry-city', 1983, 1985), c('nottingham-forest', 1985, 1997), c('newcastle-united', 1997, 1999), c('west-ham-united', 1999, 2001), c('manchester-city', 2001, 2002)]),
    ('Didier Deschamps', 'leyenda', M, FR, 1968, ('Francia', 103), ['Deschamps'],
     'Como capitán levantó la Champions, el Mundial y la Eurocopa: antes que él solo lo había hecho Beckenbauer.',
     [c('fc-nantes', 1985, 1989), c('olympique-de-marsella', 1989, 1994), cedido('fc-girondins-de-burdeos', 1990, 1991), c('juventus', 1994, 1999), c('chelsea', 1999, 2000),
      c('valencia', 2000, 2001)]),
    ('Zvonimir Boban', 'leyenda', M, ('Croacia', '🇭🇷'), 1968, ('Croacia', 49), ['Boban'],
     'Tras retirarse acabó la carrera de Historia, con una tesina sobre el cristianismo en el Imperio romano.',
     [c('gnk-dinamo-zagreb', 1985, 1991), c('milan', 1991, 2001), cedido('bari', 1991, 1992), cedido('rc-celta-de-vigo', 2001, 2001)]),
    ('Paul Gascoigne', 'leyenda', M, EN, 1967, ('Inglaterra', 57), ['Gascoigne', 'Gazza'],
     'En 1996 le dio una liga al Rangers con un hat-trick al Aberdeen, con dos goles en jugada individual.',
     [c('newcastle-united', 1985, 1988), c('tottenham-hotspur', 1988, 1992), c('lazio', 1992, 1995), c('rangers', 1995, 1998), c('middlesbrough', 1998, 2000),
      c('everton-f-c', 2000, 2002), c('burnley', 2002, 2002)]),
    ('Gianfranco Zola', 'leyenda', F, IT, 1966, ('Italia', 35), ['Zola'],
     'En 1997 la prensa lo eligió mejor jugador de Inglaterra sin haber jugado la temporada entera: es el único caso.',
     [c('nuorese', 1984, 1986), c('sef-torres', 1986, 1989), c('ssc-napoli', 1989, 1993), c('parma', 1993, 1996), c('chelsea', 1996, 2003), c('cagliari', 2003, 2005)]),
    ('Gianluca Vialli', 'leyenda', F, IT, 1964, ('Italia', 59), ['Vialli'],
     'Con 33 años, como jugador y entrenador del Chelsea, ganó la Recopa de 1998: el técnico más joven con un título europeo hasta 2011.',
     [c('cremonese', 1980, 1984), c('sampdoria', 1984, 1992), c('juventus', 1992, 1996), c('chelsea', 1996, 1999)]),
    ('Rudi Völler', 'leyenda', F, DE, 1960, ('Alemania', 90), ['Völler', 'Voller'],
     'Jugó dos finales del Mundial, en 1986 y 1990, y llegó a otra como seleccionador de Alemania en 2002.',
     [c('kickers-offenbach', 1977, 1980), c('tsv-1860-munich', 1980, 1982), c('werder-bremen', 1982, 1987), c('as-roma', 1987, 1992), c('olympique-de-marsella', 1992, 1994),
      c('bayer-04-leverkusen', 1994, 1996)]),
]

def slug(s):
    s = s.replace('ø', 'o').replace('Ø', 'O').replace('ı', 'i')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


q = lambda s: 'null' if s is None else "'" + str(s).replace("'", "''") + "'"
arr = lambda xs: "'{" + ','.join('"' + x.replace('"', '\\"').replace("'", "''") + '"' for x in xs) + "}'::text[]"


def ids():
    return [slug(f[0]) for f in FUTBOLISTAS]


# Media a mano (lo mejor de su carrera; misma escala que src/data/medias.js, donde también está)
MEDIA = {
    'gianluigi-donnarumma': 89, 'ederson': 87, 'achraf-hakimi': 88, 'theo-hernandez': 85, 'david-alaba': 85, 'joao-cancelo': 85, 'trent-alexander-arnold': 86,
    'martin-odegaard': 85, 'philippe-coutinho': 84, 'ilkay-gundogan': 85, 'arda-guler': 82, 'ousmane-dembele': 90, 'joao-felix': 81,
    'mike-maignan': 85, 'emiliano-martinez': 85, 'ruben-dias': 87, 'kyle-walker': 84, 'andrew-robertson': 84, 'declan-rice': 87, 'jorginho': 83,
    'bernardo-silva': 87, 'joshua-kimmich': 87, 'son-heung-min': 87, 'sadio-mane': 88, 'paulo-dybala': 85, 'pierre-emerick-aubameyang': 85,
    'salvatore-sirigu': 80, 'gregor-kobel': 82, 'leonardo-bonucci': 86, 'milan-skriniar': 83, 'manuel-akanji': 83, 'raphael-guerreiro': 80,
    'aleksandar-kolarov': 81, 'marco-verratti': 86, 'henrikh-mkhitaryan': 83, 'hakan-calhanoglu': 85, 'olivier-giroud': 82, 'jamie-vardy': 83, 'ciro-immobile': 84,
    'angelo-peruzzi': 87, 'jurgen-kohler': 88, 'ciro-ferrara': 86, 'sinisa-mihajlovic': 87, 'stuart-pearce': 86, 'didier-deschamps': 88, 'zvonimir-boban': 88,
    'paul-gascoigne': 89, 'gianfranco-zola': 89, 'gianluca-vialli': 89, 'rudi-voller': 89,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 9 (22 dic 2026): 50 futbolistas (7 porteros, 17 defensas, 14 centrocampistas, 12 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_9.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_9.md).')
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
