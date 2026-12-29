"""Lote 15 (29 dic 2026): 50 futbolistas (7 POR, 15 DEF, 12 MC, 16 DEL), 4 españoles, sin nivel Leyenda.

A petición del usuario: «inclúyelos (Götze y Reus) en nueva tanda, que sean jugadores reconocidos actualmente sin que sean leyendas».
A mano, como los lotes 2-14: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 29 dic 2026 (fuentes y decisiones en verificacion_lote_15.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_15.py > db/migraciones/128_lote_15.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'fortuna-dusseldorf': ('Fortuna Düsseldorf', 'F95', 'Germany', 'Fortuna Dusseldorf'),
    'rot-weiss-ahlen': ('Rot Weiss Ahlen', 'RWA', 'Germany', 'Rot Weiss Ahlen'),
    'sc-freiburg': ('SC Friburgo', 'SCF', 'Germany', 'SC Freiburg'),
    'wigan-athletic': ('Wigan Athletic', 'WIG', 'England', 'Wigan'),
    'wycombe-wanderers': ('Wycombe Wanderers', 'WYC', 'England', 'Wycombe'),
    'grimsby-town': ('Grimsby Town', 'GRI', 'England', 'Grimsby'),
    'independiente-del-valle': ('Independiente del Valle', 'IDV', 'Ecuador', 'Independiente del Valle'),
    'wadi-degla': ('Wadi Degla', 'WAD', 'Egypt', 'Wadi Degla'),
    'brommapojkarna': ('Brommapojkarna', 'BP', 'Sweden', 'Brommapojkarna'),
    'laval': ('Laval', 'LAV', 'France', 'Laval'),
    'beerschot-va': ('Beerschot VA', 'BVA', 'Belgium', 'Beerschot'),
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
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Joan García', 'facil', P, ES, 2001, ('España', 2), ['Joan Garcia', 'Joan García Pons'],
     'Fue el portero con más paradas de la Liga 2024-25, con el Espanyol, y después fichó por el Barça.',
     [c('rcd-espanyol-de-barcelona', 2021, 2025), c('barcelona', 2025, 2026)]),
    ('Eric García', 'facil', D, ES, 2001, ('España', 22), ['Eric Garcia', 'Eric García Martret'],
     'Se formó en La Masía, se fue al Manchester City en 2017 y volvió al Barça cuatro años después.',
     [c('manchester-city', 2018, 2021), c('barcelona', 2021, 2026), cedido('girona', 2023, 2024)]),
    ('Cuti Romero', 'facil', D, AR, 1998, ('Argentina', 61), ['Cristian Romero', 'Cristian Gabriel Romero'],
     'Fue campeón del mundo en 2022 y ganó la Europa League de 2025 con el Tottenham.',
     [c('belgrano', 2016, 2018), c('genoa-cfc', 2018, 2019), cedido('genoa-cfc', 2019, 2020), cedido('atalanta-bc', 2020, 2021),
      cedido('tottenham-hotspur', 2021, 2022), c('tottenham-hotspur', 2022, 2026), c('atletico', 2026, 2026)]),
    ('Denzel Dumfries', 'facil', D, NL, 1996, ('Países Bajos', 82), ['Dumfries'],
     'Antes de jugar con Países Bajos disputó dos partidos con Aruba, el país de su padre.',
     [c('sparta-rotterdam', 2014, 2017), c('sc-heerenveen', 2017, 2018), c('psv-eindhoven', 2018, 2021), c('inter', 2021, 2026),
      c('real-madrid', 2026, 2026)]),
    ('Ibrahima Konaté', 'facil', D, FR, 1999, ('Francia', 31), ['Konaté', 'Ibrahima Konate', 'Konate'],
     'Creció en París y es el segundo más pequeño de ocho hermanos.',
     [c('sochaux', 2017, 2017), c('rb-leipzig', 2017, 2021), c('liverpool', 2021, 2026), c('real-madrid', 2026, 2026)]),
    ('Marc Casadó', 'facil', M, ES, 2003, ('España', 2), ['Casadó', 'Marc Casado', 'Marc Casadó Torras'],
     'Llegó a la cantera del Barça con 13 años y fue el capitán del filial.',
     [c('barcelona', 2022, 2026), cedido('deportivo-de-a-coruna', 2026, 2026)]),
    ('Pablo Barrios', 'facil', M, ES, 2003, ('España', 4), ['Barrios', 'Pablo Barrios Rivas'],
     'Pasó de la cantera del Real Madrid a la del Atlético y ganó el oro olímpico en 2024.',
     [c('atletico', 2022, 2026)]),
    ('Nico Paz', 'facil', M, AR, 2004, ('Argentina', 16), ['Nicolás Paz', 'Nico Paz Martínez'],
     'Nació en Tenerife y su padre, Pablo Paz, jugó el Mundial de 1998 con Argentina.',
     [c('real-madrid', 2023, 2024), c('como-1907', 2024, 2026)]),
    ('Mario Götze', 'facil', M, DE, 1992, ('Alemania', 66), ['Mario Gotze', 'Götze', 'Gotze'],
     'Salió desde el banquillo y marcó el gol que dio a Alemania el Mundial de 2014.',
     [c('borussia-dortmund', 2009, 2013), c('fc-bayern-munich', 2013, 2016), c('borussia-dortmund', 2016, 2020), c('psv-eindhoven', 2020, 2022),
      c('eintracht-frankfurt', 2022, 2026)]),
    ('Endrick', 'facil', F, BR, 2006, ('Brasil', 26), ['Endrick Felipe', 'Endrick Felipe Moreira de Sousa'],
     'Es el futbolista más joven que ha debutado con el Palmeiras.',
     [c('sociedade-esportiva-palmeiras', 2022, 2024), c('real-madrid', 2024, 2026), cedido('olympique-de-lyon', 2026, 2026)]),
    ('Franco Mastantuono', 'facil', F, AR, 2007, ('Argentina', 8), ['Mastantuono'],
     'Es el goleador más joven de la historia de River Plate: superó a Saviola.',
     [c('atletico-river-plate', 2024, 2025), c('real-madrid', 2025, 2026), cedido('fiorentina', 2026, 2026)]),
    ('Giuliano Simeone', 'facil', F, AR, 2002, ('Argentina', 18), ['Giuli Simeone'],
     'Es hijo del Cholo Simeone y nació en Roma, cuando su padre jugaba en la Lazio.',
     [c('atletico', 2022, 2026), cedido('zaragoza', 2022, 2023), cedido('deportivo-alaves', 2023, 2024)]),
    ('Cole Palmer', 'facil', F, EN, 2002, ('Inglaterra', 14), ['Palmer'],
     'Fue el mejor de la final del Mundial de Clubes de 2025, con dos goles y una asistencia al PSG.',
     [c('manchester-city', 2020, 2023), c('chelsea', 2023, 2026)]),
    ('Michael Olise', 'facil', F, FR, 2001, ('Francia', 31), ['Olise'],
     'En el Mundial de 2026 dio siete asistencias, récord en una sola edición.',
     [c('reading', 2019, 2021), c('crystal-palace', 2021, 2024), c('fc-bayern-munich', 2024, 2026)]),
    ('Rafael Leão', 'facil', F, PT, 1999, ('Portugal', 51), ['Rafael Leao', 'Leão', 'Leao'],
     'Marcó el gol más rápido de la historia de la Serie A, a los seis segundos.',
     [c('sporting-cp', 2017, 2018), c('lille-osc', 2018, 2019), c('milan', 2019, 2026), c('galatasaray-s-k', 2026, 2026)]),
    ('Christian Pulisic', 'facil', F, US, 1998, ('Estados Unidos', 92), ['Pulisic'],
     'Lo llaman «Capitán América» y fue el capitán más joven de la selección de Estados Unidos, con 20 años.',
     [c('borussia-dortmund', 2016, 2019), c('chelsea', 2019, 2023), c('milan', 2023, 2026)]),
    ('Marco Reus', 'facil', F, DE, 1989, ('Alemania', 48), ['Reus'],
     'Jugó la final de la Champions en su primera temporada con el Dortmund, en 2013, y en la última, en 2024.',
     [c('rot-weiss-ahlen', 2007, 2009), c('borussia-monchengladbach', 2009, 2012), c('borussia-dortmund', 2012, 2024), c('la-galaxy', 2024, 2026)]),
    # ── Normal ──
    ('Diogo Costa', 'normal', P, PT, 1999, ('Portugal', 54), ['Diogo Meireles da Costa'],
     'En la temporada 2025-26 dejó la portería a cero en 21 partidos de la liga portuguesa, récord del torneo.',
     [c('porto', 2019, 2026)]),
    ('Lucas Chevalier', 'normal', P, FR, 2001, ('Francia', 1), ['Chevalier'],
     'Debutó con el PSG en la Supercopa de Europa de 2025 y paró un penalti en la tanda.',
     [c('lille-osc', 2021, 2025), cedido('valenciennes', 2021, 2022), c('psg', 2025, 2026)]),
    ('Guglielmo Vicario', 'normal', P, IT, 1996, ('Italia', 5), ['Vicario'],
     'Los aficionados lo llaman «Venom», como el personaje de Marvel.',
     [cedido('venezia', 2015, 2016), c('venezia', 2016, 2019), c('cagliari', 2019, 2022), cedido('perugia', 2019, 2020),
      cedido('empoli', 2021, 2022), c('empoli', 2022, 2023), c('tottenham-hotspur', 2023, 2026), cedido('juventus', 2026, 2026)]),
    ('Nuno Mendes', 'normal', D, PT, 2002, ('Portugal', 53), ['Nuno Alexandre Tavares Mendes'],
     'De pequeño sus ídolos eran Cristiano, Messi, Alaba y Marcelo.',
     [c('sporting-cp', 2020, 2022), cedido('psg', 2021, 2022), c('psg', 2022, 2026)]),
    ('Joško Gvardiol', 'normal', D, HR, 2002, ('Croacia', 58), ['Josko Gvardiol', 'Gvardiol'],
     'Su padre es pescador en un pueblo cerca de Zadar.',
     [c('gnk-dinamo-zagreb', 2019, 2020), c('rb-leipzig', 2020, 2023), cedido('gnk-dinamo-zagreb', 2020, 2021), c('manchester-city', 2023, 2026)]),
    ('Federico Dimarco', 'normal', D, IT, 1997, ('Italia', 40), ['Dimarco'],
     'En la temporada 2025-26 dio 17 asistencias en la Serie A, récord del torneo.',
     [c('inter', 2014, 2017), cedido('ascoli', 2016, 2016), cedido('empoli', 2016, 2017), c('fc-sion', 2017, 2018), c('inter', 2018, 2026),
      cedido('parma', 2018, 2019), cedido('hellas-verona', 2020, 2021)]),
    ('Lisandro Martínez', 'normal', D, AR, 1998, ('Argentina', 40), ['Lisandro Martinez', 'Licha Martínez'],
     'Fue campeón del mundo en 2022 y ganó dos Copas América con Argentina.',
     [c('newell-s-old-boys', 2017, 2018), cedido('defensa-y-justicia', 2017, 2018), c('defensa-y-justicia', 2018, 2019), c('ajax', 2019, 2022),
      c('man-utd', 2022, 2026)]),
    ('Reece James', 'normal', D, EN, 1999, ('Inglaterra', 29), ['Reece Lewis James'],
     'Su hermana Lauren también juega con Inglaterra: ningún hermano y hermana lo habían hecho en la época moderna.',
     [c('chelsea', 2018, 2026), cedido('wigan-athletic', 2018, 2019)]),
    ('Jonathan Tah', 'normal', D, DE, 1996, ('Alemania', 55), ['Tah'],
     'Ganó la Bundesliga de 2024 con el Leverkusen sin perder ningún partido.',
     [c('hamburger-sv', 2013, 2015), cedido('fortuna-dusseldorf', 2014, 2015), c('bayer-04-leverkusen', 2015, 2025),
      c('fc-bayern-munich', 2025, 2026)]),
    ('Dominik Szoboszlai', 'normal', M, HU, 2000, ('Hungría', 71), ['Szoboszlai'],
     'En 2024 fue el capitán más joven de la historia de la Eurocopa, con 23 años.',
     [c('fc-red-bull-salzburg', 2018, 2021), c('rb-leipzig', 2021, 2023), c('liverpool', 2023, 2026)]),
    ('Moisés Caicedo', 'normal', M, EC, 2001, ('Ecuador', 67), ['Moises Caicedo', 'Caicedo'],
     'Es el menor de diez hermanos y aprendió a jugar en un descampado con porterías hechas de piedras.',
     [c('independiente-del-valle', 2019, 2021), c('brighton-hove-albion', 2021, 2023), cedido('beerschot-va', 2021, 2022), c('chelsea', 2023, 2026)]),
    ('João Neves', 'normal', M, PT, 2004, ('Portugal', 32), ['Joao Neves'],
     'Dio cuatro asistencias en sus dos primeros partidos de liga con el PSG, récord del campeonato francés.',
     [c('s-l-benfica', 2022, 2024), c('psg', 2024, 2026)]),
    ('Ryan Gravenberch', 'normal', M, NL, 2002, ('Países Bajos', 35), ['Gravenberch'],
     'Es el futbolista más joven que ha jugado con el Ajax en la liga: 16 años y 130 días.',
     [c('ajax', 2018, 2022), c('fc-bayern-munich', 2022, 2023), c('liverpool', 2023, 2026)]),
    ('Rayan Cherki', 'normal', M, FR, 2003, ('Francia', 20), ['Cherki', 'Mathis Rayan Cherki'],
     'Marcó su primer gol con el Lyon con 16 años, récord del club.',
     [c('olympique-de-lyon', 2019, 2025), c('manchester-city', 2025, 2026)]),
    ('Désiré Doué', 'normal', F, FR, 2005, ('Francia', 20), ['Desire Doue', 'Doué', 'Doue'],
     'Con 19 años marcó dos goles en la final de la Champions de 2025, y nadie lo había hecho tan joven.',
     [c('stade-rennais', 2022, 2024), c('psg', 2024, 2026)]),
    ('Viktor Gyökeres', 'normal', F, SE, 1998, ('Suecia', 43), ['Viktor Gyokeres', 'Gyökeres', 'Gyokeres'],
     'En su última temporada en el Sporting marcó 39 goles en la liga portuguesa.',
     [c('brommapojkarna', 2015, 2017), c('brighton-hove-albion', 2018, 2021), cedido('st-pauli', 2019, 2020),
      cedido('swansea-city-a-f-c', 2020, 2021), cedido('coventry-city', 2021, 2021), c('coventry-city', 2021, 2023), c('sporting-cp', 2023, 2025),
      c('arsenal', 2025, 2026)]),
    ('Marcus Thuram', 'normal', F, FR, 1997, ('Francia', 35), ['Marcus Lilian Thuram-Ulien'],
     'Es hijo de Lilian Thuram y nació en Parma, donde jugaba su padre.',
     [c('sochaux', 2015, 2017), c('en-avant-guingamp', 2017, 2019), c('borussia-monchengladbach', 2019, 2023), c('inter', 2023, 2026)]),
    # ── Difícil ──
    ('Dean Henderson', 'dificil', P, EN, 1997, ('Inglaterra', 6), ['Deano Henderson'],
     'Ganó la FA Cup de 2025 con el Crystal Palace, el primer gran título del club.',
     [c('man-utd', 2015, 2023), cedido('stockport-county', 2016, 2016), cedido('grimsby-town', 2016, 2017), cedido('shrewsbury-town', 2017, 2018),
      cedido('sheffield-united', 2018, 2020), cedido('nottingham-forest', 2022, 2023), c('crystal-palace', 2023, 2026)]),
    ('Anatoliy Trubin', 'dificil', P, UA, 2001, ('Ucrania', 32), ['Trubin', 'Anatolii Trubin'],
     'Es el primer portero que ha marcado un gol con el Benfica en partido oficial, y fue en la Champions.',
     [c('shakhtar-donetsk', 2019, 2023), c('s-l-benfica', 2023, 2026)]),
    ('Senne Lammens', 'dificil', P, BE, 2002, ('Bélgica', 8), ['Lammens'],
     'Fue elegido el fichaje de la temporada 2025-26 en la Premier League.',
     [c('club-brujas', 2020, 2023), c('royal-antwerp', 2023, 2025), c('man-utd', 2025, 2026)]),
    ('Micky van de Ven', 'dificil', D, NL, 2001, ('Países Bajos', 30), ['Van de Ven', 'Micky Van de Ven'],
     'Es el jugador más rápido registrado en la Premier League desde que se mide.',
     [c('fc-volendam', 2019, 2021), c('vfl-wolfsburg', 2021, 2023), c('tottenham-hotspur', 2023, 2026)]),
    ('Diogo Dalot', 'dificil', D, PT, 1999, ('Portugal', 42), ['Dalot'],
     'Marcó su primer gol con el United en un 0-6 en la FA Cup.',
     [c('porto', 2017, 2018), c('man-utd', 2018, 2026), cedido('milan', 2020, 2021)]),
    ('Nico Schlotterbeck', 'dificil', D, DE, 1999, ('Alemania', 31), ['Schlotterbeck', 'Nico Cedric Schlotterbeck'],
     'Fue elegido el mejor jugador de la final de Copa que el Friburgo perdió en los penaltis en 2022.',
     [c('sc-freiburg', 2019, 2022), cedido('union-berlin', 2020, 2021), c('borussia-dortmund', 2022, 2026)]),
    ('Jurriën Timber', 'dificil', D, NL, 2001, ('Países Bajos', 28), ['Jurrien Timber', 'Timber'],
     'Tiene un hermano gemelo, Quinten, con el que ha jugado en la selección.',
     [c('ajax', 2020, 2023), c('arsenal', 2023, 2026)]),
    ('Jeremie Frimpong', 'dificil', D, NL, 2000, ('Países Bajos', 15), ['Frimpong'],
     'Entró en la cantera del Manchester City con nueve años, pero debutó como profesional en el Celtic.',
     [c('celtic', 2019, 2021), c('bayer-04-leverkusen', 2021, 2025), c('liverpool', 2025, 2026)]),
    ('Eberechi Eze', 'dificil', M, EN, 1998, ('Inglaterra', 25), ['Eze'],
     'Es el primero que marca un triplete en un Arsenal-Tottenham de la Premier League.',
     [c('qpr', 2016, 2020), cedido('wycombe-wanderers', 2017, 2018), c('crystal-palace', 2020, 2025), c('arsenal', 2025, 2026)]),
    ('Sandro Tonali', 'dificil', M, IT, 2000, ('Italia', 38), ['Tonali'],
     'Ganó la Serie A de 2022 con el Milan y con el Brescia debutó en Segunda con 17 años.',
     [c('brescia', 2017, 2021), cedido('milan', 2020, 2021), c('milan', 2021, 2023), c('newcastle-united', 2023, 2026),
      c('tottenham-hotspur', 2026, 2026)]),
    ('Weston McKennie', 'dificil', M, US, 1998, ('Estados Unidos', 73), ['McKennie'],
     'Es fan de Harry Potter: celebra los goles como si lanzara un hechizo con la varita.',
     [c('schalke-04', 2017, 2021), cedido('juventus', 2020, 2021), c('juventus', 2021, 2026), cedido('leeds-united-f-c', 2023, 2023)]),
    ('Kingsley Coman', 'dificil', F, FR, 1996, ('Francia', 61), ['Coman'],
     'Marcó el gol de la final de la Champions de 2020 contra el PSG, el club en el que se formó.',
     [c('psg', 2013, 2014), c('juventus', 2014, 2017), cedido('fc-bayern-munich', 2015, 2017), c('fc-bayern-munich', 2017, 2025),
      c('al-nassr', 2025, 2026)]),
    ('Raheem Sterling', 'dificil', F, EN, 1994, ('Inglaterra', 82), ['Sterling'],
     'Debutó con el Liverpool con 17 años y 107 días.',
     [c('liverpool', 2012, 2015), c('manchester-city', 2015, 2022), c('chelsea', 2022, 2026), cedido('arsenal', 2024, 2025),
      c('feyenoord-rotterdam', 2026, 2026)]),
    ('Omar Marmoush', 'dificil', F, EG, 1999, ('Egipto', 59), ['Marmoush'],
     'Su primer triplete como profesional fue con el Manchester City, en un 4-0 al Newcastle.',
     [c('wadi-degla', 2016, 2017), c('vfl-wolfsburg', 2020, 2023), cedido('st-pauli', 2020, 2021), cedido('vfb-stuttgart', 2021, 2022),
      c('eintracht-frankfurt', 2023, 2025), c('manchester-city', 2025, 2026), cedido('tottenham-hotspur', 2026, 2026)]),
    ('Hugo Ekitike', 'dificil', F, FR, 2002, ('Francia', 8), ['Hugo Ekitiké', 'Ekitike', 'Ekitiké'],
     'Nació en Reims y empezó en el equipo de su ciudad.',
     [c('stade-de-reims', 2020, 2023), cedido('vejle', 2021, 2021), cedido('psg', 2022, 2023), c('psg', 2023, 2024),
      cedido('eintracht-frankfurt', 2024, 2024), c('eintracht-frankfurt', 2024, 2025), c('liverpool', 2025, 2026)]),
    ('Serhou Guirassy', 'dificil', F, GN, 1996, ('Guinea', 30), ['Guirassy'],
     'Fue el máximo goleador de la Champions 2024-25, empatado con Raphinha, con 13 goles.',
     [c('laval', 2013, 2015), c('lille-osc', 2015, 2016), cedido('aj-auxerre', 2016, 2016), c('1-fc-koln', 2016, 2019), cedido('amiens', 2019, 2019),
      c('amiens', 2019, 2020), c('stade-rennais', 2020, 2023), cedido('vfb-stuttgart', 2022, 2023), c('vfb-stuttgart', 2023, 2024),
      c('borussia-dortmund', 2024, 2026)]),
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
    'joan-garcia': 85, 'eric-garcia': 81, 'cuti-romero': 86, 'denzel-dumfries': 84, 'ibrahima-konate': 85, 'marc-casado': 78,
    'pablo-barrios': 82, 'nico-paz': 85, 'mario-gotze': 86, 'endrick': 80, 'franco-mastantuono': 79, 'giuliano-simeone': 81,
    'cole-palmer': 87, 'michael-olise': 91, 'rafael-leao': 86, 'christian-pulisic': 85, 'marco-reus': 88, 'diogo-costa': 86,
    'lucas-chevalier': 81, 'guglielmo-vicario': 82, 'nuno-mendes': 88, 'josko-gvardiol': 86, 'federico-dimarco': 86, 'lisandro-martinez': 84,
    'reece-james': 85, 'jonathan-tah': 85, 'dominik-szoboszlai': 88, 'moises-caicedo': 88, 'joao-neves': 88, 'ryan-gravenberch': 86,
    'rayan-cherki': 85, 'desire-doue': 88, 'viktor-gyokeres': 87, 'marcus-thuram': 85, 'dean-henderson': 80, 'anatoliy-trubin': 82,
    'senne-lammens': 81, 'micky-van-de-ven': 84, 'diogo-dalot': 80, 'nico-schlotterbeck': 84, 'jurrien-timber': 84, 'jeremie-frimpong': 83,
    'eberechi-eze': 85, 'sandro-tonali': 85, 'weston-mckennie': 80, 'kingsley-coman': 85, 'raheem-sterling': 87, 'omar-marmoush': 83,
    'hugo-ekitike': 84, 'serhou-guirassy': 85,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 15 (23 dic 2026): 50 futbolistas (7 porteros, 15 defensas, 12 centrocampistas, 16 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_15.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_15.md).')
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
