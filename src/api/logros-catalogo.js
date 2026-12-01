// Catálogo de medallas (nombres gamberros de fútbol). `metrica` debe existir en las métricas del
// adaptador (mock: calcularStats()._metricas; servidor: misma lista).
export const LOGROS = [
  { id: 'debut', nombre: 'Debut con gol', descripcion: 'Acierta tu primer reto.', metrica: 'aciertos', umbral: 1, icono: 'goal' },
  { id: 'racha_3', nombre: 'Calentando en la banda', descripcion: 'Acierta tres días seguidos.', metrica: 'mejor_racha', umbral: 3, icono: 'flame' },
  { id: 'racha_7', nombre: 'Imbatible en casa', descripcion: 'Acierta siete días seguidos.', metrica: 'mejor_racha', umbral: 7, icono: 'flame' },
  { id: 'racha_14', nombre: 'Quincena de oro', descripcion: 'Acierta catorce días seguidos.', metrica: 'mejor_racha', umbral: 14, icono: 'flame' },
  { id: 'racha_30', nombre: 'Mes de Pichichi', descripcion: 'Acierta treinta días seguidos.', metrica: 'mejor_racha', umbral: 30, icono: 'trophy' },
  { id: 'primera', nombre: 'Ojo de ojeador', descripcion: 'Acierta un reto al primer intento.', metrica: 'a_la_primera', umbral: 1, icono: 'target' },
  { id: 'descuento', nombre: 'Gol en el descuento', descripcion: 'Acierta en el último intento.', metrica: 'en_el_descuento', umbral: 1, icono: 'clock' },
  { id: 'hat_trick', nombre: 'Hat-trick de leyendas', descripcion: 'Acierta tres retos Leyenda.', metrica: 'aciertos_leyenda', umbral: 3, icono: 'goal' },
  { id: 'poker', nombre: 'Póker de ases', descripcion: 'Acierta al menos un reto de cada nivel.', metrica: 'niveles_acertados', umbral: 4, icono: 'crown' },
  { id: 'dificil', nombre: 'Ratón de hemeroteca', descripcion: 'Acierta un reto Difícil.', metrica: 'aciertos_dificil', umbral: 1, icono: 'trophy' },
  { id: 'leyenda', nombre: 'Memoria de Teletexto', descripcion: 'Acierta un reto Leyenda.', metrica: 'aciertos_leyenda', umbral: 1, icono: 'crown' },
  { id: 'madrugada', nombre: 'Partido de madrugada', descripcion: 'Acierta un reto entre las 0:00 y las 6:00.', metrica: 'de_madrugada', umbral: 1, icono: 'moon', secreta: true },
];
