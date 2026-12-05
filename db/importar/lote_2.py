"""Lote 2 (5 dic 2026): 50 futbolistas con mayoría de porteros y defensas (12 POR, 18 DEF, 10 MC, 10 DEL).

A mano y no con el importador de Wikidata: trayectorias, nacimiento y partidos con la selección comprobados en el
infobox de Wikipedia en inglés el 5 dic 2026 (fuentes y decisiones en verificacion_lote_2.md); datos curiosos
comprobados en el texto de esos mismos artículos. Criterios del lote 1: sin filiales ni cantera, sin clubes amateur
tras la retirada, cesiones marcadas (detrás del club dueño), cesiones sin ningún partido fuera, en activo = hasta 2026.

Uso: python3 db/importar/lote_2.py > db/migraciones/036_lote_2.sql
"""
import re
import unicodedata

# Clubes nuevos: id → (nombre, siglas, país en inglés como el resto de la tabla, busqueda en TheSportsDB o None)
CLUBES = {
    'olimpija-ljubljana': ('Olimpija Liubliana', 'OLI', 'Slovenia', 'Olimpija Ljubljana'),
    'uniao-de-leiria': ('União de Leiria', 'UDL', 'Portugal', 'Uniao Leiria'),
    'rio-ave': ('Rio Ave', 'RAV', 'Portugal', 'Rio Ave'),
    'girona': ('Girona', 'GIR', 'Spain', 'Girona'),
    'maritimo': ('Marítimo', 'MAR', 'Portugal', 'Maritimo'),
    'tsg-hoffenheim': ('Hoffenheim', 'TSG', 'Germany', 'Hoffenheim'),
    'eintracht-frankfurt': ('Eintracht Fráncfort', 'SGE', 'Germany', 'Eintracht Frankfurt'),
    'hannover-96': ('Hannover 96', 'H96', 'Germany', 'Hannover'),
    'chmel-blsany': ('Chmel Blšany', 'BLS', 'Czech Republic', None),
    'sparta-praga': ('Sparta Praga', 'SPA', 'Czech Republic', 'Sparta Prague'),
    'cp-merida': ('CP Mérida', 'MER', 'Spain', None),
    'rs-futebol': ('RS Futebol', 'RSF', 'Brazil', None),
    'northeast-united': ('NorthEast United', 'NEU', 'India', 'NorthEast United'),
    'lierse': ('Lierse', 'LIE', 'Belgium', None),
    'kfc-beveren': ('Beveren', 'BEV', 'Belgium', None),
    'qingdao-huanghai': ('Qingdao Huanghai', 'QDH', 'China', None),
    'barranquilla-fc': ('Barranquilla FC', 'BFC', 'Colombia', 'Barranquilla'),
    'minerven': ('Minervén', 'MIN', 'Venezuela', None),
    'club-brujas': ('Club Brujas', 'CLB', 'Belgium', 'Club Brugge'),
    'atletico-junior': ('Junior de Barranquilla', 'JUN', 'Colombia', 'Junior'),
    'deportivo-cali': ('Deportivo Cali', 'DCA', 'Colombia', 'Deportivo Cali'),
    'toulouse-fc': ('Toulouse', 'TFC', 'France', 'Toulouse'),
    'ofi-creta': ('OFI Creta', 'OFI', 'Greece', 'OFI Crete'),
    'fulham': ('Fulham', 'FUL', 'England', 'Fulham'),
    'iwuanyanwu-nationale': ('Iwuanyanwu Nationale', 'IWU', 'Nigeria', None),
    'portsmouth': ('Portsmouth', 'POM', 'England', 'Portsmouth'),
    'blackburn-rovers': ('Blackburn Rovers', 'BRO', 'England', 'Blackburn'),
    'club-olimpia': ('Olimpia', 'OLP', 'Paraguay', 'Olimpia'),
    'cruz-azul': ('Cruz Azul', 'CAZ', 'Mexico', 'Cruz Azul'),
    'club-libertad': ('Libertad', 'LIB', 'Paraguay', 'Libertad'),
    'club-nacional-paraguay': ('Nacional de Asunción', 'NAC', 'Paraguay', 'Nacional Asuncion'),
    'sd-huesca': ('Huesca', 'HUE', 'Spain', 'Huesca'),
    'sportivo-luqueno': ('Sportivo Luqueño', 'SLU', 'Paraguay', 'Sportivo Luqueno'),
    'club-guarani': ('Guaraní', 'GUA', 'Paraguay', 'Guarani'),
    'rc-estrasburgo': ('Estrasburgo', 'RCS', 'France', 'Strasbourg'),
    'gladsaxe-hero': ('Gladsaxe-Hero', 'GLA', 'Denmark', None),
    'hvidovre-if': ('Hvidovre', 'HIF', 'Denmark', 'Hvidovre'),
    'ca-sarmiento': ('Sarmiento de Junín', 'SAR', 'Argentina', 'Sarmiento'),
    'cd-manacor': ('CD Manacor', 'MNC', 'Spain', None),
    'universitatea-craiova': ('Universitatea Craiova', 'UCV', 'Romania', None),
    'dinamo-bucarest': ('Dinamo Bucarest', 'DIN', 'Romania', 'Dinamo Bucuresti'),
    'karlsruher-sc': ('Karlsruher SC', 'KSC', 'Germany', 'Karlsruher'),
    'yokohama-marinos': ('Yokohama Marinos', 'YFM', 'Japan', 'Yokohama F. Marinos'),
    'stuttgarter-kickers': ('Stuttgarter Kickers', 'SKI', 'Germany', 'Stuttgarter Kickers'),
    'nagoya-grampus': ('Nagoya Grampus', 'NGE', 'Japan', 'Nagoya Grampus'),
}

