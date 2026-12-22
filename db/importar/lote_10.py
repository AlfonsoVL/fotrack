"""Lote 10 (22 dic 2026): 50 futbolistas variados (5 POR, 14 DEF, 19 MC, 12 DEL).

A petición del usuario: «añade otra tanda de futbolistas, que sean variados»; de 29 selecciones y de épocas distintas.
A mano, como los lotes 2-9: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 22 dic 2026 (fuentes y decisiones en verificacion_lote_10.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_10.py > db/migraciones/095_lote_10.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'coritiba': ('Coritiba', 'CFC', 'Brazil', 'Coritiba'),
    'jiangsu-suning': ('Jiangsu Suning', 'JIA', "People's Republic of China", None),
    'fc-tokyo': ('FC Tokyo', 'TOK', 'Japan', 'FC Tokyo'),
    'manisaspor': ('Manisaspor', 'MAN', 'Turkey', None),
    'cfr-cluj': ('CFR Cluj', 'CFR', 'Romania', 'CFR Cluj'),
    'cd-toledo': ('Toledo', 'TOL', 'Spain', None),
    'puebla': ('Puebla', 'PUE', 'Mexico', 'Puebla'),
    'atletico-de-kolkata': ('Atlético de Kolkata', 'ATK', 'India', None),
    'guadalajara': ('Guadalajara', 'GDL', 'Mexico', 'Guadalajara'),
    'san-diego-fc': ('San Diego FC', 'SDF', 'United States', 'San Diego FC'),
    'avs': ('AVS', 'AVS', 'Portugal', None),
    'ael-limassol': ('AEL Limassol', 'AEL', 'Cyprus', 'AEL Limassol'),
    'vancouver-whitecaps': ('Vancouver Whitecaps', 'VAN', 'Canada', 'Vancouver Whitecaps'),
    'sint-truiden': ('Sint-Truiden', 'STV', 'Belgium', 'Sint-Truiden'),
    'quimper': ('Quimper', 'QUI', 'France', None),
    'al-ahli-yeda': ('Al-Ahli', 'AHL', 'Saudi Arabia', 'Al-Ahli'),
    'al-shamal': ('Al-Shamal', 'SHM', 'Qatar', None),
    'dinamo-tbilisi': ('Dinamo Tbilisi', 'TBI', 'Georgia', 'Dinamo Tbilisi'),
    'dinamo-batumi': ('Dinamo Batumi', 'BAT', 'Georgia', 'Dinamo Batumi'),
    'charleroi': ('Charleroi', 'CHA', 'Belgium', 'Charleroi'),
    'aik': ('AIK', 'AIK', 'Sweden', 'AIK'),
    'ibom-stars': ('Ibom Stars', 'IBO', 'Nigeria', None),
    'enyimba': ('Enyimba', 'ENY', 'Nigeria', None),
    'bnei-yehuda': ('Bnei Yehuda', 'BNE', 'Israel', 'Bnei Yehuda'),
    'hapoel-tel-aviv': ('Hapoel Tel Aviv', 'HTA', 'Israel', 'Hapoel Tel Aviv'),
    'maccabi-tel-aviv': ('Maccabi Tel Aviv', 'MTA', 'Israel', 'Maccabi Tel Aviv'),
    'jubilo-iwata': ('Júbilo Iwata', 'JUB', 'Japan', 'Jubilo Iwata'),
    'yokohama-fc': ('Yokohama FC', 'YFC', 'Japan', 'Yokohama FC'),
    'borussia-neunkirchen': ('Borussia Neunkirchen', 'NEU', 'Germany', None),
    'kuban-krasnodar': ('Kuban Krasnodar', 'KUB', 'Russia', None),
    'kairat': ('Kairat', 'KAI', 'Kazakhstan', 'Kairat'),
    'halmstad': ('Halmstads BK', 'HBK', 'Sweden', 'Halmstad'),
    'seattle-sounders': ('Seattle Sounders', 'SEA', 'United States', 'Seattle Sounders'),
    'valerenga': ('Vålerenga', 'VIF', 'Norway', 'Valerenga'),
    'real-cartagena': ('Real Cartagena', 'RCA', 'Colombia', None),
    'deportivo-pereira': ('Deportivo Pereira', 'PER', 'Colombia', 'Deportivo Pereira'),
    'aucas': ('Aucas', 'AUC', 'Ecuador', 'Aucas'),
    'port-vale': ('Port Vale', 'PVA', 'England', 'Port Vale'),
    'southend-united': ('Southend United', 'SOU', 'England', 'Southend'),
    'doncaster-rovers': ('Doncaster Rovers', 'DON', 'England', 'Doncaster'),
    'torquay-united': ('Torquay United', 'TQY', 'England', None),
    'mvv-maastricht': ('MVV Maastricht', 'MVV', 'Netherlands', 'MVV'),
    'st-patricks-athletic': ("St Patrick's Athletic", 'STP', 'Ireland', 'St Patricks Athletic'),
    'b-1901': ('B 1901', 'B01', 'Denmark', None),
    'cercle-brugge': ('Cercle de Brujas', 'CER', 'Belgium', 'Cercle Brugge'),
    'rwd-molenbeek': ('RWD Molenbeek', 'RWD', 'Belgium', None),
    'union-magdalena': ('Unión Magdalena', 'UMA', 'Colombia', None),
    'miami-fusion': ('Miami Fusion', 'MIF', 'United States', None),
    'real-tamale-united': ('Real Tamale United', 'RTU', 'Ghana', None),
    'dragons-de-l-oueme': ("Dragons de l'Ouémé", 'DRA', 'Benin', None),
    'chamois-niortais': ('Niort', 'NIO', 'France', 'Niort'),
    'mulhouse': ('Mulhouse', 'MUL', 'France', None),
    'al-ain': ('Al-Ain', 'AIN', 'United Arab Emirates', 'Al Ain'),
    'hrvatski-dragovoljac': ('Hrvatski Dragovoljac', 'HRD', 'Croatia', None),
    'vejle': ('Vejle', 'VEJ', 'Denmark', 'Vejle'),
    'na-hussein-dey': ('NA Hussein Dey', 'NHD', 'Algeria', None),
    'darmstadt-98': ('Darmstadt 98', 'D98', 'Germany', 'Darmstadt'),
}

ES, BR, NL, JP, MX = ('España', '🇪🇸'), ('Brasil', '🇧🇷'), ('Países Bajos', '🇳🇱'), ('Japón', '🇯🇵'), ('México', '🇲🇽')
NG, GH, DK, CO, KR = ('Nigeria', '🇳🇬'), ('Ghana', '🇬🇭'), ('Dinamarca', '🇩🇰'), ('Colombia', '🇨🇴'), ('Corea del Sur', '🇰🇷')
BE, DZ, SE = ('Bélgica', '🇧🇪'), ('Argelia', '🇩🇿'), ('Suecia', '🇸🇪')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Carlos Kameni', 'facil', P, ('Camerún', '🇨🇲'), 1984, ('Camerún', 71), ['Kameni', 'Idriss Kameni'],
     'Con 16 años ganó el oro olímpico de Sídney 2000: nadie lo ha logrado tan joven en el fútbol.',
     [c('le-havre', 2000, 2004), c('rcd-espanyol-de-barcelona', 2004, 2012), c('malaga', 2012, 2017), c('fenerbahce-istanbul', 2017, 2019)]),
    ('Miranda', 'facil', D, BR, 1984, ('Brasil', 58), ['João Miranda', 'Joao Miranda'],
     'Su cabezazo en la prórroga de la final de Copa de 2013 le dio al Atlético su primer derbi ganado desde 1999.',
     [c('coritiba', 2004, 2005), c('sochaux', 2005, 2006), c('sao-paulo-fc', 2006, 2011), c('atletico', 2011, 2015), c('inter', 2015, 2019),
      c('jiangsu-suning', 2019, 2020), c('sao-paulo-fc', 2021, 2022)]),
    ('Héctor Moreno', 'facil', D, MX, 1988, ('México', 132), ['Hector Moreno'],
     'Se rompió la tibia en los octavos del Mundial 2014, contra Países Bajos.',
     [c('pumas-unam', 2006, 2007), c('az-alkmaar', 2008, 2011), c('rcd-espanyol-de-barcelona', 2011, 2015), c('psv-eindhoven', 2015, 2017), c('as-roma', 2017, 2018),
      c('real-sociedad', 2018, 2019), c('al-gharafa', 2019, 2021), c('monterrey', 2021, 2025)]),
    ('Asier del Horno', 'facil', D, ES, 1981, ('España', 10), ['Del Horno'],
     'Ganó la Premier con el Chelsea el mismo año en que vio la roja por una entrada a Messi en la Champions.',
     [c('athletic-club', 2000, 2005), c('chelsea', 2005, 2006), c('valencia', 2006, 2011), cedido('athletic-club', 2007, 2008), cedido('valladolid', 2010, 2010),
      cedido('levante-ud', 2010, 2011), c('levante-ud', 2011, 2012)]),
    ('Takefusa Kubo', 'facil', M, JP, 2001, ('Japón', 56), ['Take Kubo', 'Kubo'],
     'Entró en La Masia con 10 años y en su primera temporada marcó 74 goles en 30 partidos.',
     [c('fc-tokyo', 2016, 2019), cedido('yokohama-marinos', 2018, 2018), cedido('rcd-mallorca', 2019, 2020), cedido('villarreal', 2020, 2021), cedido('getafe', 2021, 2021),
      cedido('rcd-mallorca', 2021, 2022), c('real-sociedad', 2022, 2026)]),
    ('Arda Turan', 'facil', M, ('Turquía', '🇹🇷'), 1987, ('Turquía', 100), ['Arda'],
     'En diciembre de 2016 fue el sexto jugador del Barcelona en marcar un hat-trick en la Champions.',
     [c('galatasaray-s-k', 2005, 2011), cedido('manisaspor', 2006, 2006), c('atletico', 2011, 2015), c('barcelona', 2015, 2020), cedido('istanbul-basaksehir-cf', 2018, 2020),
      c('galatasaray-s-k', 2020, 2022)]),
    ('Andrés Guardado', 'facil', M, MX, 1986, ('México', 182), ['Guardado', 'Andres Guardado'],
     'Es el jugador con más partidos con México y disputó cinco Mundiales seguidos, de 2006 a 2022.',
     [c('atlas-f-c', 2005, 2007), c('deportivo-de-a-coruna', 2007, 2012), c('valencia', 2012, 2015), cedido('bayer-04-leverkusen', 2014, 2014), cedido('psv-eindhoven', 2014, 2015),
      c('psv-eindhoven', 2015, 2017), c('betis', 2017, 2024), c('leon', 2024, 2025)]),
    ('Sergio Canales', 'facil', M, ES, 1991, ('España', 11), ['Canales'],
     'Con 18 años marcó los dos goles del Racing en el campo del Sevilla, en enero de 2010.',
     [c('racing-de-santander', 2008, 2010), c('real-madrid', 2010, 2012), cedido('valencia', 2011, 2012), c('valencia', 2012, 2014), c('real-sociedad', 2014, 2018),
      c('betis', 2018, 2023), c('monterrey', 2023, 2026), c('racing-de-santander', 2026, 2026)]),
    ('Júlio Baptista', 'facil', M, BR, 1981, ('Brasil', 47), ['Julio Baptista', 'La Bestia'],
     'En enero de 2007 le marcó cuatro goles al Liverpool en Anfield con el Arsenal, y además falló un penalti.',
     [c('sao-paulo-fc', 2000, 2003), c('sevilla', 2003, 2005), c('real-madrid', 2005, 2008), cedido('arsenal', 2006, 2007), c('as-roma', 2008, 2011),
      c('malaga', 2011, 2013), c('cruzeiro-e-c', 2013, 2015), c('orlando-city', 2016, 2016), c('cfr-cluj', 2018, 2019)]),
    ('Luis García', 'facil', M, ES, 1978, ('España', 18), ['Luis Garcia', 'Luis García Sanz'],
     'Suyo fue el «gol fantasma» al Chelsea que metió al Liverpool en la final de la Champions de 2005.',
     [cedido('valladolid', 1999, 2000), cedido('cd-toledo', 2000, 2000), cedido('c-d-tenerife', 2000, 2001), cedido('valladolid', 2001, 2002), c('atletico', 2002, 2003),
      c('barcelona', 2003, 2004), c('liverpool', 2004, 2007), c('atletico', 2007, 2009), c('racing-de-santander', 2009, 2010), c('panathinaikos', 2010, 2011),
      c('puebla', 2011, 2012), c('pumas-unam', 2012, 2013), c('atletico-de-kolkata', 2014, 2014), c('central-coast-mariners', 2016, 2016)]),
    ('Chicharito Hernández', 'facil', F, MX, 1988, ('México', 109), ['Chicharito', 'Javier Hernández', 'Javier Hernandez'],
     'Es el máximo goleador de la historia de México; su abuelo, Tomás Balcázar, también jugó un Mundial.',
     [c('guadalajara', 2006, 2010), c('man-utd', 2010, 2015), cedido('real-madrid', 2014, 2015), c('bayer-04-leverkusen', 2015, 2017), c('west-ham-united', 2017, 2019),
      c('sevilla', 2019, 2020), c('la-galaxy', 2020, 2023), c('guadalajara', 2024, 2025)]),
    ('Memphis Depay', 'facil', F, NL, 1994, ('Países Bajos', 112), ['Memphis', 'Depay'],
     'Es el máximo goleador de la historia de Países Bajos, con 55 goles, y además tiene carrera como músico.',
     [c('psv-eindhoven', 2011, 2015), c('man-utd', 2015, 2017), c('olympique-de-lyon', 2017, 2021), c('barcelona', 2021, 2023), c('atletico', 2023, 2024),
      c('s-c-corinthians-paulista', 2024, 2026)]),
    ('Cédric Bakambu', 'facil', F, ('RD Congo', '🇨🇩'), 1991, ('RD Congo', 73), ['Bakambu', 'Cedric Bakambu'],
     'Nació en Francia y jugó en sus selecciones inferiores, pero con la absoluta eligió a la RD Congo.',
     [c('sochaux', 2010, 2014), c('bursaspor', 2014, 2015), c('villarreal', 2015, 2018), c('beijing-guoan', 2018, 2022), c('olympique-de-marsella', 2022, 2022),
      c('olympiacos', 2022, 2023), c('galatasaray-s-k', 2023, 2024), c('betis', 2024, 2026), c('san-diego-fc', 2026, 2026)]),
    # ── Normal ──
    ('Guillermo Ochoa', 'normal', P, MX, 1985, ('México', 154), ['Memo Ochoa', 'Ochoa'],
     'Ha ido convocado con México a seis Mundiales seguidos, de 2006 a 2026.',
     [c('america', 2004, 2011), c('ac-ajaccio', 2011, 2014), c('malaga', 2014, 2017), cedido('granada', 2016, 2017), c('standard-lieja', 2017, 2019),
      c('america', 2019, 2022), c('salernitana', 2022, 2024), c('avs', 2024, 2025), c('ael-limassol', 2025, 2026)]),
    ('Matthijs de Ligt', 'normal', D, NL, 1999, ('Países Bajos', 52), ['De Ligt'],
     'En 2018 fue el primer defensa en ganar el Golden Boy al mejor jugador joven de Europa.',
     [c('ajax', 2016, 2019), c('juventus', 2019, 2022), c('fc-bayern-munich', 2022, 2024), c('man-utd', 2024, 2026)]),
    ('Alphonso Davies', 'normal', D, ('Canadá', '🇨🇦'), 2000, ('Canadá', 60), ['Davies'],
     'Nació en un campo de refugiados de Ghana, de padres liberianos que huían de la guerra.',
     [c('vancouver-whitecaps', 2016, 2018), c('fc-bayern-munich', 2019, 2026)]),
    ('Daley Blind', 'normal', D, NL, 1990, ('Países Bajos', 108), ['Blind'],
     'En 2018 marcó un hat-trick jugando de central, en un 8-0 del Ajax al De Graafschap.',
     [c('ajax', 2008, 2014), cedido('groningen', 2010, 2010), c('man-utd', 2014, 2018), c('ajax', 2018, 2023), c('fc-bayern-munich', 2023, 2023), c('girona', 2023, 2026), c('ajax', 2026, 2026)]),
    ('Jonathan Woodgate', 'normal', D, ('Inglaterra', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'), 1980, ('Inglaterra', 8), ['Woodgate'],
     'Tardó más de un año en debutar con el Real Madrid por lesión, y ese día marcó en propia puerta y fue expulsado.',
     [c('leeds-united-f-c', 1998, 2003), c('newcastle-united', 2003, 2004), c('real-madrid', 2004, 2007), cedido('middlesbrough', 2006, 2007), c('middlesbrough', 2007, 2008),
      c('tottenham-hotspur', 2008, 2011), c('stoke-city', 2011, 2012), c('middlesbrough', 2012, 2016)]),
    ('Lee Kang-in', 'normal', M, KR, 2001, ('Corea del Sur', 55), ['Kang-in Lee', 'Kangin Lee', 'Kang In Lee'],
     'Fue Balón de Oro del Mundial sub-20 de 2019, en el que Corea del Sur llegó a la final.',
     [c('valencia', 2018, 2021), c('rcd-mallorca', 2021, 2023), c('psg', 2023, 2026), c('atletico', 2026, 2026)]),
    ('Jamal Musiala', 'normal', M, ('Alemania', '🇩🇪'), 2003, ('Alemania', 46), ['Musiala'],
     'Con 17 años y 205 días se convirtió en el goleador más joven del Bayern en la Bundesliga.',
     [c('fc-bayern-munich', 2020, 2026)]),
    ('Shinji Kagawa', 'normal', M, JP, 1989, ('Japón', 97), ['Kagawa'],
     'Fue el primer asiático en marcar un hat-trick en la Premier League, al Norwich en marzo de 2013.',
     [c('cerezo-osaka', 2007, 2010), c('borussia-dortmund', 2010, 2012), c('man-utd', 2012, 2014), c('borussia-dortmund', 2014, 2019), cedido('besiktas-j-k', 2019, 2019),
      c('zaragoza', 2019, 2020), c('paok', 2021, 2021), c('sint-truiden', 2022, 2023), c('cerezo-osaka', 2023, 2026)]),
    ('Riyad Mahrez', 'normal', F, DZ, 1991, ('Argelia', 120), ['Mahrez'],
     'Los jugadores lo eligieron el mejor de la Premier en 2016, el año de la liga del Leicester.',
     [c('quimper', 2009, 2010), c('le-havre', 2011, 2014), c('leicester-city', 2014, 2018), c('manchester-city', 2018, 2023), c('al-ahli-yeda', 2023, 2026), c('al-shamal', 2026, 2026)]),
    ('Khvicha Kvaratskhelia', 'normal', F, ('Georgia', '🇬🇪'), 2001, ('Georgia', 54), ['Kvaratskhelia', 'Kvara', 'Jvicha Kvaratsjelia'],
     'Fue el primer georgiano en ganar la liga francesa, en 2025, y antes ganó la italiana con el Nápoles.',
     [c('dinamo-tbilisi', 2017, 2018), c('rustavi', 2018, 2019), cedido('lokomotiv-moscu', 2019, 2019), c('rubin-kazan', 2019, 2022), c('dinamo-batumi', 2022, 2022),
      c('ssc-napoli', 2022, 2025), c('psg', 2025, 2026)]),
    ('Victor Osimhen', 'normal', F, NG, 1998, ('Nigeria', 51), ['Osimhen', 'Víctor Osimhen'],
     'Marcó 26 goles en la liga que el Nápoles ganó en 2023 tras 33 años y fue el mejor jugador africano de ese año.',
     [c('vfl-wolfsburg', 2017, 2019), cedido('charleroi', 2018, 2019), c('lille-osc', 2019, 2020), c('ssc-napoli', 2020, 2025), cedido('galatasaray-s-k', 2024, 2025),
      c('galatasaray-s-k', 2025, 2026)]),
    ('Alexander Isak', 'normal', F, SE, 1999, ('Suecia', 64), ['Isak'],
     'Cedido en el Willem II, marcó tres penaltis en un mismo partido de la liga neerlandesa.',
     [c('aik', 2016, 2017), c('borussia-dortmund', 2017, 2019), cedido('willem-ii', 2019, 2019), c('real-sociedad', 2019, 2022), c('newcastle-united', 2022, 2025), c('liverpool', 2025, 2026)]),
    # ── Difícil ──
    ('Vincent Enyeama', 'dificil', P, NG, 1982, ('Nigeria', 101), ['Enyeama'],
     'En 2013 estuvo 1.062 minutos seguidos sin encajar un gol en la liga francesa, con el Lille.',
     [c('ibom-stars', 1999, 2001), c('enyimba', 2001, 2004), c('iwuanyanwu-nationale', 2004, 2005), c('bnei-yehuda', 2005, 2007), c('hapoel-tel-aviv', 2007, 2011),
      c('lille-osc', 2011, 2018), cedido('maccabi-tel-aviv', 2012, 2013)]),
    ('Vincent Kompany', 'dificil', D, BE, 1986, ('Bélgica', 89), ['Kompany'],
     'En mayo de 2019 decidió media liga con un gol desde fuera del área al Leicester en la penúltima jornada.',
     [c('r-s-c-anderlecht', 2003, 2006), c('hamburger-sv', 2006, 2008), c('manchester-city', 2008, 2019), c('r-s-c-anderlecht', 2019, 2020)]),
    ('Samuel Kuffour', 'dificil', D, GH, 1976, ('Ghana', 54), ['Kuffour', 'Sammy Kuffour'],
     'Suya es la imagen de la final de la Champions de 1999: golpeando el césped de rabia tras los dos goles del United.',
     [c('fc-bayern-munich', 1993, 2005), cedido('1-fc-nurnberg', 1995, 1996), c('as-roma', 2005, 2008), cedido('us-livorno-1915', 2006, 2007), cedido('ajax', 2008, 2008)]),
    ('Taribo West', 'dificil', D, NG, 1974, ('Nigeria', 42), ['Taribo'],
     'Famoso por sus trenzas de colores, al retirarse se hizo pastor y en 2014 fundó una iglesia en Lagos.',
     [c('aj-auxerre', 1993, 1997), c('inter', 1997, 1999), c('milan', 2000, 2001), cedido('derby-county', 2000, 2001), c('1-fc-kaiserslautern', 2001, 2002),
      c('fk-partizan', 2003, 2004), c('al-arabi-sc', 2004, 2005), c('plymouth-argyle', 2005, 2005)]),
    ('Simon Kjær', 'dificil', D, DK, 1989, ('Dinamarca', 132), ['Kjaer', 'Simon Kjaer', 'Kjær'],
     'Como capitán, fue de los primeros en socorrer a Eriksen cuando se desplomó en la Eurocopa de 2020.',
     [c('fc-midtjylland', 2007, 2008), c('palermo-fc', 2008, 2010), c('vfl-wolfsburg', 2010, 2013), cedido('as-roma', 2011, 2012), c('lille-osc', 2013, 2015),
      c('fenerbahce-istanbul', 2015, 2017), c('sevilla', 2017, 2020), cedido('atalanta-bc', 2019, 2020), cedido('milan', 2020, 2020), c('milan', 2020, 2024)]),
    ('Shunsuke Nakamura', 'dificil', M, JP, 1978, ('Japón', 98), ['Nakamura'],
     'Fue el primer japonés en marcar en la Champions: de falta, con el Celtic, al Manchester United en 2006.',
     [c('yokohama-marinos', 1997, 2002), c('reggina', 2002, 2005), c('celtic', 2005, 2009), c('rcd-espanyol-de-barcelona', 2009, 2010), c('yokohama-marinos', 2010, 2017),
      c('jubilo-iwata', 2017, 2019), c('yokohama-fc', 2019, 2022)]),
    ('Dejan Stanković', 'dificil', M, ('Serbia', '🇷🇸'), 1978, ('Serbia', 103), ['Stanković', 'Stankovic', 'Dejan Stankovic'],
     'Le marcó al Genoa con una volea desde 54 metros tras un despeje del portero.',
     [c('fk-crvena-zvezda', 1995, 1998), c('lazio', 1998, 2004), c('inter', 2004, 2013)]),
    ('Jay-Jay Okocha', 'dificil', M, NG, 1973, ('Nigeria', 73), ['Okocha', 'Jay Jay Okocha'],
     'En 1993 marcó el gol del año en Alemania tras sentar varias veces a Oliver Kahn y a sus defensas.',
     [c('borussia-neunkirchen', 1990, 1992), c('eintracht-frankfurt', 1992, 1996), c('fenerbahce-istanbul', 1996, 1998), c('psg', 1998, 2002), c('bolton', 2002, 2006),
      c('qatar-sc', 2006, 2007), c('hull-city', 2007, 2008)]),
    ('Andréi Arshavin', 'dificil', M, ('Rusia', '🇷🇺'), 1981, ('Rusia', 75), ['Arshavin', 'Andrey Arshavin', 'Andrei Arshavin'],
     'En abril de 2009 marcó los cuatro goles del Arsenal en un 4-4 en el campo del Liverpool.',
     [c('zenit', 1999, 2009), c('arsenal', 2009, 2013), cedido('zenit', 2012, 2012), c('zenit', 2013, 2015), c('kuban-krasnodar', 2015, 2015), c('kairat', 2016, 2018)]),
    ('Freddie Ljungberg', 'dificil', M, SE, 1977, ('Suecia', 75), ['Ljungberg', 'Fredrik Ljungberg'],
     'Marcó en dos finales seguidas de la FA Cup, 2001 y 2002, y fue modelo de Calvin Klein.',
     [c('halmstad', 1994, 1998), c('arsenal', 1998, 2007), c('west-ham-united', 2007, 2008), c('seattle-sounders', 2009, 2010), c('chicago-fire', 2010, 2010),
      c('celtic', 2011, 2011), c('shimizu-s-pulse', 2011, 2012), c('mumbai-city', 2014, 2014)]),
    ('Harry Kewell', 'dificil', M, ('Australia', '🇦🇺'), 1978, ('Australia', 58), ['Kewell'],
     'Su gol a Croacia en 2006 metió a Australia en los octavos de un Mundial.',
     [c('leeds-united-f-c', 1996, 2003), c('liverpool', 2003, 2008), c('galatasaray-s-k', 2008, 2011), c('melbourne-victory', 2011, 2012), c('al-gharafa', 2013, 2013),
      c('melbourne-city', 2013, 2014)]),
    ('John Carew', 'dificil', F, ('Noruega', '🇳🇴'), 1979, ('Noruega', 91), ['Carew'],
     'Marcó su penalti en la tanda de la final de la Champions de 2001; ya retirado, se hizo actor.',
     [c('valerenga', 1997, 1999), c('rosenborg', 1999, 2000), c('valencia', 2000, 2004), cedido('as-roma', 2003, 2004), c('besiktas-j-k', 2004, 2005),
      c('olympique-de-lyon', 2005, 2007), c('aston-villa', 2007, 2011), cedido('stoke-city', 2011, 2011), c('west-ham-united', 2011, 2012)]),
    ('Jan Koller', 'dificil', F, ('República Checa', '🇨🇿'), 1973, ('República Checa', 91), ['Koller'],
     'Medía 2,02 metros; contra el Bayern marcó y acabó de portero por la expulsión de Lehmann.',
     [c('sparta-praga', 1994, 1996), c('lokeren', 1996, 1999), c('r-s-c-anderlecht', 1999, 2001), c('borussia-dortmund', 2001, 2006), c('monaco', 2006, 2008),
      c('1-fc-nurnberg', 2008, 2008), c('fc-krylia-sovetov-samara', 2008, 2009), c('as-cannes', 2009, 2011)]),
    # ── Leyenda ──
    ('René Higuita', 'leyenda', P, CO, 1966, ('Colombia', 68), ['Higuita', 'Rene Higuita', 'El Loco Higuita'],
     'Inventó el «escorpión», despejar el balón con los talones lanzándose hacia delante, y marcó unos 40 goles.',
     [c('millonarios', 1985, 1985), c('atletico-nacional', 1986, 1991), c('valladolid', 1991, 1992), c('atletico-nacional', 1993, 1997), c('veracruz', 1997, 1998),
      c('deportivo-independiente-medellin', 1999, 2000), c('real-cartagena', 2000, 2001), c('atletico-junior', 2001, 2002), c('deportivo-pereira', 2002, 2003), c('aucas', 2004, 2004),
      c('deportivo-pereira', 2008, 2010)]),
    ('Neville Southall', 'leyenda', P, ('Gales', '🏴󠁧󠁢󠁷󠁬󠁳󠁿'), 1958, ('Gales', 92), ['Southall'],
     'Antes de ser profesional trabajó de basurero; luego jugó 751 partidos con el Everton.',
     [c('bury', 1980, 1981), c('everton-f-c', 1981, 1998), cedido('port-vale', 1983, 1983), cedido('southend-united', 1997, 1998), c('stoke-city', 1998, 1998),
      c('doncaster-rovers', 1998, 1998), c('torquay-united', 1998, 2000)]),
    ('Eric Gerets', 'leyenda', D, BE, 1954, ('Bélgica', 86), ['Gerets'],
     'Capitán del PSV que ganó la Copa de Europa en 1988; en 1982 había sido Bota de Oro belga.',
     [c('standard-lieja', 1971, 1983), c('milan', 1983, 1984), c('mvv-maastricht', 1984, 1985), c('psv-eindhoven', 1985, 1992)]),
    ('Paul McGrath', 'leyenda', D, ('Irlanda', '🇮🇪'), 1959, ('Irlanda', 83), ['McGrath'],
     'En 1993, con el Aston Villa, los jugadores lo eligieron el mejor de Inglaterra, algo rarísimo en un defensa.',
     [c('st-patricks-athletic', 1981, 1982), c('man-utd', 1982, 1989), c('aston-villa', 1989, 1996), c('derby-county', 1996, 1997), c('sheffield-united', 1997, 1998)]),
    ('Morten Olsen', 'leyenda', D, DK, 1949, ('Dinamarca', 102), ['Olsen'],
     'Con 34 y 37 años fue elegido futbolista danés del año, en 1983 y en 1986.',
     [c('b-1901', 1970, 1972), c('cercle-brugge', 1972, 1976), c('rwd-molenbeek', 1976, 1980), c('r-s-c-anderlecht', 1980, 1986), c('1-fc-koln', 1986, 1989)]),
    ('Carlos Valderrama', 'leyenda', M, CO, 1961, ('Colombia', 111), ['Valderrama', 'El Pibe Valderrama', 'El Pibe'],
     'Fue el primer mejor jugador de la liga de Estados Unidos: en 1996 dio 17 asistencias con el Tampa Bay.',
     [c('union-magdalena', 1981, 1984), c('millonarios', 1984, 1985), c('deportivo-cali', 1985, 1987), c('montpellier-herault', 1987, 1991), c('valladolid', 1991, 1992),
      c('deportivo-independiente-medellin', 1992, 1993), c('atletico-junior', 1993, 1995), c('tampa-bay-mutiny', 1996, 1997), cedido('deportivo-cali', 1996, 1997),
      c('miami-fusion', 1997, 1999), c('tampa-bay-mutiny', 2000, 2001), c('colorado-rapids', 2001, 2002)]),
    ('Abedi Pelé', 'leyenda', M, GH, 1964, ('Ghana', 77), ['Abedi Pele', 'Abedi Ayew'],
     'France Football lo eligió mejor jugador africano tres años seguidos y ganó la Champions de 1993 con el Marsella.',
     [c('real-tamale-united', 1980, 1982), c('al-sadd', 1982, 1983), c('dragons-de-l-oueme', 1984, 1984), c('real-tamale-united', 1985, 1985), c('chamois-niortais', 1986, 1987),
      c('mulhouse', 1987, 1987), c('olympique-de-marsella', 1987, 1993), cedido('lille-osc', 1988, 1990), c('olympique-de-lyon', 1993, 1994), c('torino', 1994, 1996),
      c('tsv-1860-munich', 1996, 1998), c('al-ain', 1998, 2000)]),
    ('Robert Prosinečki', 'leyenda', M, ('Croacia', '🇭🇷'), 1969, ('Croacia', 49), ['Prosinečki', 'Prosinecki', 'Robert Prosinecki'],
     'Es el único que ha marcado en Mundiales con dos selecciones: Yugoslavia en 1990 y Croacia en 1998.',
     [c('gnk-dinamo-zagreb', 1986, 1987), c('fk-crvena-zvezda', 1987, 1991), c('real-madrid', 1991, 1995), cedido('real-oviedo', 1994, 1995), c('barcelona', 1995, 1996),
      c('sevilla', 1996, 1997), c('gnk-dinamo-zagreb', 1997, 2000), c('hrvatski-dragovoljac', 2000, 2000), c('standard-lieja', 2000, 2001), c('portsmouth', 2001, 2002),
      c('olimpija-ljubljana', 2002, 2003), c('nk-zagreb', 2003, 2004)]),
    ('Graeme Souness', 'leyenda', M, ('Escocia', '🏴󠁧󠁢󠁳󠁣󠁴󠁿'), 1953, ('Escocia', 54), ['Souness'],
     'En seis temporadas en el Liverpool ganó cinco ligas y tres Copas de Europa, la última como capitán.',
     [c('middlesbrough', 1972, 1978), c('liverpool', 1978, 1984), c('sampdoria', 1984, 1986), c('rangers', 1986, 1991)]),
    ('Allan Simonsen', 'leyenda', F, DK, 1952, ('Dinamarca', 55), ['Simonsen'],
     'Balón de Oro de 1977, le dio al Barcelona la Recopa de 1982 con un gol de cabeza.',
     [c('vejle', 1971, 1972), c('borussia-monchengladbach', 1972, 1979), c('barcelona', 1979, 1982), c('charlton-athletic', 1982, 1983), c('vejle', 1983, 1989)]),
    ('Rabah Madjer', 'leyenda', F, DZ, 1958, ('Argelia', 87), ['Madjer'],
     'En la final de la Copa de Europa de 1987 empató contra el Bayern y dio el pase del gol de la victoria del Oporto.',
     [c('na-hussein-dey', 1978, 1983), c('racing-club-de-france', 1983, 1985), cedido('tours', 1985, 1985), c('porto', 1985, 1991), cedido('valencia', 1988, 1988), c('qatar-sc', 1991, 1992)]),
    ('Cha Bum-kun', 'leyenda', F, KR, 1953, ('Corea del Sur', 136), ['Cha Bum Kun', 'Bum-kun Cha', 'Tscha Bum'],
     'Marcó 98 goles en 308 partidos de Bundesliga, un récord de un extranjero que duró once años.',
     [c('darmstadt-98', 1978, 1979), c('eintracht-frankfurt', 1979, 1983), c('bayer-04-leverkusen', 1983, 1989)]),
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
    'carlos-kameni': 80, 'miranda': 84, 'hector-moreno': 79, 'asier-del-horno': 79, 'takefusa-kubo': 82, 'arda-turan': 85, 'andres-guardado': 81,
    'sergio-canales': 83, 'julio-baptista': 83, 'luis-garcia': 82, 'chicharito-hernandez': 82, 'memphis-depay': 84, 'cedric-bakambu': 79,
    'guillermo-ochoa': 81, 'matthijs-de-ligt': 84, 'alphonso-davies': 85, 'daley-blind': 81, 'jonathan-woodgate': 78, 'lee-kang-in': 81, 'jamal-musiala': 87,
    'shinji-kagawa': 81, 'riyad-mahrez': 86, 'khvicha-kvaratskhelia': 88, 'victor-osimhen': 86, 'alexander-isak': 86,
    'vincent-enyeama': 81, 'vincent-kompany': 87, 'samuel-kuffour': 83, 'taribo-west': 79, 'simon-kjaer': 81, 'shunsuke-nakamura': 81, 'dejan-stankovic': 84,
    'jay-jay-okocha': 85, 'andrei-arshavin': 84, 'freddie-ljungberg': 83, 'harry-kewell': 82, 'john-carew': 80, 'jan-koller': 81,
    'rene-higuita': 86, 'neville-southall': 88, 'eric-gerets': 86, 'paul-mcgrath': 87, 'morten-olsen': 87, 'carlos-valderrama': 89, 'abedi-pele': 89,
    'robert-prosinecki': 87, 'graeme-souness': 89, 'allan-simonsen': 90, 'rabah-madjer': 88, 'cha-bum-kun': 88,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 10 (22 dic 2026): 50 futbolistas (5 porteros, 14 defensas, 19 centrocampistas, 12 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_10.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_10.md).')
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
