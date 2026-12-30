// Catálogo de logros (nombres gamberros de fútbol). `metrica` debe existir en las métricas del
// adaptador (mock: metricas() de mock.js; servidor: futrack._metricas + las del álbum que añade la API).
// `categoria` agrupa la vitrina y `grado` (bronce · plata · oro · leyenda) da el color del escudo, como los cromos.
// El orden de la lista es el de la vitrina. Para añadir uno: una línea aquí y su fila en futrack.logros.

export const CATEGORIAS = [
  { id: 'retos', nombre: 'Retos diarios', icono: 'goal' },
  { id: 'rachas', nombre: 'Rachas', icono: 'flame' },
  { id: 'album', nombre: 'Álbum de cromos', icono: 'layers-cromos' },
  { id: 'club', nombre: 'Mi club y ligas', icono: 'shirt' },
  { id: 'carrera', nombre: 'Modo carrera', icono: 'user' },
  { id: 'secretas', nombre: 'Secretas', icono: 'sparkle' },
];

export const GRADOS = { bronce: 'Bronce', plata: 'Plata', oro: 'Oro', leyenda: 'Leyenda' };

const L = (categoria, grado, id, nombre, descripcion, metrica, umbral, icono, secreta = false) => ({
  id, nombre, descripcion, metrica, umbral, icono, categoria, grado, ...(secreta ? { secreta: true } : {}),
});

