"""Lote 14 (29 dic 2026): 50 futbolistas (9 POR, 19 DEF, 11 MC, 11 DEL), 3 españoles.

A petición del usuario: «haz otra tanda de jugadores».
A mano, como los lotes 2-13: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 29 dic 2026 (fuentes y decisiones en verificacion_lote_14.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_14.py > db/migraciones/124_lote_14.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'ujpest': ('Újpest', 'UJP', 'Hungary', 'Ujpest'),
    'arsenal-de-sarandi': ('Arsenal de Sarandí', 'ARS', 'Argentina', 'Arsenal de Sarandi'),
    'eupen': ('Eupen', 'EUP', 'Belgium', 'Eupen'),
    'colon': ('Colón', 'COL', 'Argentina', 'Colon'),
    'fuenlabrada': ('Fuenlabrada', 'FUE', 'Spain', 'Fuenlabrada'),
    'nueva-chicago': ('Nueva Chicago', 'NCH', 'Argentina', 'Nueva Chicago'),
    'gimnasia-la-plata': ('Gimnasia La Plata', 'GEL', 'Argentina', 'Gimnasia La Plata'),
    'al-shabab-dubai': ('Al-Shabab Dubái', 'SHA', 'United Arab Emirates', None),
    'gremio-prudente': ('Grêmio Prudente', 'GRP', 'Brazil', None),
    'criciuma': ('Criciúma', 'CRI', 'Brazil', 'Criciuma'),
    'sampaio-correa': ('Sampaio Corrêa', 'SAM', 'Brazil', 'Sampaio Correa'),
    'amanat-baghdad': ('Amanat Bagdad', 'AMA', 'Iraq', None),
    'catania': ('Catania', 'CAT', 'Italy', 'Catania'),
    'metalist-jarkov': ('Metalist Járkov', 'MET', 'Ukraine', 'Metalist Kharkiv'),
    'hnk-gorica': ('HNK Gorica', 'GOR', 'Croatia', 'Gorica'),
    'st-pauli': ('St. Pauli', 'STP', 'Germany', 'St Pauli'),
    'crotone': ('Crotone', 'CRO', 'Italy', 'Crotone'),
    'concord': ('Concord', 'CON', 'Nigeria', None),
    'julius-berger': ('Julius Berger', 'JUL', 'Nigeria', None),
    'zamalek': ('Zamalek', 'ZAM', 'Egypt', 'Zamalek'),
    'busan-ipark': ("Busan I'Cons", 'BUS', 'South Korea', None),
    'al-wehdat': ('Al-Wehdat', 'WEH', 'Jordan', 'Al Wehdat'),
    'al-najma': ('Al-Najma', 'NAJ', 'Bahrain', None),
    'dnipro': ('Dnipro', 'DNI', 'Ukraine', 'Dnipro'),
    'zorya': ('Zorya Lugansk', 'ZOR', 'Ukraine', 'Zorya'),
    'gyeongju-khnp': ('Gyeongju KHNP', 'GYE', 'South Korea', None),
    'jeonbuk': ('Jeonbuk Hyundai', 'JEO', 'South Korea', 'Jeonbuk'),
    'shrewsbury-town': ('Shrewsbury Town', 'SHR', 'England', 'Shrewsbury'),
    'blackpool': ('Blackpool', 'BLP', 'England', 'Blackpool'),
    'svendborg': ('Svendborg', 'SVE', 'Denmark', None),
    'aalesund': ('Aalesund', 'AAL', 'Norway', 'Aalesund'),
    'apoel': ('APOEL', 'APO', 'Cyprus', 'APOEL'),
    'deportivo-rionegro': ('Deportivo Rionegro', 'RIO', 'Colombia', None),
    'spal': ('SPAL', 'SPA', 'Italy', 'SPAL'),
    'bhayangkara': ('Bhayangkara', 'BHA', 'Indonesia', 'Bhayangkara'),
    'ksc-lokeren': ('KSC Lokeren', 'LOK', 'Belgium', 'Lokeren'),
    'patro-eisden': ('Patro Eisden', 'PAT', 'Belgium', 'Patro Eisden'),
    'sydney-united': ('Sydney United', 'SYU', 'Australia', 'Sydney United'),
    'hangzhou': ('Hangzhou Greentown', 'HAN', 'China', 'Zhejiang'),
    'jamshedpur': ('Jamshedpur', 'JAM', 'India', 'Jamshedpur'),
    'albinoleffe': ('AlbinoLeffe', 'ALB', 'Italy', 'AlbinoLeffe'),
    'platense': ('Platense', 'PLA', 'Argentina', 'Platense'),
    'baniyas': ('Baniyas', 'BAN', 'United Arab Emirates', 'Baniyas'),
    'pune-city': ('Pune City', 'PUN', 'India', 'Pune City'),
    'lumezzane': ('Lumezzane', 'LUM', 'Italy', 'Lumezzane'),
    'adana-demirspor': ('Adana Demirspor', 'ADS', 'Turkey', 'Adana Demirspor'),
    'al-ittifaq': ('Al-Ettifaq', 'ETT', 'Saudi Arabia', 'Al-Ettifaq'),
    'slask-wroclaw': ('Śląsk Wrocław', 'SLA', 'Poland', 'Slask Wroclaw'),
    'legia': ('Legia Varsovia', 'LEG', 'Poland', 'Legia'),
    'lks-lodz': ('ŁKS Łódź', 'LKS', 'Poland', 'LKS Lodz'),
    'beerschot': ('Beerschot', 'BEE', 'Belgium', None),
    'sao-bento': ('São Bento', 'SBE', 'Brazil', 'Sao Bento'),
    'santo-andre': ('Santo André', 'SAN', 'Brazil', 'Santo Andre'),
    'sao-bernardo': ('São Bernardo', 'SBR', 'Brazil', 'Sao Bernardo'),
    'nacional-am': ('Nacional-AM', 'NAM', 'Brazil', 'Nacional AM'),
}

ES, AR, BR, UY = ('España', '🇪🇸'), ('Argentina', '🇦🇷'), ('Brasil', '🇧🇷'), ('Uruguay', '🇺🇾')
FR, DE, IT, PT = ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹'), ('Portugal', '🇵🇹')
NL, BE, DK, RS = ('Países Bajos', '🇳🇱'), ('Bélgica', '🇧🇪'), ('Dinamarca', '🇩🇰'), ('Serbia', '🇷🇸')
EN, SC, NI = ('Inglaterra', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'), ('Escocia', '🏴󠁧󠁢󠁳󠁣󠁴󠁿'), ('Irlanda del Norte', '🇬🇧')
CO, MX, US, CM = ('Colombia', '🇨🇴'), ('México', '🇲🇽'), ('Estados Unidos', '🇺🇸'), ('Camerún', '🇨🇲')
HR, HU, SK, GR, XK = ('Croacia', '🇭🇷'), ('Hungría', '🇭🇺'), ('Eslovaquia', '🇸🇰'), ('Grecia', '🇬🇷'), ('Kosovo', '🇽🇰')
CI, PY, DZ, KR = ('Costa de Marfil', '🇨🇮'), ('Paraguay', '🇵🇾'), ('Argelia', '🇩🇿'), ('Corea del Sur', '🇰🇷')
CH, NO, AU = ('Suiza', '🇨🇭'), ('Noruega', '🇳🇴'), ('Australia', '🇦🇺')
PL, UA, NG = ('Polonia', '🇵🇱'), ('Ucrania', '🇺🇦'), ('Nigeria', '🇳🇬')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Marko Dmitrović', 'facil', P, RS, 1992, ('Serbia', 19), ['Dmitrovic', 'Marko Dmitrovic'],
     'Con el Eibar le marcó un gol de penalti al Atlético en enero de 2021.',
     [c('ujpest', 2013, 2015), c('charlton-athletic', 2015, 2016), cedido('alcorcon', 2015, 2016), c('alcorcon', 2016, 2017),
      c('sd-eibar', 2017, 2021), c('sevilla', 2021, 2024), c('cd-leganes', 2024, 2025), c('rcd-espanyol-de-barcelona', 2025, 2026)]),
    ('Willy Caballero', 'facil', P, AR, 1981, ('Argentina', 5), ['Caballero', 'Wilfredo Caballero'],
     'Con el Málaga estuvo 480 minutos seguidos sin encajar un gol, récord del club.',
     [c('boca-juniors', 2001, 2004), c('elche', 2004, 2011), cedido('arsenal-de-sarandi', 2006, 2006), c('malaga', 2011, 2014),
      c('manchester-city', 2014, 2017), c('chelsea', 2017, 2021), c('southampton', 2021, 2023)]),
    ('Adriano Correia', 'facil', D, BR, 1984, ('Brasil', 17), ['Adriano Correia Claro'],
     'Es ambidiestro y abrió el marcador en la final de la UEFA de 2007, la que el Sevilla ganó al Espanyol en los penaltis.',
     [c('coritiba', 2002, 2004), c('sevilla', 2005, 2010), c('barcelona', 2010, 2016), c('besiktas-j-k', 2016, 2019),
      c('athletico-paranaense', 2019, 2020), c('eupen', 2020, 2021)]),
    ('Cata Díaz', 'facil', D, AR, 1979, ('Argentina', 12), ['Cata Diaz', 'Daniel Díaz', 'Daniel Alberto Díaz'],
     'Su apodo viene de Catamarca, la provincia de Argentina en la que nació.',
     [c('atletico-rosario-central', 1999, 2003), c('cruz-azul', 2003, 2004), c('colon', 2004, 2005), c('boca-juniors', 2005, 2007),
      c('getafe', 2007, 2012), c('atletico', 2012, 2013), c('boca-juniors', 2013, 2016), c('getafe', 2016, 2017), c('fuenlabrada', 2017, 2019),
      c('nueva-chicago', 2019, 2019)]),
    ('Lionel Scaloni', 'facil', D, AR, 1978, ('Argentina', 7), ['Scaloni', 'Lionel Sebastián Scaloni'],
     'Ganó la Liga del 2000 con el Dépor y, como seleccionador, el Mundial de 2022 con Argentina.',
     [c('newell-s-old-boys', 1995, 1996), c('estudiantes-de-la-plata', 1996, 1997), c('deportivo-de-a-coruna', 1998, 2006),
      cedido('west-ham-united', 2006, 2006), c('racing-de-santander', 2006, 2007), c('lazio', 2007, 2013), cedido('rcd-mallorca', 2008, 2009),
      c('atalanta-bc', 2013, 2015)]),
    ('Eric Bailly', 'facil', D, CI, 1994, ('Costa de Marfil', 50), ['Bailly', 'Eric Bertrand Bailly'],
     'Fue el primer fichaje de José Mourinho como entrenador del Manchester United.',
     [c('rcd-espanyol-de-barcelona', 2014, 2015), c('villarreal', 2015, 2016), c('man-utd', 2016, 2023), cedido('olympique-de-marsella', 2022, 2023),
      c('besiktas-j-k', 2023, 2023), c('villarreal', 2023, 2025), c('real-oviedo', 2025, 2026), c('columbus-crew', 2026, 2026)]),
    ('Omar Alderete', 'facil', D, PY, 1996, ('Paraguay', 43), ['Alderete'],
     'Se estrenó como goleador en la Premier con el gol de la victoria del Sunderland en el campo del Nottingham Forest.',
     [c('cerro-porteno', 2016, 2018), cedido('gimnasia-la-plata', 2017, 2018), c('atletico-huracan', 2018, 2019), c('fc-basel', 2019, 2020),
      c('hertha-bsc', 2020, 2023), cedido('valencia', 2021, 2022), cedido('getafe', 2022, 2023), c('getafe', 2023, 2025),
      c('sunderland', 2025, 2026)]),
    ('Marcos Assunção', 'facil', M, BR, 1976, ('Brasil', 11), ['Assuncao', 'Assunção', 'Marcos Assuncao'],
     'En el Betis fue uno de los mejores lanzadores de faltas de la Liga.',
     [c('rio-branco-esporte-clube', 1993, 1995), c('santos-f-c', 1995, 1997), c('flamengo', 1997, 1998), c('santos-f-c', 1998, 1999),
      c('as-roma', 1999, 2002), c('betis', 2002, 2007), c('al-ahli', 2007, 2008), c('al-shabab-dubai', 2008, 2009), c('gremio-prudente', 2009, 2010),
      c('sociedade-esportiva-palmeiras', 2010, 2012), c('santos-f-c', 2013, 2013), c('figueirense', 2014, 2014), c('portuguesa', 2014, 2014),
      c('criciuma', 2015, 2015), c('sampaio-correa', 2016, 2016)]),
    ('Sofiane Feghouli', 'facil', M, DZ, 1989, ('Argelia', 82), ['Feghouli'],
     'En 2014 marcó el primer gol de Argelia en un Mundial desde 1986.',
     [c('grenoble', 2007, 2010), c('valencia', 2010, 2016), cedido('union-deportiva-almeria', 2011, 2011), c('west-ham-united', 2016, 2017),
      c('galatasaray-s-k', 2017, 2022), c('fatih-karagumruk', 2023, 2024), c('amanat-baghdad', 2025, 2025)]),
    ('Papu Gómez', 'facil', M, AR, 1988, ('Argentina', 17), ['Papu Gomez', 'Alejandro Gómez', 'Alejandro Darío Gómez'],
     'Dio 16 asistencias en la Serie A 2019-20 con el Atalanta, récord del torneo hasta 2026.',
     [c('arsenal-de-sarandi', 2005, 2009), c('san-lorenzo-de-almagro', 2009, 2010), c('catania', 2010, 2013), c('metalist-jarkov', 2013, 2014),
      c('atalanta-bc', 2014, 2021), c('sevilla', 2021, 2023), c('ac-monza', 2023, 2024), c('calcio-padova', 2025, 2026)]),
    ('Antony', 'facil', F, BR, 2000, ('Brasil', 16), ['Antony Matheus dos Santos', 'Antony Santos', 'Antony dos Santos'],
     'Ganó con el São Paulo la Copa São Paulo, el gran torneo juvenil de Brasil, y fue elegido el mejor jugador.',
     [c('sao-paulo-fc', 2018, 2020), c('ajax', 2020, 2022), c('man-utd', 2022, 2025), cedido('betis', 2025, 2025), c('betis', 2025, 2026)]),
    ('Ante Budimir', 'facil', F, HR, 1991, ('Croacia', 44), ['Budimir'],
     'Es el máximo goleador de la historia de Osasuna en la Liga.',
     [c('hnk-gorica', 2009, 2010), c('nk-inter-zapresic', 2011, 2013), c('lokomotiva-zagreb', 2013, 2014), c('st-pauli', 2014, 2016),
      cedido('crotone', 2015, 2016), c('sampdoria', 2016, 2018), cedido('crotone', 2017, 2018), c('crotone', 2018, 2019),
      cedido('rcd-mallorca', 2019, 2019), c('rcd-mallorca', 2019, 2021), cedido('atletico-osasuna', 2020, 2021), c('atletico-osasuna', 2021, 2026)]),
    ('Emmanuel Amunike', 'facil', F, NG, 1970, ('Nigeria', 28), ['Amunike', 'Emmanuel Amuneke', 'Amuneke'],
     'En 1994 marcó los dos goles de la final de la Copa África y fue elegido mejor jugador africano.',
     [c('concord', 1990, 1990), c('julius-berger', 1991, 1991), c('zamalek', 1991, 1994), c('sporting-cp', 1994, 1996), c('barcelona', 1996, 2000),
      c('albacete-balompie', 2000, 2002), c('busan-ipark', 2003, 2003), c('al-wehdat', 2003, 2004), c('al-najma', 2005, 2006)]),
    # ── Normal ──
    ('Andriy Lunin', 'normal', P, UA, 1999, ('Ucrania', 16), ['Lunin', 'Andrii Lunin'],
     'Paró dos penaltis en la tanda que eliminó al Manchester City de la Champions en 2024.',
     [c('dnipro', 2016, 2017), c('zorya', 2017, 2018), c('real-madrid', 2018, 2026), cedido('cd-leganes', 2018, 2019),
      cedido('real-oviedo', 2020, 2020)]),
    ('Alphonse Areola', 'normal', P, FR, 1993, ('Francia', 5), ['Areola'],
     'En el Villarreal pasó 620 minutos sin encajar, récord del club, y fue campeón del mundo en 2018 sin haber debutado con Francia.',
     [c('psg', 2013, 2022), cedido('r-c-lens', 2013, 2014), cedido('sc-bastia', 2014, 2015), cedido('villarreal', 2015, 2016),
      cedido('real-madrid', 2019, 2020), cedido('fulham', 2020, 2021), cedido('west-ham-united', 2021, 2022), c('west-ham-united', 2022, 2026)]),
    ('Marc Cucurella', 'normal', D, ES, 1998, ('España', 37), ['Cucurella', 'Marc Cucurella Saseta'],
     'De niño jugaba al fútbol sala en Alella, y ha ganado la Eurocopa de 2024 y el Mundial de 2026.',
     [cedido('sd-eibar', 2018, 2019), cedido('getafe', 2019, 2020), c('getafe', 2020, 2021), c('brighton-hove-albion', 2021, 2022),
      c('chelsea', 2022, 2026), c('real-madrid', 2026, 2026)]),
    ('Dean Huijsen', 'normal', D, ES, 2005, ('España', 10), ['Huijsen'],
     'Fue el goleador más joven del Bournemouth en la Premier League.',
     [c('juventus', 2023, 2024), cedido('as-roma', 2024, 2024), c('afc-bournemouth', 2024, 2025), c('real-madrid', 2025, 2026)]),
    ('Stefan de Vrij', 'normal', D, NL, 1992, ('Países Bajos', 79), ['De Vrij', 'Stefan De Vrij'],
     'Su primer gol con Países Bajos fue en el 1-5 a España del Mundial de 2014.',
     [c('feyenoord-rotterdam', 2009, 2014), c('lazio', 2014, 2018), c('inter', 2018, 2026), c('panathinaikos', 2026, 2026)]),
    ('Kim Min-jae', 'normal', D, KR, 1996, ('Corea del Sur', 87), ['Kim Min Jae', 'Min-jae Kim'],
     'En su único año en el Nápoles ganó la liga y el premio al mejor defensa de la Serie A.',
     [c('gyeongju-khnp', 2016, 2016), c('jeonbuk', 2017, 2018), c('beijing-guoan', 2019, 2021), c('fenerbahce-istanbul', 2021, 2022),
      c('ssc-napoli', 2022, 2023), c('fc-bayern-munich', 2023, 2026)]),
    ('Ricardo Rodríguez', 'normal', D, CH, 1992, ('Suiza', 150), ['Ricardo Rodriguez'],
     'Con el Wolfsburgo marcó de penalti al Real Madrid en los cuartos de la Champions de 2016.',
     [c('fc-zurich', 2010, 2012), c('vfl-wolfsburg', 2012, 2017), c('milan', 2017, 2020), cedido('psv-eindhoven', 2020, 2020),
      c('torino', 2020, 2024), c('betis', 2024, 2026)]),
    ('Enzo Fernández', 'normal', M, AR, 2001, ('Argentina', 53), ['Enzo Fernandez'],
     'Es el primer futbolista que ha protagonizado dos traspasos de más de 100 millones de libras.',
     [c('atletico-river-plate', 2019, 2022), cedido('defensa-y-justicia', 2020, 2021), c('s-l-benfica', 2022, 2023), c('chelsea', 2023, 2026),
      c('manchester-city', 2026, 2026)]),
    ('Vitinha', 'normal', M, PT, 2000, ('Portugal', 49), ['Vítor Ferreira', 'Vitor Machado Ferreira'],
     'Tiene el récord de pases en una sola edición de la Champions, con 1.602.',
     [c('porto', 2019, 2022), cedido('wolverhampton-wanderers-f-c', 2020, 2021), c('psg', 2022, 2026)]),
    ('Florian Wirtz', 'normal', M, DE, 2003, ('Alemania', 50), ['Wirtz'],
     'Marcó un triplete al Werder el día que el Leverkusen ganó su primera Bundesliga.',
     [c('bayer-04-leverkusen', 2020, 2025), c('liverpool', 2025, 2026)]),
    ('Luis Díaz', 'normal', F, CO, 1997, ('Colombia', 79), ['Luis Diaz', 'Lucho Díaz', 'Luis Fernando Díaz'],
     'Se formó en la escuela de fútbol de su padre y fue máximo goleador de la Copa América de 2021, igualado con Messi.',
     [c('barranquilla-fc', 2016, 2017), c('atletico-junior', 2017, 2019), c('porto', 2019, 2022), c('liverpool', 2022, 2025),
      c('fc-bayern-munich', 2025, 2026)]),
    ('Randal Kolo Muani', 'normal', F, FR, 1998, ('Francia', 32), ['Kolo Muani'],
     'Marcó 26 goles en 50 partidos con el Eintracht y el PSG pagó 75 millones por él.',
     [c('fc-nantes', 2018, 2022), cedido('us-boulogne', 2019, 2020), c('eintracht-frankfurt', 2022, 2023), c('psg', 2023, 2026),
      cedido('juventus', 2025, 2025), cedido('tottenham-hotspur', 2025, 2026), c('juventus', 2026, 2026)]),
    # ── Difícil ──
    ('Joe Hart', 'dificil', P, EN, 1987, ('Inglaterra', 75), ['Hart', 'Charles Joseph John Hart'],
     'Ganó cuatro Guantes de Oro de la Premier League con el Manchester City.',
     [c('shrewsbury-town', 2003, 2006), c('manchester-city', 2006, 2018), cedido('tranmere-rovers', 2007, 2007), cedido('blackpool', 2007, 2007),
      cedido('birmingham-city-fc', 2009, 2010), cedido('torino', 2016, 2017), cedido('west-ham-united', 2017, 2018), c('burnley', 2018, 2020),
      c('celtic', 2021, 2024)]),
    ('Thomas Sørensen', 'dificil', P, DK, 1976, ('Dinamarca', 101), ['Sorensen', 'Thomas Sorensen'],
     'Con el Sunderland le paró un penalti a Alan Shearer en los últimos minutos del derbi contra el Newcastle.',
     [cedido('vejle', 1995, 1997), cedido('svendborg', 1997, 1998), c('sunderland', 1998, 2003), c('aston-villa', 2003, 2008),
      c('stoke-city', 2008, 2015), c('melbourne-city', 2015, 2017)]),
    ('John Arne Riise', 'dificil', D, NO, 1980, ('Noruega', 110), ['Riise'],
     'En la final de la Copa de la Liga inglesa de 2005 marcó a los 45 segundos.',
     [c('aalesund', 1996, 1998), c('monaco', 1998, 2001), c('liverpool', 2001, 2008), c('as-roma', 2008, 2011), c('fulham', 2011, 2014),
      c('apoel', 2014, 2015), c('odisha-fc', 2015, 2016), c('aalesund', 2016, 2016), c('chennaiyin', 2016, 2017)]),
    ('Iván Córdoba', 'dificil', D, CO, 1976, ('Colombia', 73), ['Ivan Cordoba', 'Iván Ramiro Córdoba'],
     'Fue el capitán y marcó el único gol de la final de la Copa América de 2001, la primera que ganó Colombia.',
     [c('deportivo-rionegro', 1993, 1995), c('atletico-nacional', 1996, 1998), c('san-lorenzo-de-almagro', 1998, 2000), c('inter', 2000, 2012)]),
    ('Naldo', 'dificil', D, BR, 1982, ('Brasil', 4), ['Ronaldo Aparecido Rodrigues', 'Naldo Rodrigues'],
     'En 2006 marcó tres goles en un partido de la Bundesliga siendo defensa central.',
     [c('rs-futebol', 2002, 2004), c('esporte-clube-juventude', 2004, 2005), c('werder-bremen', 2005, 2012), c('vfl-wolfsburg', 2012, 2016),
      c('schalke-04', 2016, 2019), c('monaco', 2019, 2020)]),
    ('Gary Cahill', 'dificil', D, EN, 1985, ('Inglaterra', 61), ['Cahill'],
     'Su primer gol en la Premier fue una chilena en el derbi contra el Birmingham.',
     [c('aston-villa', 2004, 2008), cedido('burnley', 2004, 2005), cedido('sheffield-united', 2007, 2007), c('bolton', 2008, 2012),
      c('chelsea', 2012, 2019), c('crystal-palace', 2019, 2021), c('afc-bournemouth', 2021, 2022)]),
    ('Daniel Van Buyten', 'dificil', D, BE, 1978, ('Bélgica', 83), ['Van Buyten'],
     'Lo llamaban «Big Dan» por su altura y su fuerza en el juego aéreo.',
     [c('charleroi', 1998, 1999), c('standard-lieja', 1999, 2001), c('olympique-de-marsella', 2001, 2004), cedido('manchester-city', 2004, 2004),
      c('hamburger-sv', 2004, 2006), c('fc-bayern-munich', 2006, 2014)]),
    ('Zé Roberto', 'dificil', M, BR, 1974, ('Brasil', 84), ['Ze Roberto', 'José Roberto da Silva Júnior'],
     'Siguió jugando hasta los 43 años y en 2015 levantó la Copa de Brasil como capitán del Palmeiras.',
     [c('portuguesa', 1994, 1996), c('real-madrid', 1997, 1997), c('flamengo', 1998, 1998), c('bayer-04-leverkusen', 1998, 2002),
      c('fc-bayern-munich', 2002, 2006), cedido('santos-f-c', 2006, 2007), cedido('fc-bayern-munich', 2007, 2009), c('hamburger-sv', 2009, 2011),
      c('al-gharafa', 2011, 2012), c('gremio', 2012, 2014), c('sociedade-esportiva-palmeiras', 2015, 2017)]),
    ('Radja Nainggolan', 'dificil', M, BE, 1988, ('Bélgica', 30), ['Nainggolan'],
     'Tras morir su madre se tatuó en la espalda dos alas con las fechas de su vida.',
     [c('piacenza', 2006, 2010), cedido('cagliari', 2010, 2010), c('cagliari', 2010, 2014), cedido('as-roma', 2014, 2014), c('as-roma', 2014, 2018),
      c('inter', 2018, 2021), cedido('cagliari', 2019, 2020), cedido('cagliari', 2021, 2021), c('royal-antwerp', 2021, 2022), c('spal', 2023, 2023),
      c('bhayangkara', 2023, 2024), c('ksc-lokeren', 2025, 2026), c('patro-eisden', 2026, 2026)]),
    ('Tim Cahill', 'dificil', M, AU, 1979, ('Australia', 108), ['Timothy Cahill'],
     'Es el máximo goleador de la historia de Australia, con 50 goles.',
     [c('sydney-united', 1997, 1997), c('millwall', 1997, 2004), c('everton-f-c', 2004, 2012), c('ny-red-bulls', 2012, 2015),
      c('shanghai-greenland', 2015, 2016), c('hangzhou', 2016, 2016), c('melbourne-city', 2016, 2017), c('millwall', 2018, 2018),
      c('jamshedpur', 2018, 2019)]),
    ('Filippo Inzaghi', 'dificil', F, IT, 1973, ('Italia', 57), ['Inzaghi', 'Pippo Inzaghi'],
     'Tiene el récord de tripletes en la Serie A, con diez, y marcó los dos goles del Milan en la final de la Champions de 2007.',
     [c('piacenza', 1991, 1995), cedido('albinoleffe', 1992, 1993), cedido('hellas-verona', 1993, 1994), c('parma', 1995, 1996),
      c('atalanta-bc', 1996, 1997), c('juventus', 1997, 2001), c('milan', 2001, 2012)]),
    ('David Trezeguet', 'dificil', F, FR, 1977, ('Francia', 71), ['Trezeguet'],
     'Marcó el gol de oro que dio a Francia la Eurocopa del 2000.',
     [c('platense', 1994, 1995), c('monaco', 1995, 2000), c('juventus', 2000, 2010), c('hercules', 2010, 2011), c('baniyas', 2011, 2011),
      c('atletico-river-plate', 2012, 2013), c('newell-s-old-boys', 2013, 2014), c('pune-city', 2014, 2014)]),
    ('Mario Balotelli', 'dificil', F, IT, 1990, ('Italia', 36), ['Balotelli'],
     'Ganó el Golden Boy en 2010 y metió a Italia en la final de la Eurocopa de 2012 con dos goles a Alemania.',
     [c('lumezzane', 2006, 2006), c('inter', 2007, 2010), c('manchester-city', 2010, 2013), c('milan', 2013, 2014), c('liverpool', 2014, 2016),
      cedido('milan', 2015, 2016), c('ogc-niza', 2016, 2019), c('olympique-de-marsella', 2019, 2019), c('brescia', 2019, 2020),
      c('ac-monza', 2020, 2021), c('adana-demirspor', 2021, 2022), c('fc-sion', 2022, 2023), c('adana-demirspor', 2023, 2024),
      c('genoa-cfc', 2024, 2025), c('al-ittifaq', 2026, 2026)]),
    # ── Leyenda ──
    ('Toni Schumacher', 'leyenda', P, DE, 1954, ('Alemania', 76), ['Schumacher', 'Harald Schumacher'],
     'Paró dos penaltis a Francia en 1982, en la primera tanda de la historia de los Mundiales.',
     [c('1-fc-koln', 1972, 1987), c('schalke-04', 1987, 1988), c('fenerbahce-istanbul', 1988, 1991), c('fc-bayern-munich', 1991, 1992),
      c('borussia-dortmund', 1995, 1996)]),
    ('Jan Tomaszewski', 'leyenda', P, PL, 1948, ('Polonia', 63), ['Tomaszewski'],
     'En 1974 fue el primer portero que paró dos penaltis en un mismo Mundial.',
     [c('slask-wroclaw', 1967, 1970), c('legia', 1970, 1972), c('lks-lodz', 1972, 1978), c('beerschot', 1978, 1981), c('hercules', 1981, 1982),
      c('lks-lodz', 1982, 1984)]),
    ('Antoni Ramallets', 'leyenda', P, ES, 1924, ('España', 35), ['Ramallets', 'Antonio Ramallets'],
     'Lo apodaron «el Gato de Maracaná» en el Mundial de 1950 y ganó cinco trofeos Zamora.',
     [c('rcd-mallorca', 1944, 1946), c('barcelona', 1946, 1962), cedido('valladolid', 1946, 1947)]),
    ('Tony Adams', 'leyenda', D, EN, 1966, ('Inglaterra', 66), ['Adams', 'Tony Alexander Adams'],
     'Jugó toda su carrera en el Arsenal y fue capitán de equipos campeones en tres décadas distintas.',
     [c('arsenal', 1983, 2002)]),
    ('Luís Pereira', 'leyenda', D, BR, 1949, ('Brasil', 32), ['Luis Pereira', 'Luís Edmundo Pereira'],
     'Fue el primer brasileño que vio una tarjeta roja en un Mundial, en 1974.',
     [c('sao-bento', 1967, 1968), c('sociedade-esportiva-palmeiras', 1968, 1974), c('atletico', 1974, 1980), c('flamengo', 1980, 1981),
      c('sociedade-esportiva-palmeiras', 1981, 1984), c('portuguesa', 1985, 1986), c('s-c-corinthians-paulista', 1986, 1987),
      c('santo-andre', 1988, 1988), c('associacao-desportiva-sao-caetano', 1990, 1992), c('sao-bernardo', 1993, 1993), c('sao-bento', 1994, 1994)]),
    ('Maxime Bossis', 'leyenda', D, FR, 1955, ('Francia', 76), ['Bossis'],
     'Jugó 15 partidos en tres Mundiales y tuvo el récord de internacionalidades de Francia hasta 1992.',
     [c('fc-nantes', 1973, 1985), c('racing-club-de-france', 1985, 1989), c('fc-nantes', 1990, 1991)]),
    ('Aldair', 'leyenda', D, BR, 1965, ('Brasil', 81), ['Aldair Nascimento dos Santos', 'Aldair Santos'],
     'La Roma retiró su número 6 cuando se fue, después de trece años en el club.',
     [c('flamengo', 1985, 1989), c('s-l-benfica', 1989, 1990), c('as-roma', 1990, 2003), c('genoa-cfc', 2003, 2004)]),
    ('Juan Alberto Schiaffino', 'leyenda', M, UY, 1925, ('Uruguay', 21), ['Schiaffino', 'Pepe Schiaffino'],
     'Marcó uno de los dos goles de Uruguay en el Maracanazo de 1950.',
     [c('penarol', 1943, 1954), c('milan', 1954, 1960), c('as-roma', 1960, 1962)]),
    ('Toninho Cerezo', 'leyenda', M, BR, 1955, ('Brasil', 57), ['Cerezo', 'Antônio Carlos Cerezo', 'Antonio Carlos Cerezo'],
     'Fue el mejor jugador de la final de la Intercontinental de 1993, con un gol y una asistencia al Milan.',
     [c('atletico-mineiro', 1972, 1983), cedido('nacional-am', 1973, 1974), c('as-roma', 1983, 1986), c('sampdoria', 1986, 1992),
      c('sao-paulo-fc', 1992, 1993), c('cruzeiro-e-c', 1994, 1994), c('paulista-futebol-clube', 1995, 1995), c('sao-paulo-fc', 1995, 1996),
      c('america-mineiro', 1996, 1996), c('atletico-mineiro', 1997, 1997)]),
    ('Tostão', 'leyenda', F, BR, 1947, ('Brasil', 54), ['Tostao', 'Eduardo Gonçalves de Andrade'],
     'Se retiró a los 26 años por una lesión en un ojo y se hizo médico.',
     [c('america-mineiro', 1962, 1963), c('cruzeiro-e-c', 1963, 1972), c('cr-vasco-da-gama', 1972, 1973)]),
    ('Omar Sívori', 'leyenda', F, AR, 1935, ('Argentina', 19), ['Sivori', 'Sívori', 'Enrique Omar Sívori'],
     'Ganó el Balón de Oro de 1961 y jugó también con la selección italiana.',
     [c('atletico-river-plate', 1954, 1957), c('juventus', 1957, 1965), c('ssc-napoli', 1965, 1969)]),
    ('Flórián Albert', 'leyenda', F, HU, 1941, ('Hungría', 75), ['Florian Albert', 'Albert Flórián'],
     '«El Emperador» ganó el Balón de Oro de 1967 y jugó toda su carrera en el mismo club.',
     [c('ferencvaros', 1958, 1974)]),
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
    'marko-dmitrovic': 78, 'willy-caballero': 80, 'adriano-correia': 82, 'cata-diaz': 80, 'lionel-scaloni': 77, 'eric-bailly': 80,
    'omar-alderete': 79, 'marcos-assuncao': 82, 'sofiane-feghouli': 80, 'papu-gomez': 83, 'antony': 81, 'ante-budimir': 82,
    'emmanuel-amunike': 82, 'andriy-lunin': 82, 'alphonse-areola': 80, 'marc-cucurella': 85, 'dean-huijsen': 83, 'stefan-de-vrij': 85,
    'kim-min-jae': 85, 'ricardo-rodriguez': 79, 'enzo-fernandez': 86, 'vitinha': 89, 'florian-wirtz': 88, 'luis-diaz': 87,
    'randal-kolo-muani': 81, 'joe-hart': 84, 'thomas-sorensen': 80, 'john-arne-riise': 82, 'ivan-cordoba': 85, 'naldo': 82,
    'gary-cahill': 83, 'daniel-van-buyten': 83, 'ze-roberto': 85, 'radja-nainggolan': 85, 'tim-cahill': 81, 'filippo-inzaghi': 88,
    'david-trezeguet': 88, 'mario-balotelli': 84, 'toni-schumacher': 90, 'jan-tomaszewski': 87, 'antoni-ramallets': 91, 'tony-adams': 89,
    'luis-pereira': 88, 'maxime-bossis': 88, 'aldair': 88, 'juan-alberto-schiaffino': 92, 'toninho-cerezo': 88, 'tostao': 91,
    'omar-sivori': 93, 'florian-albert': 92,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 14 (23 dic 2026): 50 futbolistas (9 porteros, 19 defensas, 11 centrocampistas, 11 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_14.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_14.md).')
    for cid, (nombre, siglas, pais, busqueda) in CLUBES.items():
        print(f'insert into futrack.clubes (id, nombre, siglas, pais, busqueda) values ({q(cid)}, {q(nombre)}, {q(siglas)}, {q(pais)}, {q(busqueda)}) on conflict (id) do nothing;')
    for nombre, nivel, pos, (pais, bandera), nac, (sel, pj), alias, dato, tray in FUTBOLISTAS:
        fid = slug(nombre)
        print(f'insert into futrack.futbolistas (id, nombre, alias, posicion, pais, bandera, nacimiento, seleccion_pais, seleccion_partidos, dato, nivel, verificado) '
              f'values ({q(fid)}, {q(nombre)}, {arr(alias)}, {q(pos)}, {q(pais)}, {q(bandera)}, {nac}, {q(sel)}, {pj}, {q(dato)}, {q(nivel)}, true);')
        filas = ', '.join(f'({q(fid)}, {i}, {q(cl)}, {d}, {h}, {"true" if ced else "false"})' for i, (cl, d, h, ced) in enumerate(tray, 1))
        print(f'insert into futrack.trayectorias (futbolista_id, orden, club_id, desde, hasta, cedido) values {filas};')
    print('update futrack.futbolistas f set media = v.m from (values ' + ', '.join(f"('{k}', {v})" for k, v in MEDIA.items()) + ') v(id, m) where f.id = v.id;')
    # Nombre en el buscador (migración 111): no repite a nadie y enseña los parecidos que hay que mirar a mano. Con la 107
    # se aplicó un insert con fama 60, que ponía a los del juego los primeros de la lista: no volver a usarlo.
    print('select * from futrack.alta_nombres(' + arr([slug(f[0]) for f in FUTBOLISTAS]) + ');')
