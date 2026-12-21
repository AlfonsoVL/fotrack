"""Lote 4 (21 dic 2026): 50 futbolistas con mayoría de porteros y defensas (12 POR, 18 DEF, 10 MC, 10 DEL).

A petición del usuario: «trae más futbolistas y sus escudos para que haya más jugadores y no se repitan tanto».
A mano, como los lotes 2 y 3: trayectorias, nacimiento y partidos con la selección comprobados en el infobox de
Wikipedia en inglés el 21 dic 2026 (fuentes y decisiones en verificacion_lote_4.md); datos curiosos comprobados en el
texto de esos mismos artículos. Criterios de siempre: sin filiales ni cantera, sin clubes amateur tras la retirada,
cesiones marcadas (detrás del club dueño), clubes sin ningún partido fuera, en activo = hasta 2026.

Uso: python3 db/importar/lote_4.py > db/migraciones/068_lote_4.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'brentford': ('Brentford', 'BRE', 'England', 'Brentford'),
    'southport': ('Southport', 'SOU', 'England', 'Southport'),
    'figueirense': ('Figueirense', 'FIG', 'Brazil', 'Figueirense'),
    'zenit': ('Zenit San Petersburgo', 'ZEN', 'Russia', 'Zenit St Petersburg'),
    'domzale': ('Domžale', 'DOM', 'Slovenia', 'Domzale'),
    'zagorje': ('Zagorje', 'ZAG', 'Slovenia', None),
    'treviso': ('Treviso', 'TRE', 'Italy', 'Treviso'),
    'rimini': ('Rimini', 'RIM', 'Italy', 'Rimini'),
    'amiens': ('Amiens', 'AMI', 'France', 'Amiens'),
    'sepahan': ('Sepahan', 'SEP', 'Iran', 'Sepahan'),
    'dunkerque': ('Dunkerque', 'DUN', 'France', 'Dunkerque'),
    'uja-alfortville': ('UJA Alfortville', 'UJA', 'France', None),
    'sakaryaspor': ('Sakaryaspor', 'SAK', 'Turkey', 'Sakaryaspor'),
    'paris-13-atletico': ('Paris 13 Atletico', 'P13', 'France', None),
    'spartak-subotica': ('Spartak Subotica', 'SPS', 'Serbia', 'Spartak Subotica'),
    'spartak-moscu': ('Spartak de Moscú', 'SPM', 'Russia', 'Spartak Moscow'),
    'north-jersey-imperials': ('North Jersey Imperials', 'NJI', 'United States', None),
    'memphis-901': ('Memphis 901', 'MEM', 'United States', 'Memphis 901'),
    'brasiliense': ('Brasiliense', 'BRA', 'Brazil', 'Brasiliense'),
    'bari': ('Bari', 'BAR', 'Italy', 'Bari'),
    'chiasso': ('Chiasso', 'CHI', 'Switzerland', 'Chiasso'),
    'notts-county': ('Notts County', 'NOT', 'England', 'Notts County'),
    'slovan-bratislava': ('Slovan Bratislava', 'SLO', 'Slovakia', 'Slovan Bratislava'),
    'ifk-goteborg': ('IFK Göteborg', 'IFK', 'Sweden', 'IFK Goteborg'),
    'cska-moscu': ('CSKA Moscú', 'CSK', 'Russia', 'CSKA Moscow'),
    'empoli': ('Empoli', 'EMP', 'Italy', 'Empoli'),
    'iperzola': ('Iperzola', 'IPE', 'Italy', None),
    'varese': ('Varese', 'VAR', 'Italy', 'Varese'),
    'viareggio': ('Viareggio', 'VIA', 'Italy', None),
    'modena': ('Modena', 'MOD', 'Italy', 'Modena'),
    'fiorenzuola': ('Fiorenzuola', 'FIO', 'Italy', None),
    'lodigiani': ('Lodigiani', 'LOD', 'Italy', None),
    'al-nasr-dubai': ('Al-Nasr', 'NSR', 'United Arab Emirates', 'Al Nasr'),
    'dinamo-moscu': ('Dinamo de Moscú', 'DIN', 'Russia', 'Dynamo Moscow'),
    'chesterfield': ('Chesterfield', 'CHE', 'England', 'Chesterfield'),
    'plymouth-argyle': ('Plymouth Argyle', 'PLY', 'England', 'Plymouth'),
    'san-antonio-thunder': ('San Antonio Thunder', 'SAT', 'United States', None),
    'seattle-sounders-nasl': ('Seattle Sounders', 'SEA', 'United States', None),
    'herning-fremad': ('Herning Fremad', 'HER', 'Denmark', None),
    'waterford': ('Waterford', 'WAT', 'Ireland', 'Waterford'),
    'rch': ('RCH', 'RCH', 'Netherlands', None),
    'eintracht-braunschweig': ('Eintracht Braunschweig', 'EBS', 'Germany', 'Braunschweig'),
    'olaria': ('Olaria', 'OLA', 'Brazil', None),
    'angers': ('Angers', 'ANG', 'France', 'Angers'),
}

ES, BR, FR, DE, IT = ('España', '🇪🇸'), ('Brasil', '🇧🇷'), ('Francia', '🇫🇷'), ('Alemania', '🇩🇪'), ('Italia', '🇮🇹')
EN = ('Inglaterra', '🏴\U000e0067\U000e0062\U000e0065\U000e006e\U000e0067\U000e007f')
NL, PT, UY, AR = ('Países Bajos', '🇳🇱'), ('Portugal', '🇵🇹'), ('Uruguay', '🇺🇾'), ('Argentina', '🇦🇷')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil (13) ──
    ('Yassine Bounou', 'facil', P, ('Marruecos', '🇲🇦'), 1991, ('Marruecos', 101), ['Bono', 'Bounou'],
     'En el Mundial 2022 paró dos penaltis a España en la tanda de octavos y Marruecos pasó a cuartos por primera vez en su historia.',
     [c('wydad-casablanca', 2010, 2012), c('zaragoza', 2014, 2016), c('girona', 2016, 2020), c('sevilla', 2019, 2023), c('al-hilal', 2023, 2026)]),
    ('David Raya', 'facil', P, ES, 1995, ('España', 14), ['Raya', 'David Raya Martín'],
     'Ha ganado con el Arsenal tres Guantes de Oro de la Premier League seguidos.',
     [c('blackburn-rovers', 2014, 2019), cedido('southport', 2014, 2015), c('brentford', 2019, 2024), c('arsenal', 2023, 2026)]),
    ('Juanfran', 'facil', D, ES, 1985, ('España', 22), ['Juanfran Torres', 'Juan Francisco Torres Belén'],
     'Empezó su carrera como extremo y acabó siendo uno de los mejores laterales derechos de Europa con el Atlético de Simeone.',
     [c('real-madrid', 2004, 2006), cedido('rcd-espanyol-de-barcelona', 2005, 2006), c('atletico-osasuna', 2006, 2011), c('atletico', 2011, 2019),
      c('sao-paulo-fc', 2019, 2021)]),
    ('Nacho Monreal', 'facil', D, ES, 1986, ('España', 22), ['Monreal', 'Ignacio Monreal Eraso'],
     'Ganó tres FA Cup con el Arsenal y acabó su carrera en la Real Sociedad ganando la Copa del Rey de 2020.',
     [c('atletico-osasuna', 2006, 2011), c('malaga', 2011, 2013), c('arsenal', 2013, 2019), c('real-sociedad', 2019, 2022)]),
    ('Iñigo Martínez', 'facil', D, ES, 1991, ('España', 21), ['Iñigo Martínez Berridi', 'Íñigo Martínez'],
     'En 2018 el Athletic pagó su cláusula de 32 millones a la Real Sociedad: el fichaje más caro de la historia del club bilbaíno.',
     [c('real-sociedad', 2011, 2018), c('athletic-club', 2018, 2023), c('barcelona', 2023, 2025), c('al-nassr', 2025, 2026)]),
    ('Éder Militão', 'facil', D, BR, 1998, ('Brasil', 38), ['Militão', 'Militao', 'Éder Gabriel Militão'],
     'Llegó al Real Madrid en 2019 por 50 millones tras una sola temporada en el Oporto.',
     [c('sao-paulo-fc', 2017, 2018), c('porto', 2018, 2019), c('real-madrid', 2019, 2026)]),
    ('Jules Koundé', 'facil', D, FR, 1998, ('Francia', 58), ['Koundé', 'Kounde'],
     'En su primera temporada en el Sevilla ganó la Europa League de 2020, la sexta del club, y entró en el once ideal del torneo.',
     [c('fc-girondins-de-burdeos', 2017, 2019), c('sevilla', 2019, 2022), c('barcelona', 2022, 2026)]),
    ('Filipe Luís', 'facil', D, BR, 1985, ('Brasil', 44), ['Filipe Luis', 'Filipe Luís Kasmirski'],
     'Con el Flamengo ganó dos Copas Libertadores (2019 y 2022) y, tras retirarse, empezó a entrenar en las categorías inferiores del club.',
     [c('figueirense', 2003, 2004), c('deportivo-de-a-coruna', 2006, 2010), c('atletico', 2010, 2014), c('chelsea', 2014, 2015), c('atletico', 2015, 2019),
      c('flamengo', 2019, 2023)]),
    ('Federico Valverde', 'facil', M, UY, 1998, ('Uruguay', 78), ['Fede Valverde', 'Valverde', 'Pajarito'],
     'De joven le llamaban «Pajarito», pero ahora él mismo prefiere que le digan «Halcón».',
     [c('penarol', 2015, 2016), c('real-madrid', 2017, 2026), cedido('deportivo-de-a-coruna', 2017, 2018)]),
    ('Marcos Llorente', 'facil', M, ES, 1995, ('España', 27), ['Llorente', 'Marcos Llorente Moreno'],
     'Viene de familia de futbolistas: su padre Paco Llorente y su tío abuelo Paco Gento fueron extremos del Real Madrid.',
     [c('real-madrid', 2015, 2019), cedido('deportivo-alaves', 2016, 2017), c('atletico', 2019, 2026)]),
    ('Jude Bellingham', 'facil', M, EN, 2003, ('Inglaterra', 62), ['Bellingham'],
     'Cuando se fue del Birmingham City con 17 años, el club retiró su dorsal 22.',
     [c('birmingham-city-fc', 2019, 2020), c('borussia-dortmund', 2020, 2023), c('real-madrid', 2023, 2026)]),
    ('Gerard Moreno', 'facil', F, ES, 1992, ('España', 18), ['Gerard Moreno Balagueró'],
     'Superó a Giuseppe Rossi como segundo máximo goleador de la historia del Villarreal; solo le quedó por delante Adriano García.',
     [c('villarreal', 2012, 2015), cedido('rcd-mallorca', 2013, 2014), c('rcd-espanyol-de-barcelona', 2015, 2018), c('villarreal', 2018, 2026)]),
    ('Mikel Oyarzabal', 'facil', F, ES, 1997, ('España', 65), ['Oyarzabal', 'Mikel Oyarzabal Ugarte'],
     'Marcó en la final de la Liga de Naciones de 2021 ante Francia; España perdió 2-1.',
     [c('real-sociedad', 2015, 2026)]),
    # ── Normal (12) ──
    ('Sergio Rico', 'normal', P, ES, 1993, ('España', 1), ['Sergio Rico González', 'Rico'],
     'Ganó dos Europa League con el Sevilla, el club en el que se formó.',
     [c('sevilla', 2014, 2020), cedido('fulham', 2018, 2019), c('psg', 2019, 2024), cedido('rcd-mallorca', 2022, 2022)]),
    ('Samir Handanović', 'normal', P, ('Eslovenia', '🇸🇮'), 1984, ('Eslovenia', 81), ['Handanovic', 'Handanović'],
     'Especialista en penaltis: en la Serie A 2010-11 paró seis, igualando el récord de la liga que venía de 1948-49.',
     [c('domzale', 2003, 2004), cedido('zagorje', 2003, 2003), c('udinese', 2004, 2012), cedido('treviso', 2005, 2006), cedido('lazio', 2006, 2006),
      cedido('rimini', 2006, 2007), c('inter', 2012, 2023)]),
    ('Wojciech Szczęsny', 'normal', P, ('Polonia', '🇵🇱'), 1990, ('Polonia', 84), ['Szczesny', 'Szczęsny', 'Tek'],
     'Se retiró en 2024 y a los pocos meses volvió para fichar por el Barcelona, con el que ganó el triplete nacional en su primera temporada.',
     [c('arsenal', 2009, 2017), cedido('brentford', 2009, 2010), cedido('as-roma', 2015, 2017), c('juventus', 2017, 2024), c('barcelona', 2024, 2026)]),
    ('Ezequiel Garay', 'normal', D, AR, 1986, ('Argentina', 32), ['Garay'],
     'Fue subcampeón del mundo con Argentina en el Mundial de Brasil 2014.',
     [c('newell-s-old-boys', 2004, 2005), c('racing-de-santander', 2005, 2008), c('real-madrid', 2008, 2011), cedido('racing-de-santander', 2008, 2009),
      c('s-l-benfica', 2011, 2014), c('zenit', 2014, 2016), c('valencia', 2016, 2020)]),
    ('Juan Bernat', 'normal', D, ES, 1993, ('España', 11), ['Bernat', 'Juan Bernat Velasco'],
     'Ganó la Bundesliga en cada una de sus cuatro temporadas en el Bayern.',
     [c('valencia', 2011, 2014), c('fc-bayern-munich', 2014, 2018), c('psg', 2018, 2025), cedido('s-l-benfica', 2023, 2024), cedido('villarreal', 2024, 2025),
      c('getafe', 2025, 2025), c('sd-eibar', 2026, 2026)]),
    ('Shkodran Mustafi', 'normal', D, DE, 1992, ('Alemania', 20), ['Mustafi'],
     'Fue campeón del mundo con Alemania en 2014 y de la Copa Confederaciones en 2017.',
     [c('sampdoria', 2012, 2014), c('valencia', 2014, 2016), c('arsenal', 2016, 2021), c('schalke-04', 2021, 2021), c('levante-ud', 2021, 2023)]),
    ('Kalidou Koulibaly', 'normal', D, FR, 1991, ('Senegal', 108), ['Koulibaly'],
     'Nació en Francia y jugó con sus categorías inferiores, pero eligió Senegal, con la que ganó dos Copas de África (2021 y 2025).',
     [c('fc-metz', 2010, 2012), c('krc-genk', 2012, 2014), c('ssc-napoli', 2014, 2022), c('chelsea', 2022, 2023), c('al-hilal', 2023, 2026)]),
    ('Steven Nzonzi', 'normal', M, FR, 1988, ('Francia', 20), ['Nzonzi', "N'Zonzi"],
     'Fue campeón del mundo con Francia en 2018: en la final entró por Kanté en el minuto 55.',
     [c('amiens', 2007, 2009), c('blackburn-rovers', 2009, 2012), c('stoke-city', 2012, 2015), c('sevilla', 2015, 2018), c('as-roma', 2018, 2021),
      cedido('galatasaray-s-k', 2019, 2020), cedido('stade-rennais', 2020, 2021), c('al-rayyan', 2021, 2023), c('konyaspor', 2023, 2024),
      c('sepahan', 2024, 2025), c('stoke-city', 2025, 2026), c('dunkerque', 2026, 2026)]),
    ('Asier Illarramendi', 'normal', M, ES, 1990, ('España', 3), ['Illarramendi', 'Illarra'],
     'El Real Madrid pagó 32,2 millones por él en 2013: lo máximo que el club había pagado nunca por un jugador español.',
     [c('real-sociedad', 2010, 2013), c('real-madrid', 2013, 2015), c('real-sociedad', 2015, 2023), c('fc-dallas', 2023, 2024), c('kitchee', 2025, 2026)]),
    ('Kevin Gameiro', 'normal', F, FR, 1987, ('Francia', 13), ['Gameiro'],
     'Se retiró en 2025 tras volver al Estrasburgo, el club en el que había debutado como profesional.',
     [c('rc-estrasburgo', 2005, 2008), c('f-c-lorient', 2008, 2011), c('psg', 2011, 2013), c('sevilla', 2013, 2016), c('atletico', 2016, 2018),
      c('valencia', 2018, 2021), c('rc-estrasburgo', 2021, 2024)]),
    ('Wissam Ben Yedder', 'normal', F, FR, 1990, ('Francia', 19), ['Ben Yedder'],
     'Antes de debutar con la selección francesa de fútbol jugó con la de fútbol sala.',
     [c('uja-alfortville', 2009, 2010), c('toulouse-fc', 2010, 2016), c('sevilla', 2016, 2019), c('monaco', 2019, 2024), c('sepahan', 2025, 2025),
      c('sakaryaspor', 2025, 2026), c('wydad-casablanca', 2026, 2026), c('paris-13-atletico', 2026, 2026)]),
    ('Carlos Vela', 'normal', F, ('México', '🇲🇽'), 1989, ('México', 72), ['Vela', 'Carlos Alberto Vela'],
     'En 2019 marcó 34 goles con Los Angeles FC, récord de la MLS en una temporada, y fue elegido mejor jugador de la liga.',
     [c('arsenal', 2005, 2012), cedido('ud-salamanca', 2006, 2007), cedido('atletico-osasuna', 2007, 2008), cedido('west-bromwich-albion', 2010, 2011),
      c('real-sociedad', 2011, 2018), c('los-angeles', 2018, 2024)]),
    # ── Difícil (12) ──
    ('Jens Lehmann', 'dificil', P, DE, 1969, ('Alemania', 61), ['Lehmann'],
     'Fue el portero de los «Invencibles» del Arsenal: jugó todos los partidos de la Premier 2003-04, que ganaron sin perder ninguno.',
     [c('schalke-04', 1988, 1998), c('milan', 1998, 1999), c('borussia-dortmund', 1999, 2003), c('arsenal', 2003, 2008), c('vfb-stuttgart', 2008, 2010),
      c('arsenal', 2011, 2011)]),
    ('Tim Howard', 'dificil', P, ('Estados Unidos', '🇺🇸'), 1979, ('Estados Unidos', 121), ['Howard'],
     'En el Mundial 2014 hizo 16 paradas ante Bélgica, récord en un partido de un Mundial.',
     [c('north-jersey-imperials', 1997, 1997), c('ny-red-bulls', 1998, 2003), c('man-utd', 2003, 2007), c('everton-f-c', 2006, 2016),
      c('colorado-rapids', 2016, 2019), c('memphis-901', 2020, 2020)]),
    ('Rui Patrício', 'dificil', P, PT, 1988, ('Portugal', 108), ['Patrício', 'Rui Patricio'],
     'Fue campeón de Europa con Portugal en 2016 y, en su primera temporada en la Roma, ganó la primera Conference League.',
     [c('sporting-cp', 2006, 2018), c('wolverhampton-wanderers-f-c', 2018, 2021), c('as-roma', 2021, 2024), c('atalanta-bc', 2024, 2025)]),
    ('Nemanja Vidić', 'dificil', D, ('Serbia', '🇷🇸'), 1981, ('Serbia', 56), ['Vidic', 'Vidić'],
     'Es uno de los cinco jugadores que han ganado dos veces el premio al mejor jugador de la Premier League.',
     [c('fk-crvena-zvezda', 2000, 2004), cedido('spartak-subotica', 2000, 2001), c('spartak-moscu', 2004, 2006), c('man-utd', 2006, 2014),
      c('inter', 2014, 2016)]),
    ('Lúcio', 'dificil', D, BR, 1978, ('Brasil', 105), ['Lucio', 'Lucimar da Silva Ferreira'],
     'Fue campeón del mundo con Brasil en 2002 y ganó la Copa Confederaciones dos veces (2005 y 2009).',
     [c('internacional', 1997, 2000), c('bayer-04-leverkusen', 2001, 2004), c('fc-bayern-munich', 2004, 2009), c('inter', 2009, 2012), c('juventus', 2012, 2012),
      c('sao-paulo-fc', 2013, 2013), c('sociedade-esportiva-palmeiras', 2014, 2015), c('fc-goa', 2015, 2016), c('brasiliense', 2018, 2020)]),
    ('Gianluca Zambrotta', 'dificil', D, IT, 1977, ('Italia', 98), ['Zambrotta'],
     'Fue campeón del mundo con Italia en 2006 y ese verano fichó por el Barcelona.',
     [c('como-1907', 1994, 1997), c('bari', 1997, 1999), c('juventus', 1999, 2006), c('barcelona', 2006, 2008), c('milan', 2008, 2012), c('chiasso', 2013, 2014)]),
    ('Sol Campbell', 'dificil', D, EN, 1974, ('Inglaterra', 73), ['Campbell', 'Sulzeer Campbell'],
     'En 2001 se fue gratis del Tottenham al Arsenal, su gran rival del norte de Londres, y la afición de los Spurs nunca se lo perdonó.',
     [c('tottenham-hotspur', 1992, 2001), c('arsenal', 2001, 2006), c('portsmouth', 2006, 2009), c('notts-county', 2009, 2009), c('arsenal', 2010, 2010),
      c('newcastle-united', 2010, 2011)]),
    ('Marek Hamšík', 'dificil', M, ('Eslovaquia', '🇸🇰'), 1987, ('Eslovaquia', 138), ['Hamsik', 'Hamšík'],
     'Es el jugador con más partidos y el máximo goleador de la historia de Eslovaquia, y fue el máximo goleador del Nápoles hasta 2020.',
     [c('slovan-bratislava', 2004, 2004), c('brescia', 2004, 2007), c('ssc-napoli', 2007, 2019), c('dalian-professional', 2019, 2021), c('ifk-goteborg', 2021, 2021),
      c('trabzonspor', 2021, 2023)]),
    ('Miralem Pjanić', 'dificil', M, ('Bosnia y Herzegovina', '🇧🇦'), 1990, ('Bosnia y Herzegovina', 115), ['Pjanic', 'Pjanić'],
     'Creció en Luxemburgo y jugó en sus selecciones inferiores antes de elegir Bosnia y Herzegovina.',
     [c('fc-metz', 2007, 2008), c('olympique-de-lyon', 2008, 2011), c('as-roma', 2011, 2016), c('juventus', 2016, 2020), c('barcelona', 2020, 2022),
      cedido('besiktas-j-k', 2021, 2022), c('sharjah', 2022, 2024), c('cska-moscu', 2024, 2025)]),
    ('Antonio Di Natale', 'dificil', F, IT, 1977, ('Italia', 42), ['Di Natale', 'Totò Di Natale'],
     'Fue máximo goleador de la Serie A dos temporadas seguidas (2009-10 y 2010-11) con el Udinese.',
     [c('empoli', 1995, 2004), cedido('iperzola', 1997, 1998), cedido('varese', 1998, 1998), cedido('viareggio', 1998, 1999), c('udinese', 2004, 2016)]),
    ('Mario Gómez', 'dificil', F, DE, 1985, ('Alemania', 78), ['Mario Gomez', 'Gómez'],
     'En 2009 el Bayern pagó por él entre 30 y 35 millones, récord de la Bundesliga en aquel momento.',
     [c('vfb-stuttgart', 2003, 2009), c('fc-bayern-munich', 2009, 2013), c('fiorentina', 2013, 2016), cedido('besiktas-j-k', 2015, 2016), c('vfl-wolfsburg', 2016, 2018),
      c('vfb-stuttgart', 2018, 2020)]),
    ('Luca Toni', 'dificil', F, IT, 1977, ('Italia', 47), ['Toni'],
     'Ganó la Bota de Oro de 2006 con 31 goles en la Fiorentina: fue el primer italiano en conseguirla.',
     [c('modena', 1994, 1996), c('empoli', 1996, 1997), c('fiorenzuola', 1997, 1998), c('lodigiani', 1998, 1999), c('treviso', 1999, 2000), c('vicenza', 2000, 2001),
      c('brescia', 2001, 2003), c('palermo-fc', 2003, 2005), c('fiorentina', 2005, 2007), c('fc-bayern-munich', 2007, 2010), cedido('as-roma', 2010, 2010),
      c('genoa-cfc', 2010, 2011), c('juventus', 2011, 2012), c('al-nasr-dubai', 2012, 2012), c('fiorentina', 2012, 2013), c('hellas-verona', 2013, 2016)]),
    # ── Leyenda (13) ──
    ('Lev Yashin', 'leyenda', P, ('Rusia', '🇷🇺'), 1929, ('Unión Soviética', 74), ['Yashin', 'Lev Yashin', 'Araña Negra'],
     'Es el único portero que ha ganado el Balón de Oro (1963). Le llamaban la «Araña Negra» por vestir siempre de negro.',
     [c('dinamo-moscu', 1950, 1970)]),
    ('Gordon Banks', 'leyenda', P, EN, 1937, ('Inglaterra', 73), ['Banks'],
     'Su parada a un cabezazo de Pelé en el Mundial 1970 está considerada una de las mejores de la historia; Pelé ya celebraba el gol.',
     [c('chesterfield', 1958, 1959), c('leicester-city', 1959, 1967), c('stoke-city', 1967, 1973), c('fort-lauderdale-strikers', 1977, 1978)]),
    ('Sepp Maier', 'leyenda', P, DE, 1944, ('Alemania', 95), ['Maier', 'Josef Maier'],
     'Jugó 442 partidos seguidos de Bundesliga entre 1966 y 1979, todavía un récord en Alemania.',
     [c('fc-bayern-munich', 1962, 1980)]),
    ('Peter Shilton', 'leyenda', P, EN, 1949, ('Inglaterra', 125), ['Shilton'],
     'Con 125 partidos fue durante décadas el jugador con más internacionalidades de Inglaterra.',
     [c('leicester-city', 1966, 1974), c('stoke-city', 1974, 1977), c('nottingham-forest', 1977, 1982), c('southampton', 1982, 1987), c('derby-county', 1987, 1992),
      c('plymouth-argyle', 1992, 1995), c('bolton', 1995, 1995), c('leyton-orient', 1996, 1997)]),
    ('Bobby Moore', 'leyenda', D, EN, 1941, ('Inglaterra', 108), ['Moore'],
     'Fue el capitán de la Inglaterra campeona del mundo en 1966 y capitaneó al West Ham más de diez años.',
     [c('west-ham-united', 1958, 1974), c('fulham', 1974, 1977), cedido('san-antonio-thunder', 1976, 1976), c('seattle-sounders-nasl', 1978, 1978),
      c('herning-fremad', 1978, 1978)]),
    ('Franco Baresi', 'leyenda', D, IT, 1960, ('Italia', 81), ['Baresi'],
     'Cuando se retiró en 1997, el Milan retiró su dorsal 6.',
     [c('milan', 1977, 1997)]),
    ('Giacinto Facchetti', 'leyenda', D, IT, 1942, ('Italia', 94), ['Facchetti'],
     'Lateral izquierdo goleador: marcó 59 goles en 476 partidos de liga con el Inter, el único club de su carrera.',
     [c('inter', 1960, 1978)]),
    ('José Antonio Camacho', 'leyenda', D, ES, 1955, ('España', 81), ['Camacho'],
     'Tras retirarse fue seleccionador de España de 1998 a 2002.',
     [c('real-madrid', 1974, 1989)]),
    ('Bobby Charlton', 'leyenda', M, EN, 1937, ('Inglaterra', 106), ['Charlton', 'Sir Bobby Charlton'],
     'Sobrevivió al desastre aéreo de Múnich de 1958, en el que murieron ocho jugadores del Manchester United.',
     [c('man-utd', 1956, 1973), c('preston-north-end', 1974, 1975), c('waterford', 1976, 1976)]),
    ('Johan Neeskens', 'leyenda', M, NL, 1951, ('Países Bajos', 49), ['Neeskens'],
     'Marcó el primer gol de la final del Mundial 1974 ante Alemania Federal, que acabó remontando y ganando 2-1.',
     [c('rch', 1968, 1970), c('ajax', 1970, 1974), c('barcelona', 1974, 1979), c('new-york-cosmos', 1979, 1984), c('groningen', 1985, 1985)]),
    ('Paul Breitner', 'leyenda', M, DE, 1951, ('Alemania', 48), ['Breitner'],
     'Marcó en dos finales del Mundial (1974 y 1982): es uno de los cinco jugadores que lo han conseguido.',
     [c('fc-bayern-munich', 1970, 1974), c('real-madrid', 1974, 1977), c('eintracht-braunschweig', 1977, 1978), c('fc-bayern-munich', 1978, 1983)]),
    ('Garrincha', 'leyenda', F, BR, 1933, ('Brasil', 50), ['Mané Garrincha', 'Manuel Francisco dos Santos'],
     'Nació con la pierna derecha seis centímetros más corta que la izquierda y torcida hacia dentro: le llamaban «el ángel de las piernas torcidas».',
     [c('botafogo', 1953, 1965), c('s-c-corinthians-paulista', 1966, 1966), c('atletico-junior', 1968, 1968), c('flamengo', 1968, 1969), c('olaria', 1971, 1972)]),
    ('Raymond Kopa', 'leyenda', F, FR, 1931, ('Francia', 45), ['Kopa'],
     'Ganó el Balón de Oro de 1958 y en 1970 fue el primer futbolista condecorado con la Legión de Honor.',
     [c('angers', 1949, 1951), c('stade-de-reims', 1951, 1956), c('real-madrid', 1956, 1959), c('stade-de-reims', 1959, 1967)]),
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
    'yassine-bounou': 85, 'david-raya': 85, 'juanfran': 84, 'nacho-monreal': 81, 'inigo-martinez': 83, 'eder-militao': 87,
    'jules-kounde': 86, 'filipe-luis': 86, 'federico-valverde': 89, 'marcos-llorente': 85, 'jude-bellingham': 91,
    'gerard-moreno': 84, 'mikel-oyarzabal': 85,
    'sergio-rico': 77, 'samir-handanovic': 85, 'wojciech-szczesny': 85, 'ezequiel-garay': 82, 'juan-bernat': 80,
    'shkodran-mustafi': 79, 'kalidou-koulibaly': 86, 'steven-nzonzi': 80, 'asier-illarramendi': 80, 'kevin-gameiro': 82,
    'wissam-ben-yedder': 82, 'carlos-vela': 83,
    'jens-lehmann': 85, 'tim-howard': 80, 'rui-patricio': 84, 'nemanja-vidic': 88, 'lucio': 87, 'gianluca-zambrotta': 86,
    'sol-campbell': 86, 'marek-hamsik': 85, 'miralem-pjanic': 85, 'antonio-di-natale': 84, 'mario-gomez': 84, 'luca-toni': 85,
    'lev-yashin': 95, 'gordon-banks': 91, 'sepp-maier': 92, 'peter-shilton': 90, 'bobby-moore': 93, 'franco-baresi': 95,
    'giacinto-facchetti': 91, 'jose-antonio-camacho': 86, 'bobby-charlton': 95, 'johan-neeskens': 90, 'paul-breitner': 90,
    'garrincha': 95, 'raymond-kopa': 91,
}


if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50 and set(ids()) == set(MEDIA), set(ids()) ^ set(MEDIA)
    print('-- Lote 4 (21 dic 2026): 50 futbolistas (12 porteros, 18 defensas, 10 centrocampistas, 10 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_4.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_4.md).')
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
