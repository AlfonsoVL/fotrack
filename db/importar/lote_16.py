"""Lote 16 (29 dic 2026): 50 futbolistas (5 POR, 14 DEF, 12 MC, 19 DEL), 3 españoles, sin nivel Leyenda.

A petición del usuario: «sí, haz otra tanda» (como la 15: reconocidos hoy por chavales de 12-15 años).
A mano, como los lotes 2-15: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 29 dic 2026 (fuentes y decisiones en verificacion_lote_16.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_16.py > db/migraciones/132_lote_16.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'afc-wimbledon': ('AFC Wimbledon', 'WIM', 'England', 'AFC Wimbledon'),
    'york-city': ('York City', 'YOR', 'England', 'York City'),
    'cuneo': ('Cuneo', 'CUN', 'Italy', 'Cuneo'),
    'matera': ('Matera', 'MAT', 'Italy', 'Matera'),
    'vfl-bochum': ('VfL Bochum', 'BOC', 'Germany', 'VfL Bochum'),
    'fk-krasnodar': ('FK Krasnodar', 'FKK', 'Russia', 'Krasnodar'),
    'gyor': ('Győri ETO', 'ETO', 'Hungary', 'Gyor'),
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
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Anthony Gordon', 'facil', F, EN, 2001, ('Inglaterra', 30), ['Gordon', 'Anthony Michael Gordon'],
     'Lo descartó la cantera del Liverpool y con 11 años se fue al Everton, el gran rival de la ciudad.',
     [c('everton-f-c', 2017, 2023), cedido('preston-north-end', 2021, 2021), c('newcastle-united', 2023, 2026), c('barcelona', 2026, 2026)]),
    ('Gabriel Jesus', 'facil', F, BR, 1997, ('Brasil', 64), ['Gabriel Jesús', 'Gabriel Fernando de Jesus'],
     'Celebra los goles haciendo que llama por teléfono a su madre: «Alô, mãe».',
     [c('sociedade-esportiva-palmeiras', 2015, 2017), c('manchester-city', 2017, 2022), c('arsenal', 2022, 2026), c('barcelona', 2026, 2026)]),
    ('Karim Adeyemi', 'facil', F, DE, 2002, ('Alemania', 13), ['Adeyemi'],
     'En 2023 firmó la velocidad más alta registrada hasta entonces en la Bundesliga.',
     [c('fc-red-bull-salzburg', 2018, 2022), c('borussia-dortmund', 2022, 2026), c('barcelona', 2026, 2026)]),
    ('Ademola Lookman', 'facil', F, NG, 1997, ('Nigeria', 46), ['Lookman'],
     'Metió los tres goles del Atalanta en la final de la Europa League de 2024.',
     [c('charlton-athletic', 2015, 2017), c('everton-f-c', 2017, 2019), cedido('rb-leipzig', 2018, 2018), c('rb-leipzig', 2019, 2022),
      cedido('fulham', 2020, 2021), cedido('leicester-city', 2021, 2022), c('atalanta-bc', 2022, 2026), c('atletico', 2026, 2026)]),
    ('Conor Gallagher', 'facil', M, EN, 2000, ('Inglaterra', 22), ['Gallagher'],
     'Es el pequeño de cuatro hermanos y su ídolo de niño era Lampard.',
     [c('chelsea', 2019, 2024), cedido('charlton-athletic', 2019, 2020), cedido('swansea-city-a-f-c', 2020, 2020),
      cedido('west-bromwich-albion', 2020, 2021), cedido('crystal-palace', 2021, 2022), c('atletico', 2024, 2026),
      c('tottenham-hotspur', 2026, 2026)]),
    ('Gonzalo García', 'facil', F, ES, 2004, ('España', 1), ['Gonzalo Garcia', 'Gonzalo García Torres'],
     'Fue el máximo goleador del Mundial de Clubes de 2025, con cuatro goles.',
     [c('real-madrid', 2023, 2026), c('fulham', 2026, 2026)]),
    ('Marc Bernal', 'facil', M, ES, 2007, ('España', 1), ['Bernal', 'Marc Bernal Casas'],
     'Nació en Berga y entró en La Masía de muy pequeño; debutó en la Liga con 17 años.',
     [c('barcelona', 2024, 2026)]),
    ('Oihan Sancet', 'facil', M, ES, 2000, ('España', 4), ['Sancet', 'Oihan Sancet Tirapu'],
     'Marcó el empate del Athletic en la final de Copa de 2024, la que acabó con cuarenta años de espera.',
     [c('athletic-club', 2019, 2026)]),
    ('Jack Grealish', 'facil', F, EN, 1995, ('Inglaterra', 39), ['Grealish'],
     'Su tatarabuelo, Billy Garraty, ganó la FA Cup de 1905 con el mismo Aston Villa.',
     [c('aston-villa', 2013, 2021), cedido('notts-county', 2013, 2014), c('manchester-city', 2021, 2026), cedido('everton-f-c', 2025, 2026)]),
    ('Alejandro Garnacho', 'facil', F, AR, 2004, ('Argentina', 8), ['Garnacho', 'Alejandro Garnacho Ferreyra'],
     'Nació en Madrid y pasó por la cantera del Atlético, pero juega con la selección de su madre.',
     [c('man-utd', 2022, 2025), c('chelsea', 2025, 2026), cedido('aston-villa', 2026, 2026)]),
    ('Savinho', 'facil', F, BR, 2004, ('Brasil', 13), ['Sávio', 'Savio Moreira', 'Sávio Moreira de Oliveira'],
     'En su año en Girona hizo 9 goles y 10 asistencias en la temporada del histórico tercer puesto.',
     [c('atletico-mineiro', 2020, 2022), cedido('psv-eindhoven', 2022, 2023), cedido('girona', 2023, 2024), c('manchester-city', 2024, 2026),
      c('tottenham-hotspur', 2026, 2026)]),
    ('Willian Pacho', 'facil', D, EC, 2001, ('Ecuador', 41), ['Pacho', 'Willian Pacho Tenorio'],
     'Es el primer ecuatoriano que ganó la Champions.',
     [c('independiente-del-valle', 2019, 2022), c('royal-antwerp', 2022, 2023), c('eintracht-frankfurt', 2023, 2024), c('psg', 2024, 2026)]),
    ('Harry Maguire', 'facil', D, EN, 1993, ('Inglaterra', 66), ['Maguire'],
     'En 2019 fue el defensa más caro de la historia: unos 80 millones de libras.',
     [c('sheffield-united', 2011, 2014), c('hull-city', 2014, 2017), cedido('wigan-athletic', 2015, 2015), c('leicester-city', 2017, 2019),
      c('man-utd', 2019, 2026)]),
    ('Cody Gakpo', 'facil', F, NL, 1999, ('Países Bajos', 58), ['Gakpo', 'Cody Mathès Gakpo'],
     'Su padre nació en Togo y tiene raíces en Ghana, pero él eligió la selección de su país natal.',
     [c('psv-eindhoven', 2018, 2023), c('liverpool', 2023, 2026)]),
    ('Serge Gnabry', 'facil', F, DE, 1995, ('Alemania', 62), ['Gnabry'],
     'Marcó seis goles en Londres en una misma Champions: cuatro al Tottenham y dos al Chelsea.',
     [c('arsenal', 2012, 2016), cedido('west-bromwich-albion', 2015, 2016), c('werder-bremen', 2016, 2017), c('fc-bayern-munich', 2017, 2026),
      cedido('tsg-hoffenheim', 2017, 2018)]),
    # ── Normal ──
    ('Nathan Aké', 'normal', D, NL, 1995, ('Países Bajos', 62), ['Nathan Ake', 'Aké', 'Nathan Benjamin Aké'],
     'En 2024 marcó el primer gol del City en el nuevo estadio del Tottenham.',
     [c('chelsea', 2012, 2017), cedido('reading', 2015, 2015), cedido('watford', 2015, 2016), cedido('afc-bournemouth', 2016, 2017),
      c('afc-bournemouth', 2017, 2020), c('manchester-city', 2020, 2026), c('fenerbahce-istanbul', 2026, 2026)]),
    ('Giovanni Di Lorenzo', 'normal', D, IT, 1993, ('Italia', 56), ['Di Lorenzo'],
     'De niño era delantero y sus amigos le llamaban «Batigol».',
     [c('reggina', 2010, 2015), cedido('cuneo', 2012, 2013), c('matera', 2015, 2017), c('empoli', 2017, 2019), c('ssc-napoli', 2019, 2026)]),
    ('Leon Goretzka', 'normal', M, DE, 1995, ('Alemania', 73), ['Goretzka', 'Leon Christoph Goretzka'],
     'Nació en Bochum y allí empezó: jugó en el club de su ciudad antes de irse al Schalke.',
     [c('vfl-bochum', 2012, 2013), c('schalke-04', 2013, 2018), c('fc-bayern-munich', 2018, 2026), c('aston-villa', 2026, 2026)]),
    ('Xavi Simons', 'normal', M, NL, 2003, ('Países Bajos', 34), ['Xavi Quentin Shay Simons'],
     'Le pusieron el nombre por Xavi Hernández y se crio en la cantera del Barça.',
     [c('psg', 2021, 2022), c('psv-eindhoven', 2022, 2023), cedido('rb-leipzig', 2023, 2025), c('rb-leipzig', 2025, 2025),
      c('tottenham-hotspur', 2025, 2026)]),
    ('Jérémy Doku', 'normal', F, BE, 2002, ('Bélgica', 50), ['Jeremy Doku', 'Doku'],
     'Dio cuatro asistencias en un mismo partido de la Premier e igualó el récord del torneo.',
     [c('r-s-c-anderlecht', 2018, 2020), c('stade-rennais', 2020, 2023), c('manchester-city', 2023, 2026)]),
    ('Lucas Paquetá', 'normal', M, BR, 1997, ('Brasil', 67), ['Lucas Paqueta', 'Paquetá', 'Paqueta'],
     'Su apodo viene de la isla de Paquetá, en Río de Janeiro, donde se crio.',
     [c('flamengo', 2016, 2019), c('milan', 2019, 2020), c('olympique-de-lyon', 2020, 2022), c('west-ham-united', 2022, 2026),
      c('flamengo', 2026, 2026)]),
    ('Bradley Barcola', 'normal', F, FR, 2002, ('Francia', 34), ['Barcola'],
     'Marcó a Italia a los 12 segundos, uno de los goles más rápidos de la historia de su selección.',
     [c('olympique-de-lyon', 2021, 2023), c('psg', 2023, 2026), c('liverpool', 2026, 2026)]),
    ('Kobbie Mainoo', 'normal', M, EN, 2005, ('Inglaterra', 14), ['Mainoo'],
     'Con 19 años marcó el gol que decidió la final de la FA Cup de 2024 contra el City.',
     [c('man-utd', 2022, 2026)]),
    ('Alex Meret', 'normal', P, IT, 1997, ('Italia', 3), ['Meret'],
     'En la final de la Copa de Italia de 2020 le paró un penalti a Dybala en la tanda.',
     [cedido('spal', 2016, 2018), c('ssc-napoli', 2018, 2026)]),
    ('Estêvão', 'normal', F, BR, 2007, ('Brasil', 16), ['Estevao', 'Estêvão Willian', 'Estevao Willian'],
     'De niño le llamaban «Messinho» y a los 10 años ya había firmado con Nike.',
     [c('sociedade-esportiva-palmeiras', 2023, 2025), c('chelsea', 2025, 2026)]),
    ('Warren Zaïre-Emery', 'normal', M, FR, 2006, ('Francia', 14), ['Warren Zaire-Emery', 'Zaïre-Emery', 'Zaire-Emery'],
     'Debutó con el PSG con 16 años y 151 días, el más joven de la historia del club.',
     [c('psg', 2022, 2026)]),
    ('Jadon Sancho', 'normal', F, EN, 2000, ('Inglaterra', 23), ['Sancho', 'Jadon Malik Sancho'],
     'Jugó tres finales europeas seguidas, cada una con un club distinto.',
     [c('borussia-dortmund', 2017, 2021), c('man-utd', 2021, 2026), cedido('borussia-dortmund', 2024, 2024), cedido('chelsea', 2024, 2025),
      cedido('aston-villa', 2025, 2026)]),
    ('Piero Hincapié', 'normal', D, EC, 2002, ('Ecuador', 58), ['Piero Hincapie', 'Hincapié', 'Hincapie'],
     'Debutó con su selección con 19 años, jugando entero un partido de la Copa América.',
     [c('independiente-del-valle', 2019, 2020), c('talleres-cordoba', 2020, 2021), c('bayer-04-leverkusen', 2021, 2026),
      cedido('arsenal', 2025, 2026), c('arsenal', 2026, 2026)]),
    ('Scott McTominay', 'normal', M, SC, 1996, ('Escocia', 75), ['McTominay'],
     'En Nápoles le llaman «McFratm», algo así como «mi hermano».',
     [c('man-utd', 2017, 2024), c('ssc-napoli', 2024, 2026)]),
    ('Bart Verbruggen', 'normal', P, NL, 2002, ('Países Bajos', 39), ['Verbruggen'],
     'Paró los tres penaltis de una tanda europea contra el Ludogorets.',
     [c('r-s-c-anderlecht', 2020, 2023), c('brighton-hove-albion', 2023, 2026)]),
    # ── Difícil ──
    ('Matvey Safonov', 'dificil', P, RU, 1999, ('Rusia', 20), ['Matvéi Safónov', 'Safonov', 'Matvei Safonov'],
     'Paró cuatro penaltis en la tanda de la final de la Intercontinental de 2025, los dos últimos con la mano rota.',
     [c('fk-krasnodar', 2017, 2024), c('psg', 2024, 2026)]),
    ('Nick Pope', 'dificil', P, EN, 1992, ('Inglaterra', 10), ['Nicholas Pope'],
     'El Ipswich, el club del que era abonado, lo descartó con 16 años.',
     [c('charlton-athletic', 2011, 2016), cedido('york-city', 2014, 2014), cedido('bury', 2015, 2015), c('burnley', 2016, 2022),
      c('newcastle-united', 2022, 2026)]),
    ('Aaron Ramsdale', 'dificil', P, EN, 1998, ('Inglaterra', 5), ['Ramsdale'],
     'Fue elegido mejor jugador del año en el Bournemouth y, un año después, en el Sheffield United.',
     [c('afc-bournemouth', 2017, 2020), cedido('chesterfield', 2018, 2018), cedido('afc-wimbledon', 2019, 2019), c('sheffield-united', 2020, 2021),
      c('arsenal', 2021, 2024), c('southampton', 2024, 2026), cedido('newcastle-united', 2025, 2026)]),
    ('Marc Guéhi', 'dificil', D, EN, 2000, ('Inglaterra', 41), ['Marc Guehi', 'Guéhi', 'Guehi'],
     'Nació en Abiyán y era el capitán del Crystal Palace que ganó la FA Cup de 2025.',
     [cedido('swansea-city-a-f-c', 2020, 2021), c('crystal-palace', 2021, 2026), c('manchester-city', 2026, 2026)]),
    ('Riccardo Calafiori', 'dificil', D, IT, 2002, ('Italia', 19), ['Calafiori'],
     'Marcó en 2026 el gol más rápido de la historia de la Community Shield, a los 23 segundos.',
     [c('as-roma', 2020, 2022), cedido('genoa-cfc', 2022, 2022), c('fc-basel', 2022, 2023), c('bologna-f-c-1909', 2023, 2024),
      c('arsenal', 2024, 2026)]),
    ('Milos Kerkez', 'dificil', D, HU, 2003, ('Hungría', 37), ['Kerkez'],
     'Su padre es serbio y su abuela, húngara: los dos querían que jugara con Hungría.',
     [c('gyor', 2020, 2021), c('az-alkmaar', 2022, 2023), c('afc-bournemouth', 2023, 2025), c('liverpool', 2025, 2026)]),
    ('Konrad Laimer', 'dificil', D, AT, 1997, ('Austria', 65), ['Laimer'],
     'Su primer gol en la Champions fue con el Leipzig, contra el Zenit.',
     [c('fc-red-bull-salzburg', 2014, 2017), c('rb-leipzig', 2017, 2023), c('fc-bayern-munich', 2023, 2026)]),
    ('Levi Colwill', 'dificil', D, EN, 2003, ('Inglaterra', 5), ['Colwill'],
     'Su abuelo paterno es de Jamaica y su abuela, de Trinidad.',
     [c('chelsea', 2021, 2026), cedido('huddersfield-town', 2021, 2022), cedido('brighton-hove-albion', 2022, 2023)]),
    ('Malo Gusto', 'dificil', D, FR, 2003, ('Francia', 17), ['Gusto'],
     'Su padre le apuntó primero a rugby, pero él prefirió el fútbol.',
     [c('olympique-de-lyon', 2021, 2023), c('chelsea', 2023, 2026)]),
    ('Edmond Tapsoba', 'dificil', D, BF, 1999, ('Burkina Faso', 69), ['Tapsoba', 'Edmond Fayçal Tapsoba'],
     'Su primer gol en la Bundesliga fue en el último suspiro, para empatar contra el Augsburgo.',
     [c('vitoria-s-c', 2019, 2020), c('bayer-04-leverkusen', 2020, 2026)]),
    ('Pierre Kalulu', 'dificil', D, FR, 2000, ('Francia', 5), ['Kalulu', 'Pierre Kalulu Kyatengwa'],
     'Marcó en su primer partido como titular en la Serie A, con el Milan.',
     [c('milan', 2020, 2025), cedido('juventus', 2024, 2025), c('juventus', 2025, 2026)]),
    ('Evan Ndicka', 'dificil', D, CI, 1999, ('Costa de Marfil', 33), ['Ndicka', "Evan N'Dicka", 'Obite Evan Ndicka'],
     'Nació en París, de padre camerunés y madre marfileña, y eligió la selección de su madre.',
     [c('aj-auxerre', 2017, 2018), c('eintracht-frankfurt', 2018, 2023), c('as-roma', 2023, 2026)]),
    ('Julian Brandt', 'dificil', M, DE, 1996, ('Alemania', 48), ['Brandt'],
     'Llegó a 100 partidos en la Bundesliga con 21 años, antes que nadie en el Leverkusen.',
     [c('bayer-04-leverkusen', 2014, 2019), c('borussia-dortmund', 2019, 2026), c('ajax', 2026, 2026)]),
    ('Tijjani Reijnders', 'dificil', M, NL, 1998, ('Países Bajos', 41), ['Reijnders'],
     'De joven compaginaba el fútbol con un trabajo en un supermercado Aldi.',
     [c('fc-zwolle', 2017, 2017), c('az-alkmaar', 2018, 2023), cedido('rkc-waalwijk', 2019, 2020), c('milan', 2023, 2025),
      c('manchester-city', 2025, 2026), c('al-qadsiah', 2026, 2026)]),
    ('Mason Mount', 'dificil', M, EN, 1999, ('Inglaterra', 36), ['Mount', 'Mason Tony Mount'],
     'Dio el pase del gol de Havertz que valió la Champions de 2021.',
     [c('chelsea', 2017, 2023), cedido('sbv-vitesse', 2017, 2018), cedido('derby-county', 2018, 2019), c('man-utd', 2023, 2026)]),
    ('Benjamin Šeško', 'dificil', F, SI, 2003, ('Eslovenia', 45), ['Benjamin Sesko', 'Šeško', 'Sesko'],
     'Es el goleador más joven de la historia de su selección: 18 años y 4 meses.',
     [c('fc-red-bull-salzburg', 2019, 2023), c('rb-leipzig', 2023, 2025), c('man-utd', 2025, 2026)]),
    ('Matheus Cunha', 'dificil', F, BR, 1999, ('Brasil', 28), ['Matheus Santos Carneiro da Cunha'],
     'Empezó en el fútbol sala y fue campeón olímpico en los Juegos de Tokio.',
     [c('fc-sion', 2017, 2018), c('rb-leipzig', 2018, 2020), c('hertha-bsc', 2020, 2021), c('atletico', 2021, 2023),
      cedido('wolverhampton-wanderers-f-c', 2023, 2023), c('wolverhampton-wanderers-f-c', 2023, 2025), c('man-utd', 2025, 2026)]),
    ('João Pedro', 'dificil', F, BR, 2001, ('Brasil', 8), ['Joao Pedro', 'João Pedro Junqueira', 'João Pedro Junqueira de Jesús'],
     'En 2026 marcó a los 31 segundos el gol más rápido de una primera jornada de la Premier.',
     [c('fluminense', 2019, 2020), c('watford', 2020, 2023), c('brighton-hove-albion', 2023, 2025), c('chelsea', 2025, 2026)]),
    ('Bryan Mbeumo', 'dificil', F, CM, 1999, ('Camerún', 37), ['Mbeumo'],
     'En la 2021-22 estrelló siete balones en los palos, el que más de la Premier junto a Raphinha.',
     [c('troyes', 2018, 2019), c('brentford', 2019, 2025), c('man-utd', 2025, 2026)]),
    ('Kenan Yıldız', 'dificil', F, TR, 2005, ('Turquía', 31), ['Kenan Yildiz', 'Yıldız', 'Yildiz'],
     'Nació en Ratisbona, de padre turco y madre alemana, y heredó el 10 de la Juventus.',
     [c('juventus', 2023, 2026)]),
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
    'anthony-gordon': 84, 'gabriel-jesus': 84, 'karim-adeyemi': 82, 'ademola-lookman': 86, 'conor-gallagher': 81, 'gonzalo-garcia': 80,
    'marc-bernal': 79, 'oihan-sancet': 84, 'jack-grealish': 84, 'alejandro-garnacho': 82, 'savinho': 82, 'willian-pacho': 86,
    'harry-maguire': 82, 'cody-gakpo': 85, 'serge-gnabry': 85, 'nathan-ake': 83, 'giovanni-di-lorenzo': 84, 'leon-goretzka': 85,
    'xavi-simons': 84, 'jeremy-doku': 85, 'lucas-paqueta': 84, 'bradley-barcola': 85, 'kobbie-mainoo': 82, 'alex-meret': 83,
    'estevao': 84, 'warren-zaire-emery': 84, 'jadon-sancho': 84, 'piero-hincapie': 84, 'scott-mctominay': 85, 'bart-verbruggen': 84,
    'matvey-safonov': 83, 'nick-pope': 82, 'aaron-ramsdale': 80, 'marc-guehi': 85, 'riccardo-calafiori': 84, 'milos-kerkez': 82,
    'konrad-laimer': 83, 'levi-colwill': 82, 'malo-gusto': 82, 'edmond-tapsoba': 84, 'pierre-kalulu': 82, 'evan-ndicka': 83,
    'julian-brandt': 84, 'tijjani-reijnders': 85, 'mason-mount': 83, 'benjamin-sesko': 84, 'matheus-cunha': 85, 'joao-pedro': 84,
    'bryan-mbeumo': 85, 'kenan-yildiz': 85,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 16 (29 dic 2026): 50 futbolistas (5 porteros, 14 defensas, 12 centrocampistas, 19 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_16.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_16.md).')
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
