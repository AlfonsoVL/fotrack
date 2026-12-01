// Jugadores de la DEMOSTRACIÓN (modo sin servidor). Solo clubes del primer equipo y cesiones;
// años por temporadas (2004 = temporada que empieza en 2004). Partidos y goles por club no se
// incluyen hasta cargarlos de una fuente verificada (Wikidata) en el servidor.
// En producción estos datos NUNCA llegan al navegador antes de terminar la partida.

const ESP = { pais: 'España', bandera: '🇪🇸' };

export const JUGADORES = [
  // ── Fácil ──
  {
    id: 'iniesta', nombre: 'Andrés Iniesta', nivel: 'facil', posicion: 'Centrocampista',
    nacionalidad: ESP, nacimiento: 1984, seleccion: { pais: 'España', partidos: 131 },
    trayectoria: [
      { club: 'barcelona', desde: 2002, hasta: 2018 },
      { club: 'vissel-kobe', desde: 2018, hasta: 2023 },
      { club: 'emirates', desde: 2023, hasta: 2024 },
    ],
    dato: 'Marcó el gol de la final del Mundial 2010 en la prórroga contra Países Bajos.',
  },
  {
    id: 'casillas', nombre: 'Iker Casillas', nivel: 'facil', posicion: 'Portero',
    nacionalidad: ESP, nacimiento: 1981, seleccion: { pais: 'España', partidos: 167 },
    trayectoria: [
      { club: 'real-madrid', desde: 1999, hasta: 2015 },
      { club: 'porto', desde: 2015, hasta: 2020 },
    ],
    dato: 'Fue el capitán de la España campeona de la Eurocopa 2008, el Mundial 2010 y la Eurocopa 2012.',
  },
  {
    id: 'torres', nombre: 'Fernando Torres', nivel: 'facil', posicion: 'Delantero',
    nacionalidad: ESP, nacimiento: 1984, seleccion: { pais: 'España', partidos: 110 },
    trayectoria: [
      { club: 'atletico', desde: 2001, hasta: 2007 },
      { club: 'liverpool', desde: 2007, hasta: 2011 },
      { club: 'chelsea', desde: 2011, hasta: 2015 },
      { club: 'milan', desde: 2014, hasta: 2015, cedido: true },
      { club: 'atletico', desde: 2015, hasta: 2018 },
      { club: 'sagan-tosu', desde: 2018, hasta: 2019 },
    ],
    dato: 'Marcó el único gol de la final de la Eurocopa 2008 contra Alemania.',
  },
  {
    id: 'ronaldinho', nombre: 'Ronaldinho', nivel: 'facil', posicion: 'Centrocampista',
    nacionalidad: { pais: 'Brasil', bandera: '🇧🇷' }, nacimiento: 1980, seleccion: { pais: 'Brasil', partidos: 97 },
    trayectoria: [
      { club: 'gremio', desde: 1998, hasta: 2001 },
      { club: 'psg', desde: 2001, hasta: 2003 },
      { club: 'barcelona', desde: 2003, hasta: 2008 },
      { club: 'milan', desde: 2008, hasta: 2011 },
      { club: 'flamengo', desde: 2011, hasta: 2012 },
      { club: 'atletico-mineiro', desde: 2012, hasta: 2014 },
      { club: 'queretaro', desde: 2014, hasta: 2015 },
      { club: 'fluminense', desde: 2015, hasta: 2015 },
    ],
    dato: 'Ganó el Balón de Oro en 2005, durante su etapa en el Barcelona.',
  },

  // ── Normal ──
  {
    id: 'villa', nombre: 'David Villa', nivel: 'normal', posicion: 'Delantero',
    nacionalidad: ESP, nacimiento: 1981, seleccion: { pais: 'España', partidos: 98 },
    trayectoria: [
      { club: 'sporting-gijon', desde: 2000, hasta: 2003 },
      { club: 'zaragoza', desde: 2003, hasta: 2005 },
      { club: 'valencia', desde: 2005, hasta: 2010 },
      { club: 'barcelona', desde: 2010, hasta: 2013 },
      { club: 'atletico', desde: 2013, hasta: 2014 },
      { club: 'melbourne-city', desde: 2014, hasta: 2014, cedido: true },
      { club: 'nycfc', desde: 2015, hasta: 2018 },
      { club: 'vissel-kobe', desde: 2019, hasta: 2019 },
    ],
    dato: 'Es el máximo goleador histórico de la selección española, con 59 goles.',
  },
  {
    id: 'henry', nombre: 'Thierry Henry', nivel: 'normal', posicion: 'Delantero',
    nacionalidad: { pais: 'Francia', bandera: '🇫🇷' }, nacimiento: 1977, seleccion: { pais: 'Francia', partidos: 123 },
    trayectoria: [
      { club: 'monaco', desde: 1994, hasta: 1999 },
      { club: 'juventus', desde: 1999, hasta: 1999 },
      { club: 'arsenal', desde: 1999, hasta: 2007 },
      { club: 'barcelona', desde: 2007, hasta: 2010 },
      { club: 'ny-red-bulls', desde: 2010, hasta: 2014 },
      { club: 'arsenal', desde: 2012, hasta: 2012, cedido: true },
    ],
    dato: 'Es el máximo goleador de la historia del Arsenal.',
  },
  {
    id: 'figo', nombre: 'Luís Figo', nivel: 'normal', posicion: 'Centrocampista',
    nacionalidad: { pais: 'Portugal', bandera: '🇵🇹' }, nacimiento: 1972, seleccion: { pais: 'Portugal', partidos: 127 },
    trayectoria: [
      { club: 'sporting-cp', desde: 1989, hasta: 1995 },
      { club: 'barcelona', desde: 1995, hasta: 2000 },
      { club: 'real-madrid', desde: 2000, hasta: 2005 },
      { club: 'inter', desde: 2005, hasta: 2009 },
    ],
    dato: 'Ganó el Balón de Oro en 2000, el mismo año en que fichó por el Real Madrid.',
  },
  {
    id: 'ibrahimovic', nombre: 'Zlatan Ibrahimović', nivel: 'normal', posicion: 'Delantero',
    nacionalidad: { pais: 'Suecia', bandera: '🇸🇪' }, nacimiento: 1981, seleccion: { pais: 'Suecia', partidos: 122 },
    trayectoria: [
      { club: 'malmo', desde: 1999, hasta: 2001 },
      { club: 'ajax', desde: 2001, hasta: 2004 },
      { club: 'juventus', desde: 2004, hasta: 2006 },
      { club: 'inter', desde: 2006, hasta: 2009 },
      { club: 'barcelona', desde: 2009, hasta: 2011 },
      { club: 'milan', desde: 2010, hasta: 2012 },
      { club: 'psg', desde: 2012, hasta: 2016 },
      { club: 'man-utd', desde: 2016, hasta: 2018 },
      { club: 'la-galaxy', desde: 2018, hasta: 2019 },
      { club: 'milan', desde: 2020, hasta: 2023 },
    ],
    dato: 'Ganó la liga en cuatro países distintos: Países Bajos, Italia, España y Francia.',
  },

  // ── Difícil ──
  {
    id: 'pirlo', nombre: 'Andrea Pirlo', nivel: 'dificil', posicion: 'Centrocampista',
    nacionalidad: { pais: 'Italia', bandera: '🇮🇹' }, nacimiento: 1979, seleccion: { pais: 'Italia', partidos: 116 },
    trayectoria: [
      { club: 'brescia', desde: 1995, hasta: 1998 },
      { club: 'inter', desde: 1998, hasta: 2001 },
      { club: 'reggina', desde: 1999, hasta: 2000, cedido: true },
      { club: 'brescia', desde: 2001, hasta: 2001, cedido: true },
      { club: 'milan', desde: 2001, hasta: 2011 },
      { club: 'juventus', desde: 2011, hasta: 2015 },
      { club: 'nycfc', desde: 2015, hasta: 2017 },
    ],
    dato: 'Fue campeón del mundo con Italia en Alemania 2006.',
  },
  {
    id: 'forlan', nombre: 'Diego Forlán', nivel: 'dificil', posicion: 'Delantero',
    nacionalidad: { pais: 'Uruguay', bandera: '🇺🇾' }, nacimiento: 1979, seleccion: { pais: 'Uruguay', partidos: 112 },
    trayectoria: [
      { club: 'independiente', desde: 1998, hasta: 2002 },
      { club: 'man-utd', desde: 2002, hasta: 2004 },
      { club: 'villarreal', desde: 2004, hasta: 2007 },
      { club: 'atletico', desde: 2007, hasta: 2011 },
      { club: 'inter', desde: 2011, hasta: 2012 },
      { club: 'internacional', desde: 2012, hasta: 2014 },
      { club: 'cerezo-osaka', desde: 2014, hasta: 2015 },
      { club: 'penarol', desde: 2015, hasta: 2016 },
      { club: 'mumbai-city', desde: 2016, hasta: 2016 },
      { club: 'kitchee', desde: 2018, hasta: 2018 },
    ],
    dato: 'Fue elegido mejor jugador del Mundial de Sudáfrica 2010.',
  },
  {
    id: 'joaquin', nombre: 'Joaquín Sánchez', nivel: 'dificil', posicion: 'Centrocampista',
    nacionalidad: ESP, nacimiento: 1981, seleccion: { pais: 'España', partidos: 51 },
    trayectoria: [
      { club: 'betis', desde: 2000, hasta: 2006 },
      { club: 'valencia', desde: 2006, hasta: 2011 },
      { club: 'malaga', desde: 2011, hasta: 2013 },
      { club: 'fiorentina', desde: 2013, hasta: 2015 },
      { club: 'betis', desde: 2015, hasta: 2023 },
    ],
    dato: 'Es uno de los jugadores con más partidos en la historia de LaLiga.',
  },
  {
    id: 'seedorf', nombre: 'Clarence Seedorf', nivel: 'dificil', posicion: 'Centrocampista',
    nacionalidad: { pais: 'Países Bajos', bandera: '🇳🇱' }, nacimiento: 1976, seleccion: { pais: 'Países Bajos', partidos: 87 },
    trayectoria: [
      { club: 'ajax', desde: 1992, hasta: 1995 },
      { club: 'sampdoria', desde: 1995, hasta: 1996 },
      { club: 'real-madrid', desde: 1996, hasta: 2000 },
      { club: 'inter', desde: 2000, hasta: 2002 },
      { club: 'milan', desde: 2002, hasta: 2012 },
      { club: 'botafogo', desde: 2012, hasta: 2014 },
    ],
    dato: 'Ganó la Copa de Europa con tres clubes distintos: Ajax, Real Madrid y Milan.',
  },

  // ── Leyenda ──
  {
    id: 'laudrup', nombre: 'Michael Laudrup', nivel: 'leyenda', posicion: 'Centrocampista',
    nacionalidad: { pais: 'Dinamarca', bandera: '🇩🇰' }, nacimiento: 1964, seleccion: { pais: 'Dinamarca', partidos: 104 },
    trayectoria: [
      { club: 'brondby', desde: 1982, hasta: 1983 },
      { club: 'juventus', desde: 1983, hasta: 1989 },
      { club: 'lazio', desde: 1983, hasta: 1985, cedido: true },
      { club: 'barcelona', desde: 1989, hasta: 1994 },
      { club: 'real-madrid', desde: 1994, hasta: 1996 },
      { club: 'vissel-kobe', desde: 1996, hasta: 1997 },
      { club: 'ajax', desde: 1997, hasta: 1998 },
    ],
    dato: 'Ganó la Liga con el Barcelona y, justo después, con el Real Madrid.',
  },
  {
    id: 'stoichkov', nombre: 'Hristo Stoichkov', nivel: 'leyenda', posicion: 'Delantero',
    nacionalidad: { pais: 'Bulgaria', bandera: '🇧🇬' }, nacimiento: 1966, seleccion: { pais: 'Bulgaria', partidos: 83 },
    trayectoria: [
      { club: 'cska-sofia', desde: 1985, hasta: 1990 },
      { club: 'barcelona', desde: 1990, hasta: 1995 },
      { club: 'parma', desde: 1995, hasta: 1996 },
      { club: 'barcelona', desde: 1996, hasta: 1998 },
      { club: 'cska-sofia', desde: 1998, hasta: 1998 },
      { club: 'al-nassr', desde: 1998, hasta: 1998 },
      { club: 'kashiwa', desde: 1998, hasta: 1999 },
      { club: 'chicago-fire', desde: 2000, hasta: 2002 },
      { club: 'dc-united', desde: 2003, hasta: 2003 },
    ],
    dato: 'Ganó el Balón de Oro en 1994, el año en que Bulgaria fue cuarta en el Mundial.',
  },
  {
    id: 'hierro', nombre: 'Fernando Hierro', nivel: 'leyenda', posicion: 'Defensa',
    nacionalidad: ESP, nacimiento: 1968, seleccion: { pais: 'España', partidos: 89 },
    trayectoria: [
      { club: 'valladolid', desde: 1987, hasta: 1989 },
      { club: 'real-madrid', desde: 1989, hasta: 2003 },
      { club: 'al-rayyan', desde: 2003, hasta: 2004 },
      { club: 'bolton', desde: 2004, hasta: 2005 },
    ],
    dato: 'Siendo defensa, marcó 29 goles con la selección española.',
  },
  {
    id: 'mendieta', nombre: 'Gaizka Mendieta', nivel: 'leyenda', posicion: 'Centrocampista',
    nacionalidad: ESP, nacimiento: 1974, seleccion: { pais: 'España', partidos: 40 },
    trayectoria: [
      { club: 'castellon', desde: 1991, hasta: 1992 },
      { club: 'valencia', desde: 1992, hasta: 2001 },
      { club: 'lazio', desde: 2001, hasta: 2003 },
      { club: 'barcelona', desde: 2002, hasta: 2003, cedido: true },
      { club: 'middlesbrough', desde: 2003, hasta: 2008 },
    ],
    dato: 'Su fichaje por la Lazio en 2001 fue uno de los traspasos más caros de su época.',
  },
];