ES, AR, BR, FR, DE = ('España', '🇪🇸'), ('Argentina', '🇦🇷'), ('Brasil', '🇧🇷'), ('Francia', '🇫🇷'), ('Alemania', '🇩🇪')
EN, PY = ('Inglaterra', '🏴\U000e0067\U000e0062\U000e0065\U000e006e\U000e0067\U000e007f'), ('Paraguay', '🇵🇾')
P, D, M, F = 'Portero', 'Defensa', 'Centrocampista', 'Delantero'
c = lambda club, desde, hasta: (club, desde, hasta, False)
cedido = lambda club, desde, hasta: (club, desde, hasta, True)

# (nombre, nivel, posición, (país, bandera), nacimiento, (selección, partidos), alias, dato, trayectoria)
FUTBOLISTAS = [
    # ── Fácil (13) ──
    ('Jan Oblak', 'facil', P, ('Eslovenia', '🇸🇮'), 1993, ('Eslovenia', 84), [],
     'En la Liga 2015-16 encajó solo 18 goles en 38 partidos e igualó el récord de Liaño con el Deportivo, que duraba 22 años.',
     [c('olimpija-ljubljana', 2009, 2010), c('s-l-benfica', 2010, 2014), cedido('uniao-de-leiria', 2011, 2012), cedido('rio-ave', 2012, 2013), c('atletico', 2014, 2026)]),
    ('Marc-André ter Stegen', 'facil', P, DE, 1992, ('Alemania', 44), ['ter Stegen', 'Marc-Andre ter Stegen'],
     'En 2026 fue el primer jugador en ganar la Liga con un equipo y bajar con otro la misma temporada: el Barça fue campeón y el Girona, donde estaba cedido, descendió.',
     [c('borussia-monchengladbach', 2010, 2014), c('barcelona', 2014, 2026), cedido('girona', 2026, 2026), cedido('ajax', 2026, 2026)]),
    ('Unai Simón', 'facil', P, ES, 1997, ('España', 69), ['Unai Simón Mendibil'],
     'En la Eurocopa 2021 un pase atrás de Pedri se le escapó y acabó en gol en propia puerta ante Croacia; en cuartos paró dos penaltis a Suiza.',
     [c('athletic-club', 2018, 2026)]),
    ('Carles Puyol', 'facil', D, ES, 1978, ('España', 100), ['Carles Puyol i Saforcada', 'Puyol'],
     'Marcó de cabeza, en un córner sacado por Xavi, el único gol de la semifinal del Mundial 2010 ante Alemania.',
     [c('barcelona', 1999, 2014)]),
    ('Dani Carvajal', 'facil', D, ES, 1992, ('España', 52), ['Daniel Carvajal', 'Daniel Carvajal Ramos', 'Carvajal'],
     'Tiene seis Copas de Europa con el Real Madrid, el récord que comparte con Gento, Modrić, Kroos y Nacho.',
     [c('bayer-04-leverkusen', 2012, 2013), c('real-madrid', 2013, 2026), c('getafe', 2026, 2026)]),
    ('Marcelo', 'facil', D, BR, 1988, ('Brasil', 58), ['Marcelo Vieira', 'Marcelo Vieira da Silva Júnior'],
     'En abril de 2022 superó a Paco Gento como el jugador con más títulos de la historia del Real Madrid.',
     [c('fluminense', 2005, 2007), c('real-madrid', 2007, 2022), c('olympiacos', 2022, 2023), c('fluminense', 2023, 2024)]),
    ('Pepe', 'facil', D, ('Portugal', '🇵🇹'), 1983, ('Portugal', 141), ['Kepler Laveran Lima Ferreira', 'Képler Laveran de Lima Ferreira'],
     'En la Eurocopa 2024 se convirtió en el jugador más veterano en disputar una Eurocopa, con 41 años y 113 días.',
     [c('maritimo', 2002, 2004), c('porto', 2004, 2007), c('real-madrid', 2007, 2017), c('besiktas-j-k', 2017, 2018), c('porto', 2019, 2024)]),
    ('Raphaël Varane', 'facil', D, FR, 1993, ('Francia', 93), ['Raphael Varane'],
     'En 2018 ganó la Champions y el Mundial: fue el cuarto jugador de la historia en conseguir los dos el mismo año.',
     [c('r-c-lens', 2010, 2011), c('real-madrid', 2011, 2021), c('man-utd', 2021, 2024), c('como-1907', 2024, 2024)]),
    ('Koke', 'facil', M, ES, 1992, ('España', 70), ['Jorge Resurrección', 'Jorge Resurrección Merodio'],
     'Es el jugador con más partidos oficiales de la historia del Atlético de Madrid: más de 700.',
     [c('atletico', 2009, 2026)]),
    ('Toni Kroos', 'facil', M, DE, 1990, ('Alemania', 114), ['Kroos'],
     'Se retiró tras la Eurocopa 2024 con seis Copas de Europa (una con el Bayern y cinco con el Madrid), el récord compartido.',
     [c('fc-bayern-munich', 2007, 2014), cedido('bayer-04-leverkusen', 2009, 2010), c('real-madrid', 2014, 2024)]),
    ('Rodri', 'facil', M, ES, 1996, ('España', 74), ['Rodrigo Hernández', 'Rodrigo Hernández Cascante'],
     'Marcó el único gol de la final de la Champions de 2023 ante el Inter y ganó el Balón de Oro de 2024.',
     [c('villarreal', 2015, 2018), c('atletico', 2018, 2019), c('manchester-city', 2019, 2026), c('barcelona', 2026, 2026)]),
    ('Vinícius Júnior', 'facil', F, BR, 2000, ('Brasil', 54), ['Vinicius Junior', 'Vinícius José Paixão de Oliveira Júnior', 'Vini Jr.'],
     'Marcó en dos finales de Champions (el gol de la victoria en 2022 y el segundo en 2024) y fue elegido The Best de la FIFA en 2024.',
     [c('flamengo', 2017, 2018), c('real-madrid', 2018, 2026)]),
    ('Joselu', 'facil', F, ES, 1990, ('España', 17), ['José Luis Mato', 'José Luis Mato Sanmartín'],
     'En 2024, cedido en el Real Madrid, marcó dos goles en los últimos minutos para remontar la semifinal de Champions ante el Bayern.',
     [c('rc-celta-de-vigo', 2008, 2009), c('real-madrid', 2009, 2012), cedido('rc-celta-de-vigo', 2009, 2010), c('tsg-hoffenheim', 2012, 2014),
      cedido('eintracht-frankfurt', 2013, 2014), c('hannover-96', 2014, 2015), c('stoke-city', 2015, 2017), cedido('deportivo-de-a-coruna', 2016, 2017),
      c('newcastle-united', 2017, 2019), c('deportivo-alaves', 2019, 2022), c('rcd-espanyol-de-barcelona', 2022, 2024), cedido('real-madrid', 2023, 2024),
      c('al-gharafa', 2024, 2026)]),
    # ── Normal (12) ──
    ('Manuel Neuer', 'normal', P, DE, 1986, ('Alemania', 128), ['Neuer'],
     'Fue el más rápido en llegar a 100 porterías a cero en la Bundesliga: lo logró en solo 183 partidos.',
     [c('schalke-04', 2005, 2011), c('fc-bayern-munich', 2011, 2026)]),
    ('Petr Čech', 'normal', P, ('República Checa', '🇨🇿'), 1982, ('República Checa', 124), ['Petr Cech'],
     'Tras fracturarse el cráneo en 2006 jugó con casco el resto de su carrera; al retirarse se hizo portero de hockey sobre hielo.',
     [c('chmel-blsany', 1999, 2001), c('sparta-praga', 2001, 2002), c('stade-rennais', 2002, 2004), c('chelsea', 2004, 2015), c('arsenal', 2015, 2019)]),
    ('Santiago Cañizares', 'normal', P, ES, 1969, ('España', 46), ['Cañizares', 'Santi Cañizares', 'Santiago Cañizares Ruiz'],
     'Se perdió el Mundial 2002 por un accidente con un frasco de colonia: se le cayó y le cortó un tendón del pie.',
     [c('real-madrid', 1988, 1992), cedido('elche', 1990, 1991), cedido('cp-merida', 1991, 1992), c('rc-celta-de-vigo', 1992, 1994),
      c('real-madrid', 1994, 1998), c('valencia', 1998, 2008)]),
    ('Virgil van Dijk', 'normal', D, ('Países Bajos', '🇳🇱'), 1991, ('Países Bajos', 100), ['Van Dijk'],
     'De adolescente trabajaba fregando platos; en 2018 el Liverpool pagó por él 75 millones de libras, récord para un defensa.',
     [c('groningen', 2011, 2013), c('celtic', 2013, 2015), c('southampton', 2015, 2018), c('liverpool', 2018, 2026)]),
    ('John Terry', 'normal', D, EN, 1980, ('Inglaterra', 78), ['Terry', 'John George Terry'],
     'En la final de la Champions de 2008 tenía el penalti para ganarla, pero resbaló al chutar y lo mandó fuera.',
     [c('chelsea', 1998, 2017), cedido('nottingham-forest', 2000, 2000), c('aston-villa', 2017, 2018)]),
    ('Philipp Lahm', 'normal', D, DE, 1983, ('Alemania', 113), ['Lahm'],
     'Marcó el primer gol del Mundial 2006, ante Costa Rica, y en 2014 levantó la Copa del Mundo como capitán de Alemania.',
     [c('fc-bayern-munich', 2002, 2017), cedido('vfb-stuttgart', 2003, 2005)]),
    ('Thiago Silva', 'normal', D, BR, 1984, ('Brasil', 113), ['Thiago Emiliano da Silva'],
     'En 2005 lo fichó el Dinamo de Moscú, pero enfermó de tuberculosis y pasó seis meses en el hospital sin llegar a jugar.',
     [c('rs-futebol', 2002, 2003), c('esporte-clube-juventude', 2004, 2004), c('fluminense', 2006, 2008), c('milan', 2009, 2012), c('psg', 2012, 2020),
      c('chelsea', 2020, 2024), c('fluminense', 2024, 2025), c('porto', 2026, 2026), c('fluminense', 2026, 2026)]),
    ('Joan Capdevila', 'normal', D, ES, 1978, ('España', 60), ['Capdevila', 'Joan Capdevila Méndez'],
     'Ganó la Eurocopa 2008 y el Mundial 2010 con España, con la que jugó 60 partidos.',
     [c('rcd-espanyol-de-barcelona', 1998, 1999), c('atletico', 1999, 2000), c('deportivo-de-a-coruna', 2000, 2007), c('villarreal', 2007, 2011),
      c('s-l-benfica', 2011, 2012), c('rcd-espanyol-de-barcelona', 2012, 2014), c('northeast-united', 2014, 2014), c('lierse', 2015, 2015)]),
    ('Yaya Touré', 'normal', M, ('Costa de Marfil', '🇨🇮'), 1983, ('Costa de Marfil', 101), ['Yaya Toure', 'Gnégnéri Yaya Touré'],
     'Jugó de central la final de Champions de 2009 con el Barça por las bajas atrás, y fue mejor jugador africano cuatro años seguidos (2011-2014).',
     [c('kfc-beveren', 2001, 2003), c('metalurg-donetsk', 2003, 2005), c('olympiacos', 2005, 2006), c('monaco', 2006, 2007), c('barcelona', 2007, 2010),
      c('manchester-city', 2010, 2018), c('olympiacos', 2018, 2018), c('qingdao-huanghai', 2019, 2019)]),
    ('Ander Herrera', 'normal', M, ES, 1989, ('España', 2), ['Ander Herrera Agüera'],
     'Pese a jugar en el Manchester United y el PSG, solo disputó dos partidos con la selección española.',
     [c('zaragoza', 2009, 2011), c('athletic-club', 2011, 2014), c('man-utd', 2014, 2019), c('psg', 2019, 2022), c('athletic-club', 2022, 2025),
      c('boca-juniors', 2025, 2026)]),
    ('Iñaki Williams', 'normal', F, ES, 1994, ('Ghana', 28), ['Inaki Williams', 'Iñaki Williams Arthuer'],
     'Jugó 251 partidos de Liga seguidos, el récord de la competición, hasta enero de 2023. Eligió jugar con Ghana; su hermano Nico juega con España.',
     [c('athletic-club', 2014, 2026)]),
    ('Carlos Bacca', 'normal', F, ('Colombia', '🇨🇴'), 1986, ('Colombia', 52), ['Carlos Arturo Bacca', 'Bacca'],
     'Mientras empezaba a jugar en Colombia trabajaba también de ayudante del conductor de un autobús.',
     [c('atletico-junior', 2007, 2011), cedido('barranquilla-fc', 2007, 2008), cedido('minerven', 2007, 2008), c('club-brujas', 2011, 2013),
      c('sevilla', 2013, 2015), c('milan', 2015, 2018), cedido('villarreal', 2017, 2018), c('villarreal', 2018, 2021), c('granada', 2021, 2022),
      c('atletico-junior', 2022, 2026), c('deportivo-cali', 2026, 2026)]),
    # ── Difícil (12) ──
    ('Fabien Barthez', 'dificil', P, FR, 1971, ('Francia', 87), ['Barthez'],
     'En el Mundial 98 Laurent Blanc le besaba la calva antes de cada partido para dar suerte. Al retirarse se pasó a las carreras de coches.',
     [c('toulouse-fc', 1990, 1992), c('olympique-de-marsella', 1992, 1995), c('monaco', 1995, 2000), c('man-utd', 2000, 2004),
      c('olympique-de-marsella', 2004, 2006), c('fc-nantes', 2006, 2007)]),
    ('Diego Alves', 'dificil', P, BR, 1985, ('Brasil', 10), ['Diego Alves Carreira'],
     'Paró 23 penaltis en la Liga, el récord: en 2016 superó los 16 de Zubizarreta, que había necesitado 102 lanzamientos.',
     [c('atletico-mineiro', 2004, 2007), c('union-deportiva-almeria', 2007, 2011), c('valencia', 2011, 2017), c('flamengo', 2017, 2023)]),
    ('Roberto Abbondanzieri', 'dificil', P, AR, 1972, ('Argentina', 49), ['Pato Abbondanzieri', 'Abbondanzieri'],
     'Le apodan «el Pato», igual que a Ubaldo Fillol, otro portero mítico de Argentina.',
     [c('atletico-rosario-central', 1994, 1996), c('boca-juniors', 1996, 2006), c('getafe', 2006, 2009), c('boca-juniors', 2009, 2010),
      c('internacional', 2010, 2010)]),
    ('Gabriel Heinze', 'dificil', D, AR, 1978, ('Argentina', 72), ['Heinze'],
     "Empezó y acabó sus 18 años como profesional en Newell's, después de pasar por el Manchester United y el Real Madrid.",
     [c('newell-s-old-boys', 1996, 1997), c('valladolid', 1997, 2001), cedido('sporting-cp', 1998, 1999), c('psg', 2001, 2004), c('man-utd', 2004, 2007),
      c('real-madrid', 2007, 2009), c('olympique-de-marsella', 2009, 2011), c('as-roma', 2011, 2012), c('newell-s-old-boys', 2012, 2014)]),
    ('Martín Demichelis', 'dificil', D, AR, 1980, ('Argentina', 51), ['Demichelis'],
     'En 2002, con el portero de River expulsado a un minuto del final, se puso de portero; River acabó ganando el Clausura.',
     [c('atletico-river-plate', 2000, 2003), c('fc-bayern-munich', 2003, 2010), c('malaga', 2011, 2013), c('manchester-city', 2013, 2016),
      c('rcd-espanyol-de-barcelona', 2016, 2017), c('malaga', 2017, 2017)]),
    ('Maxwell', 'dificil', D, BR, 1981, ('Brasil', 10), ['Maxwell Scherrer', 'Maxwell Scherrer Cabelino Andrade'],
     'Se retiró en 2017 como el futbolista en activo con más títulos de Europa: 31.',
     [c('cruzeiro-e-c', 2000, 2001), c('ajax', 2001, 2006), c('inter', 2006, 2009), c('barcelona', 2009, 2012), c('psg', 2012, 2017)]),
    ('Éric Abidal', 'dificil', D, FR, 1979, ('Francia', 67), ['Eric Abidal', 'Abidal'],
     'Meses después de operarse de un tumor en el hígado levantó la Champions de 2011: Puyol le cedió el brazalete.',
     [c('monaco', 2000, 2002), c('lille-osc', 2002, 2004), c('olympique-de-lyon', 2004, 2007), c('barcelona', 2007, 2013), c('monaco', 2013, 2014),
      c('olympiacos', 2014, 2014)]),
    ('Mahamadou Diarra', 'dificil', M, ('Malí', '🇲🇱'), 1981, ('Malí', 72), ['Diarra'],
     'Ganó seis ligas seguidas: cuatro con el Lyon y dos con el Real Madrid.',
     [c('ofi-creta', 1998, 1999), c('sbv-vitesse', 1999, 2002), c('olympique-de-lyon', 2002, 2006), c('real-madrid', 2006, 2011), c('monaco', 2011, 2011),
      c('fulham', 2012, 2014)]),
    ('Thiago Motta', 'dificil', M, BR, 1982, ('Italia', 30), ['Thiago Motta Santon Olivares'],
     'Jugó dos partidos con Brasil en 2003 y, años después, 30 con Italia.',
     [c('barcelona', 2001, 2007), c('atletico', 2007, 2008), c('genoa-cfc', 2008, 2009), c('inter', 2009, 2012), c('psg', 2012, 2018)]),
    ('Esteban Cambiasso', 'dificil', M, AR, 1980, ('Argentina', 52), ['Cambiasso'],
     'En el Mundial 2006 remató el famoso gol de 24 pases seguidos de Argentina ante Serbia y Montenegro (6-0).',
     [c('independiente', 1998, 2001), c('atletico-river-plate', 2001, 2002), c('real-madrid', 2002, 2004), c('inter', 2004, 2014), c('leicester-city', 2014, 2015),
      c('olympiacos', 2015, 2017)]),
    ('Nwankwo Kanu', 'dificil', F, ('Nigeria', '🇳🇬'), 1976, ('Nigeria', 86), ['Kanu'],
     'En 1996 fue campeón olímpico como capitán de Nigeria y, al llegar al Inter, le descubrieron un problema de corazón: tuvo que operarse.',
     [c('iwuanyanwu-nationale', 1992, 1993), c('ajax', 1993, 1996), c('inter', 1996, 1999), c('arsenal', 1999, 2004), c('west-bromwich-albion', 2004, 2006),
      c('portsmouth', 2006, 2012)]),
    ('Roque Santa Cruz', 'dificil', F, PY, 1981, ('Paraguay', 112), ['Santa Cruz'],
     'Es el máximo goleador de la historia de la selección de Paraguay.',
     [c('club-olimpia', 1997, 1999), c('fc-bayern-munich', 1999, 2007), c('blackburn-rovers', 2007, 2009), c('manchester-city', 2009, 2013),
      cedido('blackburn-rovers', 2011, 2011), cedido('betis', 2011, 2012), cedido('malaga', 2012, 2013), c('malaga', 2013, 2014), c('cruz-azul', 2015, 2016),
      cedido('malaga', 2015, 2016), c('club-olimpia', 2016, 2021), c('club-libertad', 2022, 2025), c('club-nacional-paraguay', 2026, 2026)]),
    # ── Leyenda (13) ──
    ('Paco Buyo', 'leyenda', P, ES, 1958, ('España', 7), ['Francisco Buyo', 'Francisco Buyo Sánchez', 'Buyo'],
     'En la Liga 1994-95 estuvo 709 minutos seguidos sin encajar un gol.',
     [c('rcd-mallorca', 1975, 1976), c('deportivo-de-a-coruna', 1976, 1980), cedido('sd-huesca', 1978, 1979), c('sevilla', 1980, 1986), c('real-madrid', 1986, 1997)]),
    ('José Luis Chilavert', 'leyenda', P, PY, 1965, ('Paraguay', 74), ['Chilavert'],
     'Marcó 67 goles y fue el primer portero en hacer un hat-trick: los tres de penalti, con Vélez ante Ferro Carril Oeste.',
     [c('sportivo-luqueno', 1982, 1984), c('club-guarani', 1984, 1985), c('san-lorenzo-de-almagro', 1985, 1988), c('zaragoza', 1988, 1991),
      c('atletico-velez-sarsfield', 1991, 2000), c('rc-estrasburgo', 2000, 2002), c('penarol', 2002, 2003), c('atletico-velez-sarsfield', 2003, 2004)]),
    ('Peter Schmeichel', 'leyenda', P, ('Dinamarca', '🇩🇰'), 1963, ('Dinamarca', 129), ['Schmeichel'],
     'En 2001, con el Aston Villa, fue el primer portero en marcar un gol en la Premier League, ante el Everton.',
     [c('gladsaxe-hero', 1981, 1984), c('hvidovre-if', 1984, 1987), c('brondby', 1987, 1991), c('man-utd', 1991, 1999), c('sporting-cp', 1999, 2001),
      c('aston-villa', 2001, 2002), c('manchester-city', 2002, 2003)]),
    ('Daniel Passarella', 'leyenda', D, AR, 1953, ('Argentina', 70), ['Passarella'],
     'Marcó 134 goles en 451 partidos y fue el defensa más goleador de la historia hasta que lo superó Ronald Koeman.',
     [c('ca-sarmiento', 1971, 1973), c('atletico-river-plate', 1973, 1982), c('fiorentina', 1982, 1986), c('inter', 1986, 1988), c('atletico-river-plate', 1988, 1989)]),
    ('Miguel Ángel Nadal', 'leyenda', D, ES, 1966, ('España', 62), ['Miguel Angel Nadal', 'Nadal'],
     'Es tío de Rafa Nadal y le apodaban «la Bestia» por su físico.',
     [c('cd-manacor', 1983, 1986), c('rcd-mallorca', 1987, 1991), c('barcelona', 1991, 1999), c('rcd-mallorca', 1999, 2005)]),
    ('Bixente Lizarazu', 'leyenda', D, FR, 1969, ('Francia', 97), ['Lizarazu'],
     'En 1996 fue el primer francés en jugar en el Athletic Club, gracias a sus raíces vascas.',
     [c('fc-girondins-de-burdeos', 1988, 1996), c('athletic-club', 1996, 1997), c('fc-bayern-munich', 1997, 2004), c('olympique-de-marsella', 2004, 2004),
      c('fc-bayern-munich', 2005, 2006)]),
    ('Laurent Blanc', 'leyenda', D, FR, 1965, ('Francia', 97), ['Blanc'],
     'Marcó el primer gol de oro de la historia de los Mundiales, ante Paraguay en 1998, pero se perdió la final por una expulsión en semifinales.',
     [c('montpellier-herault', 1983, 1991), c('ssc-napoli', 1991, 1992), c('nimes-olympique', 1992, 1993), c('as-saint-etienne', 1993, 1995), c('aj-auxerre', 1995, 1996),
      c('barcelona', 1996, 1997), c('olympique-de-marsella', 1997, 1999), c('inter', 1999, 2001), c('man-utd', 2001, 2003)]),
    ('Gheorghe Popescu', 'leyenda', M, ('Rumanía', '🇷🇴'), 1967, ('Rumanía', 115), ['Popescu', 'Gică Popescu'],
     'En su segunda temporada en el Barça, la de 1996-97, Bobby Robson lo nombró capitán.',
     [c('universitatea-craiova', 1985, 1990), cedido('fcsb', 1988, 1988), c('psv-eindhoven', 1990, 1994), c('tottenham-hotspur', 1994, 1995), c('barcelona', 1995, 1997),
      c('galatasaray-s-k', 1997, 2001), c('us-lecce', 2001, 2002), c('dinamo-bucarest', 2002, 2002), c('hannover-96', 2002, 2003)]),
    ('Rafael Martín Vázquez', 'leyenda', M, ES, 1965, ('España', 38), ['Martín Vázquez', 'Rafa Martín Vázquez'],
     'Fue uno de la Quinta del Buitre: con el Real Madrid ganó seis Ligas, dos Copas de la UEFA y dos Copas del Rey.',
     [c('real-madrid', 1983, 1990), c('torino', 1990, 1992), c('olympique-de-marsella', 1992, 1992), c('real-madrid', 1992, 1995),
      c('deportivo-de-a-coruna', 1995, 1997), c('celaya', 1997, 1998), c('karlsruher-sc', 1998, 1998)]),
    ('Jorge Valdano', 'leyenda', F, AR, 1955, ('Argentina', 23), ['Valdano'],
     'Marcó el segundo gol de Argentina en la final del Mundial 1986 y se retiró pronto por una hepatitis.',
     [c('newell-s-old-boys', 1973, 1975), c('deportivo-alaves', 1975, 1979), c('zaragoza', 1979, 1984), c('real-madrid', 1984, 1987)]),
    ('Julio Salinas', 'leyenda', F, ES, 1962, ('España', 56), ['Salinas'],
     'Con su hermano Patxi sumó 849 partidos en Primera, el récord de dos hermanos.',
     [c('athletic-club', 1982, 1986), c('atletico', 1986, 1988), c('barcelona', 1988, 1994), c('deportivo-de-a-coruna', 1994, 1995), c('sporting-gijon', 1995, 1996),
      c('yokohama-marinos', 1997, 1998), c('deportivo-alaves', 1998, 2000)]),
    ('Jürgen Klinsmann', 'leyenda', F, DE, 1964, ('Alemania', 108), ['Klinsmann', 'Juergen Klinsmann', 'Jurgen Klinsmann'],
     'En su debut con el Tottenham celebró su gol tirándose en plancha al césped, riéndose de su fama de piscinero.',
     [c('stuttgarter-kickers', 1981, 1984), c('vfb-stuttgart', 1984, 1989), c('inter', 1989, 1992), c('monaco', 1992, 1994), c('tottenham-hotspur', 1994, 1995),
      c('fc-bayern-munich', 1995, 1997), c('sampdoria', 1997, 1998), cedido('tottenham-hotspur', 1997, 1998)]),
    ('Gary Lineker', 'leyenda', F, EN, 1960, ('Inglaterra', 80), ['Lineker'],
     'En toda su carrera nunca vio una tarjeta, ni amarilla ni roja.',
     [c('leicester-city', 1978, 1985), c('everton-f-c', 1985, 1986), c('barcelona', 1986, 1989), c('tottenham-hotspur', 1989, 1992), c('nagoya-grampus', 1992, 1994)]),
]


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


