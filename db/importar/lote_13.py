"""Lote 13 (23 dic 2026): 50 futbolistas (8 POR, 18 DEF, 12 MC, 12 DEL), 3 españoles.

A petición del usuario: «añade otra tanda de jugadores».
A mano, como los lotes 2-12: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 23 dic 2026 (fuentes y decisiones en verificacion_lote_13.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_13.py > db/migraciones/112_lote_13.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'olimpo': ('Olimpo', 'OLI', 'Argentina', 'Olimpo'),
    'holbaek': ('Holbæk', 'HBI', 'Denmark', 'Holbaek'),
    'evian': ('Évian', 'EVI', 'France', 'Evian'),
    'liria-prizren': ('Liria Prizren', 'LIR', 'Kosovo', 'Liria'),
    'teuta': ('Teuta', 'TEU', 'Albania', 'Teuta'),
    'besa-kavaje': ('Besa Kavajë', 'BES', 'Albania', 'Besa'),
    'giresunspor': ('Giresunspor', 'GIR', 'Turkey', 'Giresunspor'),
    'rizespor': ('Rizespor', 'RIZ', 'Turkey', 'Rizespor'),
    'backa-topola': ('Bačka Topola', 'TOP', 'Serbia', 'Backa Topola'),
    'mornar': ('Mornar', 'MOR', 'Montenegro', 'Mornar'),
    'kolubara': ('Kolubara', 'KOL', 'Serbia', 'Kolubara'),
    'real-murcia': ('Real Murcia', 'MUR', 'Spain', 'Real Murcia'),
    'lokomotiva-zagreb': ('Lokomotiva Zagreb', 'LOK', 'Croatia', 'Lokomotiva Zagreb'),
    'alfreton-town': ('Alfreton Town', 'ALF', 'England', 'Alfreton'),
    'burton-albion': ('Burton Albion', 'BUR', 'England', 'Burton'),
    'carlisle-united': ('Carlisle United', 'CAR', 'England', 'Carlisle'),
    'hereford-united': ('Hereford United', 'HER', 'England', None),
    'tranmere-rovers': ('Tranmere Rovers', 'TRA', 'England', 'Tranmere'),
    'royal-antwerp': ('Royal Antwerp', 'ANT', 'Belgium', 'Antwerp'),
    'trencin': ('Trenčín', 'TRE', 'Slovakia', 'Trencin'),
    'spartak-trnava': ('Spartak Trnava', 'TRN', 'Slovakia', 'Spartak Trnava'),
    'avai': ('Avaí', 'AVA', 'Brazil', 'Avai'),
    'niki-volos': ('Niki Volos', 'NIK', 'Greece', 'Niki Volos'),
    'audax-osasco': ('Audax Osasco', 'AUD', 'Brazil', 'Audax'),
    'shandong-taishan': ('Shandong Taishan', 'SHD', 'China', 'Shandong'),
    'al-ahli-doha': ('Al-Ahli Doha', 'AHD', 'Qatar', 'Al Ahli Doha'),
    'al-shahania': ('Al-Shahania', 'SHN', 'Qatar', 'Al Shahaniya'),
    'neom': ('Neom', 'NEO', 'Saudi Arabia', 'Neom'),
    'partick-thistle': ('Partick Thistle', 'PAR', 'Scotland', 'Partick'),
    'erandio': ('Erandio', 'ERA', 'Spain', 'Erandio'),
    'indautxu': ('Indautxu', 'IND', 'Spain', 'Indautxu'),
    'barakaldo': ('Barakaldo', 'BAR', 'Spain', 'Barakaldo'),
}

ES, AR, BR, UY = ('España', '🇪🇸'), ('Argentina', '🇦🇷'), ('Brasil', '🇧🇷'), ('Uruguay', '🇺🇾')
FR, DE, IT, PT = ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹'), ('Portugal', '🇵🇹')
NL, BE, DK, RS = ('Países Bajos', '🇳🇱'), ('Bélgica', '🇧🇪'), ('Dinamarca', '🇩🇰'), ('Serbia', '🇷🇸')
EN, SC, NI = ('Inglaterra', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'), ('Escocia', '🏴󠁧󠁢󠁳󠁣󠁴󠁿'), ('Irlanda del Norte', '🇬🇧')
CO, MX, US, CM = ('Colombia', '🇨🇴'), ('México', '🇲🇽'), ('Estados Unidos', '🇺🇸'), ('Camerún', '🇨🇲')
HR, HU, SK, GR, XK = ('Croacia', '🇭🇷'), ('Hungría', '🇭🇺'), ('Eslovaquia', '🇸🇰'), ('Grecia', '🇬🇷'), ('Kosovo', '🇽🇰')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Carlos Roa', 'facil', P, AR, 1969, ('Argentina', 16), ['Lechuga Roa', 'Carlos Ángel Roa'],
     'Paró el penalti decisivo de David Batty que eliminó a Inglaterra en el Mundial de 1998.',
     [c('racing-club', 1988, 1993), c('lanus', 1994, 1997), c('rcd-mallorca', 1997, 2002), c('albacete-balompie', 2002, 2004),
      c('olimpo', 2005, 2006)]),
    ("Jacques Songo'o", 'facil', P, CM, 1964, ('Camerún', 98), ["Songo'o", 'Songoo', 'Jacques Songoo'],
     'Ganó el Zamora en 1997 y fue el portero titular del Dépor que conquistó la Liga en el 2000.',
     [c('canon-yaounde', 1984, 1989), c('sc-toulon', 1989, 1993), cedido('le-mans', 1992, 1993), c('fc-metz', 1993, 1996),
      c('deportivo-de-a-coruna', 1996, 2001), c('fc-metz', 2001, 2003), c('deportivo-de-a-coruna', 2003, 2004)]),
    ('Sylvinho', 'facil', D, BR, 1974, ('Brasil', 6), ['Silvinho', 'Sylvio Mendes'],
     'Jugó entera la final de la Champions de 2009 con el Barça porque Abidal estaba sancionado.',
     [c('s-c-corinthians-paulista', 1994, 1999), c('arsenal', 1999, 2001), c('rc-celta-de-vigo', 2001, 2004), c('barcelona', 2004, 2009),
      c('manchester-city', 2009, 2010)]),
    ('Lucas Digne', 'facil', D, FR, 1993, ('Francia', 64), ['Digne'],
     'Entre el PSG y el Barça ganó doce títulos sin llegar a ser titular fijo en ninguno de los dos.',
     [c('lille-osc', 2011, 2013), c('psg', 2013, 2016), cedido('as-roma', 2015, 2016), c('barcelona', 2016, 2018), c('everton-f-c', 2018, 2022),
      c('aston-villa', 2022, 2026), c('psg', 2026, 2026)]),
    ('Thomas Vermaelen', 'facil', D, BE, 1985, ('Bélgica', 85), ['Vermaelen'],
     'En su debut en la Premier marcó uno de los goles del 1-6 del Arsenal en el campo del Everton.',
     [c('ajax', 2003, 2009), cedido('rkc-waalwijk', 2003, 2005), c('arsenal', 2009, 2014), c('barcelona', 2014, 2019), cedido('as-roma', 2016, 2017),
      c('vissel-kobe', 2019, 2021)]),
    ('Rafael Alkorta', 'facil', D, ES, 1968, ('España', 54), ['Alkorta', 'Rafa Alkorta'],
     'Jugó tres Mundiales con España: 1990, 1994 y 1998.',
     [c('athletic-club', 1987, 1993), c('real-madrid', 1993, 1997), c('athletic-club', 1997, 2002)]),
    ('Sergiño Dest', 'facil', D, US, 2000, ('Estados Unidos', 46), ['Dest', 'Sergino Dest'],
     'Fue el primer estadounidense que jugó con el Barça en la Liga y en la Champions.',
     [c('ajax', 2019, 2020), c('barcelona', 2020, 2024), cedido('milan', 2022, 2023), cedido('psv-eindhoven', 2023, 2024),
      c('psv-eindhoven', 2024, 2026)]),
    ('Emerson', 'facil', M, BR, 1976, ('Brasil', 73), ['Emerson Ferreira', 'Emerson Ferreira da Rosa'],
     'Iba a ser el capitán de Brasil en el Mundial de 2002, pero se dislocó un hombro intentando parar un tiro en un entrenamiento.',
     [c('gremio', 1994, 1997), c('bayer-04-leverkusen', 1997, 2000), c('as-roma', 2000, 2004), c('juventus', 2004, 2006),
      c('real-madrid', 2006, 2007), c('milan', 2007, 2009), c('santos-f-c', 2009, 2009)]),
    ('Christian Poulsen', 'facil', M, DK, 1980, ('Dinamarca', 92), ['Poulsen'],
     'En la Eurocopa de 2004 Totti le escupió y fue sancionado con tres partidos.',
     [c('holbaek', 1997, 2000), c('fc-copenhague', 2000, 2002), c('schalke-04', 2002, 2006), c('sevilla', 2006, 2008), c('juventus', 2008, 2010),
      c('liverpool', 2010, 2011), c('evian', 2011, 2012), c('ajax', 2012, 2014), c('fc-copenhague', 2014, 2015)]),
    ('André Gomes', 'facil', M, PT, 1993, ('Portugal', 29), ['Andre Gomes'],
     'El Barça pagó 35 millones al Valencia por él en el verano de 2016.',
     [c('s-l-benfica', 2012, 2015), cedido('valencia', 2014, 2015), c('valencia', 2015, 2016), c('barcelona', 2016, 2019),
      cedido('everton-f-c', 2018, 2019), c('everton-f-c', 2019, 2024), cedido('lille-osc', 2022, 2023), c('lille-osc', 2024, 2026),
      c('columbus-crew', 2026, 2026)]),
    ('Vedat Muriqi', 'facil', F, XK, 1994, ('Kosovo', 73), ['Muriqi'],
     'Lo llaman «El Pirata» porque celebra los goles tapándose un ojo.',
     [c('liria-prizren', 2010, 2013), c('teuta', 2013, 2014), cedido('besa-kavaje', 2014, 2014), c('giresunspor', 2014, 2016),
      c('genclerbirligi', 2016, 2018), c('rizespor', 2018, 2019), c('fenerbahce-istanbul', 2019, 2020), c('lazio', 2020, 2022),
      cedido('rcd-mallorca', 2022, 2022), c('rcd-mallorca', 2022, 2026), c('fenerbahce-istanbul', 2026, 2026)]),
    ('Sonny Anderson', 'facil', F, BR, 1970, ('Brasil', 6), ['Anderson da Silva', 'Sonny Anderson da Silva'],
     'Marcó 138 goles en 221 partidos de la liga francesa.',
     [c('cr-vasco-da-gama', 1988, 1991), c('guarani-futebol-clube', 1992, 1992), c('servette-fc', 1992, 1994),
      c('olympique-de-marsella', 1994, 1994), c('monaco', 1994, 1997), c('barcelona', 1997, 1999), c('olympique-de-lyon', 1999, 2003),
      c('villarreal', 2003, 2004), c('al-rayyan', 2004, 2005), c('al-gharafa', 2005, 2006)]),
    ('Nikola Žigić', 'facil', F, RS, 1980, ('Serbia', 57), ['Zigic', 'Nikola Zigic'],
     'Hizo la mili en Bar y aprovechó para jugar allí: marcó 15 goles en 23 partidos con el Mornar.',
     [c('backa-topola', 1998, 2001), c('mornar', 2001, 2002), c('kolubara', 2002, 2002), c('fk-crvena-zvezda', 2003, 2006),
      cedido('spartak-subotica', 2003, 2003), c('racing-de-santander', 2006, 2007), c('valencia', 2007, 2010),
      cedido('racing-de-santander', 2009, 2009), c('birmingham-city-fc', 2010, 2015)]),
    # ── Normal ──
    ('Dominik Livaković', 'normal', P, HR, 1995, ('Croacia', 85), ['Livakovic', 'Dominik Livakovic'],
     'En el Mundial de 2022 paró tres penaltis en la tanda contra Japón y otro en la de Brasil.',
     [c('nk-zagreb', 2012, 2016), c('gnk-dinamo-zagreb', 2016, 2023), c('fenerbahce-istanbul', 2023, 2026), cedido('gnk-dinamo-zagreb', 2026, 2026),
      c('barcelona', 2026, 2026)]),
    ('David Ospina', 'normal', P, CO, 1988, ('Colombia', 130), ['Ospina'],
     'Fue cuñado de James Rodríguez, que se casó con su hermana Daniela en 2011.',
     [c('atletico-nacional', 2005, 2008), c('ogc-niza', 2008, 2014), c('arsenal', 2014, 2019), cedido('ssc-napoli', 2018, 2019),
      c('ssc-napoli', 2019, 2022), c('al-nassr', 2022, 2024), c('atletico-nacional', 2024, 2026)]),
    ('Davinson Sánchez', 'normal', D, CO, 1996, ('Colombia', 89), ['Davinson Sanchez'],
     'El Ajax lo fichó por unos 5 millones y un año después lo vendió al Tottenham por 40.',
     [c('atletico-nacional', 2013, 2016), c('ajax', 2016, 2017), c('tottenham-hotspur', 2017, 2023), c('galatasaray-s-k', 2023, 2026)]),
    ('Marcos Rojo', 'normal', D, AR, 1990, ('Argentina', 61), ['Rojo'],
     'Le marcó a Nigeria en dos Mundiales, 2014 y 2018, y los dos goles valieron la victoria.',
     [c('estudiantes-de-la-plata', 2008, 2011), c('spartak-moscu', 2011, 2012), c('sporting-cp', 2012, 2014), c('man-utd', 2014, 2021),
      cedido('estudiantes-de-la-plata', 2020, 2020), c('boca-juniors', 2021, 2025), c('racing-club', 2025, 2026),
      c('estudiantes-de-la-plata', 2026, 2026)]),
    ('Nicolás Tagliafico', 'normal', D, AR, 1992, ('Argentina', 83), ['Tagliafico', 'Nicolas Tagliafico'],
     'Fue titular con Argentina en la final del Mundial de 2022.',
     [c('atletico-banfield', 2010, 2015), cedido('real-murcia', 2012, 2013), c('independiente', 2015, 2018), c('ajax', 2018, 2022),
      c('olympique-de-lyon', 2022, 2026)]),
    ('Jan Vertonghen', 'normal', D, BE, 1987, ('Bélgica', 157), ['Vertonghen'],
     'Es el futbolista que más veces ha jugado con Bélgica: 157 partidos.',
     [c('ajax', 2006, 2012), cedido('rkc-waalwijk', 2006, 2007), c('tottenham-hotspur', 2012, 2020), c('s-l-benfica', 2020, 2022),
      c('r-s-c-anderlecht', 2022, 2025)]),
    ('Marcelo Brozović', 'normal', M, HR, 1992, ('Croacia', 99), ['Brozovic', 'Marcelo Brozovic'],
     'En 2023 fue el primer croata que llevó el brazalete de capitán en una final de la Champions.',
     [c('hrvatski-dragovoljac', 2010, 2011), c('lokomotiva-zagreb', 2011, 2012), c('gnk-dinamo-zagreb', 2012, 2015), c('inter', 2015, 2023),
      c('al-nassr', 2023, 2026)]),
    ('Leandro Paredes', 'normal', M, AR, 1994, ('Argentina', 84), ['Paredes'],
     'En los cuartos del Mundial de 2022 mandó un balonazo al banquillo de Países Bajos y provocó una tangana.',
     [c('boca-juniors', 2010, 2015), cedido('chievo', 2014, 2014), cedido('as-roma', 2014, 2015), c('as-roma', 2015, 2017),
      cedido('empoli', 2015, 2016), c('zenit', 2017, 2019), c('psg', 2019, 2023), cedido('juventus', 2022, 2023), c('as-roma', 2023, 2025),
      c('boca-juniors', 2025, 2026)]),
    ('Adrien Rabiot', 'normal', M, FR, 1995, ('Francia', 71), ['Rabiot'],
     'En 2018 rechazó por correo electrónico quedarse en la lista de reservas de Francia para el Mundial.',
     [c('psg', 2012, 2019), cedido('toulouse-fc', 2013, 2013), c('juventus', 2019, 2024), c('olympique-de-marsella', 2024, 2025),
      c('milan', 2025, 2026)]),
    ('Giovanni Simeone', 'normal', F, AR, 1995, ('Argentina', 6), ['Gio Simeone', 'Cholito Simeone'],
     'Es hijo de Diego Simeone, y por eso lo llaman «El Cholito».',
     [c('atletico-river-plate', 2013, 2016), cedido('atletico-banfield', 2015, 2016), c('genoa-cfc', 2016, 2017), c('fiorentina', 2017, 2020),
      cedido('cagliari', 2019, 2020), c('cagliari', 2020, 2022), cedido('hellas-verona', 2021, 2022), cedido('ssc-napoli', 2022, 2023),
      c('ssc-napoli', 2023, 2026), cedido('torino', 2025, 2026), c('torino', 2026, 2026)]),
    ('Duván Zapata', 'normal', F, CO, 1991, ('Colombia', 34), ['Duvan Zapata'],
     'En 2019 le hizo cuatro goles al Frosinone, algo que no lograba un jugador del Atalanta en la Serie A desde 1952.',
     [c('america-de-cali', 2008, 2011), c('estudiantes-de-la-plata', 2011, 2013), c('ssc-napoli', 2013, 2018), cedido('udinese', 2015, 2017),
      cedido('sampdoria', 2017, 2018), cedido('atalanta-bc', 2018, 2020), c('atalanta-bc', 2020, 2024), cedido('torino', 2023, 2024),
      c('torino', 2024, 2026)]),
    ('Raúl Jiménez', 'normal', F, MX, 1991, ('México', 130), ['Raul Jimenez'],
     'En 2020 se fracturó el cráneo en un choque con David Luiz y tuvo que ser operado.',
     [c('america', 2011, 2014), c('atletico', 2014, 2015), c('s-l-benfica', 2015, 2019), cedido('wolverhampton-wanderers-f-c', 2018, 2019),
      c('wolverhampton-wanderers-f-c', 2019, 2023), c('fulham', 2023, 2026), c('wolverhampton-wanderers-f-c', 2026, 2026)]),
    # ── Difícil ──
    ('Jordan Pickford', 'dificil', P, EN, 1994, ('Inglaterra', 94), ['Pickford'],
     'Fue el primer portero de Inglaterra que marcó un penalti en una tanda oficial, contra Suiza en 2019.',
     [c('sunderland', 2011, 2017), cedido('darlington', 2012, 2012), cedido('alfreton-town', 2013, 2013), cedido('burton-albion', 2013, 2013),
      cedido('carlisle-united', 2014, 2014), cedido('bradford-city', 2014, 2015), cedido('preston-north-end', 2015, 2016),
      c('everton-f-c', 2017, 2026)]),
    ('Péter Gulácsi', 'dificil', P, HU, 1990, ('Hungría', 58), ['Gulacsi', 'Peter Gulacsi'],
     'En el Mundial sub-20 de 2009 paró tres penaltis en la tanda que le dio el bronce a Hungría.',
     [cedido('hereford-united', 2009, 2009), cedido('tranmere-rovers', 2010, 2010), cedido('hull-city', 2011, 2012),
      c('fc-red-bull-salzburg', 2013, 2015), c('rb-leipzig', 2015, 2026), c('villarreal', 2026, 2026)]),
    ('Toby Alderweireld', 'dificil', D, BE, 1989, ('Bélgica', 127), ['Alderweireld'],
     'En 2023 marcó el gol que hizo campeón de liga al Amberes, el club de su ciudad.',
     [c('ajax', 2008, 2013), c('atletico', 2013, 2015), cedido('southampton', 2014, 2015), c('tottenham-hotspur', 2015, 2021),
      c('al-duhail', 2021, 2022), c('royal-antwerp', 2022, 2025)]),
    ('Martin Škrtel', 'dificil', D, SK, 1984, ('Eslovaquia', 104), ['Skrtel', 'Martin Skrtel'],
     'En la Premier 2013-14 marcó cuatro goles en propia puerta, récord en una temporada.',
     [c('trencin', 2001, 2004), c('zenit', 2004, 2008), c('liverpool', 2008, 2016), c('fenerbahce-istanbul', 2016, 2019),
      c('istanbul-basaksehir-cf', 2019, 2021), c('spartak-trnava', 2021, 2022)]),
    ('Gabriel Magalhães', 'dificil', D, BR, 1997, ('Brasil', 26), ['Gabriel', 'Gabriel Magalhaes'],
     'Con 13 años dejó el Avaí a la semana de llegar porque echaba de menos su casa.',
     [c('avai', 2016, 2017), c('lille-osc', 2017, 2020), cedido('troyes', 2017, 2018), cedido('gnk-dinamo-zagreb', 2018, 2018),
      c('arsenal', 2020, 2026)]),
    ('Ledley King', 'dificil', D, EN, 1980, ('Inglaterra', 21), ['King'],
     'Tenía las rodillas tan mal que no entrenaba con el equipo y solo jugaba un partido por semana.',
     [c('tottenham-hotspur', 1999, 2012)]),
    ('Sokratis Papastathopoulos', 'dificil', D, GR, 1988, ('Grecia', 90), ['Sokratis', 'Papastathopoulos'],
     'Fue el primer expulsado de la Eurocopa de 2012, en el partido inaugural contra Polonia.',
     [c('aek-atenas', 2005, 2008), cedido('niki-volos', 2006, 2006), c('genoa-cfc', 2008, 2010), c('milan', 2010, 2011),
      cedido('werder-bremen', 2011, 2012), c('werder-bremen', 2012, 2013), c('borussia-dortmund', 2013, 2018), c('arsenal', 2018, 2021),
      c('olympiacos', 2021, 2023), c('betis', 2023, 2024)]),
    ('Bruno Guimarães', 'dificil', M, BR, 1997, ('Brasil', 53), ['Bruno Guimaraes', 'Bruno Guimarães Rodriguez Moura'],
     'Fue el primer capitán del Newcastle en levantar un título nacional en 70 años, la Copa de la Liga de 2025.',
     [c('audax-osasco', 2015, 2018), cedido('athletico-paranaense', 2017, 2018), c('athletico-paranaense', 2018, 2020),
      c('olympique-de-lyon', 2020, 2022), c('newcastle-united', 2022, 2026), c('arsenal', 2026, 2026)]),
    ('Marouane Fellaini', 'dificil', M, BE, 1987, ('Bélgica', 87), ['Fellaini'],
     'Los aficionados del Everton iban al campo con pelucas afro para imitar su peinado.',
     [c('standard-lieja', 2006, 2008), c('everton-f-c', 2008, 2013), c('man-utd', 2013, 2019), c('shandong-taishan', 2019, 2023)]),
    ('Nigel de Jong', 'dificil', M, NL, 1984, ('Países Bajos', 81), ['De Jong'],
     'En la final del Mundial de 2010 le dio una patada en el pecho a Xabi Alonso y solo vio la amarilla.',
     [c('ajax', 2002, 2006), c('hamburger-sv', 2006, 2009), c('manchester-city', 2009, 2012), c('milan', 2012, 2016), c('la-galaxy', 2016, 2016),
      c('galatasaray-s-k', 2016, 2018), c('mainz-05', 2018, 2018), c('al-ahli-doha', 2018, 2019), c('al-shahania', 2019, 2021)]),
    ('Alexandre Lacazette', 'dificil', F, FR, 1991, ('Francia', 16), ['Lacazette'],
     'En 2015 batió el récord de goles del Lyon en una temporada de liga, que era de 25 desde 1969.',
     [c('olympique-de-lyon', 2010, 2017), c('arsenal', 2017, 2022), c('olympique-de-lyon', 2022, 2025), c('neom', 2025, 2026)]),
    ('Dirk Kuyt', 'dificil', F, NL, 1980, ('Países Bajos', 104), ['Kuyt', 'Dirk Kuijt'],
     'En el último partido de liga de su carrera marcó tres goles y dio al Feyenoord su primer título desde 1999.',
     [c('fc-utrecht', 1998, 2003), c('feyenoord-rotterdam', 2003, 2006), c('liverpool', 2006, 2012), c('fenerbahce-istanbul', 2012, 2015),
      c('feyenoord-rotterdam', 2015, 2017)]),
    ('Peter Crouch', 'dificil', F, EN, 1981, ('Inglaterra', 42), ['Crouch'],
     'Es el jugador que más goles de cabeza ha marcado en la historia de la Premier.',
     [c('qpr', 2000, 2001), c('portsmouth', 2001, 2002), c('aston-villa', 2002, 2004), cedido('norwich-city', 2003, 2003),
      c('southampton', 2004, 2005), c('liverpool', 2005, 2008), c('portsmouth', 2008, 2009), c('tottenham-hotspur', 2009, 2011),
      c('stoke-city', 2011, 2019), c('burnley', 2019, 2019)]),
    # ── Leyenda ──
    ('Pat Jennings', 'leyenda', P, NI, 1945, ('Irlanda del Norte', 119), ['Jennings'],
     'Marcó un gol de portería a portería en la Charity Shield de 1967, contra el Manchester United.',
     [c('watford', 1963, 1964), c('tottenham-hotspur', 1964, 1977), c('arsenal', 1977, 1985)]),
    ('Ray Clemence', 'leyenda', P, EN, 1948, ('Inglaterra', 61), ['Clemence'],
     'En la liga 1978-79 el Liverpool solo encajó 16 goles en 42 partidos con él en la portería.',
     [c('scunthorpe-united', 1965, 1967), c('liverpool', 1967, 1981), c('tottenham-hotspur', 1981, 1988)]),
    ('José Santamaría', 'leyenda', D, UY, 1929, ('Uruguay', 20), ['Jose Santamaria', 'José Emilio Santamaría'],
     'Jugó con las selecciones de Uruguay y de España, y dirigió a España en el Mundial de 1982.',
     [c('nacional', 1948, 1957), c('real-madrid', 1957, 1966)]),
    ('Manfred Kaltz', 'leyenda', D, DE, 1953, ('Alemania', 69), ['Kaltz'],
     'Sus centros con rosca se conocían en Alemania como «centros de plátano».',
     [c('hamburger-sv', 1971, 1989), c('fc-girondins-de-burdeos', 1989, 1989), c('mulhouse', 1989, 1990), c('hamburger-sv', 1990, 1991)]),
    ('Wim Suurbier', 'leyenda', D, NL, 1945, ('Países Bajos', 60), ['Suurbier'],
     'Ganó tres Copas de Europa seguidas con el Ajax de Cruyff.',
     [c('ajax', 1964, 1977), c('schalke-04', 1977, 1978), c('fc-metz', 1978, 1979), c('los-angeles-aztecs', 1979, 1981),
      cedido('sparta-rotterdam', 1980, 1981), c('san-jose-earthquakes', 1982, 1982)]),
    ('Alan Hansen', 'leyenda', D, SC, 1955, ('Escocia', 26), ['Hansen'],
     'Ya de comentarista, dijo del United de 1995 que «con niños no se gana nada».',
     [c('partick-thistle', 1973, 1977), c('liverpool', 1977, 1991)]),
    ('Marco Tardelli', 'leyenda', M, IT, 1954, ('Italia', 81), ['Tardelli'],
     'Su carrera llorando y gritando «¡Gol!» tras marcar en la final de 1982 se conoce como el grito de Tardelli.',
     [c('pisa-sc', 1972, 1974), c('como-1907', 1974, 1975), c('juventus', 1975, 1985), c('inter', 1985, 1987), c('fc-st-gallen', 1987, 1988)]),
    ('Günter Netzer', 'leyenda', M, DE, 1944, ('Alemania', 37), ['Netzer', 'Gunter Netzer'],
     'En la final de Copa de 1973 era suplente: se quitó el chándal, le dijo al entrenador «voy a jugar» y marcó el gol de la victoria.',
     [c('borussia-monchengladbach', 1963, 1973), c('real-madrid', 1973, 1976), c('grasshoppers', 1976, 1977)]),
    ('Pirri', 'leyenda', M, ES, 1945, ('España', 41), ['José Martínez Sánchez', 'José Martínez Pirri'],
     'Jugó la final de la Recopa de 1971 con un brazo escayolado.',
     [c('granada', 1963, 1964), c('real-madrid', 1964, 1980), c('puebla', 1980, 1982)]),
    ('Careca', 'leyenda', F, BR, 1960, ('Brasil', 64), ['Antônio de Oliveira Filho'],
     'Su apodo viene de un payaso brasileño que le encantaba de niño.',
     [c('guarani-futebol-clube', 1978, 1982), c('sao-paulo-fc', 1983, 1987), c('ssc-napoli', 1987, 1993), c('kashiwa', 1993, 1996),
      c('santos-f-c', 1997, 1997)]),
    ('Johnny Rep', 'leyenda', F, NL, 1951, ('Países Bajos', 42), ['Rep', 'Jonny Rep'],
     'Es el máximo goleador de Países Bajos en los Mundiales, con siete goles.',
     [c('ajax', 1971, 1975), c('valencia', 1975, 1977), c('sc-bastia', 1977, 1979), c('as-saint-etienne', 1979, 1983), c('fc-zwolle', 1983, 1984),
      c('feyenoord-rotterdam', 1984, 1986), c('hfc-haarlem', 1986, 1987)]),
    ('Telmo Zarra', 'leyenda', F, ES, 1921, ('España', 20), ['Zarra', 'Telmo Zarraonandia'],
     'Marcó el gol que ganó a Inglaterra en el Mundial de 1950.',
     [c('erandio', 1939, 1940), c('athletic-club', 1940, 1955), c('indautxu', 1955, 1956), c('barakaldo', 1956, 1957)]),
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
    'carlos-roa': 82, 'jacques-songo-o': 84, 'sylvinho': 82, 'lucas-digne': 80, 'thomas-vermaelen': 82, 'rafael-alkorta': 83,
    'sergino-dest': 77, 'emerson': 86, 'christian-poulsen': 80, 'andre-gomes': 78, 'vedat-muriqi': 79, 'sonny-anderson': 86,
    'nikola-zigic': 78, 'dominik-livakovic': 83, 'david-ospina': 81, 'davinson-sanchez': 80, 'marcos-rojo': 79, 'nicolas-tagliafico': 82,
    'jan-vertonghen': 85, 'marcelo-brozovic': 84, 'leandro-paredes': 81, 'adrien-rabiot': 83, 'giovanni-simeone': 78, 'duvan-zapata': 82,
    'raul-jimenez': 81, 'jordan-pickford': 83, 'peter-gulacsi': 83, 'toby-alderweireld': 85, 'martin-skrtel': 83, 'gabriel-magalhaes': 87,
    'ledley-king': 85, 'sokratis-papastathopoulos': 83, 'bruno-guimaraes': 86, 'marouane-fellaini': 81, 'nigel-de-jong': 82, 'alexandre-lacazette': 84,
    'dirk-kuyt': 84, 'peter-crouch': 80, 'pat-jennings': 91, 'ray-clemence': 90, 'jose-santamaria': 90, 'manfred-kaltz': 88,
    'wim-suurbier': 86, 'alan-hansen': 89, 'marco-tardelli': 89, 'gunter-netzer': 91, 'pirri': 90, 'careca': 90,
    'johnny-rep': 87, 'telmo-zarra': 92,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 13 (23 dic 2026): 50 futbolistas (8 porteros, 18 defensas, 12 centrocampistas, 12 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_13.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_13.md).')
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
