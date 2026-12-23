"""Lote 11 (22 dic 2026): 50 futbolistas (7 POR, 16 DEF, 15 MC, 12 DEL), 3 españoles.

A petición del usuario: «haz otra carga de jugadores».
A mano, como los lotes 2-10: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 22 dic 2026 (fuentes y decisiones en verificacion_lote_11.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_11.py > db/migraciones/102_lote_11.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'hapoel-nazareth-illit': ('Hapoel Nazareth Illit', 'HNI', 'Israel', None),
    'hapoel-haifa': ('Hapoel Haifa', 'HHA', 'Israel', 'Hapoel Haifa'),
    'maccabi-haifa': ('Maccabi Haifa', 'MHA', 'Israel', 'Maccabi Haifa'),
    'aldosivi': ('Aldosivi', 'ALD', 'Argentina', 'Aldosivi'),
    'tonnerre-abomey': ("Tonnerre d'Abomey", 'TAB', 'Benin', None),
    'coton-sport': ('Coton Sport', 'COT', 'Cameroon', 'Coton Sport'),
    'alcorcon': ('Alcorcón', 'ADA', 'Spain', 'Alcorcon'),
    'manchego': ('Manchego', 'CDM', 'Spain', None),
    'abha': ('Abha', 'ABH', 'Saudi Arabia', 'Abha'),
    'sokol-tychy': ('Sokół Tychy', 'TYC', 'Poland', None),
    'troyes': ('Troyes', 'EST', 'France', 'Troyes'),
    'bristol-city': ('Bristol City', 'BRC', 'England', 'Bristol City'),
    'ibv': ('ÍBV', 'IBV', 'Iceland', 'IBV'),
    'csm-resita': ('CSM Reșița', 'RES', 'Romania', 'Resita'),
    'ales': ('Alès', 'ALE', 'France', None),
    'bellmare-hiratsuka': ('Bellmare Hiratsuka', 'BEL', 'Japan', None),
    'kyoto-purple-sanga': ('Kyoto Purple Sanga', 'KYO', 'Japan', None),
    'genclerbirligi': ('Gençlerbirliği', 'GEN', 'Turkey', 'Genclerbirligi'),
    'isloch': ('Isloch', 'ISL', 'Belarus', 'Isloch'),
    'gornik-zabrze': ('Górnik Zabrze', 'GOR', 'Poland', 'Gornik Zabrze'),
    'kayserispor': ('Kayserispor', 'KAY', 'Turkey', 'Kayserispor'),
    'peterborough-united': ('Peterborough United', 'POS', 'England', 'Peterborough'),
    'pohang-steelers': ('Pohang Steelers', 'POH', 'South Korea', 'Pohang Steelers'),
    'belgrano': ('Belgrano', 'CAB', 'Argentina', 'Belgrano'),
    'radnicki-nis': ('Radnički Niš', 'RNI', 'Serbia', 'Radnicki Nis'),
    'vorwarts-steyr': ('Vorwärts Steyr', 'VST', 'Austria', 'Vorwarts Steyr'),
    'aris-limassol': ('Aris Limassol', 'ARL', 'Cyprus', 'Aris Limassol'),
    'huddersfield-town': ('Huddersfield Town', 'HUD', 'England', 'Huddersfield'),
    'vanlose': ('Vanløse', 'VAN', 'Denmark', None),
}

ES, AR, BR, CO = ('España', '🇪🇸'), ('Argentina', '🇦🇷'), ('Brasil', '🇧🇷'), ('Colombia', '🇨🇴')
FR, DE, IT, DK = ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹'), ('Dinamarca', '🇩🇰')
EN, SC, IE = ('Inglaterra', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'), ('Escocia', '🏴󠁧󠁢󠁳󠁣󠁴󠁿'), ('Irlanda', '🇮🇪')
RS, PL, RO, UA = ('Serbia', '🇷🇸'), ('Polonia', '🇵🇱'), ('Rumanía', '🇷🇴'), ('Ucrania', '🇺🇦')
CM, TG, IL, BY = ('Camerún', '🇨🇲'), ('Togo', '🇹🇬'), ('Israel', '🇮🇱'), ('Bielorrusia', '🇧🇾')
JP, KR = ('Japón', '🇯🇵'), ('Corea del Sur', '🇰🇷')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Leo Franco', 'facil', P, AR, 1977, ('Argentina', 4), ['Leonardo Franco'],
     'En los cuartos del Mundial 2006, contra Alemania, salió por el lesionado Abbondanzieri y le tocó la tanda de penaltis.',
     [c('independiente', 1995, 1997), c('rcd-mallorca', 1999, 2004), c('atletico', 2004, 2009), c('galatasaray-s-k', 2009, 2010),
      c('zaragoza', 2010, 2014), c('san-lorenzo-de-almagro', 2014, 2015), c('sd-huesca', 2015, 2016)]),
    ('Dudu Aouate', 'facil', P, IL, 1977, ('Israel', 78), ['Aouate', 'David Aouate'],
     'En 2013 igualó el récord de partidos de un portero con el Mallorca.',
     [cedido('hapoel-nazareth-illit', 1995, 1996), c('maccabi-tel-aviv', 1997, 1998), c('hapoel-haifa', 1998, 2001), c('maccabi-haifa', 2001, 2003),
      c('racing-de-santander', 2003, 2006), c('deportivo-de-a-coruna', 2006, 2008), c('rcd-mallorca', 2009, 2014)]),
    ('Fabricio Coloccini', 'facil', D, AR, 1982, ('Argentina', 39), ['Coloccini'],
     'El Milan lo tuvo cinco años en propiedad y casi siempre cedido; en Newcastle acabó de capitán.',
     [c('boca-juniors', 1998, 1999), c('milan', 1999, 2004), cedido('san-lorenzo-de-almagro', 2000, 2001), cedido('deportivo-alaves', 2001, 2002),
      cedido('atletico', 2002, 2003), cedido('villarreal', 2003, 2004), c('deportivo-de-a-coruna', 2004, 2008), c('newcastle-united', 2008, 2016),
      c('san-lorenzo-de-almagro', 2016, 2021), c('aldosivi', 2021, 2021)]),
    ('Luis Amaranto Perea', 'facil', D, CO, 1979, ('Colombia', 72), ['Perea', 'Luis Perea'],
     'En 2011 llegó a 289 partidos y se convirtió en el extranjero con más encuentros en el Atlético.',
     [c('deportivo-independiente-medellin', 1999, 2003), c('boca-juniors', 2003, 2004), c('atletico', 2004, 2012), c('cruz-azul', 2012, 2014)]),
    ('Djené', 'facil', D, TG, 1991, ('Togo', 93), ['Djene', 'Djené Dakonam', 'Djene Dakonam'],
     'En abril de 2026 pasó a ser el segundo jugador con más partidos en la historia del Getafe.',
     [c('tonnerre-abomey', 2009, 2011), c('coton-sport', 2011, 2014), c('alcorcon', 2014, 2016), c('sint-truiden', 2016, 2017),
      c('getafe', 2017, 2026)]),
    ('Iván Helguera', 'facil', D, ES, 1975, ('España', 47), ['Helguera', 'Ivan Helguera'],
     'Fue el líbero del Madrid en la final de la Champions de 2000, un 3-0 al Valencia.',
     [c('manchego', 1995, 1996), c('albacete-balompie', 1996, 1997), c('as-roma', 1997, 1998), c('rcd-espanyol-de-barcelona', 1998, 1999),
      c('real-madrid', 1999, 2007), c('valencia', 2007, 2008)]),
    ('Sergi Barjuán', 'facil', D, ES, 1971, ('España', 56), ['Sergi', 'Sergi Barjuan'],
     'Cruyff lo hizo debutar en la Champions, en el campo del Galatasaray, antes de haber jugado en Liga.',
     [c('barcelona', 1993, 2002), c('atletico', 2002, 2005)]),
    ('David Albelda', 'facil', M, ES, 1977, ('España', 51), ['Albelda'],
     'Fue capitán del Valencia más de diez años; en diciembre de 2007 Koeman lo apartó del equipo.',
     [c('valencia', 1995, 2013), cedido('villarreal', 1996, 1997), cedido('villarreal', 1998, 1999)]),
    ('Nabil Fekir', 'facil', M, FR, 1993, ('Francia', 25), ['Fekir'],
     'Campeón del mundo en 2018, el año antes de fichar por el Betis.',
     [c('olympique-de-lyon', 2013, 2019), c('betis', 2019, 2024), c('al-jazira-club', 2024, 2026), c('abha', 2026, 2026)]),
    ('Giovani Lo Celso', 'facil', M, AR, 1996, ('Argentina', 68), ['Lo Celso'],
     'Una lesión muscular lo dejó sin el Mundial de 2022, que ganó Argentina.',
     [c('atletico-rosario-central', 2015, 2016), c('psg', 2016, 2019), cedido('atletico-rosario-central', 2016, 2016), cedido('betis', 2018, 2019),
      c('betis', 2019, 2020), cedido('tottenham-hotspur', 2019, 2020), c('tottenham-hotspur', 2020, 2024), cedido('villarreal', 2022, 2023),
      c('betis', 2024, 2026)]),
    ('Maxi Rodríguez', 'facil', M, AR, 1981, ('Argentina', 57), ['Maxi Rodriguez', 'Maximiliano Rodríguez'],
     'Su volea a México en la prórroga de los octavos de 2006 fue elegida el mejor gol del Mundial en la votación de la FIFA.',
     [c('newell-s-old-boys', 1999, 2002), c('rcd-espanyol-de-barcelona', 2002, 2005), c('atletico', 2005, 2010), c('liverpool', 2010, 2012),
      c('newell-s-old-boys', 2012, 2017), c('penarol', 2017, 2018), c('newell-s-old-boys', 2019, 2021)]),
    ('Martin Braithwaite', 'facil', F, DK, 1991, ('Dinamarca', 69), ['Braithwaite'],
     'El Barcelona lo fichó en febrero de 2020 con el mercado cerrado, por un permiso especial.',
     [c('esbjerg-fb', 2009, 2013), c('toulouse-fc', 2013, 2017), c('middlesbrough', 2017, 2019), cedido('fc-girondins-de-burdeos', 2018, 2018),
      cedido('cd-leganes', 2019, 2019), c('cd-leganes', 2019, 2020), c('barcelona', 2020, 2022), c('rcd-espanyol-de-barcelona', 2022, 2024),
      c('gremio', 2024, 2026)]),
    ('Luka Jović', 'facil', F, RS, 1997, ('Serbia', 57), ['Jovic', 'Jović', 'Luka Jovic'],
     'Con 20 años fue el más joven en marcar cinco goles en un partido de la Bundesliga.',
     [c('fk-crvena-zvezda', 2014, 2016), c('s-l-benfica', 2016, 2019), cedido('eintracht-frankfurt', 2017, 2019),
      c('eintracht-frankfurt', 2019, 2019), c('real-madrid', 2019, 2022), cedido('eintracht-frankfurt', 2021, 2021), c('fiorentina', 2022, 2023),
      c('milan', 2023, 2025), c('aek-atenas', 2025, 2026)]),
    # ── Normal ──
    ('Jerzy Dudek', 'normal', P, PL, 1973, ('Polonia', 60), ['Dudek'],
     'Su doble parada a Shevchenko en la final de 2005 fue votada como el mejor momento de la historia de la Champions.',
     [c('sokol-tychy', 1995, 1996), c('feyenoord-rotterdam', 1996, 2001), c('liverpool', 2001, 2007), c('real-madrid', 2007, 2011)]),
    ('André Onana', 'normal', P, CM, 1996, ('Camerún', 53), ['Onana', 'Andre Onana'],
     "Llegó a la cantera del Barcelona con 14 años, desde la academia de Samuel Eto'o.",
     [c('ajax', 2016, 2022), c('inter', 2022, 2023), c('man-utd', 2023, 2026), cedido('trabzonspor', 2025, 2026)]),
    ('John Stones', 'normal', D, EN, 1994, ('Inglaterra', 94), ['Stones'],
     'En enero de 2019 sacó bajo palos un balón del Liverpool que acabó decidiendo la Premier.',
     [c('barnsley', 2012, 2013), c('everton-f-c', 2013, 2016), c('manchester-city', 2016, 2026), c('inter', 2026, 2026)]),
    ('Luke Shaw', 'normal', D, EN, 1995, ('Inglaterra', 34), ['Shaw'],
     'En 2014 su fichaje por 30 millones de libras fue el más caro de un menor de 20 años.',
     [c('southampton', 2011, 2014), c('man-utd', 2014, 2026)]),
    ('Dayot Upamecano', 'normal', D, FR, 1998, ('Francia', 49), ['Upamecano'],
     'Con 21 años jugó las semifinales de la Champions de 2020 con el Leipzig.',
     [c('fc-red-bull-salzburg', 2016, 2017), c('rb-leipzig', 2017, 2021), c('fc-bayern-munich', 2021, 2026)]),
    ('Danilo', 'normal', D, BR, 1991, ('Brasil', 75), ['Danilo Luiz', 'Danilo Luiz da Silva'],
     'Marcó el gol que dio la Libertadores al Santos en 2011 y el que se la dio al Flamengo en 2025.',
     [c('america-mineiro', 2009, 2010), c('santos-f-c', 2010, 2012), c('porto', 2012, 2015), c('real-madrid', 2015, 2017),
      c('manchester-city', 2017, 2019), c('juventus', 2019, 2025), c('flamengo', 2025, 2026)]),
    ('Nicolò Barella', 'normal', M, IT, 1997, ('Italia', 75), ['Barella', 'Nicolo Barella'],
     'Fue el capitán más joven de la historia del Cagliari, con 20 años.',
     [c('cagliari', 2015, 2020), cedido('como-1907', 2016, 2016), cedido('inter', 2019, 2020), c('inter', 2020, 2026)]),
    ('Alexis Mac Allister', 'normal', M, AR, 1998, ('Argentina', 59), ['Mac Allister'],
     'Debutó con Boca en unos octavos de la Libertadores y marcó el gol de la victoria.',
     [c('argentinos-juniors', 2016, 2019), c('brighton-hove-albion', 2019, 2023), cedido('argentinos-juniors', 2019, 2019),
      cedido('boca-juniors', 2019, 2020), c('liverpool', 2023, 2026)]),
    ('Blaise Matuidi', 'normal', M, FR, 1987, ('Francia', 84), ['Matuidi'],
     'Ganó siete ligas: cuatro seguidas en París y tres con la Juventus.',
     [c('troyes', 2004, 2007), c('as-saint-etienne', 2007, 2011), c('psg', 2011, 2017), c('juventus', 2017, 2020), c('inter-de-miami', 2020, 2021)]),
    ('Thomas Müller', 'normal', F, DE, 1989, ('Alemania', 131), ['Thomas Muller', 'Thomas Mueller'],
     'Con 756 partidos y 13 ligas, nadie ha jugado más con el Bayern.',
     [c('fc-bayern-munich', 2008, 2025), c('vancouver-whitecaps', 2025, 2026)]),
    ('Lautaro Martínez', 'normal', F, AR, 1997, ('Argentina', 87), ['Lautaro', 'Lautaro Martinez'],
     'Fue el máximo goleador de la Copa América de 2024 y marcó el gol de la final.',
     [c('racing-club', 2015, 2018), c('inter', 2018, 2026)]),
    ('Marcus Rashford', 'normal', F, EN, 1997, ('Inglaterra', 78), ['Rashford'],
     'Es el inglés más joven en marcar en su debut con la selección absoluta.',
     [c('man-utd', 2015, 2026), cedido('aston-villa', 2025, 2025), cedido('barcelona', 2025, 2026)]),
    # ── Difícil ──
    ('David James', 'dificil', P, EN, 1970, ('Inglaterra', 53), ['David Benjamin James'],
     'Con 39 años fue el debutante de más edad en un Mundial, en 2010.',
     [c('watford', 1988, 1992), c('liverpool', 1992, 1999), c('aston-villa', 1999, 2001), c('west-ham-united', 2001, 2004),
      c('manchester-city', 2004, 2006), c('portsmouth', 2006, 2010), c('bristol-city', 2010, 2012), c('afc-bournemouth', 2012, 2013),
      c('ibv', 2013, 2013), c('kerala-blasters', 2014, 2014)]),
    ('Steve Mandanda', 'dificil', P, FR, 1985, ('Francia', 35), ['Mandanda'],
     'Jugó 614 partidos con el Marsella y fue cinco veces el mejor portero de la liga francesa.',
     [c('le-havre', 2004, 2008), cedido('olympique-de-marsella', 2007, 2008), c('olympique-de-marsella', 2008, 2016),
      c('crystal-palace', 2016, 2017), c('olympique-de-marsella', 2017, 2022), c('stade-rennais', 2022, 2025)]),
    ('Juan Pablo Sorín', 'dificil', D, AR, 1976, ('Argentina', 75), ['Sorín', 'Sorin', 'Juan Pablo Sorin'],
     'Fue el capitán de Argentina en el Mundial de 2006.',
     [c('argentinos-juniors', 1994, 1995), c('juventus', 1995, 1996), c('atletico-river-plate', 1996, 1999), c('cruzeiro-e-c', 2000, 2004),
      cedido('lazio', 2002, 2003), cedido('barcelona', 2003, 2003), cedido('psg', 2003, 2004), c('villarreal', 2004, 2006),
      c('hamburger-sv', 2006, 2008), c('cruzeiro-e-c', 2008, 2009)]),
    ('Cristian Chivu', 'dificil', D, RO, 1980, ('Rumanía', 75), ['Chivu'],
     'Desde una fractura de cráneo en 2010 jugó con un casco protector; en 2026 ganó la liga como entrenador del Inter.',
     [c('csm-resita', 1997, 1998), c('universitatea-craiova', 1998, 1999), c('ajax', 1999, 2003), c('as-roma', 2003, 2007), c('inter', 2007, 2014)]),
    ('Willy Sagnol', 'dificil', D, FR, 1977, ('Francia', 58), ['Sagnol'],
     'En la final del Mundial 2006 puso el centro del cabezazo de Zidane que sacó Buffon.',
     [c('as-saint-etienne', 1995, 1997), c('monaco', 1997, 2000), c('fc-bayern-munich', 2000, 2009)]),
    ('Franck Ribéry', 'dificil', M, FR, 1983, ('Francia', 81), ['Ribéry', 'Ribery', 'Franck Ribery'],
     'Antes de ser profesional trabajó de albañil con su padre.',
     [c('us-boulogne', 2000, 2002), c('ales', 2002, 2003), c('stade-brestois-29', 2003, 2004), c('fc-metz', 2004, 2005),
      c('galatasaray-s-k', 2005, 2005), c('olympique-de-marsella', 2005, 2007), c('fc-bayern-munich', 2007, 2019), c('fiorentina', 2019, 2021),
      c('salernitana', 2021, 2022)]),
    ('Hidetoshi Nakata', 'dificil', M, JP, 1977, ('Japón', 77), ['Nakata'],
     'Fue el mejor jugador asiático en 1997 y en 1998.',
     [c('bellmare-hiratsuka', 1995, 1998), c('perugia', 1998, 2000), c('as-roma', 2000, 2001), c('parma', 2001, 2004),
      cedido('bologna-f-c-1909', 2004, 2004), c('fiorentina', 2004, 2006), cedido('bolton', 2005, 2006)]),
    ('Park Ji-sung', 'dificil', M, KR, 1981, ('Corea del Sur', 100), ['Park Ji Sung', 'Ji-sung Park'],
     'Fue el primer asiático en jugar una final de la Champions, en 2009.',
     [c('kyoto-purple-sanga', 2000, 2003), c('psv-eindhoven', 2003, 2005), c('man-utd', 2005, 2012), c('qpr', 2012, 2014),
      cedido('psv-eindhoven', 2013, 2014)]),
    ('Alexander Hleb', 'dificil', M, BY, 1981, ('Bielorrusia', 80), ['Hleb', 'Aliaksandr Hleb'],
     'De niño practicó natación y gimnasia antes que el fútbol.',
     [c('bate-borisov', 1999, 2000), c('vfb-stuttgart', 2000, 2005), c('arsenal', 2005, 2008), c('barcelona', 2008, 2012),
      cedido('vfb-stuttgart', 2009, 2010), cedido('birmingham-city-fc', 2010, 2011), cedido('vfl-wolfsburg', 2011, 2011),
      c('fc-krylia-sovetov-samara', 2012, 2012), c('bate-borisov', 2012, 2013), c('konyaspor', 2014, 2014), c('genclerbirligi', 2015, 2015),
      c('bate-borisov', 2015, 2015), c('genclerbirligi', 2016, 2016), c('bate-borisov', 2016, 2016), c('fc-krylia-sovetov-samara', 2017, 2017),
      c('bate-borisov', 2018, 2019), c('isloch', 2019, 2019)]),
    ('Christian Eriksen', 'dificil', M, DK, 1992, ('Dinamarca', 151), ['Eriksen'],
     'Es el jugador con más partidos con Dinamarca; en 2010 fue el más joven del Mundial.',
     [c('ajax', 2010, 2013), c('tottenham-hotspur', 2013, 2020), c('inter', 2020, 2021), c('brentford', 2022, 2022), c('man-utd', 2022, 2025),
      c('vfl-wolfsburg', 2025, 2026)]),
    ('Lukas Podolski', 'dificil', F, DE, 1985, ('Alemania', 130), ['Podolski', 'Poldi'],
     'Se despidió de Alemania en 2017 como capitán y con el gol de la victoria a Inglaterra.',
     [c('1-fc-koln', 2003, 2006), c('fc-bayern-munich', 2006, 2009), c('1-fc-koln', 2009, 2012), c('arsenal', 2012, 2015),
      cedido('inter', 2015, 2015), c('galatasaray-s-k', 2015, 2017), c('vissel-kobe', 2017, 2020), c('antalyaspor', 2020, 2021),
      c('gornik-zabrze', 2021, 2026)]),
    ('Emmanuel Adebayor', 'dificil', F, TG, 1984, ('Togo', 87), ['Adebayor'],
     'Mejor jugador africano de 2008, es el único togolés que lo ha ganado.',
     [c('fc-metz', 2001, 2003), c('monaco', 2003, 2006), c('arsenal', 2006, 2009), c('manchester-city', 2009, 2012),
      cedido('real-madrid', 2011, 2011), cedido('tottenham-hotspur', 2011, 2012), c('tottenham-hotspur', 2012, 2015),
      c('crystal-palace', 2016, 2016), c('istanbul-basaksehir-cf', 2017, 2019), c('kayserispor', 2019, 2019), c('club-olimpia', 2020, 2020)]),
    ('Robbie Keane', 'dificil', F, IE, 1980, ('Irlanda', 146), ['Robert Keane'],
     'Récord de partidos y goles con Irlanda; marcó con la selección en 19 años seguidos.',
     [c('wolverhampton-wanderers-f-c', 1997, 1999), c('coventry-city', 1999, 2000), c('inter', 2000, 2001), cedido('leeds-united-f-c', 2000, 2001),
      c('leeds-united-f-c', 2001, 2002), c('tottenham-hotspur', 2002, 2008), c('liverpool', 2008, 2009), c('tottenham-hotspur', 2009, 2011),
      cedido('celtic', 2010, 2010), cedido('west-ham-united', 2011, 2011), c('la-galaxy', 2011, 2016), cedido('aston-villa', 2012, 2012),
      c('atletico-de-kolkata', 2017, 2018)]),
    # ── Leyenda ──
    ('David Seaman', 'leyenda', P, EN, 1963, ('Inglaterra', 75), ['Seaman'],
     'En la Eurocopa de 1996 paró un penalti a Escocia y otro a Nadal en la tanda que eliminó a España.',
     [c('peterborough-united', 1982, 1984), c('birmingham-city-fc', 1984, 1986), c('qpr', 1986, 1990), c('arsenal', 1990, 2003),
      c('manchester-city', 2003, 2004)]),
    ('Tarcisio Burgnich', 'leyenda', D, IT, 1939, ('Italia', 66), ['Burgnich'],
     'Su compañero Picchi lo apodó «La Roca»; ganó dos Copas de Europa con el Inter.',
     [c('udinese', 1958, 1960), c('juventus', 1960, 1961), c('palermo-fc', 1961, 1962), c('inter', 1962, 1974), c('ssc-napoli', 1974, 1977)]),
    ('Antonio Cabrini', 'leyenda', D, IT, 1957, ('Italia', 73), ['Cabrini'],
     'Falló un penalti en la final del Mundial de 1982, pero Italia fue campeona.',
     [c('cremonese', 1973, 1975), c('atalanta-bc', 1975, 1976), c('juventus', 1976, 1989), c('bologna-f-c-1909', 1989, 1991)]),
    ('Hong Myung-bo', 'leyenda', D, KR, 1969, ('Corea del Sur', 136), ['Hong Myung Bo', 'Myung-bo Hong'],
     'Marcó el último penalti de la tanda que eliminó a España en el Mundial de 2002.',
     [c('pohang-steelers', 1992, 1997), c('bellmare-hiratsuka', 1997, 1998), c('kashiwa', 1999, 2001), c('pohang-steelers', 2002, 2002),
      c('la-galaxy', 2003, 2004)]),
    ('Karlheinz Förster', 'leyenda', D, DE, 1958, ('Alemania', 81), ['Karlheinz Forster', 'Karl-Heinz Förster'],
     'En 1982, él y Bernd fueron los primeros hermanos alemanes en una final del Mundial desde los Walter en 1954.',
     [c('vfb-stuttgart', 1977, 1986), c('olympique-de-marsella', 1986, 1990)]),
    ('Osvaldo Ardiles', 'leyenda', M, AR, 1952, ('Argentina', 51), ['Ardiles', 'Ossie Ardiles'],
     "Sus compañeros del Tottenham grabaron una canción sobre él para la final de la FA Cup de 1981: «Ossie's Dream».",
     [c('instituto-atletico-central-cordoba', 1973, 1973), c('belgrano', 1974, 1974), c('atletico-huracan', 1975, 1978),
      c('tottenham-hotspur', 1978, 1988), cedido('psg', 1982, 1983), c('blackburn-rovers', 1988, 1988), c('qpr', 1988, 1989),
      c('fort-lauderdale-strikers', 1989, 1989), c('swindon-town', 1989, 1991)]),
    ('Gérson', 'leyenda', M, BR, 1941, ('Brasil', 70), ['Gerson', 'Gérson de Oliveira'],
     'Lo llamaban el cerebro de Brasil 70 y marcó en la final contra Italia.',
     [c('flamengo', 1959, 1963), c('botafogo', 1963, 1969), c('sao-paulo-fc', 1969, 1972), c('fluminense', 1972, 1974)]),
    ('Dragan Stojković', 'leyenda', M, RS, 1965, ('Yugoslavia', 84), ['Stojković', 'Stojkovic', 'Dragan Stojkovic', 'Piksi'],
     'Siendo entrenador del Nagoya coló en la portería, de volea y desde el banquillo, un balón que iba fuera.',
     [c('radnicki-nis', 1981, 1986), c('fk-crvena-zvezda', 1986, 1990), c('olympique-de-marsella', 1990, 1994), cedido('hellas-verona', 1991, 1992),
      c('nagoya-grampus', 1994, 2001)]),
    ('Oleg Blokhin', 'leyenda', F, UA, 1952, ('Unión Soviética', 112), ['Blokhin', 'Oleh Blokhin'],
     'Balón de Oro de 1975; su madre fue varias veces campeona soviética de atletismo.',
     [c('fc-dynamo-kyiv', 1969, 1988), c('vorwarts-steyr', 1988, 1989), c('aris-limassol', 1989, 1990)]),
    ('Denis Law', 'leyenda', F, SC, 1940, ('Escocia', 55), ['Law'],
     'Es el único escocés que ha ganado el Balón de Oro, en 1964.',
     [c('huddersfield-town', 1956, 1960), c('manchester-city', 1960, 1961), c('torino', 1961, 1962), c('man-utd', 1962, 1973),
      c('manchester-city', 1973, 1974)]),
    ('Jimmy Greaves', 'leyenda', F, EN, 1940, ('Inglaterra', 57), ['Greaves'],
     'Nadie ha marcado más goles en la primera división inglesa: 357.',
     [c('chelsea', 1957, 1961), c('milan', 1961, 1961), c('tottenham-hotspur', 1961, 1970), c('west-ham-united', 1970, 1971)]),
    ('Preben Elkjær', 'leyenda', F, DK, 1957, ('Dinamarca', 69), ['Preben Elkjaer', 'Elkjær', 'Elkjaer'],
     'Fue tercero en el Balón de Oro de 1984, segundo en 1985 y cuarto en 1986.',
     [c('vanlose', 1976, 1976), c('1-fc-koln', 1976, 1978), c('lokeren', 1978, 1984), c('hellas-verona', 1984, 1988), c('vejle', 1988, 1990)]),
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
    'leo-franco': 79, 'dudu-aouate': 79, 'fabricio-coloccini': 81, 'luis-amaranto-perea': 81, 'djene': 80, 'ivan-helguera': 84,
    'sergi-barjuan': 84, 'david-albelda': 84, 'nabil-fekir': 83, 'giovani-lo-celso': 82, 'maxi-rodriguez': 83, 'martin-braithwaite': 79,
    'luka-jovic': 80, 'jerzy-dudek': 82, 'andre-onana': 83, 'john-stones': 84, 'luke-shaw': 81, 'dayot-upamecano': 84,
    'danilo': 82, 'nicolo-barella': 85, 'alexis-mac-allister': 84, 'blaise-matuidi': 84, 'thomas-muller': 90, 'lautaro-martinez': 88,
    'marcus-rashford': 84, 'david-james': 81, 'steve-mandanda': 83, 'juan-pablo-sorin': 84, 'cristian-chivu': 85, 'willy-sagnol': 84,
    'franck-ribery': 90, 'hidetoshi-nakata': 84, 'park-ji-sung': 83, 'alexander-hleb': 82, 'christian-eriksen': 86, 'lukas-podolski': 84,
    'emmanuel-adebayor': 84, 'robbie-keane': 84, 'david-seaman': 88, 'tarcisio-burgnich': 87, 'antonio-cabrini': 89, 'hong-myung-bo': 86,
    'karlheinz-forster': 87, 'osvaldo-ardiles': 87, 'gerson': 90, 'dragan-stojkovic': 88, 'oleg-blokhin': 92, 'denis-law': 91,
    'jimmy-greaves': 91, 'preben-elkjaer': 89,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 11 (22 dic 2026): 50 futbolistas (7 porteros, 16 defensas, 15 centrocampistas, 12 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_11.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_11.md).')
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
