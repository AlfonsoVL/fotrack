"""Lote 18 (31 dic 2026): 50 futbolistas (9 POR, 20 DEF, 9 MC, 12 DEL), ningún español, sin nivel Leyenda.

A petición del usuario: «añade otra tanda de futbolistas» (como las tres anteriores: reconocidos hoy por chavales de 12-15 años).
A mano, como los lotes 2-17: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 31 dic 2026 (fuentes y decisiones en verificacion_lote_18.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_18.py > db/migraciones/143_lote_18.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'rabotnicki': ('Rabotnički', 'RAB', 'North Macedonia', 'Rabotnicki'),
    'ldu-quito': ('LDU Quito', 'LDU', 'Ecuador', 'LDU Quito'),
    'ferroviario-beira': ('Ferroviário da Beira', 'FER', 'Mozambique', 'Ferroviario da Beira'),
    'desportivo-maputo': ('Desportivo Maputo', 'DES', 'Mozambique', 'Desportivo Maputo'),
    'sporting-covilha': ('Sporting Covilhã', 'COV', 'Portugal', 'Covilha'),
    'b-sad': ('B-SAD', 'BSD', 'Portugal', 'B-SAD'),
    'alemannia-aachen': ('Alemannia Aachen', 'AAC', 'Germany', 'Alemannia Aachen'),
    'msv-duisburg': ('MSV Duisburg', 'MSV', 'Germany', 'MSV Duisburg'),
    'fk-imt': ('IMT Belgrado', 'IMT', 'Serbia', 'IMT'),
    'ankaragucu': ('Ankaragücü', 'ANK', 'Turkey', 'Ankaragucu'),
    '1461-trabzon': ('1461 Trabzon', 'TRA', 'Turkey', '1461 Trabzon'),
    'albissola': ('Albissola', 'ALB', 'Italy', 'Albissola'),
    'teleoptik': ('Teleoptik', 'TEL', 'Serbia', 'Teleoptik'),
    'newport-county': ('Newport County', 'NEW', 'Wales', 'Newport County'),
    'virton': ('Virton', 'VIR', 'Belgium', 'Virton'),
    'moreirense': ('Moreirense', 'MOR', 'Portugal', 'Moreirense'),
    'estoril': ('Estoril', 'EST', 'Portugal', 'Estoril'),
    'yeovil-town': ('Yeovil Town', 'YEO', 'England', 'Yeovil Town'),
    'real-bamako': ('Real Bamako', 'RBA', 'Mali', 'Real Bamako'),
    'bristol-rovers': ('Bristol Rovers', 'BRR', 'England', 'Bristol Rovers'),
    'st-mirren': ('St Mirren', 'STM', 'Scotland', 'St Mirren'),
    'tigre': ('Tigre', 'TIG', 'Argentina', 'Tigre'),
    'chateauroux': ('Châteauroux', 'CHA', 'France', 'Chateauroux'),
}

ES, AR, BR, UY = ('España', '🇪🇸'), ('Argentina', '🇦🇷'), ('Brasil', '🇧🇷'), ('Uruguay', '🇺🇾')
FR, DE, IT, PT = ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹'), ('Portugal', '🇵🇹')
NL, BE, DK, RS = ('Países Bajos', '🇳🇱'), ('Bélgica', '🇧🇪'), ('Dinamarca', '🇩🇰'), ('Serbia', '🇷🇸')
EN, SC, NI = ('Inglaterra', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'), ('Escocia', '🏴󠁧󠁢󠁳󠁣󠁴󠁿'), ('Irlanda del Norte', '🇬🇧')
CO, MX, US, CM = ('Colombia', '🇨🇴'), ('México', '🇲🇽'), ('Estados Unidos', '🇺🇸'), ('Camerún', '🇨🇲')
HR, HU, SK, GR, XK = ('Croacia', '🇭🇷'), ('Hungría', '🇭🇺'), ('Eslovaquia', '🇸🇰'), ('Grecia', '🇬🇷'), ('Kosovo', '🇽🇰')
CI, PY, DZ, KR = ('Costa de Marfil', '🇨🇮'), ('Paraguay', '🇵🇾'), ('Argelia', '🇩🇿'), ('Corea del Sur', '🇰🇷')
CH, NO, AU = ('Suiza', '🇨🇭'), ('Noruega', '🇳🇴'), ('Australia', '🇦🇺')
SE, EC, EG, GN = ('Suecia', '🇸🇪'), ('Ecuador', '🇪🇨'), ('Egipto', '🇪🇬'), ('Guinea', '🇬🇳')
PL, UA, NG = ('Polonia', '🇵🇱'), ('Ucrania', '🇺🇦'), ('Nigeria', '🇳🇬')
AT, BF, SI, TR, RU = ('Austria', '🇦🇹'), ('Burkina Faso', '🇧🇫'), ('Eslovenia', '🇸🇮'), ('Turquía', '🇹🇷'), ('Rusia', '🇷🇺')
GH, CZ, JP = ('Ghana', '🇬🇭'), ('República Checa', '🇨🇿'), ('Japón', '🇯🇵')
SN, MA, IE = ('Senegal', '🇸🇳'), ('Marruecos', '🇲🇦'), ('Irlanda', '🇮🇪')
CA, ML, MK, MZ = ('Canadá', '🇨🇦'), ('Malí', '🇲🇱'), ('Macedonia del Norte', '🇲🇰'), ('Mozambique', '🇲🇿')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Odysseas Vlachodimos', 'facil', P, GR, 1994, ('Grecia', 53), ['Vlachodimos', 'Odisseas Vlachodimos'],
     'Llegó a jugar con la sub-21 de Alemania antes de elegir a Grecia.',
     [c('vfb-stuttgart', 2015, 2016), c('panathinaikos', 2016, 2018), c('s-l-benfica', 2018, 2023), c('nottingham-forest', 2023, 2024),
      cedido('sevilla', 2025, 2026)]),
    ('Stole Dimitrievski', 'facil', P, MK, 1993, ('Macedonia del Norte', 96), ['Dimitrievski'],
     'Jugó la Eurocopa de 2020, el primer gran torneo de su país.',
     [c('rabotnicki', 2010, 2012), c('granada', 2014, 2016), c('gimnastic-de-tarragona', 2016, 2019), cedido('rayo-vallecano', 2018, 2019),
      c('rayo-vallecano', 2019, 2024), c('valencia', 2024, 2026)]),
    ('Dávid Hancko', 'facil', D, SK, 1997, ('Eslovaquia', 64), ['Hancko', 'David Hancko'],
     'Fue capitán y mejor jugador del partido cuando el Feyenoord eliminó al Milan en la Champions de 2025.',
     [c('msk-zilina', 2016, 2018), c('fiorentina', 2018, 2021), cedido('sparta-praga', 2019, 2021), c('sparta-praga', 2021, 2022),
      c('feyenoord-rotterdam', 2022, 2025), c('atletico', 2025, 2026)]),
    ('Pervis Estupiñán', 'facil', D, EC, 1998, ('Ecuador', 58), ['Estupiñán', 'Estupiñan', 'Pervis Estupinan'],
     'Antes de la Premier jugó en cinco equipos españoles.',
     [c('ldu-quito', 2015, 2016), cedido('granada', 2016, 2017), cedido('union-deportiva-almeria', 2017, 2018), cedido('rcd-mallorca', 2018, 2019),
      cedido('atletico-osasuna', 2019, 2020), c('villarreal', 2020, 2022), c('brighton-hove-albion', 2022, 2025), c('milan', 2025, 2026)]),
    ('Joe Gomez', 'facil', D, EN, 1997, ('Inglaterra', 15), ['Joe Gómez', 'Joseph Gomez'],
     'Pudo jugar con Gambia, el país de su padre, pero eligió a Inglaterra.',
     [c('charlton-athletic', 2014, 2015), c('liverpool', 2015, 2026)]),
    ('Reinildo Mandava', 'facil', D, MZ, 1994, ('Mozambique', 56), ['Reinildo'],
     'Fue el primer jugador de Mozambique en disputar la Premier League.',
     [c('ferroviario-beira', 2012, 2014), c('desportivo-maputo', 2014, 2015), cedido('ad-fafe', 2017, 2017), cedido('sporting-covilha', 2017, 2018),
      c('b-sad', 2018, 2019), cedido('lille-osc', 2019, 2019), c('lille-osc', 2019, 2022), c('atletico', 2022, 2025), c('sunderland', 2025, 2026)]),
    ('Johnny Cardoso', 'facil', M, US, 2001, ('Estados Unidos', 23), ['Johnny', 'João Lucas de Souza Cardoso'],
     'Nació en Nueva Jersey, pero se fue a vivir a Brasil con tres meses.',
     [c('internacional', 2019, 2024), c('betis', 2024, 2025), c('atletico', 2025, 2026)]),
    ('Rúben Neves', 'facil', M, PT, 1997, ('Portugal', 75), ['Neves', 'Ruben Neves'],
     'Con 18 años fue el capitán más joven en un partido de Champions.',
     [c('porto', 2014, 2017), c('wolverhampton-wanderers-f-c', 2017, 2023), c('al-hilal', 2023, 2026)]),
    ('Rodrigo Bentancur', 'facil', M, UY, 1997, ('Uruguay', 82), ['Bentancur', 'Rodrigo Bentancur Colmán'],
     'De niño le llamaban Lolo, porque su hermano pequeño no sabía decir Rodrigo.',
     [c('boca-juniors', 2015, 2017), c('juventus', 2017, 2022), c('tottenham-hotspur', 2022, 2026)]),
    ('Mateo Kovačić', 'facil', M, HR, 1994, ('Croacia', 123), ['Kovačić', 'Kovacic', 'Mateo Kovacic'],
     'Luka Modrić es el padrino de su hijo.',
     [c('gnk-dinamo-zagreb', 2010, 2013), c('inter', 2013, 2015), c('real-madrid', 2015, 2019), cedido('chelsea', 2018, 2019),
      c('chelsea', 2019, 2023), c('manchester-city', 2023, 2026)]),
    ('Dejan Kulusevski', 'facil', F, SE, 2000, ('Suecia', 47), ['Kulusevski'],
     'De pequeño su ídolo era Fernando Torres.',
     [c('atalanta-bc', 2018, 2020), cedido('parma', 2019, 2020), c('juventus', 2020, 2023), cedido('tottenham-hotspur', 2022, 2023),
      c('tottenham-hotspur', 2023, 2026)]),
    ('Christopher Nkunku', 'facil', F, FR, 1997, ('Francia', 18), ['Nkunku'],
     'Fue el mejor jugador de la Bundesliga en 2022 y su máximo goleador al año siguiente.',
     [c('psg', 2015, 2019), c('rb-leipzig', 2019, 2023), c('chelsea', 2023, 2025), c('milan', 2025, 2026), cedido('rb-leipzig', 2026, 2026)]),
    ('Federico Chiesa', 'facil', F, IT, 1997, ('Italia', 51), ['Chiesa'],
     'Él y Enrico Chiesa fueron los primeros padre e hijo en marcar en una Eurocopa.',
     [c('fiorentina', 2016, 2022), cedido('juventus', 2020, 2022), c('juventus', 2022, 2024), c('liverpool', 2024, 2026)]),
    ('Giacomo Raspadori', 'facil', F, IT, 2000, ('Italia', 47), ['Raspadori'],
     'Marcó el gol con el que Italia ganó a Inglaterra en septiembre de 2022.',
     [c('sassuolo', 2019, 2023), cedido('ssc-napoli', 2022, 2023), c('ssc-napoli', 2023, 2025), c('atletico', 2025, 2026),
      c('atalanta-bc', 2026, 2026)]),
    ('Jonathan David', 'facil', F, CA, 2000, ('Canadá', 87), ['Jonathan Christian David'],
     'Le llaman «Iceman» por su frialdad ante el gol.',
     [c('kaa-gent', 2018, 2020), c('lille-osc', 2020, 2025), c('juventus', 2025, 2026), cedido('atletico', 2026, 2026)]),
    # ── Normal ──
    ('Mark Flekken', 'normal', P, NL, 1993, ('Países Bajos', 12), ['Flekken'],
     'En la Premier dio una asistencia de gol siendo portero, contra el Manchester City.',
     [c('alemannia-aachen', 2012, 2013), c('greuther-furth', 2013, 2016), c('msv-duisburg', 2016, 2018), c('sc-freiburg', 2018, 2023),
      c('brentford', 2023, 2025), c('bayer-04-leverkusen', 2025, 2026)]),
    ('Đorđe Petrović', 'normal', P, RS, 1999, ('Serbia', 14), ['Petrović', 'Djordje Petrovic', 'Dorde Petrovic', 'Djordje Petrović'],
     'Paró cinco penaltis en los primeros meses de 2023, el más rápido en lograrlo en la liga de Estados Unidos.',
     [c('cukaricki', 2018, 2022), cedido('fk-imt', 2018, 2019), c('new-england-revolution', 2022, 2023), c('chelsea', 2023, 2025),
      cedido('rc-estrasburgo', 2024, 2025), c('afc-bournemouth', 2025, 2026)]),
    ('Altay Bayındır', 'normal', P, TR, 1998, ('Turquía', 14), ['Bayındır', 'Bayindir', 'Altay Bayindir'],
     'Fue el primer futbolista turco en fichar por el Manchester United.',
     [c('ankaragucu', 2016, 2019), c('fenerbahce-istanbul', 2019, 2023), c('man-utd', 2023, 2026), cedido('rc-celta-de-vigo', 2026, 2026)]),
    ('Uğurcan Çakır', 'normal', P, TR, 1996, ('Turquía', 46), ['Çakır', 'Cakir', 'Ugurcan Cakir'],
     'Fue campeón con el Trabzonspor en 2022, tras 38 años sin ganar la liga.',
     [c('trabzonspor', 2014, 2025), cedido('1461-trabzon', 2016, 2016), c('galatasaray-s-k', 2025, 2026)]),
    ('Andrea Cambiaso', 'normal', D, IT, 2000, ('Italia', 19), ['Cambiaso'],
     'Su primer gol con la Juventus llegó en el minuto 96 y valió la victoria.',
     [c('genoa-cfc', 2017, 2022), cedido('albissola', 2017, 2018), cedido('savona', 2018, 2019), cedido('alessandria', 2019, 2020),
      cedido('empoli', 2020, 2021), c('juventus', 2022, 2026), cedido('bologna-f-c-1909', 2022, 2023)]),
    ('Nikola Milenković', 'normal', D, RS, 1997, ('Serbia', 73), ['Milenković', 'Milenkovic', 'Nikola Milenkovic'],
     'Su primer gol con el Partizan fue el número 100 del equipo esa temporada.',
     [c('fk-partizan', 2015, 2017), cedido('teleoptik', 2015, 2016), c('fiorentina', 2017, 2024), c('nottingham-forest', 2024, 2026)]),
    ('Ben White', 'normal', D, EN, 1997, ('Inglaterra', 8), ['Benjamin White'],
     'Al fichar en 2021 fue la venta más cara del Brighton y el defensa más caro del Arsenal.',
     [c('brighton-hove-albion', 2016, 2021), cedido('newport-county', 2017, 2018), cedido('peterborough-united', 2018, 2019),
      cedido('leeds-united-f-c', 2019, 2020), c('arsenal', 2021, 2026)]),
    ("Nico O'Reilly", 'normal', D, EN, 2005, ('Inglaterra', 13), ["O'Reilly", 'Nico OReilly', 'Nico O’Reilly'],
     'Marcó los dos goles de la final de la Copa de la Liga inglesa de 2026.',
     [c('manchester-city', 2022, 2026)]),
    ('Gianluca Mancini', 'normal', D, IT, 1996, ('Italia', 22), ['Mancini'],
     'En la final de la Europa League de 2023 contra el Sevilla se marcó un gol en propia puerta.',
     [c('perugia', 2015, 2017), c('atalanta-bc', 2017, 2020), cedido('as-roma', 2019, 2020), c('as-roma', 2020, 2026)]),
    ('Fikayo Tomori', 'normal', D, EN, 1997, ('Inglaterra', 6), ['Tomori'],
     'Su ídolo de niño era Thierry Henry.',
     [c('chelsea', 2016, 2021), cedido('brighton-hove-albion', 2017, 2017), cedido('hull-city', 2017, 2018), cedido('derby-county', 2018, 2019),
      cedido('milan', 2021, 2021), c('milan', 2021, 2026)]),
    ('Thomas Meunier', 'normal', D, BE, 1991, ('Bélgica', 83), ['Meunier'],
     'En el 9-0 de Bélgica a Gibraltar marcó tres goles y dio cuatro asistencias, y es lateral.',
     [c('virton', 2009, 2011), c('club-brujas', 2011, 2016), c('psg', 2016, 2020), c('borussia-dortmund', 2020, 2024), c('trabzonspor', 2024, 2024),
      c('lille-osc', 2024, 2026), c('sunderland', 2026, 2026)]),
    ('João Palhinha', 'normal', M, PT, 1995, ('Portugal', 41), ['Palhinha', 'Joao Palhinha'],
     'En su primer año en la Premier hizo 147 entradas, más que nadie.',
     [cedido('moreirense', 2015, 2016), c('sporting-cp', 2016, 2022), cedido('c-f-os-belenenses', 2016, 2017), cedido('s-c-braga', 2018, 2020),
      c('fulham', 2022, 2024), c('fc-bayern-munich', 2024, 2026), cedido('tottenham-hotspur', 2025, 2026), c('s-l-benfica', 2026, 2026)]),
    ('Matheus Nunes', 'normal', M, PT, 1998, ('Portugal', 21), ['Matheus Luiz Nunes'],
     'Mientras jugaba en sexta división trabajaba en una panadería para ayudar a su familia.',
     [c('estoril', 2018, 2019), c('sporting-cp', 2019, 2022), c('wolverhampton-wanderers-f-c', 2022, 2023), c('manchester-city', 2023, 2026)]),
    ('Jarrod Bowen', 'normal', F, EN, 1996, ('Inglaterra', 22), ['Bowen'],
     'Es hijo de un granjero y de niño era del Manchester United por David Beckham.',
     [c('hereford-united', 2014, 2014), c('hull-city', 2014, 2020), c('west-ham-united', 2020, 2026)]),
    ('Donyell Malen', 'normal', F, NL, 1999, ('Países Bajos', 58), ['Malen'],
     'Marcó 13 goles en media temporada con la Roma, récord para un fichaje de invierno en Italia.',
     [c('psv-eindhoven', 2018, 2021), c('borussia-dortmund', 2021, 2025), c('aston-villa', 2025, 2026), cedido('as-roma', 2026, 2026),
      c('as-roma', 2026, 2026)]),
    ('Pedro Neto', 'normal', F, PT, 2000, ('Portugal', 35), ['Pedro Lomba Neto'],
     'Marcó el día de su debut con Portugal, en un 7-0 a Andorra.',
     [c('s-c-braga', 2017, 2019), cedido('lazio', 2017, 2019), c('wolverhampton-wanderers-f-c', 2019, 2024), c('chelsea', 2024, 2026)]),
    ('Francisco Trincão', 'normal', F, PT, 1999, ('Portugal', 24), ['Trincão', 'Trincao', 'Francisco Trincao'],
     'Su primer gol con el Barça dio la victoria en el campo del Betis en 2021.',
     [c('s-c-braga', 2018, 2020), c('barcelona', 2020, 2023), cedido('wolverhampton-wanderers-f-c', 2021, 2022), cedido('sporting-cp', 2022, 2023),
      c('sporting-cp', 2023, 2026), c('al-ahli-yeda', 2026, 2026)]),
    # ── Difícil ──
    ('Zion Suzuki', 'dificil', P, JP, 2002, ('Japón', 33), ['Suzuki'],
     'Nació en Nueva Jersey, de padre ghanés y madre japonesa.',
     [c('urawa-red-diamonds', 2021, 2024), cedido('sint-truiden', 2023, 2024), c('parma', 2024, 2026), c('aston-villa', 2026, 2026)]),
    ('Bento', 'dificil', P, BR, 1999, ('Brasil', 7), ['Bento Krepski', 'Bento Matheus Krepski'],
     'Debutó en la Libertadores contra River porque los otros dos porteros tenían covid.',
     [c('athletico-paranaense', 2020, 2024), c('al-nassr', 2024, 2026)]),
    ('Robin Roefs', 'dificil', P, NL, 2003, ('Países Bajos', 1), ['Roefs'],
     'En una tanda de la Copa inglesa paró los tres lanzamientos del Everton.',
     [c('nec-nijmegen', 2019, 2025), c('sunderland', 2025, 2026)]),
    ('Djed Spence', 'dificil', D, EN, 2000, ('Inglaterra', 15), ['Spence'],
     'Fue el primer futbolista musulmán en jugar con la selección absoluta de Inglaterra.',
     [c('middlesbrough', 2018, 2022), cedido('nottingham-forest', 2021, 2022), c('tottenham-hotspur', 2022, 2026),
      cedido('stade-rennais', 2022, 2023), cedido('leeds-united-f-c', 2023, 2024), cedido('genoa-cfc', 2024, 2025), c('inter', 2026, 2026)]),
    ('Maxence Lacroix', 'dificil', D, FR, 2000, ('Francia', 11), ['Lacroix'],
     'Jugó entera la final de la Copa inglesa de 2025, el primer gran título del Crystal Palace.',
     [c('sochaux', 2018, 2020), c('vfl-wolfsburg', 2020, 2024), c('crystal-palace', 2024, 2026), c('chelsea', 2026, 2026)]),
    ('Marcos Senesi', 'dificil', D, AR, 1997, ('Argentina', 5), ['Senesi'],
     'Su primer gol con el Feyenoord fue de cabeza en el minuto 85 y dio la victoria.',
     [c('san-lorenzo-de-almagro', 2016, 2019), c('feyenoord-rotterdam', 2019, 2022), c('afc-bournemouth', 2022, 2026),
      c('tottenham-hotspur', 2026, 2026)]),
    ('Antonee Robinson', 'dificil', D, US, 1997, ('Estados Unidos', 64), ['Robinson', 'Jedi Robinson'],
     'Le llaman «Jedi» desde niño por su afición a Star Wars.',
     [cedido('bolton', 2017, 2018), cedido('wigan-athletic', 2018, 2019), c('wigan-athletic', 2019, 2020), c('fulham', 2020, 2026)]),
    ('Joachim Andersen', 'dificil', D, DK, 1996, ('Dinamarca', 57), ['Andersen', 'Joachim Christian Andersen'],
     'Su fichaje por el Lyon en 2019 fue récord del club y de un jugador danés.',
     [c('fc-twente', 2013, 2017), c('sampdoria', 2017, 2019), c('olympique-de-lyon', 2019, 2021), cedido('fulham', 2020, 2021),
      c('crystal-palace', 2021, 2024), c('fulham', 2024, 2026)]),
    ('Jhon Lucumí', 'dificil', D, CO, 1998, ('Colombia', 46), ['Lucumí', 'Lucumi', 'Jhon Lucumi'],
     'Debutó con Colombia en un amistoso contra Panamá, un año después de su primera llamada.',
     [c('deportivo-cali', 2015, 2018), c('krc-genk', 2018, 2022), c('bologna-f-c-1909', 2022, 2026), c('juventus', 2026, 2026)]),
    ('Calvin Bassey', 'dificil', D, NG, 1999, ('Nigeria', 49), ['Bassey'],
     'En 2022 fue la venta más cara de la historia del Rangers.',
     [c('rangers', 2020, 2022), c('ajax', 2022, 2023), c('fulham', 2023, 2026)]),
    ('Dan Burn', 'dificil', D, EN, 1992, ('Inglaterra', 13), ['Burn'],
     'De niño era del Newcastle y su ídolo era Alan Shearer.',
     [c('darlington', 2009, 2011), c('fulham', 2011, 2016), cedido('yeovil-town', 2012, 2013), cedido('birmingham-city-fc', 2013, 2014),
      c('wigan-athletic', 2016, 2018), c('brighton-hove-albion', 2018, 2022), cedido('wigan-athletic', 2018, 2019),
      c('newcastle-united', 2022, 2026)]),
    ('Kevin Danso', 'dificil', D, AT, 1998, ('Austria', 40), ['Danso'],
     'Con 18 años y 165 días fue el jugador más joven en debutar en liga con el Augsburgo.',
     [c('fc-augsburg', 2017, 2021), cedido('southampton', 2019, 2020), cedido('fortuna-dusseldorf', 2020, 2021), c('r-c-lens', 2021, 2025),
      cedido('tottenham-hotspur', 2025, 2025), c('tottenham-hotspur', 2025, 2026), cedido('sunderland', 2026, 2026)]),
    ('Yves Bissouma', 'dificil', M, ML, 1996, ('Malí', 51), ['Bissouma'],
     'Vio una amarilla a los 14 segundos de un partido de la Premier, un récord.',
     [c('real-bamako', 2014, 2016), c('lille-osc', 2016, 2018), c('brighton-hove-albion', 2018, 2022), c('tottenham-hotspur', 2022, 2026),
      c('ajax', 2026, 2026)]),
    ('Elliot Anderson', 'dificil', M, EN, 2002, ('Inglaterra', 23), ['Anderson'],
     'Su abuelo Geoff Allen también jugó en el Newcastle, en los años sesenta.',
     [c('newcastle-united', 2019, 2024), cedido('bristol-rovers', 2022, 2022), c('nottingham-forest', 2024, 2026), c('manchester-city', 2026, 2026)]),
    ('John McGinn', 'dificil', M, SC, 1994, ('Escocia', 95), ['McGinn'],
     'Le llaman «Albóndiga» por un corte de pelo que llevó de niño.',
     [c('st-mirren', 2012, 2015), c('hibernian', 2015, 2018), c('aston-villa', 2018, 2026)]),
    ('Mateo Retegui', 'dificil', F, IT, 1999, ('Italia', 28), ['Retegui'],
     'Nació en Argentina y marcó en sus dos primeros partidos con Italia.',
     [c('boca-juniors', 2018, 2023), cedido('estudiantes-de-la-plata', 2019, 2020), cedido('talleres-cordoba', 2020, 2021),
      cedido('tigre', 2021, 2023), c('genoa-cfc', 2023, 2024), c('atalanta-bc', 2024, 2025), c('al-qadsiah', 2025, 2026)]),
    ('Jean-Philippe Mateta', 'dificil', F, FR, 1997, ('Francia', 7), ['Mateta', 'Jean Philippe Mateta'],
     'Su padre también fue futbolista y jugó en el Congo y en Bélgica.',
     [c('chateauroux', 2015, 2016), c('olympique-de-lyon', 2016, 2018), cedido('le-havre', 2017, 2018), c('mainz-05', 2018, 2022),
      cedido('crystal-palace', 2021, 2022), c('crystal-palace', 2022, 2026)]),
    ('Vangelis Pavlidis', 'dificil', F, GR, 1998, ('Grecia', 61), ['Pavlidis', 'Evangelos Pavlidis'],
     'Marcó tres goles al Barça en media hora en la Champions de 2025.',
     [c('vfl-bochum', 2016, 2019), cedido('willem-ii', 2019, 2019), c('willem-ii', 2019, 2021), c('az-alkmaar', 2021, 2024),
      c('s-l-benfica', 2024, 2026)]),
]


def slug(s):
    s = s.replace('Đ', 'D').replace('đ', 'd')
    s = s.replace('ø', 'o').replace('Ø', 'O').replace('ı', 'i').replace('æ', 'ae')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


q = lambda s: 'null' if s is None else "'" + str(s).replace("'", "''") + "'"
arr = lambda xs: "'{" + ','.join('"' + x.replace('"', '\\"').replace("'", "''") + '"' for x in xs) + "}'::text[]"


def ids():
    return [slug(f[0]) for f in FUTBOLISTAS]


# Media a mano (lo mejor de su carrera; misma escala que src/data/medias.js, donde también está)
MEDIA = {
    'odysseas-vlachodimos': 79, 'stole-dimitrievski': 79, 'david-hancko': 83, 'pervis-estupinan': 81, 'joe-gomez': 81, 'reinildo-mandava': 79,
    'johnny-cardoso': 80, 'ruben-neves': 84, 'rodrigo-bentancur': 83, 'mateo-kovacic': 86, 'dejan-kulusevski': 84, 'christopher-nkunku': 84,
    'federico-chiesa': 84, 'giacomo-raspadori': 80, 'jonathan-david': 84, 'mark-flekken': 80, 'dorde-petrovic': 81, 'altay-bayindir': 78,
    'ugurcan-cakir': 84, 'andrea-cambiaso': 83, 'nikola-milenkovic': 83, 'ben-white': 84, 'nico-o-reilly': 84, 'gianluca-mancini': 82,
    'fikayo-tomori': 83, 'thomas-meunier': 81, 'joao-palhinha': 84, 'matheus-nunes': 83, 'jarrod-bowen': 84, 'donyell-malen': 83,
    'pedro-neto': 84, 'francisco-trincao': 82, 'zion-suzuki': 80, 'bento': 79, 'robin-roefs': 80, 'djed-spence': 80,
    'maxence-lacroix': 83, 'marcos-senesi': 82, 'antonee-robinson': 82, 'joachim-andersen': 81, 'jhon-lucumi': 82, 'calvin-bassey': 80,
    'dan-burn': 81, 'kevin-danso': 81, 'yves-bissouma': 81, 'elliot-anderson': 85, 'john-mcginn': 83, 'mateo-retegui': 83,
    'jean-philippe-mateta': 83, 'vangelis-pavlidis': 83,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 18 (31 dic 2026): 50 futbolistas (9 porteros, 20 defensas, 9 centrocampistas, 12 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_18.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_18.md).')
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