export const LOGROS = [
  L('retos', 'bronce', 'debut', 'Debut con gol', 'Acierta tu primer reto.', 'aciertos', 1, 'goal'),
  L('retos', 'bronce', 'descuento', 'Gol en el descuento', 'Acierta en el último intento.', 'en_el_descuento', 1, 'clock'),
  L('retos', 'plata', 'primera', 'Ojo de ojeador', 'Acierta un reto al primer intento.', 'a_la_primera', 1, 'target'),
  L('retos', 'plata', 'dificil', 'Ratón de hemeroteca', 'Acierta un reto Difícil.', 'aciertos_dificil', 1, 'book-open'),
  L('retos', 'plata', 'aciertos_10', 'Fijo en el once', 'Acierta 10 retos.', 'aciertos', 10, 'shirt'),
  L('retos', 'plata', 'jugadas_25', 'Abonado de temporada', 'Juega 25 retos, aciertes o no.', 'partidas_jugadas', 25, 'calendar-check'),
  L('retos', 'plata', 'sin_salir_20', 'Sin chuletas', 'Acierta 20 retos sin salir de la app (cuentan desde el 29 de diciembre).', 'aciertos_sin_salir', 20, 'shield'),
  L('retos', 'oro', 'leyenda', 'Memoria de Teletexto', 'Acierta un reto Leyenda.', 'aciertos_leyenda', 1, 'crown'),
  L('retos', 'oro', 'poker', 'Póker de ases', 'Acierta al menos un reto de cada nivel.', 'niveles_acertados', 4, 'star'),
  L('retos', 'oro', 'primera_5', 'Ojo de halcón', 'Acierta 5 retos al primer intento.', 'a_la_primera', 5, 'target'),
  L('retos', 'oro', 'leyenda_primera', 'Esto lo sabía mi padre', 'Acierta 5 retos Leyenda al primer intento (cuentan desde el 29 de diciembre).', 'leyenda_a_la_primera', 5, 'crown'),
  L('retos', 'oro', 'aciertos_50', 'Bota de oro', 'Acierta 50 retos.', 'aciertos', 50, 'boot'),
  L('retos', 'leyenda', 'hat_trick', 'Hat-trick de leyendas', 'Acierta tres retos Leyenda.', 'aciertos_leyenda', 3, 'crown'),
  L('retos', 'leyenda', 'aciertos_100', 'Centenario', 'Acierta 100 retos.', 'aciertos', 100, 'trophy'),

  L('rachas', 'bronce', 'racha_3', 'Calentando en la banda', 'Acierta tres días seguidos.', 'mejor_racha', 3, 'flame'),
  L('rachas', 'plata', 'racha_7', 'Imbatible en casa', 'Acierta siete días seguidos.', 'mejor_racha', 7, 'flame'),
  L('rachas', 'oro', 'racha_14', 'Quincena de oro', 'Acierta catorce días seguidos.', 'mejor_racha', 14, 'flame'),
  L('rachas', 'oro', 'racha_30', 'Mes de Pichichi', 'Acierta treinta días seguidos.', 'mejor_racha', 30, 'trophy'),
  L('rachas', 'leyenda', 'racha_100', 'Cien partidos invicto', 'Acierta cien días seguidos.', 'mejor_racha', 100, 'zap'),

  L('album', 'bronce', 'cromo_1', 'Mi primer cromo', 'Consigue tu primer cromo.', 'cromos_distintos', 1, 'layers-cromos'),
  L('album', 'bronce', 'sobre_1', 'Huele a sobre nuevo', 'Abre tu primer sobre sorpresa.', 'sobres', 1, 'package'),
  L('album', 'plata', 'cromos_25', 'Coleccionista de barrio', 'Consigue 25 cromos distintos.', 'cromos_distintos', 25, 'layers-cromos'),
  L('album', 'plata', 'repes_10', '¡Sile, nole!', 'Junta 10 cromos repetidos para cambiar.', 'repetidos', 10, 'repeat'),
  L('album', 'plata', 'pagina_1', 'Página completa', 'Completa la página de un club en el álbum.', 'paginas_completas', 1, 'book-open'),
  L('album', 'plata', 'sobres_10', 'Cliente del quiosco', 'Abre 10 sobres sorpresa.', 'sobres', 10, 'package'),
  L('album', 'plata', 'fichaje_1', 'Mercado de invierno', 'Cierra tu primer fichaje con un equipo de tu liga.', 'fichajes', 1, 'handshake'),
  L('album', 'plata', 'reciclaje_5', 'Contenedor amarillo', 'Recicla cromos 5 veces.', 'reciclajes', 5, 'repeat'),
  L('album', 'oro', 'cromo_leyenda', 'Joya de la colección', 'Consigue un cromo Leyenda.', 'cromos_leyenda', 1, 'sparkle'),
  L('album', 'oro', 'cromos_100', 'Álbum gordo', 'Consigue 100 cromos distintos.', 'cromos_distintos', 100, 'medal'),
  L('album', 'leyenda', 'paginas_5', 'Plantillas de memoria', 'Completa 5 páginas del álbum.', 'paginas_completas', 5, 'book-open'),
  L('album', 'leyenda', 'cromos_250', 'Enciclopedia andante', 'Consigue cromos de 250 futbolistas distintos.', 'cromos_distintos', 250, 'book-open'),

  L('club', 'bronce', 'club', 'Presidente fundador', 'Crea tu propio club.', 'club_creado', 1, 'shield'),
  L('club', 'bronce', 'equipo_1', 'Pizarra táctica', 'Alinea tu primer equipo de la semana.', 'equipos_guardados', 1, 'clipboard'),
  L('club', 'bronce', 'liga_unida', 'Pachanga de los jueves', 'Únete a una liga con amigos.', 'ligas_unidas', 1, 'users'),
  L('club', 'plata', 'liga_creada', 'Tú pones el balón', 'Crea una liga para tus amigos.', 'ligas_creadas', 1, 'flag'),
  L('club', 'plata', 'equipo_8', 'Míster de la casa', 'Alinea tu equipo 8 semanas distintas.', 'equipos_guardados', 8, 'clipboard'),
  L('club', 'bronce', 'jsemana_1', 'Chupando cámara', 'Ten tu primer jugador de la semana.', 'jugadores_semana', 1, 'medal'),
  L('club', 'plata', 'jsemana_5', 'Fábrica de cracks', 'Consigue 5 jugadores de la semana.', 'jugadores_semana', 5, 'medal'),
  L('club', 'oro', 'jsemana_10', 'Balón de Oro de barrio', 'Consigue 10 jugadores de la semana.', 'jugadores_semana', 10, 'medal'),
  L('club', 'oro', 'titulo_1', '¡Alirón!', 'Gana una temporada de liga con tus amigos.', 'titulos', 1, 'trophy'),
  L('club', 'leyenda', 'titulo_3', 'Dinastía', 'Gana tres temporadas de liga.', 'titulos', 3, 'crown'),
  L('club', 'oro', 'maestria', 'Cum laude en banquillos', 'Lleva una habilidad de tu entrenador al nivel 5 y consigue su maestría.', 'maestrias', 1, 'medal'),
  // Partidos de liga (5 dic): con las jornadas ya terminadas (src/logica/logrosLiga.js)
  L('club', 'bronce', 'porteria_1', 'Echar el candado', 'Deja tu portería a cero en un partido de liga.', 'porterias_cero', 1, 'goal'),
  L('club', 'plata', 'remontada_1', 'Remontada de época', 'Gana un partido de liga en el que ibas perdiendo.', 'remontadas', 1, 'repeat'),
  L('club', 'plata', 'goleada_jornada', 'El rodillo', 'Firma la mayor goleada de una jornada de tu liga (ganando por 3 o más).', 'goleadas_jornada', 1, 'flame'),
  L('club', 'oro', 'porteria_10', 'Muro de hormigón', 'Deja tu portería a cero en 10 partidos de liga.', 'porterias_cero', 10, 'shield'),
  L('club', 'oro', 'manita', 'La manita', 'Gana un partido de liga por 5 goles o más.', 'manitas', 1, 'zap'),
  // Logros del 31 dic (elegidos por el usuario): partidos de liga, copa, duelo, quiniela, charlas y amistosos
  L('club', 'bronce', 'amistoso_1', 'Ensayo general', 'Juega un amistoso de viernes.', 'amistosos_jugados', 1, 'shirt'),
  L('club', 'plata', 'hat_trick_equipo', 'Balón a casa', 'Un jugador tuyo marca 3 goles en un partido de liga.', 'hat_tricks', 1, 'boot'),
  L('club', 'plata', 'bocina', 'Sobre la bocina', 'Gana un partido de liga con un gol a partir del minuto 85.', 'goles_bocina', 1, 'clock'),
  L('club', 'plata', 'asistidos_25', 'Tiki-taka', 'Tu equipo marca 25 goles con asistencia en partidos de liga (cuentan desde el 30 de diciembre).', 'goles_asistidos', 25, 'users'),
  L('club', 'plata', 'duelo_1', 'El listo de la clase', 'Gana el duelo de retos de una semana en tu liga.', 'duelos_ganados', 1, 'star'),
  L('club', 'plata', 'charlas_10', 'Partido a partido', 'Da 10 charlas al vestuario.', 'charlas', 10, 'handshake'),
  L('club', 'oro', 'quiniela_exacta', 'El pulpo Paul', 'Acierta el marcador exacto en la quiniela del domingo.', 'quinielas_exactas', 1, 'target'),
  L('club', 'oro', 'invicto_5', 'Aquí no gana nadie', 'Encadena 5 partidos seguidos sin perder en una liga.', 'racha_invicto', 5, 'shield'),
  L('club', 'oro', 'copa_1', 'Rey de copas', 'Gana la Copa de la liga.', 'copas', 1, 'trophy'),

  // Modo carrera (7 dic): métricas de `metricasDeCarrera` en servicio.js, pasadas como extra a la vitrina
  L('carrera', 'bronce', 'carrera_debut', 'Debut en el barro', 'Juega tu primer partido de liga en el modo carrera.', 'carrera_partidos', 1, 'shirt'),
  L('carrera', 'bronce', 'carrera_gol', 'Mi primer gol', 'Marca tu primer gol de liga en el modo carrera.', 'carrera_goles', 1, 'goal'),
  L('carrera', 'plata', 'carrera_momentos_10', 'Sangre fría', 'Gana 10 momentos clave.', 'carrera_momentos', 10, 'target'),
  L('carrera', 'plata', 'carrera_asistencias_10', 'Medio gol es tuyo', 'Da 10 asistencias de liga en el modo carrera.', 'carrera_asistencias', 10, 'handshake'),
  L('carrera', 'plata', 'carrera_partidos_50', 'Fijo para el míster', 'Juega 50 partidos de liga en el modo carrera.', 'carrera_partidos', 50, 'calendar-check'),
  L('carrera', 'plata', 'carrera_especial', 'Tocado por los dioses', 'Desbloquea una habilidad especial de tu futbolista.', 'carrera_especiales', 1, 'sparkle'),
  L('carrera', 'plata', 'carrera_internacional', 'La llamada del seleccionador', 'Juega con tu selección.', 'carrera_internacional', 1, 'flag'),
  L('carrera', 'plata', 'carrera_ascenso', 'Subidón', 'Sube de categoría con tu club.', 'carrera_ascensos', 1, 'trending-up'),
  L('carrera', 'oro', 'carrera_goles_25', 'Killer de vestuario', 'Marca 25 goles de liga en el modo carrera.', 'carrera_goles', 25, 'boot'),
  L('carrera', 'oro', 'carrera_pichichi', 'Pichichi de barrio', 'Sé el máximo goleador de la liga en una temporada.', 'carrera_pichichi', 1, 'target'),
  L('carrera', 'oro', 'carrera_mejor', 'El mejor del vestuario', 'Sé el mejor jugador de tu club en una temporada.', 'carrera_mejor', 1, 'star'),
  L('carrera', 'oro', 'carrera_campeon', '¡Alirón!', 'Gana la liga con tu club.', 'carrera_titulos', 1, 'trophy'),
  L('carrera', 'leyenda', 'carrera_primera', 'De Regional a Primera', 'Llega a Primera con tu club.', 'carrera_primera', 1, 'crown'),
  L('secretas', 'plata', 'madrugada', 'Partido de madrugada', 'Acierta un reto entre las 0:00 y las 6:00.', 'de_madrugada', 1, 'moon', true),
  L('secretas', 'plata', 'fiestas', 'Turrón y fútbol', 'Acierta el reto de Nochebuena, Navidad, Nochevieja, Año Nuevo o Reyes.', 'de_fiesta', 1, 'star', true),
  L('secretas', 'oro', 'rarezas', 'Del bronce a la leyenda', 'Ten un cromo de cada rareza: bronce, plata, oro y leyenda.', 'rarezas_distintas', 4, 'medal', true),
  L('secretas', 'oro', 'uno_menos', 'Con uno menos', 'Gana un partido de liga con un expulsado.', 'victorias_con_roja', 1, 'flame', true),
  L('secretas', 'bronce', 'consuelo_5', 'El que no se consuela', 'Junta 5 cromos de consolación.', 'consuelos', 5, 'package', true),
];
