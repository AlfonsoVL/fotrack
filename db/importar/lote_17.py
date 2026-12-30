"""Lote 17 (30 dic 2026): 50 futbolistas (9 POR, 18 DEF, 11 MC, 12 DEL), 1 español, sin nivel Leyenda.

A petición del usuario: «haz otra tanda de jugadores» (como la 15 y la 16: reconocidos hoy por chavales de 12-15 años).
A mano, como los lotes 2-16: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 30 dic 2026 (fuentes y decisiones en verificacion_lote_17.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur, cesiones marcadas
(detrás del club dueño; si el dueño no le hizo jugar ningún partido, solo la cesión), en activo = hasta 2026.

Uso: python3 db/importar/lote_17.py > db/migraciones/137_lote_17.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'greuther-furth': ('Greuther Fürth', 'SGF', 'Germany', 'Greuther Furth'),
    'accrington-stanley': ('Accrington Stanley', 'ACC', 'England', 'Accrington Stanley'),
    'lincoln-city': ('Lincoln City', 'LIN', 'England', 'Lincoln City'),
    'exeter-city': ('Exeter City', 'EXE', 'England', 'Exeter City'),
    'fc-wil': ('FC Wil', 'WIL', 'Switzerland', 'Wil'),
    'podbrezova': ('Podbrezová', 'POD', 'Slovakia', 'Podbrezova'),
    'ca-fenix': ('Fénix', 'FEN', 'Uruguay', 'Fenix'),
    'fus-rabat': ('FUS Rabat', 'FUS', 'Morocco', 'FUS Rabat'),
    'nordsjaelland': ('Nordsjælland', 'FCN', 'Denmark', 'Nordsjaelland'),
    'sturm-graz': ('Sturm Graz', 'STU', 'Austria', 'Sturm Graz'),
    'kawasaki-frontale': ('Kawasaki Frontale', 'KAW', 'Japan', 'Kawasaki Frontale'),
    'union-saint-gilloise': ('Union Saint-Gilloise', 'USG', 'Belgium', 'Union Saint-Gilloise'),
    'bohemians-1905': ('Bohemians 1905', 'BOH', 'Czechia', 'Bohemians 1905'),
    'casa-sports': ('Casa Sports', 'CAS', 'Senegal', 'Casa Sports'),
    'atlanta-united': ('Atlanta United', 'ATL', 'United States', 'Atlanta United'),
    'al-diriyah': ('Al-Diriyah', 'DIR', 'Saudi Arabia', 'Al Diriyah'),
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
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil ──
    ('Juan Musso', 'facil', P, AR, 1994, ('Argentina', 4), ['Musso', 'Juan Agustín Musso'],
     'Ganó la Europa League de 2024 con la Atalanta antes de llegar al Atlético.',
     [c('racing-club', 2017, 2018), c('udinese', 2018, 2021), c('atalanta-bc', 2021, 2025), c('atletico', 2024, 2026)]),
    ('Bernd Leno', 'facil', P, DE, 1992, ('Alemania', 9), ['Leno'],
     'Con 19 años se convirtió en el portero alemán más joven en jugar la Champions.',
     [c('bayer-04-leverkusen', 2011, 2018), c('arsenal', 2018, 2022), c('fulham', 2022, 2026)]),
    ('Nayef Aguerd', 'facil', D, MA, 1996, ('Marruecos', 68), ['Aguerd'],
     'En su debut en la Ligue 1 con el Rennes marcó en el descuento.',
     [c('fus-rabat', 2014, 2018), c('dijon', 2018, 2020), c('stade-rennais', 2020, 2022), c('west-ham-united', 2022, 2025),
      cedido('real-sociedad', 2024, 2025), c('olympique-de-marsella', 2025, 2026)]),
    ('Noussair Mazraoui', 'facil', D, MA, 1997, ('Marruecos', 55), ['Mazraoui'],
     'Nació en Países Bajos y fue semifinalista del Mundial de 2022 con Marruecos.',
     [c('ajax', 2017, 2022), c('fc-bayern-munich', 2022, 2024), c('man-utd', 2024, 2026)]),
    ('Fabian Schär', 'facil', D, CH, 1991, ('Suiza', 86), ['Schär', 'Fabian Schar'],
     'Un zurriagazo suyo desde unos 27 metros contra el Burnley fue el gol del mes en la Premier.',
     [c('fc-wil', 2009, 2012), c('fc-basel', 2012, 2015), c('tsg-hoffenheim', 2015, 2017), c('deportivo-de-a-coruna', 2017, 2018),
      c('newcastle-united', 2018, 2026)]),
    ('Wesley Fofana', 'facil', D, FR, 2000, ('Francia', 1), ['Wesley Tidjan Fofana'],
     'Nació en Marsella, de padre marfileño y madre francesa.',
     [c('as-saint-etienne', 2019, 2020), c('leicester-city', 2020, 2022), c('chelsea', 2022, 2026)]),
    ('Emre Can', 'facil', M, DE, 1994, ('Alemania', 48), ['Emre Djan'],
     'Jugó la final de la Champions de 2024 como capitán del Dortmund.',
     [c('fc-bayern-munich', 2012, 2013), c('bayer-04-leverkusen', 2013, 2014), c('liverpool', 2014, 2018), c('juventus', 2018, 2020),
      c('borussia-dortmund', 2020, 2026)]),
    ('Youri Tielemans', 'facil', M, BE, 1997, ('Bélgica', 95), ['Tielemans'],
     'Con 16 años y 148 días fue el belga más joven en jugar la Champions.',
     [c('r-s-c-anderlecht', 2013, 2017), c('monaco', 2017, 2019), c('leicester-city', 2019, 2023), c('aston-villa', 2023, 2026),
      c('man-utd', 2026, 2026)]),
    ('Teun Koopmeiners', 'facil', M, NL, 1998, ('Países Bajos', 35), ['Koopmeiners'],
     'En los cuartos del Mundial de 2022 sorprendió a Argentina con una falta ensayada que acabó en gol.',
     [c('az-alkmaar', 2017, 2021), c('atalanta-bc', 2021, 2024), c('juventus', 2024, 2026)]),
    ('Darwin Núñez', 'facil', F, UY, 1999, ('Uruguay', 46), ['Darwin', 'Darwin Gabriel Núñez Ribeiro'],
     'Su madre recogía botellas de leche para venderlas y su padre era albañil.',
     [c('penarol', 2017, 2019), c('union-deportiva-almeria', 2019, 2020), c('s-l-benfica', 2020, 2022), c('liverpool', 2022, 2025),
      c('al-hilal', 2025, 2026), cedido('al-diriyah', 2026, 2026)]),
    ('Thiago Almada', 'facil', M, AR, 2001, ('Argentina', 23), ['Almada', 'Thiago Ezequiel Almada'],
     'Su vuelta a Argentina en 2026 fue el fichaje más caro de la historia del fútbol de su país.',
     [c('atletico-velez-sarsfield', 2018, 2022), c('atlanta-united', 2022, 2024), c('botafogo', 2024, 2025), cedido('olympique-de-lyon', 2025, 2025),
      c('atletico', 2025, 2026), c('atletico-river-plate', 2026, 2026)]),
    ('Samu Aghehowa', 'facil', F, ES, 2004, ('España', 4), ['Samu Omorodion', 'Samuel Omorodion', 'Omorodion', 'Aghehowa'],
     'Nació en Melilla y desde 2026 usa el apellido de su madre para honrarla.',
     [c('granada', 2022, 2023), cedido('deportivo-alaves', 2023, 2024), c('porto', 2024, 2026)]),
    ('Nicolas Jackson', 'facil', F, SN, 2001, ('Senegal', 42), ['Nico Jackson'],
     'Marcó un triplete al Tottenham con dos goles en el descuento.',
     [c('casa-sports', 2018, 2019), cedido('cd-mirandes', 2020, 2021), c('villarreal', 2021, 2023), c('chelsea', 2023, 2026),
      cedido('fc-bayern-munich', 2025, 2026), c('aston-villa', 2026, 2026)]),
    ('Dušan Vlahović', 'facil', F, RS, 2000, ('Serbia', 41), ['Vlahović', 'Dusan Vlahovic'],
     'En su debut en la Champions con la Juventus marcó a los 33 segundos.',
     [c('fk-partizan', 2016, 2018), c('fiorentina', 2018, 2022), c('juventus', 2022, 2026), c('besiktas-j-k', 2026, 2026)]),
    ('Rasmus Højlund', 'facil', F, DK, 2003, ('Dinamarca', 41), ['Højlund', 'Hojlund', 'Rasmus Hojlund'],
     'Sus hermanos pequeños, Emil y Oscar, son gemelos y también futbolistas profesionales.',
     [c('fc-copenhague', 2020, 2022), c('sturm-graz', 2022, 2022), c('atalanta-bc', 2022, 2023), c('man-utd', 2023, 2026),
      cedido('ssc-napoli', 2025, 2026), c('ssc-napoli', 2026, 2026)]),
    ('Moise Kean', 'facil', F, IT, 2000, ('Italia', 28), ['Kean', 'Bioty Moise Kean'],
     'Fue el primer futbolista nacido en los 2000 que jugó un partido de Champions.',
     [c('juventus', 2016, 2019), cedido('hellas-verona', 2017, 2018), c('everton-f-c', 2019, 2023), cedido('psg', 2020, 2021),
      cedido('juventus', 2021, 2023), c('juventus', 2023, 2024), c('fiorentina', 2024, 2026), cedido('como-1907', 2026, 2026)]),
    # ── Normal ──
    ('Alexander Nübel', 'normal', P, DE, 1996, ('Alemania', 4), ['Nübel', 'Alexander Nubel'],
     'Debutó en la Champions con el Bayern en el campo del Atlético de Madrid.',
     [c('schalke-04', 2016, 2020), c('fc-bayern-munich', 2020, 2026), cedido('monaco', 2021, 2023), cedido('vfb-stuttgart', 2023, 2026),
      c('besiktas-j-k', 2026, 2026)]),
    ('Caoimhín Kelleher', 'normal', P, IE, 1998, ('Irlanda', 38), ['Kelleher', 'Caoimhin Kelleher'],
     'Es el portero que más penaltis ha parado en tandas en la historia del Liverpool: seis.',
     [c('liverpool', 2019, 2025), c('brentford', 2025, 2026)]),
    ('Mile Svilar', 'normal', P, RS, 1999, ('Serbia', 1), ['Svilar'],
     'Con 18 años le quitó a Casillas el récord de portero más joven en jugar la Champions.',
     [c('s-l-benfica', 2017, 2022), c('as-roma', 2022, 2026)]),
    ('Alessandro Buongiorno', 'normal', D, IT, 1999, ('Italia', 12), ['Buongiorno'],
     'Se formó en el Torino, donde llegó a llevar el brazalete de capitán.',
     [c('torino', 2018, 2024), cedido('carpi', 2018, 2019), cedido('trapani', 2020, 2020), c('ssc-napoli', 2024, 2026)]),
    ('Illia Zabarnyi', 'normal', D, UA, 2002, ('Ucrania', 63), ['Zabarnyi', 'Ilia Zabarni', 'Zabarni'],
     'En su primer año en el PSG ganó cuatro títulos, entre ellos la Champions.',
     [c('fc-dynamo-kyiv', 2019, 2023), c('afc-bournemouth', 2023, 2025), c('psg', 2025, 2026)]),
    ('Rayan Aït-Nouri', 'normal', D, DZ, 2001, ('Argelia', 34), ['Aït-Nouri', 'Ait-Nouri', 'Rayan Ait Nouri'],
     'Nació en Montreuil, a las afueras de París, y juega con Argelia.',
     [c('angers', 2018, 2021), cedido('wolverhampton-wanderers-f-c', 2020, 2021), c('wolverhampton-wanderers-f-c', 2021, 2025),
      c('manchester-city', 2025, 2026)]),
    ('David Raum', 'normal', D, DE, 1998, ('Alemania', 40), ['Raum'],
     'En la Eurocopa de 2024 fue el tercer jugador más rápido, con 35,40 km/h.',
     [c('greuther-furth', 2016, 2021), c('tsg-hoffenheim', 2021, 2022), c('rb-leipzig', 2022, 2026)]),
    ('Leny Yoro', 'normal', D, FR, 2005, ('Francia', 1), ['Yoro'],
     'Debutó con el Lille con 16 años y medio, más joven que Hazard.',
     [c('lille-osc', 2022, 2024), c('man-utd', 2024, 2026)]),
    ('Jorrel Hato', 'normal', D, NL, 2006, ('Países Bajos', 10), ['Hato'],
     'Con 17 años fue el capitán más joven del Ajax en un partido europeo.',
     [c('ajax', 2023, 2025), c('chelsea', 2025, 2026)]),
    ('Ezri Konsa', 'normal', D, EN, 1997, ('Inglaterra', 31), ['Konsa', 'Ezri Konsa Ngoyo'],
     'Nació en Londres, de padre congoleño y madre angoleña.',
     [c('charlton-athletic', 2016, 2018), c('brentford', 2018, 2019), c('aston-villa', 2019, 2026), c('arsenal', 2026, 2026)]),
    ('Edson Álvarez', 'normal', M, MX, 1997, ('México', 102), ['Edson Omar Álvarez'],
     'Con 19 años fue el mexicano más joven en marcar en una Copa Oro.',
     [c('america', 2016, 2019), c('ajax', 2019, 2023), c('west-ham-united', 2023, 2026), cedido('fenerbahce-istanbul', 2025, 2026)]),
    ('Manuel Ugarte', 'normal', M, UY, 2001, ('Uruguay', 39), ['Ugarte', 'Manu Ugarte', 'Manuel Ugarte Ribeiro'],
     'Debutó como profesional en Uruguay con solo 15 años.',
     [c('ca-fenix', 2016, 2020), c('famalicao', 2021, 2021), c('sporting-cp', 2021, 2023), c('psg', 2023, 2024), c('man-utd', 2024, 2026)]),
    ('Orkun Kökçü', 'normal', M, TR, 2000, ('Turquía', 56), ['Kökçü', 'Orkun Kokcu', 'Kokcu'],
     'Fue el capitán del Feyenoord campeón de liga en 2023.',
     [c('feyenoord-rotterdam', 2018, 2023), c('s-l-benfica', 2023, 2026), cedido('besiktas-j-k', 2025, 2026), c('besiktas-j-k', 2026, 2026)]),
    ('Morgan Rogers', 'normal', M, EN, 2002, ('Inglaterra', 28), ['Morgan Elliot Rogers'],
     'En 2026 se convirtió en el futbolista inglés más caro de la historia.',
     [cedido('lincoln-city', 2021, 2021), cedido('afc-bournemouth', 2021, 2022), cedido('blackpool', 2023, 2023), c('middlesbrough', 2023, 2024),
      c('aston-villa', 2024, 2026), c('chelsea', 2026, 2026)]),
    ('Mohammed Kudus', 'normal', F, GH, 2000, ('Ghana', 46), ['Kudus'],
     'En 2024 se convirtió en el máximo goleador ghanés de la historia del West Ham.',
     [c('nordsjaelland', 2018, 2020), c('ajax', 2020, 2023), c('west-ham-united', 2023, 2025), c('tottenham-hotspur', 2025, 2026)]),
    ('Kaoru Mitoma', 'normal', F, JP, 1997, ('Japón', 31), ['Mitoma'],
     'En la universidad hizo su trabajo de fin de carrera sobre el regate.',
     [c('kawasaki-frontale', 2018, 2021), c('brighton-hove-albion', 2021, 2026), cedido('union-saint-gilloise', 2021, 2022)]),
    ('Ollie Watkins', 'normal', F, EN, 1995, ('Inglaterra', 24), ['Watkins', 'Oliver Watkins'],
     'Es el máximo goleador del Aston Villa en la Premier League.',
     [c('exeter-city', 2014, 2017), c('brentford', 2017, 2020), c('aston-villa', 2020, 2026), c('al-hilal', 2026, 2026)]),
    # ── Difícil ──
    ('Brice Samba', 'dificil', P, FR, 1994, ('Francia', 4), ['Brice Lauriche Samba'],
     'Paró tres penaltis en la tanda que llevó al Nottingham Forest a la final por el ascenso.',
     [c('olympique-de-marsella', 2013, 2017), cedido('a-s-nancy-lorraine', 2015, 2016), c('stade-malherbe-caen', 2017, 2019),
      c('nottingham-forest', 2019, 2022), c('r-c-lens', 2022, 2025), c('stade-rennais', 2025, 2026)]),
    ('Matz Sels', 'dificil', P, BE, 1992, ('Bélgica', 13), ['Sels'],
     'Fue el primer portero del Nottingham Forest en ganar el Guante de Oro de la Premier.',
     [c('lierse', 2010, 2014), c('kaa-gent', 2014, 2016), c('newcastle-united', 2016, 2018), cedido('r-s-c-anderlecht', 2017, 2018),
      c('rc-estrasburgo', 2018, 2024), c('nottingham-forest', 2024, 2026)]),
    ('Oliver Baumann', 'dificil', P, DE, 1990, ('Alemania', 13), ['Baumann'],
     'Debutó con la selección alemana a los 34 años y no encajó ningún gol.',
     [c('sc-freiburg', 2010, 2014), c('tsg-hoffenheim', 2014, 2026)]),
    ('James Trafford', 'dificil', P, EN, 2002, ('Inglaterra', 5), ['Trafford'],
     'Encadenó 12 partidos seguidos sin encajar con el Burnley, récord de la segunda inglesa.',
     [cedido('accrington-stanley', 2021, 2022), cedido('bolton', 2022, 2023), c('burnley', 2023, 2025), c('manchester-city', 2025, 2026),
      c('leeds-united-f-c', 2026, 2026)]),
    ('Destiny Udogie', 'dificil', D, IT, 2002, ('Italia', 12), ['Udogie', 'Iyenoma Destiny Udogie'],
     'Nació en Verona y debutó en la Serie A con el equipo de su ciudad.',
     [c('hellas-verona', 2020, 2022), cedido('udinese', 2021, 2022), c('tottenham-hotspur', 2022, 2026), cedido('udinese', 2022, 2023)]),
    ('Ferdi Kadıoğlu', 'dificil', D, TR, 1999, ('Turquía', 37), ['Kadıoğlu', 'Ferdi Kadioglu', 'Kadioglu'],
     'Nació en Países Bajos, de padre turco y madre canadiense de origen neerlandés.',
     [c('nec-nijmegen', 2016, 2018), c('fenerbahce-istanbul', 2018, 2024), c('brighton-hove-albion', 2024, 2026)]),
    ('Jakub Kiwior', 'dificil', D, PL, 2000, ('Polonia', 50), ['Kiwior', 'Jakub Piotr Kiwior'],
     'Ganó la liga con un Porto que solo encajó 18 goles en 34 partidos.',
     [c('podbrezova', 2018, 2019), c('msk-zilina', 2019, 2021), c('spezia', 2021, 2023), c('arsenal', 2023, 2026), cedido('porto', 2025, 2026),
      c('porto', 2026, 2026)]),
    ('Maximilian Mittelstädt', 'dificil', D, DE, 1997, ('Alemania', 18), ['Mittelstädt', 'Maximilian Mittelstadt'],
     'Marcó su primer gol con Alemania en una victoria por 2-1 contra Países Bajos.',
     [c('hertha-bsc', 2015, 2023), c('vfb-stuttgart', 2023, 2026)]),
    ('Tino Livramento', 'dificil', D, EN, 2002, ('Inglaterra', 6), ['Livramento', 'Valentino Livramento'],
     'Pudo elegir entre tres selecciones: su madre es escocesa y su familia paterna, portuguesa.',
     [c('southampton', 2021, 2023), c('newcastle-united', 2023, 2026)]),
    ('Murillo', 'dificil', D, BR, 2002, ('Brasil', 1), ['Murillo Santiago Costa dos Santos'],
     'En la 2024-25 fue el jugador con más despejes de la Premier: 242.',
     [c('s-c-corinthians-paulista', 2022, 2023), c('nottingham-forest', 2023, 2026)]),
    ('Patrick Dorgu', 'dificil', D, DK, 2004, ('Dinamarca', 16), ['Dorgu', 'Patrick Chinazaekpere Dorgu'],
     'Le marcó al Arsenal un golazo de media volea desde lejos con el Manchester United.',
     [c('us-lecce', 2023, 2025), c('man-utd', 2025, 2026)]),
    ('Adam Wharton', 'dificil', M, EN, 2004, ('Inglaterra', 4), ['Wharton'],
     'Con cuatro años fue la mascota del Blackburn en un partido contra el Chelsea.',
     [c('blackburn-rovers', 2022, 2024), c('crystal-palace', 2024, 2026)]),
    ('Wataru Endo', 'dificil', M, JP, 1993, ('Japón', 73), ['Endo', 'Wataru Endō'],
     'Marcó el penalti que le dio al Urawa la Copa de la Liga japonesa de 2016.',
     [c('bellmare-hiratsuka', 2010, 2015), c('urawa-red-diamonds', 2016, 2018), c('sint-truiden', 2018, 2020), cedido('vfb-stuttgart', 2019, 2020),
      c('vfb-stuttgart', 2020, 2023), c('liverpool', 2023, 2026)]),
    ('Curtis Jones', 'dificil', M, EN, 2001, ('Inglaterra', 6), ['Curtis Julian Jones'],
     'Con 19 años y 5 días fue el capitán más joven de la historia del Liverpool.',
     [c('liverpool', 2018, 2026), c('inter', 2026, 2026)]),
    ('Noni Madueke', 'dificil', F, EN, 2002, ('Inglaterra', 16), ['Madueke', 'Chukwunonso Madueke'],
     'Marcó su primer gol en la Premier con el Arsenal en un 4-0 al Leeds.',
     [c('psv-eindhoven', 2019, 2023), c('chelsea', 2023, 2025), c('arsenal', 2025, 2026)]),
    ('Santiago Giménez', 'dificil', F, MX, 2001, ('México', 55), ['Santi Giménez', 'Santiago Tomás Giménez'],
     'Es el máximo goleador mexicano de la historia de la liga neerlandesa.',
     [c('cruz-azul', 2017, 2022), c('feyenoord-rotterdam', 2022, 2025), c('milan', 2025, 2026), cedido('porto', 2026, 2026)]),
    ('Patrik Schick', 'dificil', F, CZ, 1996, ('República Checa', 56), ['Schick'],
     'Marcó desde 45 metros el gol más lejano que se ha medido en una Eurocopa.',
     [c('sparta-praga', 2014, 2016), cedido('bohemians-1905', 2015, 2016), c('sampdoria', 2016, 2017), c('as-roma', 2017, 2020),
      cedido('rb-leipzig', 2019, 2020), c('bayer-04-leverkusen', 2020, 2026)]),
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
    'juan-musso': 81, 'bernd-leno': 84, 'nayef-aguerd': 82, 'noussair-mazraoui': 84, 'fabian-schar': 83, 'wesley-fofana': 83,
    'emre-can': 83, 'youri-tielemans': 84, 'teun-koopmeiners': 84, 'darwin-nunez': 84, 'thiago-almada': 83, 'samu-aghehowa': 83,
    'nicolas-jackson': 83, 'dusan-vlahovic': 85, 'rasmus-hojlund': 84, 'moise-kean': 84, 'alexander-nubel': 80, 'caoimhin-kelleher': 82,
    'mile-svilar': 84, 'alessandro-buongiorno': 84, 'illia-zabarnyi': 83, 'rayan-ait-nouri': 83, 'david-raum': 82, 'leny-yoro': 81,
    'jorrel-hato': 81, 'ezri-konsa': 83, 'edson-alvarez': 82, 'manuel-ugarte': 82, 'orkun-kokcu': 83, 'morgan-rogers': 86,
    'mohammed-kudus': 85, 'kaoru-mitoma': 84, 'ollie-watkins': 85, 'brice-samba': 82, 'matz-sels': 82, 'oliver-baumann': 81,
    'james-trafford': 81, 'destiny-udogie': 82, 'ferdi-kadioglu': 83, 'jakub-kiwior': 82, 'maximilian-mittelstadt': 81, 'tino-livramento': 82,
    'murillo': 82, 'patrick-dorgu': 80, 'adam-wharton': 83, 'wataru-endo': 82, 'curtis-jones': 82, 'noni-madueke': 83,
    'santiago-gimenez': 83, 'patrik-schick': 85,
}

if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 17 (30 dic 2026): 50 futbolistas (9 porteros, 18 defensas, 11 centrocampistas, 12 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_17.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_17.md).')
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