// Aspecto de cada avatar (dibujo, no retrato): tono de piel 0-5 (de claro a oscuro), peinado,
// color de pelo, barba y cinta. Solo se ve en los cromos, que se consiguen al acertar al jugador.
const ASPECTO = {
  iniesta: { piel: 0, pelo: 'rapado', colorPelo: 'castano', barba: 'sombra', cabeza: 3 },
  casillas: { piel: 1, pelo: 'corto', colorPelo: 'castano-oscuro', barba: 'sombra', cabeza: 2 },
  torres: { piel: 0, pelo: 'corto', colorPelo: 'rubio', barba: 'ninguna', cabeza: 1 },
  ronaldinho: { piel: 4, pelo: 'melena', colorPelo: 'negro', barba: 'ninguna', cinta: true, cabeza: 3 },
  villa: { piel: 1, pelo: 'corto', colorPelo: 'negro', barba: 'perilla', cabeza: 1 },
  henry: { piel: 4, pelo: 'rapado', colorPelo: 'negro', barba: 'ninguna', cabeza: 3 },
  figo: { piel: 1, pelo: 'tupe', colorPelo: 'castano-oscuro', barba: 'sombra', cabeza: 2 },
  ibrahimovic: { piel: 1, pelo: 'largo-coleta', colorPelo: 'negro', barba: 'corta', cabeza: 3 },
  pirlo: { piel: 1, pelo: 'melena', colorPelo: 'castano-oscuro', barba: 'poblada', cabeza: 3 },
  forlan: { piel: 0, pelo: 'melena', colorPelo: 'rubio', barba: 'ninguna', cinta: true, cabeza: 1 },
  joaquin: { piel: 1, pelo: 'rizado', colorPelo: 'castano-oscuro', barba: 'ninguna', cabeza: 1 },
  seedorf: { piel: 4, pelo: 'rapado', colorPelo: 'negro', barba: 'perilla', cabeza: 2 },
  laudrup: { piel: 0, pelo: 'corto', colorPelo: 'castano', barba: 'ninguna', cabeza: 1 },
  stoichkov: { piel: 1, pelo: 'corto', colorPelo: 'negro', barba: 'ninguna', cabeza: 2 },
  hierro: { piel: 1, pelo: 'corto', colorPelo: 'negro', barba: 'sombra', cabeza: 2 },
  mendieta: { piel: 0, pelo: 'melena', colorPelo: 'rubio', barba: 'ninguna', cabeza: 3 },
};
for (const j of JUGADORES) j.avatar = ASPECTO[j.id] || null;

