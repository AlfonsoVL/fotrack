"""Lote 5 (21 dic 2026): 50 futbolistas de todas las posiciones y niveles (8 POR, 17 DEF, 13 MC, 12 DEL).

A petición del usuario: «añade otra tanda de futbolistas de todas las posiciones y niveles».
A mano, como los lotes 2-4: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 21 dic 2026 (fuentes y decisiones en verificacion_lote_5.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur tras la retirada,
cesiones marcadas (detrás del club dueño), clubes sin ningún partido fuera, en activo = hasta 2026.

Uso: python3 db/importar/lote_5.py > db/migraciones/072_lote_5.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'rb-leipzig': ('RB Leipzig', 'RBL', 'Germany', 'RB Leipzig'),
    'lusail': ('Lusail', 'LUS', 'Qatar', 'Lusail'),
    'fc-vaduz': ('FC Vaduz', 'VAD', 'Liechtenstein', 'Vaduz'),
    'grasshoppers': ('Grasshoppers', 'GCZ', 'Switzerland', 'Grasshoppers'),
    'darlington': ('Darlington', 'DAR', 'England', 'Darlington'),
    'bury': ('Bury', 'BUR', 'England', None),
    'falkirk': ('Falkirk', 'FAL', 'Scotland', 'Falkirk'),
    'coventry-city': ('Coventry City', 'COV', 'England', 'Coventry'),
    'rentistas': ('Rentistas', 'REN', 'Uruguay', 'Rentistas'),
    'boston-river': ('Boston River', 'BOS', 'Uruguay', 'Boston River'),
    'barnsley': ('Barnsley', 'BAR', 'England', 'Barnsley'),
    'burnley': ('Burnley', 'BUR', 'England', 'Burnley'),
    'watford': ('Watford', 'WAT', 'England', 'Watford'),
    'sunderland': ('Sunderland', 'SUN', 'England', 'Sunderland'),
    'tigres-uanl': ('Tigres UANL', 'TIG', 'Mexico', 'Tigres'),
    'trento': ('Trento', 'TRE', 'Italy', None),
    'bursaspor': ('Bursaspor', 'BUR', 'Turkey', 'Bursaspor'),
    'fc-zwolle': ('FC Zwolle', 'ZWO', 'Netherlands', 'PEC Zwolle'),
    'cambuur': ('Cambuur', 'CAM', 'Netherlands', 'Cambuur'),
    'messina': ('Messina', 'MES', 'Italy', None),
    'tor-di-quinto': ('Tor di Quinto', 'TDQ', 'Italy', None),
    'trapani': ('Trapani', 'TRA', 'Italy', None),
    'carpi': ('Carpi', 'CAR', 'Italy', None),
    'famalicao': ('Famalicão', 'FAM', 'Portugal', 'Famalicao'),
    'academica': ('Académica', 'ACA', 'Portugal', 'Academica'),
    'swindon-town': ('Swindon Town', 'SWI', 'England', 'Swindon'),
    'germinal-beerschot': ('Germinal Beerschot', 'GBA', 'Belgium', None),
    'usti-nad-labem': ('Ústí nad Labem', 'UST', 'Czechia', None),
    'teplice': ('Teplice', 'TEP', 'Czechia', 'Teplice'),
    'zeljeznicar': ('Željezničar', 'ZEL', 'Bosnia and Herzegovina', 'Zeljeznicar'),
    'defensor': ('Defensor', 'DEF', 'Uruguay', 'Defensor Sporting'),
    'california-surf': ('California Surf', 'CAL', 'United States', None),
    'barmbek-uhlenhorst': ('Barmbek-Uhlenhorst', 'HBU', 'Germany', None),
    'saarbrucken': ('Saarbrücken', 'FCS', 'Germany', 'Saarbrucken'),
    'santiago-wanderers': ('Santiago Wanderers', 'SWA', 'Chile', 'Santiago Wanderers'),
    'union-la-calera': ('Unión La Calera', 'ULC', 'Chile', 'Union La Calera'),
    'palestino': ('Palestino', 'PAL', 'Chile', 'Palestino'),
    'madureira': ('Madureira', 'MAD', 'Brazil', 'Madureira'),
    'sporting-cristal': ('Sporting Cristal', 'SCR', 'Peru', 'Sporting Cristal'),
    'veracruz': ('Veracruz', 'VER', 'Mexico', None),
    'crossing-molenbeek': ('Crossing Molenbeek', 'CRO', 'Belgium', None),
    'alessandria': ('Alessandria', 'ALE', 'Italy', 'Alessandria'),
    'kobanyai-tc': ('Kőbányai TC', 'KTC', 'Hungary', None),
    'ferencvaros': ('Ferencváros', 'FTC', 'Hungary', 'Ferencvaros'),
    'young-fellows-zurich': ('Young Fellows Zürich', 'YFZ', 'Switzerland', None),
    'guangzhou-city': ('Guangzhou City', 'GZC', "People's Republic of China", None),
}

ES, BR, FR, DE, IT = ('España', '🇪🇸'), ('Brasil', '🇧🇷'), ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹')
EN = ('Inglaterra', '🏴\U000e0067\U000e0062\U000e0065\U000e006e\U000e0067\U000e007f')
NL, PT, UY, AR = ('Países Bajos', '🇳🇱'), ('Portugal', '🇵🇹'), ('Uruguay', '🇺🇾'), ('Argentina', '🇦🇷')
MA, CH, DK, CL = ('Marruecos', '🇲🇦'), ('Suiza', '🇨🇭'), ('Dinamarca', '🇩🇰'), ('Chile', '🇨🇱')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)

FUTBOLISTAS = [
    # ── Fácil (13) ──
    ('José Francisco Molina', 'facil', P, ES, 1970, ('España', 9), ['Molina', 'José Molina'],
     'En octubre de 2002 anunció que tenía un cáncer de testículo; se perdió casi toda la temporada, pero volvió a jugar con el Deportivo.',
     [cedido('villarreal', 1994, 1994), c('albacete-balompie', 1994, 1995), c('atletico', 1995, 2000), c('deportivo-de-a-coruna', 2000, 2006), c('levante-ud', 2006, 2007)]),
    ('Álex Remiro', 'facil', P, ES, 1995, ('España', 2), ['Remiro', 'Alejandro Remiro'],
     'Ganó la Copa del Rey de 2020 (jugada en 2021) con la Real Sociedad contra el Athletic, el club en el que se formó.',
     [cedido('levante-ud', 2016, 2017), cedido('sd-huesca', 2017, 2018), c('real-sociedad', 2019, 2026)]),
    ('Aymeric Laporte', 'facil', D, FR, 1994, ('España', 58), ['Laporte'],
     'Nació en Agen (Francia) y jugó en todas las categorías inferiores francesas, pero en 2021 se nacionalizó y debutó con España.',
     [c('athletic-club', 2012, 2018), c('manchester-city', 2018, 2023), c('al-nassr', 2023, 2025), c('athletic-club', 2025, 2026)]),
    ('Pau Torres', 'facil', D, ES, 1997, ('España', 24), ['Pau Francisco Torres'],
     'Fue el primer futbolista nacido en Villarreal que debutaba con el primer equipo del club en 13 años.',
     [c('villarreal', 2016, 2023), cedido('malaga', 2018, 2019), c('aston-villa', 2023, 2026)]),
    ('Alejandro Grimaldo', 'facil', D, ES, 1995, ('España', 14), ['Grimaldo', 'Álex Grimaldo'],
     'En su primera temporada en el Leverkusen ganó la Bundesliga y la Copa de Alemania sin perder un solo partido en esas dos competiciones.',
     [c('s-l-benfica', 2016, 2023), c('bayer-04-leverkusen', 2023, 2026), c('atletico', 2026, 2026)]),
    ('Mario Hermoso', 'facil', D, ES, 1995, ('España', 5), ['Hermoso'],
     'Se formó en la cantera del Real Madrid y triunfó en el Atlético: 174 partidos en cinco temporadas y la Liga de 2021.',
     [cedido('valladolid', 2015, 2016), c('rcd-espanyol-de-barcelona', 2017, 2019), c('atletico', 2019, 2024), c('as-roma', 2024, 2026),
      cedido('bayer-04-leverkusen', 2025, 2025)]),
    ('Martín Zubimendi', 'facil', M, ES, 1999, ('España', 32), ['Zubimendi'],
     'Salió en la prórroga de la final del Mundial 2026 en lugar de Rodri, y España ganó el título contra Argentina.',
     [c('real-sociedad', 2019, 2025), c('arsenal', 2025, 2026)]),
    ('Mikel Merino', 'facil', M, ES, 1996, ('España', 57), ['Merino'],
     'Su gol en el minuto 119 contra Alemania metió a España en semifinales de la Eurocopa 2024; lo celebró en el córner como su padre en ese mismo estadio en 1991.',
     [c('atletico-osasuna', 2014, 2016), c('borussia-dortmund', 2016, 2017), c('newcastle-united', 2017, 2018), c('real-sociedad', 2018, 2024), c('arsenal', 2024, 2026)]),
    ('Dani Olmo', 'facil', M, ES, 1998, ('España', 61), ['Olmo', 'Daniel Olmo'],
     'Dejó La Masia con 16 años para irse al Dinamo de Zagreb. En la Eurocopa 2024 fue máximo goleador, empatado con otros cinco.',
     [c('gnk-dinamo-zagreb', 2015, 2020), c('rb-leipzig', 2020, 2024), c('barcelona', 2024, 2026)]),
    ('Nico Williams', 'facil', F, ES, 2002, ('España', 39), ['Nico', 'Nicholas Williams'],
     'Marcó y fue el mejor jugador de la final de la Eurocopa 2024. Su hermano mayor, Iñaki, juega con Ghana.',
     [c('athletic-club', 2021, 2026)]),
    ('Álvaro Negredo', 'facil', F, ES, 1985, ('España', 21), ['Negredo'],
     'Fue campeón de la Eurocopa 2012 con España, con la que marcó diez goles en 21 partidos.',
     [c('rayo-vallecano', 2004, 2005), c('union-deportiva-almeria', 2007, 2009), c('sevilla', 2009, 2013), c('manchester-city', 2013, 2015),
      c('valencia', 2014, 2017), cedido('middlesbrough', 2016, 2017), c('besiktas-j-k', 2017, 2018), c('al-nasr-dubai', 2018, 2020), c('cadiz', 2020, 2024),
      c('valladolid', 2024, 2024)]),
    ('Ferran Torres', 'facil', F, ES, 2000, ('España', 67), ['Ferran'],
     'Su primer hat-trick con el Manchester City llegó en un 4-3 en el campo del Newcastle.',
     [c('valencia', 2017, 2020), c('manchester-city', 2020, 2022), c('barcelona', 2022, 2026), c('psg', 2026, 2026)]),
    ('Rodrigo Moreno', 'facil', F, BR, 1991, ('España', 28), ['Rodrigo', 'Rodrigo Moreno Machado'],
     'Nació en Río de Janeiro; su padre, Adalberto, abrió una escuela de fútbol en Vigo con Mazinho, el padre de Thiago y Rafinha.',
     [c('s-l-benfica', 2010, 2015), cedido('bolton', 2010, 2011), c('valencia', 2014, 2020), c('leeds-united-f-c', 2020, 2023), c('al-rayyan', 2023, 2026),
      cedido('al-gharafa', 2024, 2025), c('lusail', 2026, 2026)]),
    # ── Normal (12) ──
    ('Yann Sommer', 'normal', P, CH, 1988, ('Suiza', 94), ['Sommer'],
     'En 2022 hizo 19 paradas en un 1-1 contra el Bayern: récord de la Bundesliga.',
     [c('fc-basel', 2007, 2014), cedido('fc-vaduz', 2007, 2009), cedido('grasshoppers', 2009, 2010), c('borussia-monchengladbach', 2014, 2023),
      c('fc-bayern-munich', 2023, 2023), c('inter', 2023, 2026), c('club-brujas', 2026, 2026)]),
    ('Kasper Schmeichel', 'normal', P, DK, 1986, ('Dinamarca', 120), ['Kasper'],
     'Es hijo de Peter Schmeichel y, como él, ganó la liga inglesa: la Premier de 2016 con el Leicester.',
     [c('manchester-city', 2006, 2009), cedido('darlington', 2006, 2006), cedido('bury', 2006, 2006), cedido('falkirk', 2007, 2007),
      cedido('cardiff-city-f-c', 2007, 2008), cedido('coventry-city', 2008, 2008), c('notts-county', 2009, 2010), c('leeds-united-f-c', 2010, 2011),
      c('leicester-city', 2011, 2022), c('ogc-niza', 2022, 2023), c('r-s-c-anderlecht', 2023, 2024), c('celtic', 2024, 2026)]),
    ('Ronald Araújo', 'normal', D, UY, 1999, ('Uruguay', 31), ['Araújo', 'Ronald Araujo'],
     'Nació en Rivera, en la frontera con Brasil, y debutó en el Rentistas uruguayo con 17 años antes de llegar al Barça.',
     [c('rentistas', 2016, 2017), c('boston-river', 2017, 2018), c('barcelona', 2019, 2026), cedido('liverpool', 2026, 2026)]),
    ('Benjamin Pavard', 'normal', D, FR, 1996, ('Francia', 55), ['Pavard'],
     'Su volea contra Argentina en el Mundial 2018 fue elegida el mejor gol del torneo.',
     [c('lille-osc', 2015, 2016), c('vfb-stuttgart', 2016, 2019), c('fc-bayern-munich', 2019, 2023), c('inter', 2023, 2026),
      cedido('olympique-de-marsella', 2025, 2026)]),
    ('Kieran Trippier', 'normal', D, EN, 1990, ('Inglaterra', 54), ['Trippier'],
     'Su único gol con Inglaterra fue de falta, en la semifinal del Mundial 2018 contra Croacia.',
     [cedido('barnsley', 2010, 2011), c('burnley', 2011, 2015), c('tottenham-hotspur', 2015, 2019), c('atletico', 2019, 2022),
      c('newcastle-united', 2022, 2026), c('wolverhampton-wanderers-f-c', 2026, 2026)]),
    ('Antonio Rüdiger', 'normal', D, DE, 1993, ('Alemania', 86), ['Rüdiger', 'Rudiger', 'Toni Rüdiger'],
     'Podía jugar con Sierra Leona, el país de su madre, pero eligió Alemania.',
     [c('vfb-stuttgart', 2012, 2015), c('as-roma', 2015, 2017), c('chelsea', 2017, 2022), c('real-madrid', 2022, 2026)]),
    ('Geoffrey Kondogbia', 'normal', M, FR, 1993, ('República Centroafricana', 22), ['Kondogbia'],
     'Jugó cinco partidos con Francia y después se pasó a la selección de la República Centroafricana.',
     [c('r-c-lens', 2010, 2012), c('sevilla', 2012, 2013), c('monaco', 2013, 2015), c('inter', 2015, 2018), c('valencia', 2017, 2020),
      c('atletico', 2020, 2023), c('olympique-de-marsella', 2023, 2026)]),
    ('Étienne Capoue', 'normal', M, FR, 1988, ('Francia', 7), ['Capoue'],
     'Fue el mejor jugador de la final de la Europa League de 2021, que ganó con el Villarreal en su primera temporada allí.',
     [c('toulouse-fc', 2007, 2013), c('tottenham-hotspur', 2013, 2015), c('watford', 2015, 2021), c('villarreal', 2021, 2024)]),
    ('Granit Xhaka', 'normal', M, CH, 1992, ('Suiza', 152), ['Xhaka'],
     'Nació en Basilea en una familia albanokosovar; su hermano mayor, Taulant, también salió de la cantera del Basilea.',
     [c('fc-basel', 2010, 2012), c('borussia-monchengladbach', 2012, 2016), c('arsenal', 2016, 2023), c('bayer-04-leverkusen', 2023, 2025),
      c('sunderland', 2025, 2026)]),
    ('Joaquín Correa', 'normal', F, AR, 1994, ('Argentina', 20), ['Tucu Correa', 'El Tucu'],
     'Le llaman «el Tucu» por su provincia natal, Tucumán.',
     [c('estudiantes-de-la-plata', 2012, 2014), c('sampdoria', 2015, 2016), c('sevilla', 2016, 2018), c('lazio', 2018, 2022), c('inter', 2021, 2025),
      cedido('olympique-de-marsella', 2023, 2024), c('botafogo', 2025, 2026), c('estudiantes-de-la-plata', 2026, 2026)]),
    ('Ángel Correa', 'normal', F, AR, 1995, ('Argentina', 28), ['Angelito Correa'],
     'Al fichar por el Atlético en 2014 le encontraron un tumor en el corazón: tras operarse en Nueva York, se incorporó seis meses después.',
     [c('san-lorenzo-de-almagro', 2013, 2014), c('atletico', 2014, 2025), c('tigres-uanl', 2025, 2026), c('atletico-river-plate', 2026, 2026)]),
    ('Youssef En-Nesyri', 'normal', F, MA, 1997, ('Marruecos', 94), ['En-Nesyri', 'En Nesyri'],
     'Saltó 2,78 metros para marcar de cabeza contra Portugal en el Mundial 2022: Marruecos fue la primera selección africana en semifinales.',
     [c('malaga', 2016, 2018), c('cd-leganes', 2018, 2020), c('sevilla', 2020, 2024), c('fenerbahce-istanbul', 2024, 2026), c('al-ittihad', 2026, 2026)]),
    # ── Difícil (12) ──
    ('Francesco Toldo', 'dificil', P, IT, 1971, ('Italia', 28), ['Toldo'],
     'En la semifinal de la Eurocopa 2000 contra Países Bajos paró un penalti en el partido y dos más en la tanda.',
     [cedido('trento', 1991, 1992), cedido('ravenna', 1992, 1993), c('fiorentina', 1993, 2001), c('inter', 2001, 2010)]),
    ('Sébastien Frey', 'dificil', P, FR, 1980, ('Francia', 2), ['Frey'],
     'Su abuelo André fue internacional con Francia y su padre, Raymond, también era portero.',
     [c('as-cannes', 1997, 1998), c('inter', 1998, 2001), cedido('hellas-verona', 1999, 2000), c('parma', 2001, 2006), c('fiorentina', 2005, 2011),
      c('genoa-cfc', 2011, 2013), c('bursaspor', 2013, 2015)]),
    ('Jaap Stam', 'dificil', D, NL, 1972, ('Países Bajos', 67), ['Stam'],
     'El Manchester United lo vendió al Lazio en 2001, poco después de que publicara una autobiografía que molestó a Ferguson.',
     [c('fc-zwolle', 1992, 1993), c('cambuur', 1993, 1995), c('willem-ii', 1995, 1996), c('psv-eindhoven', 1996, 1998), c('man-utd', 1998, 2001),
      c('lazio', 2001, 2004), c('milan', 2004, 2006), c('ajax', 2006, 2007)]),
    ('Marco Materazzi', 'dificil', D, IT, 1973, ('Italia', 41), ['Materazzi', 'Matrix'],
     'Marcó el empate en la final del Mundial 2006 y recibió el cabezazo de Zidane; en la tanda de penaltis también marcó.',
     [c('messina', 1990, 1991), c('tor-di-quinto', 1991, 1993), c('marsala', 1993, 1994), c('trapani', 1994, 1995), c('perugia', 1995, 1998),
      cedido('carpi', 1996, 1997), c('everton-f-c', 1998, 1999), c('perugia', 1999, 2001), c('inter', 2001, 2011), c('chennaiyin', 2014, 2015)]),
    ('Daniel Agger', 'dificil', D, DK, 1984, ('Dinamarca', 75), ['Agger'],
     'Es tatuador titulado y lleva «YNWA», el lema del Liverpool, tatuado en los nudillos.',
     [c('brondby', 2004, 2006), c('liverpool', 2006, 2014), c('brondby', 2014, 2016)]),
    ('Fernando Couto', 'dificil', D, PT, 1969, ('Portugal', 110), ['Couto'],
     'Fue el capitán de Portugal en la Eurocopa 2004, jugada en casa, y llegó a 110 partidos con su selección.',
     [c('porto', 1988, 1988), c('famalicao', 1988, 1989), c('academica', 1989, 1990), c('porto', 1990, 1994), c('parma', 1994, 1996),
      c('barcelona', 1996, 1998), c('lazio', 1998, 2005), c('parma', 2005, 2008)]),
    ('Michael Carrick', 'dificil', M, EN, 1981, ('Inglaterra', 34), ['Carrick'],
     'Jugó los 120 minutos de la final de la Champions de 2008 con el Manchester United y marcó su penalti en la tanda.',
     [c('west-ham-united', 1999, 2004), cedido('swindon-town', 1999, 1999), cedido('birmingham-city-fc', 2000, 2000), c('tottenham-hotspur', 2004, 2006),
      c('man-utd', 2006, 2018)]),
    ('Felipe Melo', 'dificil', M, BR, 1983, ('Brasil', 22), ['Melo'],
     'En el Galatasaray tuvo que ponerse de portero tras la expulsión de Muslera, sin cambios ya, y paró un penalti.',
     [c('flamengo', 2001, 2003), c('cruzeiro-e-c', 2003, 2004), c('gremio', 2004, 2004), c('rcd-mallorca', 2005, 2005), c('racing-de-santander', 2005, 2007),
      c('union-deportiva-almeria', 2007, 2008), c('fiorentina', 2008, 2009), c('juventus', 2009, 2013), c('galatasaray-s-k', 2011, 2015), c('inter', 2015, 2017),
      c('sociedade-esportiva-palmeiras', 2017, 2021), c('fluminense', 2022, 2024)]),
    ('Mousa Dembélé', 'dificil', M, ('Bélgica', '🇧🇪'), 1987, ('Bélgica', 82), ['Mousa Dembele'],
     'Pochettino lo llamó «genio» y lo puso a la altura de Maradona y Ronaldinho entre los mejores con los que había trabajado.',
     [c('germinal-beerschot', 2004, 2005), c('willem-ii', 2005, 2006), c('az-alkmaar', 2006, 2010), c('fulham', 2010, 2012), c('tottenham-hotspur', 2012, 2019),
      c('guangzhou-city', 2019, 2022)]),
    ('Adriano', 'dificil', F, BR, 1982, ('Brasil', 48), ['Adriano Leite Ribeiro', 'el Emperador'],
     'En Italia le llamaban «L\'Imperatore», el Emperador.',
     [c('flamengo', 2000, 2001), c('inter', 2001, 2002), cedido('fiorentina', 2002, 2002), c('parma', 2002, 2004), c('inter', 2004, 2009),
      cedido('sao-paulo-fc', 2008, 2008), c('flamengo', 2009, 2010), c('as-roma', 2010, 2011), c('s-c-corinthians-paulista', 2011, 2012),
      c('athletico-paranaense', 2014, 2014)]),
    ('Edin Džeko', 'dificil', F, ('Bosnia y Herzegovina', '🇧🇦'), 1986, ('Bosnia y Herzegovina', 152), ['Dzeko', 'Džeko'],
     'Es el máximo goleador y el jugador con más partidos de la historia de Bosnia y Herzegovina.',
     [c('zeljeznicar', 2003, 2005), c('teplice', 2005, 2007), cedido('usti-nad-labem', 2005, 2006), c('vfl-wolfsburg', 2007, 2011),
      c('manchester-city', 2011, 2016), c('as-roma', 2015, 2021), c('inter', 2021, 2023), c('fenerbahce-istanbul', 2023, 2025), c('fiorentina', 2025, 2026),
      c('schalke-04', 2026, 2026)]),
    ('Darío Silva', 'dificil', F, UY, 1972, ('Uruguay', 49), ['Dario Silva'],
     'En 2006, ya retirado, un accidente de coche le costó la pierna derecha.',
     [c('defensor', 1992, 1992), c('penarol', 1993, 1994), c('cagliari', 1995, 1998), cedido('penarol', 1995, 1995), c('rcd-espanyol-de-barcelona', 1998, 1999),
      c('malaga', 1999, 2003), c('sevilla', 2003, 2005), c('portsmouth', 2005, 2006)]),
    # ── Leyenda (13) ──
    ('Ricardo Zamora', 'leyenda', P, ES, 1901, ('España', 46), ['Zamora', 'El Divino'],
     'El trofeo al portero menos goleado de la liga española lleva su nombre.',
     [c('rcd-espanyol-de-barcelona', 1916, 1919), c('barcelona', 1919, 1922), c('rcd-espanyol-de-barcelona', 1922, 1930), c('real-madrid', 1930, 1936),
      c('ogc-niza', 1937, 1938)]),
    ('José Ángel Iribar', 'leyenda', P, ES, 1943, ('España', 49), ['Iribar', 'El Chopo'],
     'En 1976, antes de un derbi contra la Real Sociedad, sacó al campo la ikurriña junto al capitán rival.',
     [c('athletic-club', 1962, 1980)]),
    ('Carlos Alberto Torres', 'leyenda', D, BR, 1944, ('Brasil', 53), ['Carlos Alberto', 'Capita'],
     'Capitán del Brasil campeón del mundo en 1970, marcó en la final contra Italia uno de los goles más famosos de los Mundiales.',
     [c('fluminense', 1963, 1966), c('santos-f-c', 1966, 1974), cedido('botafogo', 1971, 1971), c('fluminense', 1974, 1976), c('flamengo', 1976, 1977),
      c('new-york-cosmos', 1977, 1980), c('california-surf', 1981, 1981), c('new-york-cosmos', 1982, 1982)]),
    ('Gaetano Scirea', 'leyenda', D, IT, 1953, ('Italia', 78), ['Scirea'],
     'Es uno de los seis jugadores que han ganado todas las grandes competiciones de clubes de la UEFA.',
     [c('atalanta-bc', 1972, 1974), c('juventus', 1974, 1988)]),
    ('Andreas Brehme', 'leyenda', D, DE, 1960, ('Alemania', 86), ['Brehme'],
     'Marcó de penalti, en el minuto 85, el gol que dio a Alemania el Mundial 1990 contra Argentina.',
     [c('barmbek-uhlenhorst', 1978, 1980), c('saarbrucken', 1980, 1981), c('1-fc-kaiserslautern', 1981, 1986), c('fc-bayern-munich', 1986, 1988),
      c('inter', 1988, 1992), c('zaragoza', 1992, 1993), c('1-fc-kaiserslautern', 1993, 1998)]),
    ('Elías Figueroa', 'leyenda', D, CL, 1946, ('Chile', 47), ['Figueroa', 'Don Elías'],
     'Fue elegido mejor futbolista de Sudamérica tres años seguidos: 1974, 1975 y 1976.',
     [c('santiago-wanderers', 1964, 1966), cedido('union-la-calera', 1964, 1964), c('penarol', 1967, 1972), c('internacional', 1972, 1976),
      c('palestino', 1977, 1980), c('fort-lauderdale-strikers', 1981, 1981), c('social-y-deportivo-colo-colo', 1981, 1982)]),
    ('Migueli', 'leyenda', D, ES, 1951, ('España', 32), ['Miguel Bernardo Bianquetti'],
     'Jugó 549 partidos con el Barça, récord del club hasta que lo superó Xavi en 2011, y la final de la Recopa de 1979 con la clavícula rota.',
     [c('cadiz', 1970, 1973), c('barcelona', 1973, 1988)]),
    ('Didi', 'leyenda', M, BR, 1928, ('Brasil', 68), ['Waldyr Pereira'],
     'Inventó la «folha seca» (hoja seca), la falta que cae de golpe que luego imitaron Juninho o Cristiano Ronaldo.',
     [c('madureira', 1947, 1949), c('fluminense', 1949, 1956), c('botafogo', 1956, 1959), c('real-madrid', 1959, 1960), c('botafogo', 1960, 1962),
      c('sporting-cristal', 1962, 1964), c('botafogo', 1964, 1965), c('veracruz', 1965, 1966), c('sao-paulo-fc', 1966, 1966)]),
    ('Josef Masopust', 'leyenda', M, ('República Checa', '🇨🇿'), 1931, ('Checoslovaquia', 63), ['Masopust'],
     'Ganó el Balón de Oro de 1962, el año en que Checoslovaquia llegó a la final del Mundial.',
     [c('teplice', 1950, 1952), c('dukla-praga', 1952, 1968), c('crossing-molenbeek', 1968, 1970)]),
    ('Gianni Rivera', 'leyenda', M, IT, 1943, ('Italia', 60), ['Rivera', 'Golden Boy'],
     'Ganó el Balón de Oro de 1969 y jugó 19 temporadas en el Milan.',
     [c('alessandria', 1958, 1960), c('milan', 1960, 1979)]),
    ('Luis del Sol', 'leyenda', M, ES, 1935, ('España', 16), ['Del Sol'],
     'En la Juventus heredó el dorsal 10 de Omar Sívori.',
     [c('betis', 1953, 1959), c('real-madrid', 1960, 1962), c('juventus', 1962, 1970), c('as-roma', 1970, 1972), c('betis', 1972, 1973)]),
    ('Paolo Rossi', 'leyenda', F, IT, 1956, ('Italia', 48), ['Rossi', 'Pablito'],
     'En el Mundial 1982 marcó seis goles, fue el máximo goleador e Italia ganó el título; ese año también ganó el Balón de Oro.',
     [cedido('como-1907', 1975, 1976), c('vicenza', 1976, 1980), cedido('perugia', 1979, 1980), c('juventus', 1981, 1985), c('milan', 1985, 1986),
      c('hellas-verona', 1986, 1987)]),
    ('Sándor Kocsis', 'leyenda', F, ('Hungría', '🇭🇺'), 1929, ('Hungría', 68), ['Kocsis', 'Cabeza de Oro'],
     'Marcó 75 goles en 68 partidos con Hungría y fue el máximo goleador del Mundial 1954.',
     [c('kobanyai-tc', 1946, 1946), c('ferencvaros', 1946, 1950), c('kispest-honved-fc', 1950, 1956), c('young-fellows-zurich', 1957, 1958),
      c('barcelona', 1958, 1965)]),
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
    'jose-francisco-molina': 82, 'alex-remiro': 84, 'aymeric-laporte': 87, 'pau-torres': 83, 'alejandro-grimaldo': 85, 'mario-hermoso': 80,
    'martin-zubimendi': 86, 'mikel-merino': 85, 'dani-olmo': 87, 'nico-williams': 87, 'alvaro-negredo': 80, 'ferran-torres': 82, 'rodrigo-moreno': 81,
    'yann-sommer': 86, 'kasper-schmeichel': 84, 'ronald-araujo': 85, 'benjamin-pavard': 84, 'kieran-trippier': 83, 'antonio-rudiger': 88,
    'geoffrey-kondogbia': 79, 'etienne-capoue': 79, 'granit-xhaka': 84, 'joaquin-correa': 80, 'angel-correa': 82, 'youssef-en-nesyri': 81,
    'francesco-toldo': 85, 'sebastien-frey': 82, 'jaap-stam': 89, 'marco-materazzi': 84, 'daniel-agger': 83, 'fernando-couto': 84,
    'michael-carrick': 86, 'felipe-melo': 80, 'mousa-dembele': 84, 'adriano': 88, 'edin-dzeko': 86, 'dario-silva': 78,
    'ricardo-zamora': 93, 'jose-angel-iribar': 89, 'carlos-alberto-torres': 93, 'gaetano-scirea': 93, 'andreas-brehme': 89, 'elias-figueroa': 91,
    'migueli': 86, 'didi': 93, 'josef-masopust': 91, 'gianni-rivera': 94, 'luis-del-sol': 87, 'paolo-rossi': 93, 'sandor-kocsis': 93,
}


if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 5 (21 dic 2026): 50 futbolistas (8 porteros, 17 defensas, 13 centrocampistas, 12 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_5.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_5.md).')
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
