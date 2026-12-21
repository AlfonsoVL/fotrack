"""Lote 7 (21 dic 2026): 50 futbolistas de todas las posiciones y niveles (8 POR, 20 DEF, 11 MC, 11 DEL).

A petición del usuario: «añade otra tanda pero no me digas qué jugadores».
A mano, como los lotes 2-6: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 21 dic 2026 (fuentes y decisiones en verificacion_lote_7.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_7.py > db/migraciones/080_lote_7.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'toluca': ('Toluca', 'TOL', 'Mexico', 'Toluca'),
    'fc-andorra': ('FC Andorra', 'AND', 'Spain', 'FC Andorra'),
    'cd-mirandes': ('CD Mirandés', 'MIR', 'Spain', 'Mirandes'),
    'linares-deportivo': ('Linares Deportivo', 'LIN', 'Spain', 'Linares Deportivo'),
    'al-wakrah': ('Al-Wakrah', 'WAK', 'Qatar', 'Al-Wakrah'),
    'lanus': ('Lanús', 'LAN', 'Argentina', 'Lanus'),
    'santos-laguna': ('Santos Laguna', 'SLA', 'Mexico', 'Santos Laguna'),
    'bsk-borca': ('BSK Borča', 'BSK', 'Serbia', None),
    'ascoli': ('Ascoli', 'ASC', 'Italy', 'Ascoli'),
    'marconi-stallions': ('Marconi Stallions', 'MAR', 'Australia', None),
    'dynamo-dresden': ('Dynamo Dresden', 'SGD', 'Germany', 'Dynamo Dresden'),
    'bradford-city': ('Bradford City', 'BRA', 'England', 'Bradford City'),
    'benevento': ('Benevento', 'BEN', 'Italy', 'Benevento'),
    'asec-mimosas': ('ASEC Mimosas', 'ASE', 'Ivory Coast', 'ASEC Mimosas'),
    'juventud-las-piedras': ('Juventud de Las Piedras', 'JUV', 'Uruguay', 'Juventud'),
    'fortuna-sittard': ('Fortuna Sittard', 'FOR', 'Netherlands', 'Fortuna Sittard'),
    'lokomotiv-moscu': ('Lokomotiv de Moscú', 'LOK', 'Russia', 'Lokomotiv Moscow'),
    'piacenza': ('Piacenza', 'PIA', 'Italy', None),
    'pescara': ('Pescara', 'PES', 'Italy', 'Pescara'),
    'spezia': ('Spezia', 'SPE', 'Italy', 'Spezia'),
    'savona': ('Savona', 'SAV', 'Italy', None),
    'sambenedettese': ('Sambenedettese', 'SAM', 'Italy', None),
    'new-england-revolution': ('New England Revolution', 'NER', 'United States', 'New England Revolution'),
    'ac-ajaccio': ('AC Ajaccio', 'ACA', 'France', 'Ajaccio'),
    'sc-toulon': ('SC Toulon', 'TOU', 'France', None),
    'portuguesa-venezuela': ('Portuguesa (Venezuela)', 'POR', 'Venezuela', None),
    'noroeste': ('Noroeste', 'NOR', 'Brazil', None),
    'jorge-wilstermann': ('Jorge Wilstermann', 'WIL', 'Bolivia', 'Jorge Wilstermann'),
    '9-de-octubre': ('9 de Octubre', 'OCT', 'Ecuador', None),
    'stal-mielec': ('Stal Mielec', 'STA', 'Poland', 'Stal Mielec'),
    'lokeren': ('Sporting Lokeren', 'LOK', 'Belgium', None),
    'us-marocaine': ('US Marocaine', 'USM', 'Morocco', None),
}

ES, BR, FR, DE, IT = ('España', '🇪🇸'), ('Brasil', '🇧🇷'), ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹')
UY, AR, PT = ('Uruguay', '🇺🇾'), ('Argentina', '🇦🇷'), ('Portugal', '🇵🇹')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Sergio Asenjo', 'facil', P, ES, 1989, ('España', 1), ['Asenjo'],
     'Se rompió el ligamento cruzado de la rodilla cuatro veces y siempre volvió a la portería del Villarreal.',
     [c('valladolid', 2006, 2009), c('atletico', 2009, 2014), cedido('malaga', 2011, 2011), cedido('villarreal', 2013, 2014), c('villarreal', 2014, 2022),
      c('valladolid', 2022, 2023)]),
    ('Pau López', 'facil', P, ES, 1994, ('España', 2), ['Pau'],
     'Debutó en Primera en el Sánchez-Pizjuán al ser expulsado Kiko Casilla por tocar con la mano fuera del área un tiro de Aspas.',
     [c('rcd-espanyol-de-barcelona', 2014, 2018), c('betis', 2018, 2019), c('as-roma', 2019, 2022), cedido('olympique-de-marsella', 2021, 2022),
      c('olympique-de-marsella', 2022, 2025), cedido('girona', 2024, 2025), cedido('toluca', 2025, 2025), c('betis', 2025, 2026), c('fc-andorra', 2026, 2026)]),
    ('Sergi Roberto', 'facil', D, ES, 1992, ('España', 11), ['Roberto'],
     'Marcó el sexto gol en el minuto 95 del 6-1 al PSG de 2017: la primera remontada de un 4-0 en la Champions.',
     [c('barcelona', 2010, 2024), c('como-1907', 2024, 2026), c('la-galaxy', 2026, 2026)]),
    ('Robin Le Normand', 'facil', D, ES, 1996, ('España', 28), ['Le Normand'],
     'Nació en Bretaña, se hizo español en 2023 y al año siguiente ganó la Eurocopa con España.',
     [c('stade-brestois-29', 2016, 2016), c('real-sociedad', 2018, 2024), c('atletico', 2024, 2026)]),
    ('Pedro Porro', 'facil', D, ES, 1999, ('España', 26), ['Porro'],
     'El Manchester City lo fichó y nunca lo hizo debutar: lo cedió al Valladolid y al Sporting, que acabó comprándolo.',
     [c('girona', 2017, 2019), cedido('valladolid', 2019, 2020), cedido('sporting-cp', 2020, 2022), c('sporting-cp', 2022, 2023), cedido('tottenham-hotspur', 2023, 2023),
      c('tottenham-hotspur', 2023, 2026)]),
    ('Marcos Alonso', 'facil', D, ES, 1990, ('España', 9), ['Alonso'],
     'Su abuelo, Marquitos, jugó ocho años en el primer equipo del Real Madrid.',
     [c('real-madrid', 2010, 2010), c('bolton', 2010, 2013), c('fiorentina', 2013, 2016), cedido('sunderland', 2014, 2014), c('chelsea', 2016, 2022),
      c('barcelona', 2022, 2024), c('rc-celta-de-vigo', 2024, 2026)]),
    ('Dani Vivian', 'facil', D, ES, 1999, ('España', 10), ['Vivian'],
     'Debutó con España en 2024 y ese mismo verano fue campeón de Europa en Alemania.',
     [c('athletic-club', 2020, 2026), cedido('cd-mirandes', 2020, 2021)]),
    ('Fermín López', 'facil', M, ES, 2003, ('España', 12), ['Fermín'],
     'En 2024 ganó la Eurocopa y el oro olímpico: solo dos jugadores lo habían conseguido antes el mismo año.',
     [cedido('linares-deportivo', 2022, 2023), c('barcelona', 2023, 2026)]),
    ('Álex Baena', 'facil', M, ES, 2001, ('España', 30), ['Baena'],
     'Fue el primer futbolista en ganar el Mundial, la Eurocopa y el oro olímpico.',
     [c('villarreal', 2020, 2025), cedido('girona', 2021, 2022), c('atletico', 2025, 2026)]),
    ('Pablo Fornals', 'facil', M, ES, 1996, ('España', 9), ['Fornals'],
     'Ganó con el West Ham la Conference League de 2023, el primer título del club en 43 años.',
     [c('malaga', 2015, 2017), c('villarreal', 2017, 2019), c('west-ham-united', 2019, 2024), c('betis', 2024, 2026)]),
    ('Ansu Fati', 'facil', F, ES, 2002, ('España', 10), ['Ansu'],
     'Es el goleador más joven de la historia de la Champions: marcó en San Siro con 17 años y 40 días.',
     [c('barcelona', 2019, 2026), cedido('brighton-hove-albion', 2023, 2024), cedido('monaco', 2025, 2026), c('monaco', 2026, 2026)]),
    ('Lucas Vázquez', 'facil', F, ES, 1991, ('España', 9), ['Lucas'],
     'Ganó cinco Champions con el Real Madrid y metió su penalti en la tanda de la final de 2016 contra el Atlético.',
     [cedido('rcd-espanyol-de-barcelona', 2014, 2015), c('real-madrid', 2015, 2025), c('bayer-04-leverkusen', 2025, 2026)]),
    ('Raúl de Tomás', 'facil', F, ES, 1994, ('España', 4), ['RDT', 'De Tomás'],
     'El Espanyol pagó 20 millones por él en 2020, casi el doble de lo que había pagado nunca por un jugador.',
     [cedido('cordoba', 2015, 2016), cedido('valladolid', 2016, 2017), cedido('rayo-vallecano', 2017, 2019), c('s-l-benfica', 2019, 2020),
      c('rcd-espanyol-de-barcelona', 2020, 2022), c('rayo-vallecano', 2022, 2026), cedido('al-wakrah', 2025, 2026)]),
    # ── Normal ──
    ('Agustín Marchesín', 'normal', P, AR, 1988, ('Argentina', 8), ['Marchesín'],
     'El Santos Laguna lo fichó para sustituir a Oswaldo Sánchez y en su primer año ganó la liga mexicana.',
     [c('lanus', 2009, 2014), c('santos-laguna', 2014, 2016), c('america', 2016, 2019), c('porto', 2019, 2022), c('rc-celta-de-vigo', 2022, 2024),
      c('gremio', 2024, 2025), c('boca-juniors', 2025, 2026)]),
    ('Fernando Muslera', 'normal', P, UY, 1986, ('Uruguay', 137), ['Muslera'],
     'Ningún extranjero ha jugado tantos partidos en la liga turca: pasó de los 300 con el Galatasaray.',
     [c('montevideo-wanderers', 2004, 2007), cedido('nacional', 2007, 2007), c('lazio', 2007, 2011), c('galatasaray-s-k', 2011, 2025),
      c('estudiantes-de-la-plata', 2025, 2026)]),
    ('Nicolás Otamendi', 'normal', D, AR, 1988, ('Argentina', 140), ['Otamendi'],
     'Con el Valencia, en 2015, marcó de cabeza el gol que cortó la racha de 22 victorias seguidas del Real Madrid.',
     [c('atletico-velez-sarsfield', 2008, 2010), c('porto', 2010, 2014), c('valencia', 2014, 2015), cedido('atletico-mineiro', 2014, 2014),
      c('manchester-city', 2015, 2020), c('s-l-benfica', 2020, 2026), c('atletico-river-plate', 2026, 2026)]),
    ('Clément Lenglet', 'normal', D, FR, 1995, ('Francia', 16), ['Lenglet'],
     'En año y medio pasó de fichar por el Sevilla por 5,4 millones a irse al Barcelona por 35.',
     [c('a-s-nancy-lorraine', 2013, 2017), c('sevilla', 2017, 2018), c('barcelona', 2018, 2025), cedido('tottenham-hotspur', 2022, 2023),
      cedido('aston-villa', 2023, 2024), cedido('atletico', 2024, 2025), c('atletico', 2025, 2026), cedido('s-l-benfica', 2026, 2026)]),
    ('Samuel Umtiti', 'normal', D, FR, 1993, ('Francia', 31), ['Umtiti'],
     'Nació en Yaundé (Camerún) y marcó de cabeza el único gol de la semifinal del Mundial 2018 contra Bélgica.',
     [c('olympique-de-lyon', 2012, 2016), c('barcelona', 2016, 2023), cedido('us-lecce', 2022, 2023), c('lille-osc', 2023, 2025)]),
    ('Nélson Semedo', 'normal', D, PT, 1993, ('Portugal', 54), ['Semedo'],
     'Empezó en el Sintrense, de la tercera división portuguesa, y en 2024 fue nombrado capitán del Wolverhampton.',
     [c('s-l-benfica', 2015, 2017), c('barcelona', 2017, 2020), c('wolverhampton-wanderers-f-c', 2020, 2025), c('fenerbahce-istanbul', 2025, 2026)]),
    ('Stefan Savić', 'normal', D, ('Montenegro', '🇲🇪'), 1991, ('Montenegro', 82), ['Savić', 'Savic'],
     'Con el Atlético jugó la final de la Champions de 2016 y ganó la Europa League, la Supercopa de Europa y la Liga de 2021.',
     [c('bsk-borca', 2009, 2010), c('fk-partizan', 2010, 2011), c('manchester-city', 2011, 2012), c('fiorentina', 2012, 2015), c('atletico', 2015, 2024),
      c('trabzonspor', 2024, 2026)]),
    ('Thomas Partey', 'normal', M, ('Ghana', '🇬🇭'), 1993, ('Ghana', 61), ['Partey', 'Thomas'],
     'El Arsenal pagó por él 50 millones de euros en 2020: el traspaso más caro de un futbolista ghanés.',
     [c('atletico', 2013, 2020), cedido('rcd-mallorca', 2013, 2014), cedido('union-deportiva-almeria', 2014, 2015), c('arsenal', 2020, 2025),
      c('villarreal', 2025, 2026), c('al-shabab', 2026, 2026)]),
    ('Arthur', 'normal', M, BR, 1996, ('Brasil', 22), ['Arthur Melo'],
     'El Barcelona lo vendió a la Juventus por 72 millones en una operación cruzada con el fichaje de Pjanić.',
     [c('gremio', 2015, 2018), c('barcelona', 2018, 2020), c('juventus', 2020, 2026), cedido('fiorentina', 2023, 2024), cedido('girona', 2025, 2025),
      cedido('gremio', 2025, 2026), c('santos-f-c', 2026, 2026)]),
    ('Gonçalo Guedes', 'normal', F, PT, 1996, ('Portugal', 34), ['Guedes'],
     'El Valencia pagó 40 millones por él en 2018, el fichaje más caro de su historia, y le puso una cláusula de 300.',
     [c('s-l-benfica', 2014, 2017), c('psg', 2017, 2018), cedido('valencia', 2017, 2018), c('valencia', 2018, 2022), c('wolverhampton-wanderers-f-c', 2022, 2025),
      cedido('s-l-benfica', 2023, 2024), cedido('villarreal', 2023, 2024), c('real-sociedad', 2025, 2026)]),
    ('Maxi Gómez', 'normal', F, UY, 1996, ('Uruguay', 32), ['Maxi'],
     'En su primera temporada en Uruguay metió cuatro goles en un 6-5 y terminó con 14 en solo 21 partidos.',
     [c('defensor', 2015, 2017), c('rc-celta-de-vigo', 2017, 2019), c('valencia', 2019, 2022), c('trabzonspor', 2022, 2024), cedido('cadiz', 2023, 2024),
      c('defensor', 2025, 2025), c('nacional', 2025, 2026)]),
    ('Luis Muriel', 'normal', F, ('Colombia', '🇨🇴'), 1991, ('Colombia', 45), ['Muriel'],
     'Un hat-trick en su tercer partido con el Deportivo Cali le valió el apodo de «el Ronaldo colombiano».',
     [c('deportivo-cali', 2009, 2010), c('udinese', 2010, 2015), cedido('granada', 2010, 2011), cedido('us-lecce', 2011, 2012), cedido('sampdoria', 2015, 2015),
      c('sampdoria', 2015, 2017), c('sevilla', 2017, 2019), cedido('fiorentina', 2019, 2019), c('atalanta-bc', 2019, 2024), c('orlando-city', 2024, 2026),
      c('atletico-junior', 2026, 2026)]),
    # ── Difícil ──
    ('Gianluca Pagliuca', 'dificil', P, IT, 1966, ('Italia', 39), ['Pagliuca'],
     'Fue el primer portero expulsado en un Mundial: contra Noruega en 1994, por tocar el balón con la mano fuera del área.',
     [c('sampdoria', 1987, 1994), c('inter', 1994, 1999), c('bologna-f-c-1909', 1999, 2006), c('ascoli', 2006, 2007)]),
    ('Mark Schwarzer', 'dificil', P, ('Australia', '🇦🇺'), 1972, ('Australia', 109), ['Schwarzer'],
     'Debutó en la Champions con el Chelsea a los 41 años y 65 días: nadie lo había hecho tan mayor.',
     [c('marconi-stallions', 1990, 1994), c('dynamo-dresden', 1994, 1995), c('1-fc-kaiserslautern', 1995, 1996), c('bradford-city', 1996, 1997),
      c('middlesbrough', 1997, 2008), c('fulham', 2008, 2013), c('chelsea', 2013, 2015), c('leicester-city', 2015, 2016)]),
    ('Jérôme Boateng', 'dificil', D, DE, 1988, ('Alemania', 76), ['Boateng'],
     'Es hermanastro de Kevin-Prince Boateng, que jugó con Ghana, y jugó entero el 7-1 de Alemania a Brasil en 2014.',
     [c('hertha-bsc', 2007, 2007), c('hamburger-sv', 2007, 2010), c('manchester-city', 2010, 2011), c('fc-bayern-munich', 2011, 2021),
      c('olympique-de-lyon', 2021, 2023), c('salernitana', 2024, 2024), c('lask', 2024, 2025)]),
    ('Per Mertesacker', 'dificil', D, DE, 1984, ('Alemania', 104), ['Mertesacker'],
     'En el Hannover llegó a jugar 31 partidos de liga seguidos sin ver una tarjeta.',
     [c('hannover-96', 2003, 2006), c('werder-bremen', 2006, 2011), c('arsenal', 2011, 2018)]),
    ('Bacary Sagna', 'dificil', D, FR, 1983, ('Francia', 65), ['Sagna'],
     'Tardó siete temporadas en ganar su primer título con el Arsenal: la FA Cup de 2014, justo antes de irse al City.',
     [c('aj-auxerre', 2004, 2007), c('arsenal', 2007, 2014), c('manchester-city', 2014, 2017), c('benevento', 2018, 2018), c('cf-montreal', 2018, 2019)]),
    ('Kolo Touré', 'dificil', D, ('Costa de Marfil', '🇨🇮'), 1981, ('Costa de Marfil', 120), ['Kolo', 'Touré'],
     'Con el Arsenal encadenó diez porterías a cero en la Champions de 2006, un récord en competiciones europeas.',
     [c('asec-mimosas', 1999, 2002), c('arsenal', 2002, 2009), c('manchester-city', 2009, 2013), c('liverpool', 2013, 2016), c('celtic', 2016, 2017)]),
    ('Martín Cáceres', 'dificil', D, UY, 1987, ('Uruguay', 116), ['Cáceres', 'Pelado Cáceres'],
     'Ganó con Uruguay la Copa América de 2011 y pasó de los cien partidos con su selección.',
     [c('defensor', 2006, 2007), cedido('recreativo-de-huelva', 2007, 2008), c('barcelona', 2008, 2011), cedido('juventus', 2009, 2010), cedido('sevilla', 2010, 2011),
      c('sevilla', 2011, 2012), cedido('juventus', 2012, 2012), c('juventus', 2012, 2016), c('southampton', 2017, 2017), c('hellas-verona', 2017, 2018),
      c('lazio', 2018, 2019), cedido('juventus', 2019, 2019), c('fiorentina', 2019, 2021), c('cagliari', 2021, 2022), c('levante-ud', 2022, 2022),
      c('la-galaxy', 2022, 2024), c('club-libertad', 2025, 2025), c('juventud-las-piedras', 2026, 2026)]),
    ('Daniele De Rossi', 'dificil', M, IT, 1983, ('Italia', 117), ['De Rossi'],
     'Fue el segundo jugador, después de Totti, en llegar a 600 partidos con la Roma.',
     [c('as-roma', 2001, 2019), c('boca-juniors', 2019, 2020)]),
    ('Mark van Bommel', 'dificil', M, ('Países Bajos', '🇳🇱'), 1977, ('Países Bajos', 79), ['Van Bommel'],
     'Fue el primer capitán extranjero del Bayern, tras la retirada de Oliver Kahn en 2008.',
     [c('fortuna-sittard', 1992, 1999), c('psv-eindhoven', 1999, 2005), c('barcelona', 2005, 2006), c('fc-bayern-munich', 2006, 2011), c('milan', 2011, 2012),
      c('psv-eindhoven', 2012, 2013)]),
    ('Lassana Diarra', 'dificil', M, FR, 1985, ('Francia', 34), ['Lass', 'Diarra'],
     'Jugaba con Francia en el Stade de France la noche de los atentados de París de 2015, en los que murió su prima.',
     [c('le-havre', 2004, 2005), c('chelsea', 2005, 2007), c('arsenal', 2007, 2008), c('portsmouth', 2008, 2009), c('real-madrid', 2009, 2012),
      c('fc-anzhi-majachkala', 2012, 2013), c('lokomotiv-moscu', 2013, 2014), c('olympique-de-marsella', 2015, 2017), c('al-jazira-club', 2017, 2017), c('psg', 2018, 2019)]),
    ('Nicolas Anelka', 'dificil', F, FR, 1979, ('Francia', 69), ['Anelka'],
     'Ganó la Bota de Oro de la Premier en 2009 con el Chelsea.',
     [c('psg', 1996, 1997), c('arsenal', 1997, 1999), c('real-madrid', 1999, 2000), c('psg', 2000, 2002), cedido('liverpool', 2001, 2002),
      c('manchester-city', 2002, 2005), c('fenerbahce-istanbul', 2005, 2006), c('bolton', 2006, 2008), c('chelsea', 2008, 2012), c('shanghai-greenland', 2012, 2013),
      cedido('juventus', 2013, 2013), c('west-bromwich-albion', 2013, 2014), c('mumbai-city', 2014, 2015)]),
    ('Alberto Gilardino', 'dificil', F, IT, 1982, ('Italia', 57), ['Gilardino', 'Gila'],
     'Comparte con Totti y Baggio el récord de haber marcado a 38 rivales distintos en la Serie A.',
     [c('piacenza', 1999, 2000), c('hellas-verona', 2000, 2002), c('parma', 2002, 2005), c('milan', 2005, 2008), c('fiorentina', 2008, 2012),
      c('genoa-cfc', 2012, 2014), cedido('bologna-f-c-1909', 2012, 2013), c('guangzhou-f-c', 2014, 2015), cedido('fiorentina', 2015, 2015), c('palermo-fc', 2015, 2016),
      c('empoli', 2016, 2017), c('pescara', 2017, 2017), c('spezia', 2017, 2018)]),
    # ── Leyenda ──
    ('Walter Zenga', 'leyenda', P, IT, 1960, ('Italia', 58), ['Zenga', 'Uomo Ragno'],
     'En el Mundial 1990 encadenó el récord de minutos sin encajar hasta que le marcó Caniggia en la semifinal.',
     [c('inter', 1978, 1994), cedido('salernitana', 1978, 1979), cedido('savona', 1979, 1980), cedido('sambenedettese', 1980, 1982), c('sampdoria', 1994, 1996),
      c('calcio-padova', 1996, 1997), c('new-england-revolution', 1997, 1999)]),
    ('Jean-Marie Pfaff', 'leyenda', P, ('Bélgica', '🇧🇪'), 1953, ('Bélgica', 64), ['Pfaff'],
     'Fue el mejor portero del Mundial 1986 y el primero en recibir el premio de la IFFHS al mejor portero del mundo, en 1987.',
     [c('kfc-beveren', 1972, 1982), c('fc-bayern-munich', 1982, 1988), c('lierse', 1988, 1989), c('trabzonspor', 1989, 1990)]),
    ('Manolo Sanchís', 'leyenda', D, ES, 1965, ('España', 48), ['Sanchís', 'Manuel Sanchís'],
     'Jugó más de 700 partidos con el Real Madrid, su único club, y ganó la Champions de 2000 jugando 11 minutos de la final.',
     [c('real-madrid', 1983, 2001)]),
    ('Claudio Gentile', 'leyenda', D, IT, 1953, ('Italia', 71), ['Gentile'],
     'En el Mundial 1982 le hizo 23 faltas a Maradona en un solo partido, 11 de ellas en la primera parte.',
     [c('varese', 1972, 1973), c('juventus', 1973, 1984), c('fiorentina', 1984, 1987), c('piacenza', 1987, 1988)]),
    ('Marius Trésor', 'leyenda', D, FR, 1950, ('Francia', 65), ['Trésor'],
     'Nació en Guadalupe y fue el capitán de Francia desde 1976; jugó los Mundiales de 1978 y 1982.',
     [c('ac-ajaccio', 1969, 1972), c('olympique-de-marsella', 1972, 1980), c('fc-girondins-de-burdeos', 1980, 1984)]),
    ('Júnior', 'leyenda', D, BR, 1954, ('Brasil', 74), ['Leovegildo Júnior', 'Leo Júnior'],
     'Le llamaban «Capacete» (casco) por su peinado afro.',
     [c('flamengo', 1974, 1984), c('torino', 1984, 1987), c('pescara', 1987, 1989), c('flamengo', 1989, 1993)]),
    ('Hans-Peter Briegel', 'leyenda', D, DE, 1955, ('Alemania', 72), ['Briegel'],
     'Antes del fútbol fue atleta: con 16 años saltaba 7,44 metros de longitud y corría los 100 metros en 10,8 segundos.',
     [c('1-fc-kaiserslautern', 1975, 1984), c('hellas-verona', 1984, 1986), c('sampdoria', 1986, 1988)]),
    ('Roberto Rivellino', 'leyenda', M, BR, 1946, ('Brasil', 92), ['Rivellino', 'Rivelino'],
     'Aseguraba que no inventó la «elástica», pero que él la perfeccionó.',
     [c('s-c-corinthians-paulista', 1965, 1974), c('fluminense', 1975, 1978), c('al-hilal', 1978, 1981)]),
    ('Jean Tigana', 'leyenda', M, FR, 1955, ('Francia', 52), ['Tigana'],
     'Nació en Bamako (Mali) y formó con Platini, Giresse y Fernández el «cuadrado mágico» de Francia.',
     [c('sc-toulon', 1975, 1978), c('olympique-de-lyon', 1978, 1981), c('fc-girondins-de-burdeos', 1981, 1989), c('olympique-de-marsella', 1989, 1991)]),
    ('Wolfgang Overath', 'leyenda', M, DE, 1943, ('Alemania', 81), ['Overath'],
     'Jugó toda su carrera en el Colonia y es el jugador con más partidos oficiales del club: 549.',
     [c('1-fc-koln', 1962, 1977)]),
    ('Jairzinho', 'leyenda', F, BR, 1944, ('Brasil', 81), ['Jair Ventura Filho'],
     'Le llamaban «el Huracán»; en la semifinal del Mundial 1970 completó 13 regates, un récord que duró hasta 1994.',
     [c('botafogo', 1962, 1974), c('olympique-de-marsella', 1974, 1975), c('cruzeiro-e-c', 1976, 1976), c('portuguesa-venezuela', 1977, 1977),
      c('noroeste', 1978, 1979), c('jorge-wilstermann', 1980, 1981), c('9-de-octubre', 1982, 1983)]),
    ('Grzegorz Lato', 'leyenda', F, ('Polonia', '🇵🇱'), 1950, ('Polonia', 100), ['Lato'],
     'Fue el máximo goleador del Mundial 1974, con siete goles, y llegó a los cien partidos con Polonia.',
     [c('stal-mielec', 1966, 1980), c('lokeren', 1980, 1982), c('atlante', 1982, 1984)]),
    ('Just Fontaine', 'leyenda', F, FR, 1933, ('Francia', 21), ['Fontaine'],
     'Tiene el récord de goles en un mismo Mundial: 13 en seis partidos en 1958.',
     [c('us-marocaine', 1950, 1953), c('ogc-niza', 1953, 1956), c('stade-de-reims', 1956, 1962)]),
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
    'sergio-asenjo': 79, 'pau-lopez': 79, 'sergi-roberto': 83, 'robin-le-normand': 84, 'pedro-porro': 84, 'marcos-alonso': 81, 'dani-vivian': 81,
    'fermin-lopez': 83, 'alex-baena': 85, 'pablo-fornals': 80, 'ansu-fati': 83, 'lucas-vazquez': 82, 'raul-de-tomas': 79,
    'agustin-marchesin': 78, 'fernando-muslera': 83, 'nicolas-otamendi': 85, 'clement-lenglet': 80, 'samuel-umtiti': 83, 'nelson-semedo': 80,
    'stefan-savic': 80, 'thomas-partey': 84, 'arthur': 80, 'goncalo-guedes': 80, 'maxi-gomez': 78, 'luis-muriel': 81,
    'gianluca-pagliuca': 86, 'mark-schwarzer': 80, 'jerome-boateng': 87, 'per-mertesacker': 84, 'bacary-sagna': 82, 'kolo-toure': 83,
    'martin-caceres': 80, 'daniele-de-rossi': 87, 'mark-van-bommel': 84, 'lassana-diarra': 82, 'nicolas-anelka': 85, 'alberto-gilardino': 84,
    'walter-zenga': 90, 'jean-marie-pfaff': 89, 'manolo-sanchis': 87, 'claudio-gentile': 89, 'marius-tresor': 87, 'junior': 89,
    'hans-peter-briegel': 86, 'roberto-rivellino': 93, 'jean-tigana': 90, 'wolfgang-overath': 90, 'jairzinho': 93, 'grzegorz-lato': 88,
    'just-fontaine': 91,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 7 (21 dic 2026): 50 futbolistas (8 porteros, 20 defensas, 11 centrocampistas, 11 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_7.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_7.md).')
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