// Nombres para el autocompletado (incluye a los de arriba y otros muchos para que no sea obvio).
import { NOMBRES_EXTRA } from './nombres-extra.js';

export const NOMBRES_BUSCADOR = [
  ...JUGADORES.map((j) => j.nombre),
  ...NOMBRES_EXTRA,
  'Xavi Hernández', 'Carles Puyol', 'Gerard Piqué', 'Sergio Busquets', 'Xabi Alonso', 'Cesc Fàbregas',
  'David Silva', 'Santi Cazorla', 'Marcos Senna', 'Raúl González', 'Guti', 'Míchel Salgado', 'Fernando Morientes',
  'Juan Carlos Valerón', 'Fran', 'Raúl Tamudo', 'Pep Guardiola', 'Luis Enrique', 'Andoni Zubizarreta',
  'José Mari Bakero', 'Emilio Butragueño', 'Míchel González', 'Lionel Messi', 'Cristiano Ronaldo', 'Ronaldo Nazário',
  'Rivaldo', 'Romário', 'Bebeto', 'Roberto Carlos', 'Kaká', 'Zinedine Zidane', 'David Beckham', 'Andriy Shevchenko',
  'Alessandro Del Piero', 'Francesco Totti', 'Paolo Maldini', 'Fabio Cannavaro', 'Gianluigi Buffon', 'Alessandro Nesta',
  "Samuel Eto'o", 'Deco', 'Pablo Aimar', 'Roberto Ayala', 'Claude Makélélé', 'Brian Laudrup', 'Patrick Kluivert',
  'Marc Overmars', 'Dennis Bergkamp', 'Ruud van Nistelrooy', 'Ruud Gullit', 'Frank Rijkaard', 'Marco van Basten',
  'Ronald Koeman', 'Predrag Mijatović', 'Davor Šuker', 'Robert Prosinečki', 'Gheorghe Hagi', 'Luis Suárez',
  'Sergio Ramos', 'Diego Simeone', 'Kiko Narváez', 'Juan Román Riquelme', 'Mario Kempes', 'Rafael Márquez',
  'Javier Zanetti', 'Hernán Crespo', 'Gabriel Batistuta', 'Wesley Sneijder', 'Arjen Robben', 'Frank Lampard',
  'Steven Gerrard', 'Wayne Rooney', 'Michael Owen', 'Didier Drogba', 'Yaya Touré', 'Dani Alves', 'Eric Abidal',
  'Lilian Thuram', 'Patrick Vieira', 'Robert Pirès', 'Nicolas Anelka', 'Karim Benzema', 'Antoine Griezmann',
  'Diego Costa', 'Radamel Falcao', 'Sergio Agüero', 'Iván de la Peña', 'Albert Celades', 'Gaizka Toquero',
  'Rubén Baraja', 'Vicente Rodríguez', 'Santiago Cañizares', 'Roberto Soldado', 'Juan Mata', 'Pedro Rodríguez',
];