q = lambda s: 'null' if s is None else "'" + str(s).replace("'", "''") + "'"
arr = lambda xs: "'{" + ','.join('"' + x.replace('"', '\\"').replace("'", "''") + '"' for x in xs) + "}'::text[]"


def ids():
    return [slug(f[0]) for f in FUTBOLISTAS]


# Media a mano (lo mejor de su carrera; misma escala que src/data/medias.js, donde también está)
MEDIA = {'jan-oblak': 90, 'marc-andre-ter-stegen': 88, 'unai-simon': 82, 'carles-puyol': 89, 'dani-carvajal': 85, 'marcelo': 88, 'pepe': 85, 'raphael-varane': 86, 'koke': 83, 'toni-kroos': 90, 'rodri': 91, 'vinicius-junior': 91, 'joselu': 78, 'manuel-neuer': 91, 'petr-cech': 88, 'santiago-canizares': 83, 'virgil-van-dijk': 90, 'john-terry': 87, 'philipp-lahm': 89, 'thiago-silva': 89, 'joan-capdevila': 79, 'yaya-toure': 87, 'ander-herrera': 79, 'inaki-williams': 79, 'carlos-bacca': 80, 'fabien-barthez': 85, 'diego-alves': 80, 'roberto-abbondanzieri': 80, 'gabriel-heinze': 82, 'martin-demichelis': 81, 'maxwell': 80, 'eric-abidal': 82, 'mahamadou-diarra': 81, 'thiago-motta': 83, 'esteban-cambiasso': 85, 'nwankwo-kanu': 82, 'roque-santa-cruz': 79, 'paco-buyo': 85, 'jose-luis-chilavert': 87, 'peter-schmeichel': 92, 'daniel-passarella': 90, 'miguel-angel-nadal': 85, 'bixente-lizarazu': 87, 'laurent-blanc': 88, 'gheorghe-popescu': 85, 'rafael-martin-vazquez': 85, 'jorge-valdano': 86, 'julio-salinas': 84, 'jurgen-klinsmann': 91, 'gary-lineker': 90}


