"""Lote 3 (20 dic 2026): 50 futbolistas con mayoría de porteros y defensas (12 POR, 19 DEF, 10 MC, 9 DEL).

A mano, como el lote 2: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de Wikipedia
en inglés el 20 dic 2026 (fuentes y decisiones en verificacion_lote_3.md); datos curiosos comprobados en el texto de
esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur tras la retirada, cesiones
marcadas (detrás del club dueño), clubes sin ningún partido fuera, en activo = hasta 2026.

Uso: python3 db/importar/lote_3.py > db/migraciones/064_lote_3.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'sd-ponferradina': ('Ponferradina', 'PON', 'Spain', 'Ponferradina'),
    'cd-lugo': ('CD Lugo', 'LUG', 'Spain', 'Lugo'),
    'fc-cartagena': ('FC Cartagena', 'FCC', 'Spain', 'Cartagena'),
    'al-qadsiah': ('Al-Qadsiah', 'QAD', 'Saudi Arabia', 'Al Qadsiah'),
    'kerala-blasters': ('Kerala Blasters', 'KBF', 'India', 'Kerala Blasters'),
    'afc-bournemouth': ('Bournemouth', 'BOU', 'England', 'Bournemouth'),
    'qpr': ('Queens Park Rangers', 'QPR', 'England', 'QPR'),
    'sochaux': ('Sochaux', 'SOC', 'France', 'Sochaux'),
    'novara': ('Novara', 'NOV', 'Italy', 'Novara'),
    'ravenna': ('Ravenna', 'RAV', 'Italy', 'Ravenna'),
    'venezia': ('Venezia', 'VEN', 'Italy', 'Venezia'),
    'sharjah': ('Sharjah', 'SHJ', 'United Arab Emirates', 'Sharjah'),
    'portuguesa': ('Portuguesa', 'LUS', 'Brazil', 'Portuguesa'),
    'marsala': ('Marsala', 'MRS', 'Italy', None),
    'ac-monza': ('Monza', 'MON', 'Italy', 'Monza'),
    'kumu': ('KuMu', 'KUM', 'Finland', None),
    'mypa': ('MyPa', 'MYP', 'Finland', 'MyPa'),
    'leca': ('Leça', 'LEC', 'Portugal', None),
    'vitoria-setubal': ('Vitória de Setúbal', 'VFC', 'Portugal', 'Vitoria Setubal'),
    'shanghai-port': ('Shanghai SIPG', 'SIP', 'China', 'Shanghai Port'),
    'perugia': ('Perugia', 'PER', 'Italy', 'Perugia'),
    'rangers': ('Rangers', 'RAN', 'Scotland', 'Rangers'),
    'salernitana': ('Salernitana', 'SAL', 'Italy', 'Salernitana'),
    'fc-sion': ('Sion', 'SIO', 'Switzerland', 'Sion'),
    'panathinaikos': ('Panathinaikos', 'PAO', 'Greece', 'Panathinaikos'),
    'persib-bandung': ('Persib Bandung', 'PSB', 'Indonesia', 'Persib Bandung'),
    'sabail': ('Sabail', 'SAB', 'Azerbaijan', 'Sabail'),
    'koge': ('Køge', 'KOG', 'Denmark', None),
    'de-graafschap': ('De Graafschap', 'DGR', 'Netherlands', 'De Graafschap'),
    'agovv': ('AGOVV Apeldoorn', 'AGO', 'Netherlands', None),
    'al-duhail': ('Al-Duhail', 'DUH', 'Qatar', 'Al-Duhail'),
    'marsonia': ('Marsonia', 'MRS', 'Croatia', None),
    'nk-zagreb': ('NK Zagreb', 'NKZ', 'Croatia', 'NK Zagreb'),
    'mantova': ('Mantova', 'MAN', 'Italy', 'Mantova'),
    'chennaiyin': ('Chennaiyin', 'CFC', 'India', 'Chennaiyin'),
    'vancouver-whitecaps-nasl': ('Vancouver Whitecaps', 'VAN', 'Canada', None),
    'cobh-ramblers': ('Cobh Ramblers', 'COB', 'Ireland', 'Cobh Ramblers'),
    'dukla-praga': ('Dukla Praga', 'DUK', 'Czechia', None),
    'valenciennes': ('Valenciennes', 'VAL', 'France', 'Valenciennes'),
}

ES, BR, FR, DE, IT = ('España', '🇪🇸'), ('Brasil', '🇧🇷'), ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹')
EN = ('Inglaterra', '🏴\U000e0067\U000e0062\U000e0065\U000e006e\U000e0067\U000e007f')
NL, CZ, PT = ('Países Bajos', '🇳🇱'), ('República Checa', '🇨🇿'), ('Portugal', '🇵🇹')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil (12) ──
    ('Kepa Arrizabalaga', 'facil', P, ES, 1994, ('España', 13), ['Kepa'],
     'En 2018 el Chelsea pagó su cláusula de 80 millones de euros: fue el fichaje más caro de la historia para un portero.',
     [c('athletic-club', 2015, 2018), cedido('sd-ponferradina', 2015, 2015), cedido('valladolid', 2015, 2016), c('chelsea', 2018, 2025),
      cedido('real-madrid', 2023, 2024), cedido('afc-bournemouth', 2024, 2025), c('arsenal', 2025, 2026)]),
    ('Diego López', 'facil', P, ES, 1981, ('España', 1), ['Diego López Rodríguez'],
     'En enero de 2013 volvió al Real Madrid por la lesión de Casillas y siguió de titular en la Liga aunque Casillas ya se había recuperado.',
     [c('cd-lugo', 1999, 2000), c('real-madrid', 2005, 2007), c('villarreal', 2007, 2012), c('sevilla', 2012, 2013), c('real-madrid', 2013, 2014),
      c('milan', 2014, 2017), cedido('rcd-espanyol-de-barcelona', 2016, 2017), c('rcd-espanyol-de-barcelona', 2017, 2022), c('rayo-vallecano', 2022, 2023)]),
    ('Kiko Casilla', 'facil', P, ES, 1986, ('España', 1), ['Francisco Casilla', 'Francisco Casilla Cortés', 'Casilla'],
     'Volvió al Real Madrid en 2015 y ganó tres Copas de Europa como suplente de Keylor Navas.',
     [c('rcd-espanyol-de-barcelona', 2008, 2015), cedido('cadiz', 2008, 2010), cedido('fc-cartagena', 2010, 2011), c('real-madrid', 2015, 2019),
      c('leeds-united-f-c', 2019, 2022), cedido('elche', 2021, 2022)]),
    ('César Azpilicueta', 'facil', D, ES, 1989, ('España', 44), ['Azpilicueta', 'César Azpilicueta Tanco', 'Azpi'],
     'Es el único jugador que ha ganado con el Chelsea todos los títulos importantes: Premier, FA Cup, Copa de la Liga, Champions, Europa League, Supercopa de Europa y Mundial de Clubes.',
     [c('atletico-osasuna', 2007, 2010), c('olympique-de-marsella', 2010, 2012), c('chelsea', 2012, 2023), c('atletico', 2023, 2025), c('sevilla', 2025, 2026)]),
    ('Nacho', 'facil', D, ES, 1990, ('España', 29), ['Nacho Fernández', 'José Ignacio Fernández Iglesias'],
     'En 2016 contó que tiene diabetes tipo 1 desde los 12 años, y aun así llegó a capitán del Real Madrid.',
     [c('real-madrid', 2011, 2024), c('al-qadsiah', 2024, 2026)]),
    ('Raúl Albiol', 'facil', D, ES, 1985, ('España', 58), ['Albiol', 'Raúl Albiol Tortajada'],
     'Es campeón del mundo de 2010 sin haber jugado un minuto en el torneo: una lesión en un entrenamiento lo dejó en el banquillo.',
     [c('valencia', 2004, 2009), cedido('getafe', 2004, 2005), c('real-madrid', 2009, 2013), c('ssc-napoli', 2013, 2019), c('villarreal', 2019, 2025),
      c('pisa-sc', 2025, 2026)]),
    ('Míchel Salgado', 'facil', D, ES, 1975, ('España', 53), ['Michel Salgado', 'Míchel Salgado Fernández', 'Salgado'],
     'Steve McManaman, su compañero en el Madrid, lo describió como «la persona más dura del mundo», también en los entrenamientos.',
     [c('rc-celta-de-vigo', 1995, 1999), cedido('ud-salamanca', 1996, 1997), c('real-madrid', 1999, 2009), c('blackburn-rovers', 2009, 2012)]),
    ('Carlos Marchena', 'facil', D, ES, 1979, ('España', 69), ['Marchena', 'Carlos Marchena López'],
     'En 2010 llegó a 50 partidos seguidos con España sin perder y superó el récord de Garrincha, que tenía 49.',
     [c('sevilla', 1997, 2000), c('s-l-benfica', 2000, 2001), c('valencia', 2001, 2010), c('villarreal', 2010, 2012), c('deportivo-de-a-coruna', 2012, 2014),
      c('kerala-blasters', 2015, 2015)]),
    ('Casemiro', 'facil', M, BR, 1992, ('Brasil', 91), ['Carlos Henrique Casimiro', 'Carlos Henrique Casemiro'],
     'Ganó cinco Copas de Europa con el Real Madrid, adonde llegó cedido en 2013 desde el São Paulo.',
     [c('sao-paulo-fc', 2010, 2013), c('real-madrid', 2013, 2022), cedido('porto', 2014, 2015), c('man-utd', 2022, 2026), c('inter-de-miami', 2026, 2026)]),
    ('Pedri', 'facil', M, ES, 2002, ('España', 55), ['Pedro González', 'Pedro González López'],
     'En 2021, en su primera temporada en el Barça, ganó el Golden Boy y el Trofeo Kopa al mejor jugador joven del mundo.',
     [c('ud-las-palmas', 2019, 2020), c('barcelona', 2020, 2026)]),
    ('Lamine Yamal', 'facil', F, ES, 2007, ('España', 38), ['Lamine Yamal Nasraoui Ebana', 'Yamal'],
     'En la Eurocopa 2024 se convirtió en el goleador más joven de la historia del torneo, con 16 años, y España fue campeona.',
     [c('barcelona', 2023, 2026)]),
    ('Borja Iglesias', 'facil', F, ES, 1993, ('España', 9), ['Borja Iglesias Quintas', 'Panda'],
     'Le apodan «el Panda» por la canción del mismo nombre del rapero Desiigner.',
     [c('rc-celta-de-vigo', 2014, 2018), cedido('zaragoza', 2017, 2018), c('rcd-espanyol-de-barcelona', 2018, 2019), c('betis', 2019, 2025),
      cedido('bayer-04-leverkusen', 2024, 2024), cedido('rc-celta-de-vigo', 2024, 2025), c('rc-celta-de-vigo', 2025, 2026)]),
    # ── Normal (13) ──
    ('Edwin van der Sar', 'normal', P, NL, 1970, ('Países Bajos', 130), ['Van der Sar'],
     'En la temporada 2008-09, con el Manchester United, estuvo 1.311 minutos sin encajar un gol de liga, récord mundial.',
     [c('ajax', 1990, 1999), c('juventus', 1999, 2001), c('fulham', 2001, 2005), c('man-utd', 2005, 2011)]),
    ('Hugo Lloris', 'normal', P, FR, 1986, ('Francia', 145), ['Lloris'],
     'Levantó el Mundial 2018 como capitán de Francia y es el jugador con más partidos de su selección: 145.',
     [c('ogc-niza', 2005, 2008), c('olympique-de-lyon', 2008, 2012), c('tottenham-hotspur', 2012, 2024), c('los-angeles', 2024, 2026)]),
    ('Alisson', 'normal', P, BR, 1992, ('Brasil', 83), ['Alisson Becker', 'Alisson Ramsés Becker'],
     'En mayo de 2021 marcó de cabeza en el último minuto el 1-2 ante el West Brom: el primer gol de un portero del Liverpool en partido oficial en 129 años.',
     [c('internacional', 2013, 2016), c('as-roma', 2016, 2018), c('liverpool', 2018, 2026)]),
    ('Rio Ferdinand', 'normal', D, EN, 1978, ('Inglaterra', 81), ['Ferdinand', 'Rio Gavin Ferdinand'],
     'Batió dos veces el récord de traspaso británico: 18 millones de libras al fichar por el Leeds y unos 30 al irse al Manchester United.',
     [c('west-ham-united', 1995, 2000), cedido('afc-bournemouth', 1996, 1997), c('leeds-united-f-c', 2000, 2002), c('man-utd', 2002, 2014), c('qpr', 2014, 2015)]),
    ('Ashley Cole', 'normal', D, EN, 1980, ('Inglaterra', 107), ['Cole', 'Ashley Cole'],
     'Ha ganado siete FA Cup (tres con el Arsenal y cuatro con el Chelsea), más que ningún otro jugador de la historia.',
     [c('arsenal', 1999, 2006), cedido('crystal-palace', 2000, 2000), c('chelsea', 2006, 2014), c('as-roma', 2014, 2016), c('la-galaxy', 2016, 2018),
      c('derby-county', 2019, 2019)]),
    ('Mats Hummels', 'normal', D, DE, 1988, ('Alemania', 78), ['Hummels'],
     'En los cuartos del Mundial 2014 marcó de cabeza, en una falta sacada por Kroos, el único gol ante Francia en Maracaná.',
     [c('fc-bayern-munich', 2007, 2009), cedido('borussia-dortmund', 2008, 2009), c('borussia-dortmund', 2009, 2016), c('fc-bayern-munich', 2016, 2019),
      c('borussia-dortmund', 2019, 2024), c('as-roma', 2024, 2025)]),
    ('Giorgio Chiellini', 'normal', D, IT, 1984, ('Italia', 117), ['Chiellini'],
     'Ganó con la Juventus nueve ligas seguidas, de 2012 a 2020, el récord de la Serie A.',
     [c('us-livorno-1915', 2000, 2004), c('juventus', 2004, 2022), cedido('fiorentina', 2004, 2005), c('los-angeles', 2022, 2023)]),
    ('Jérémy Mathieu', 'normal', D, FR, 1983, ('Francia', 5), ['Mathieu', 'Jeremy Mathieu'],
     'Fichó por el Barça en 2014, con 30 años, y en su primera temporada ganó el triplete: Liga, Copa y Champions.',
     [c('sochaux', 2002, 2005), c('toulouse-fc', 2005, 2009), c('valencia', 2009, 2014), c('barcelona', 2014, 2017), c('sporting-cp', 2017, 2020)]),
    ('Dani Parejo', 'normal', M, ES, 1989, ('España', 4), ['Daniel Parejo', 'Daniel Parejo Muñoz', 'Parejo'],
     'En su primera temporada como capitán del Valencia, la 2014-15, marcó 12 goles, su mejor cifra.',
     [c('real-madrid', 2008, 2009), cedido('qpr', 2008, 2008), c('getafe', 2009, 2011), c('valencia', 2011, 2020), c('villarreal', 2020, 2026)]),
    ('Paul Scholes', 'normal', M, EN, 1974, ('Inglaterra', 66), ['Scholes'],
     'Se retiró en 2011 y en enero de 2012 volvió a jugar con el Manchester United por las lesiones en el centro del campo; se retiró de nuevo en 2013.',
     [c('man-utd', 1993, 2013)]),
    ('Bruno Fernandes', 'normal', M, PT, 1994, ('Portugal', 99), ['Bruno Miguel Borges Fernandes'],
     'En la Premier 2025-26 dio 21 asistencias, el récord de una temporada de la competición.',
     [c('novara', 2012, 2013), c('udinese', 2013, 2016), c('sampdoria', 2016, 2017), c('sporting-cp', 2017, 2020), c('man-utd', 2020, 2026)]),
    ('Christian Vieri', 'normal', F, IT, 1973, ('Italia', 49), ['Vieri', 'Bobo Vieri'],
     'En 1999 el Inter pagó por él 49 millones de euros, el traspaso más caro del mundo en aquel momento.',
     [c('torino', 1991, 1992), c('pisa-sc', 1992, 1993), c('ravenna', 1993, 1994), c('venezia', 1994, 1995), c('atalanta-bc', 1995, 1996), c('juventus', 1996, 1997),
      c('atletico', 1997, 1998), c('lazio', 1998, 1999), c('inter', 1999, 2005), c('milan', 2005, 2006), c('monaco', 2006, 2006), c('atalanta-bc', 2006, 2007),
      c('fiorentina', 2007, 2008), c('atalanta-bc', 2008, 2009)]),
    ('Paco Alcácer', 'normal', F, ES, 1993, ('España', 19), ['Francisco Alcácer', 'Francisco Alcácer García', 'Alcácer'],
     'En 2018-19, cedido en el Dortmund, marcó 10 goles saliendo del banquillo, récord de la Bundesliga para un suplente en una temporada.',
     [c('valencia', 2010, 2016), cedido('getafe', 2012, 2013), c('barcelona', 2016, 2019), cedido('borussia-dortmund', 2018, 2019), c('borussia-dortmund', 2019, 2020),
      c('villarreal', 2020, 2022), c('sharjah', 2022, 2025), cedido('emirates', 2023, 2024)]),
    # ── Difícil (13) ──
    ('Júlio César', 'dificil', P, BR, 1979, ('Brasil', 87), ['Julio Cesar', 'Júlio César Soares de Espíndola'],
     'Fue el portero del Inter del triplete de 2010: Liga, Copa de Italia y Champions con Mourinho.',
     [c('flamengo', 1997, 2005), c('inter', 2005, 2012), c('qpr', 2012, 2014), cedido('toronto-fc', 2014, 2014), c('s-l-benfica', 2014, 2017), c('flamengo', 2018, 2018)]),
    ('Dida', 'dificil', P, BR, 1973, ('Brasil', 91), ['Nélson de Jesus Silva'],
     'Paró tres penaltis en la tanda de la final de Champions de 2003 y el Milan ganó a la Juventus.',
     [c('e-c-vitoria', 1992, 1993), c('cruzeiro-e-c', 1994, 1999), c('s-c-corinthians-paulista', 1999, 2000), c('milan', 2000, 2010),
      cedido('s-c-corinthians-paulista', 2001, 2002), c('portuguesa', 2012, 2012), c('gremio', 2013, 2013), c('internacional', 2014, 2015)]),
    ('Claudio Bravo', 'dificil', P, ('Chile', '🇨🇱'), 1983, ('Chile', 150), ['Bravo', 'Claudio Andrés Bravo Muñoz'],
     'Fue el capitán de Chile en las dos Copas América que ganó, en 2015 y 2016.',
     [c('social-y-deportivo-colo-colo', 2002, 2006), c('real-sociedad', 2006, 2014), c('barcelona', 2014, 2016), c('manchester-city', 2016, 2020), c('betis', 2020, 2024)]),
    ('Patrice Evra', 'dificil', D, FR, 1981, ('Francia', 81), ['Evra'],
     'Hijo de un diplomático, nació en Senegal y llegó a Europa con un año; fue capitán del Manchester United y de Francia.',
     [c('marsala', 1998, 1999), c('ac-monza', 1999, 2000), c('ogc-niza', 2000, 2002), c('monaco', 2002, 2006), c('man-utd', 2006, 2014), c('juventus', 2014, 2017),
      c('olympique-de-marsella', 2017, 2017), c('west-ham-united', 2018, 2018)]),
    ('Sami Hyypiä', 'dificil', D, ('Finlandia', '🇫🇮'), 1973, ('Finlandia', 105), ['Hyypiä', 'Sami Hyypia'],
     'En 1999 fichó por el Liverpool, el equipo del que era aficionado de niño, por 2,6 millones de libras.',
     [c('kumu', 1990, 1991), c('mypa', 1992, 1995), c('willem-ii', 1995, 1999), c('liverpool', 1999, 2009), c('bayer-04-leverkusen', 2009, 2011)]),
    ('Ricardo Carvalho', 'dificil', D, PT, 1978, ('Portugal', 89), ['Carvalho', 'Ricardo Alberto Silveira de Carvalho'],
     'En 2004 fue elegido mejor defensa de la UEFA y quedó noveno en el Balón de Oro, el único defensa entre los diez primeros.',
     [c('porto', 1997, 2004), cedido('leca', 1998, 1999), cedido('vitoria-setubal', 1999, 2000), cedido('f-c-alverca', 2000, 2001), c('chelsea', 2004, 2010),
      c('real-madrid', 2010, 2013), c('monaco', 2013, 2016), c('shanghai-port', 2017, 2017)]),
    ('Gabriel Milito', 'dificil', D, ('Argentina', '🇦🇷'), 1980, ('Argentina', 42), ['Gaby Milito', 'Milito'],
     'Con el Independiente se enfrentaba en el derbi de Avellaneda a su hermano mayor Diego, que jugaba en el Racing.',
     [c('independiente', 1997, 2003), c('zaragoza', 2003, 2007), c('barcelona', 2007, 2011), c('independiente', 2011, 2012)]),
    ('Gennaro Gattuso', 'dificil', M, IT, 1978, ('Italia', 73), ['Gattuso', 'Rino Gattuso'],
     'Con 19 años dejó el Perugia por el Rangers escocés; el Perugia denunció el fichaje ante la FIFA, sin éxito.',
     [c('perugia', 1995, 1997), c('rangers', 1997, 1998), c('salernitana', 1998, 1999), c('milan', 1999, 2012), c('fc-sion', 2012, 2013)]),
    ('Michael Essien', 'dificil', M, ('Ghana', '🇬🇭'), 1982, ('Ghana', 59), ['Essien'],
     'Le apodaban «el Bisonte» por su fuerza y su forma de ir al choque en todo el campo.',
     [c('sc-bastia', 2000, 2003), c('olympique-de-lyon', 2003, 2005), c('chelsea', 2005, 2014), cedido('real-madrid', 2012, 2013), c('milan', 2014, 2015),
      c('panathinaikos', 2015, 2016), c('persib-bandung', 2017, 2018), c('sabail', 2019, 2020)]),
    ('Tomáš Rosický', 'dificil', M, CZ, 1980, ('República Checa', 105), ['Rosický', 'Tomas Rosicky'],
     'En Alemania le llamaban «el pequeño Mozart» por cómo dirigía el juego.',
     [c('sparta-praga', 1998, 2001), c('borussia-dortmund', 2001, 2006), c('arsenal', 2006, 2016), c('sparta-praga', 2016, 2017)]),
    ('Jon Dahl Tomasson', 'dificil', F, ('Dinamarca', '🇩🇰'), 1976, ('Dinamarca', 112), ['Tomasson'],
     'Es el máximo goleador de la historia de Dinamarca, empatado con Poul Nielsen: 52 goles en 112 partidos.',
     [c('koge', 1992, 1994), c('sc-heerenveen', 1994, 1997), c('newcastle-united', 1997, 1998), c('feyenoord-rotterdam', 1998, 2002), c('milan', 2002, 2005),
      c('vfb-stuttgart', 2005, 2007), c('villarreal', 2007, 2008), c('feyenoord-rotterdam', 2008, 2011)]),
    ('Klaas-Jan Huntelaar', 'dificil', F, NL, 1983, ('Países Bajos', 76), ['Huntelaar'],
     'Con el Schalke fue el máximo goleador de la Bundesliga 2011-12, con 29 goles.',
     [c('psv-eindhoven', 2002, 2004), cedido('de-graafschap', 2003, 2003), cedido('agovv', 2003, 2004), c('sc-heerenveen', 2004, 2006), c('ajax', 2006, 2009),
      c('real-madrid', 2009, 2009), c('milan', 2009, 2010), c('schalke-04', 2010, 2017), c('ajax', 2017, 2021), c('schalke-04', 2021, 2021)]),
    ('Mario Mandžukić', 'dificil', F, ('Croacia', '🇭🇷'), 1986, ('Croacia', 89), ['Mandzukic', 'Mandžukić'],
     'En la final del Mundial 2018 fue el primer jugador en marcarse un gol en propia puerta en una final; después marcó el segundo de Croacia.',
     [c('marsonia', 2004, 2005), c('nk-zagreb', 2005, 2007), c('gnk-dinamo-zagreb', 2007, 2010), c('vfl-wolfsburg', 2010, 2012), c('fc-bayern-munich', 2012, 2014),
      c('atletico', 2014, 2015), c('juventus', 2015, 2019), c('al-duhail', 2019, 2020), c('milan', 2021, 2021)]),
    # ── Leyenda (12) ──
    ('Dino Zoff', 'leyenda', P, IT, 1942, ('Italia', 112), ['Zoff'],
     'Es el campeón del mundo más veterano: levantó el Mundial 1982 como capitán de Italia con 40 años.',
     [c('udinese', 1961, 1963), c('mantova', 1963, 1967), c('ssc-napoli', 1967, 1972), c('juventus', 1972, 1983)]),
    ('Oliver Kahn', 'leyenda', P, DE, 1969, ('Alemania', 86), ['Kahn'],
     'En el Mundial 2002 fue el único portero de la historia en ganar el Balón de Oro al mejor jugador del torneo.',
     [c('karlsruher-sc', 1987, 1994), c('fc-bayern-munich', 1994, 2008)]),
    ('Luis Arconada', 'leyenda', P, ES, 1954, ('España', 68), ['Arconada', 'Luis Miguel Arconada'],
     'Al celebrar la Eurocopa 2008, Palop recogió la medalla de manos de Platini con la camiseta que Arconada llevó en la final de 1984.',
     [c('real-sociedad', 1974, 1989)]),
    ('Paolo Maldini', 'leyenda', D, IT, 1968, ('Italia', 126), ['Maldini'],
     'Levantó la Champions de 2003 como capitán del Milan en Inglaterra, 40 años después de que lo hiciera su padre Cesare, también en Inglaterra.',
     [c('milan', 1984, 2009)]),
    ('Alessandro Nesta', 'leyenda', D, IT, 1976, ('Italia', 78), ['Nesta'],
     'Como capitán de la Lazio marcó el gol decisivo de la final de Copa de Italia de 1998, ante el Milan.',
     [c('lazio', 1993, 2002), c('milan', 2002, 2012), c('cf-montreal', 2012, 2014), c('chennaiyin', 2014, 2014)]),
    ('Cafu', 'leyenda', D, BR, 1970, ('Brasil', 142), ['Marcos Evangelista de Morais'],
     'Fue el primer jugador en disputar tres finales del Mundial (1994, 1998 y 2002) y es el que más partidos tiene con Brasil: 142.',
     [c('sao-paulo-fc', 1989, 1994), c('zaragoza', 1995, 1995), c('esporte-clube-juventude', 1995, 1995), c('sociedade-esportiva-palmeiras', 1995, 1997),
      c('as-roma', 1997, 2003), c('milan', 2003, 2008)]),
    ('Ruud Krol', 'leyenda', D, NL, 1949, ('Países Bajos', 83), ['Krol'],
     'Capitán del Ajax desde 1974, se quedó en el club cuando Cruyff y Neeskens se marcharon; fue una pieza clave del «fútbol total».',
     [c('ajax', 1969, 1980), c('vancouver-whitecaps-nasl', 1980, 1980), c('ssc-napoli', 1980, 1984), c('as-cannes', 1984, 1986)]),
    ('Andoni Goikoetxea', 'leyenda', D, ES, 1956, ('España', 39), ['Goikoetxea', 'Goicoechea'],
     'Ganó con el Athletic las Ligas de 1983 y 1984; la segunda, con doblete de Liga y Copa.',
     [c('athletic-club', 1975, 1987), c('atletico', 1987, 1990)]),
    ('Roy Keane', 'leyenda', M, ('Irlanda', '🇮🇪'), 1971, ('Irlanda', 67), ['Keane'],
     'Empezó en el Cobh Ramblers, un club semiprofesional irlandés, y fue capitán del Manchester United de 1997 a 2005.',
     [c('cobh-ramblers', 1989, 1990), c('nottingham-forest', 1990, 1993), c('man-utd', 1993, 2005), c('celtic', 2005, 2006)]),
    ('Pavel Nedvěd', 'leyenda', M, CZ, 1972, ('República Checa', 91), ['Nedved', 'Nedvěd'],
     'Ganó el Balón de Oro de 2003: fue el segundo checo en lograrlo, tras Josef Masopust.',
     [c('dukla-praga', 1990, 1992), c('sparta-praga', 1992, 1996), c('lazio', 1996, 2001), c('juventus', 2001, 2009)]),
    ('Jean-Pierre Papin', 'leyenda', F, FR, 1963, ('Francia', 54), ['Papin', 'JPP'],
     'Fue máximo goleador de la liga francesa cinco temporadas seguidas (1988-1992) con el Marsella y ganó el Balón de Oro de 1991.',
     [c('valenciennes', 1984, 1985), c('club-brujas', 1985, 1986), c('olympique-de-marsella', 1986, 1992), c('milan', 1992, 1994), c('fc-bayern-munich', 1994, 1996),
      c('fc-girondins-de-burdeos', 1996, 1998), c('en-avant-guingamp', 1998, 1999)]),
    ('Alan Shearer', 'leyenda', F, EN, 1970, ('Inglaterra', 63), ['Shearer'],
     'Es el máximo goleador de la historia de la Premier League, con 260 goles.',
     [c('southampton', 1988, 1992), c('blackburn-rovers', 1992, 1996), c('newcastle-united', 1996, 2006)]),
]

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


q = lambda s: 'null' if s is None else "'" + str(s).replace("'", "''") + "'"
arr = lambda xs: "'{" + ','.join('"' + x.replace('"', '\\"').replace("'", "''") + '"' for x in xs) + "}'::text[]"


def ids():
    return [slug(f[0]) for f in FUTBOLISTAS]


# Media a mano (lo mejor de su carrera; misma escala que src/data/medias.js, donde también está)
MEDIA = {
    'kepa-arrizabalaga': 82, 'diego-lopez': 82, 'kiko-casilla': 79, 'cesar-azpilicueta': 85, 'nacho': 81, 'raul-albiol': 83,
    'michel-salgado': 82, 'carlos-marchena': 80, 'casemiro': 88, 'pedri': 88, 'lamine-yamal': 91, 'borja-iglesias': 78,
    'edwin-van-der-sar': 90, 'hugo-lloris': 85, 'alisson': 90, 'rio-ferdinand': 88, 'ashley-cole': 86, 'mats-hummels': 86,
    'giorgio-chiellini': 87, 'jeremy-mathieu': 80, 'dani-parejo': 83, 'paul-scholes': 89, 'bruno-fernandes': 88,
    'christian-vieri': 88, 'paco-alcacer': 79,
    'julio-cesar': 87, 'dida': 85, 'claudio-bravo': 84, 'patrice-evra': 85, 'sami-hyypia': 84, 'ricardo-carvalho': 86,
    'gabriel-milito': 83, 'gennaro-gattuso': 85, 'michael-essien': 86, 'tomas-rosicky': 83, 'jon-dahl-tomasson': 81,
    'klaas-jan-huntelaar': 84, 'mario-mandzukic': 85,
    'dino-zoff': 93, 'oliver-kahn': 92, 'luis-arconada': 87, 'paolo-maldini': 95, 'alessandro-nesta': 91, 'cafu': 91,
    'ruud-krol': 88, 'andoni-goikoetxea': 84, 'roy-keane': 89, 'pavel-nedved': 91, 'jean-pierre-papin': 89, 'alan-shearer': 91,
}


if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA)
    print('-- Lote 3 (20 dic 2026): 50 futbolistas (12 porteros, 19 defensas, 10 centrocampistas, 9 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_3.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_3.md).')
    for cid, (nombre, siglas, pais, busqueda) in CLUBES.items():
        print(f'insert into futrack.clubes (id, nombre, siglas, pais, busqueda) values ({q(cid)}, {q(nombre)}, {q(siglas)}, {q(pais)}, {q(busqueda)}) on conflict (id) do nothing;')
    for nombre, nivel, pos, (pais, bandera), nac, (sel, pj), alias, dato, tray in FUTBOLISTAS:
        fid = slug(nombre)
        print(f'insert into futrack.futbolistas (id, nombre, alias, posicion, pais, bandera, nacimiento, seleccion_pais, seleccion_partidos, dato, nivel, verificado) '
              f'values ({q(fid)}, {q(nombre)}, {arr(alias)}, {q(pos)}, {q(pais)}, {q(bandera)}, {nac}, {q(sel)}, {pj}, {q(dato)}, {q(nivel)}, true);')
        filas = ', '.join(f'({q(fid)}, {i}, {q(cl)}, {d}, {h}, {"true" if ced else "false"})' for i, (cl, d, h, ced) in enumerate(tray, 1))
        print(f'insert into futrack.trayectorias (futbolista_id, orden, club_id, desde, hasta, cedido) values {filas};')
    print('update futrack.futbolistas f set media = v.m from (values ' + ', '.join(f"('{k}', {v})" for k, v in MEDIA.items()) + ') v(id, m) where f.id = v.id;')
    # Que todos estén en el buscador (los que ya estaban, con una fama mínima para no quedar detrás de homónimos)
    nombres = [f[0] for f in FUTBOLISTAS]
    print('insert into futrack.nombres_buscador (nombre, clave, fama) select n, futrack.normalizar(n), 60 from unnest(' + arr(nombres) + ') n '
          'where not exists (select 1 from futrack.nombres_buscador b where b.nombre = n);')
    print('update futrack.nombres_buscador set fama = greatest(fama, 60) where nombre = any(' + arr(nombres) + ');')