if __name__ == '__main__':
    assert len(FUTBOLISTAS) == 50 and len(set(ids())) == 50
    print('-- Lote 2 (5 dic 2026): 50 futbolistas (12 porteros, 18 defensas, 10 centrocampistas, 10 delanteros) y sus clubes nuevos.')
    print('-- Generado por db/importar/lote_2.py. Trayectorias comprobadas en Wikipedia (verificacion_lote_2.md).')
    for cid, (nombre, siglas, pais, busqueda) in CLUBES.items():
        print(f'insert into futrack.clubes (id, nombre, siglas, pais, busqueda) values ({q(cid)}, {q(nombre)}, {q(siglas)}, {q(pais)}, {q(busqueda)}) on conflict (id) do nothing;')
    for nombre, nivel, pos, (pais, bandera), nac, (sel, pj), alias, dato, tray in FUTBOLISTAS:
        fid = slug(nombre)
        print(f'insert into futrack.futbolistas (id, nombre, alias, posicion, pais, bandera, nacimiento, seleccion_pais, seleccion_partidos, dato, nivel, verificado) '
              f'values ({q(fid)}, {q(nombre)}, {arr(alias)}, {q(pos)}, {q(pais)}, {q(bandera)}, {nac}, {q(sel)}, {pj}, {q(dato)}, {q(nivel)}, true);')
        filas = ', '.join(f'({q(fid)}, {i}, {q(cl)}, {d}, {h}, {"true" if ced else "false"})' for i, (cl, d, h, ced) in enumerate(tray, 1))
        print(f'insert into futrack.trayectorias (futbolista_id, orden, club_id, desde, hasta, cedido) values {filas};')
    print('update futrack.futbolistas f set media = v.m from (values ' + ', '.join(f"('{k}', {v})" for k, v in MEDIA.items()) + ') v(id, m) where f.id = v.id;')
    print("insert into futrack.nombres_buscador (nombre, clave, fama) values ('Paco Buyo', futrack.normalizar('Paco Buyo'), 45) on conflict do nothing;")
    # Los que venían de nombres-extra.js con fama 0 (el buscador los ponía detrás de homónimos menos conocidos)
    print("update futrack.nombres_buscador set fama = greatest(fama, 60) where nombre in ('Dani Carvajal', 'Marcelo', 'Koke', 'Rodri', 'Maxwell');")
