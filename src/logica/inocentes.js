// Evento de los Santos Inocentes (28 dic 2026, idea del usuario): cromos de broma que NO influyen en el juego. Viven en su
// propia tabla (`inocentes`), aparte de `cromos`, así que no se alinean ni cuentan para álbum, química, fichajes,
// reciclaje, logros o ligas. Solo lo importa servicio.js: los nombres llegan al navegador al abrir el sobre.
//
// Es una inocentada: nada lo anuncia. Quien termina el reto del 28 (Madrid), acierte o falle, recibe tras su cromo y antes
// de sus sobres uno que parece de los de siempre y trae a un personaje al azar. Uno por jugador.

export const DIA_INOCENTES = '2026-12-28';

// datos: [nombre, valor]; un número (0-100) pinta su barra y un texto sale tal cual. mediaLoca: la media cambia cada vez
// que se mira. entera: la ilustración ya trae su marco y su nombre (tools/preparar_inocentes.py carta). sinDibujo: aún no hay ilustración en public/inocentes/<id>.webp, así que ni sale en los sobres ni en la página.
const TODOS = [
  { id: 'carmen-de-mairena', nombre: 'Carmen de Mairena', apodo: 'La Reina del Área', datos: [['Carisma', 99], ['Remate', 'Imprevisible']], entera: true },
  { id: 'laporta', nombre: 'Joan Laporta', apodo: 'El Presidente', datos: [['Negociación', 99], ['Motivación', 95], ['Defensa', 12]], entera: true },
  { id: 'chiquito', nombre: 'Chiquito de la Calzada', apodo: 'El Matador de Málaga', datos: [['Regate', 'Imprevisible'], ['Fintas', 'Imposibles']], entera: true },
  { id: 'torrente', nombre: 'Torrente', apodo: 'El Killer del Bar', datos: [['Entrada', 99], ['Velocidad', 8], ['Polémicas', 100]], entera: true },
  { id: 'el-fary', nombre: 'El Fary', apodo: 'El Torito Guapo', datos: [['Garganta', 99], ['Conducción', 95]], entera: true },
  { id: 'jesulin', nombre: 'Jesulín de Ubrique', apodo: 'El Matador', datos: [['Remate', 'De cabeza'], ['Celebración', 'Taurina']], entera: true },
  { id: 'ramon-garcia', nombre: 'Ramón García', apodo: 'El Rey de la Capa', datos: [['Campanadas', 100], ['Vaquillas', 95], ['Frío', 0]], entera: true },
  { id: 'tamara', nombre: 'Tamara / Yurena', apodo: 'La Diva del Vestuario', datos: [['Estilo', 100], ['Disparo', 'Con espectáculo']], entera: true },
  { id: 'rajoy', nombre: 'Mariano Rajoy', apodo: 'El Registrador del Área', datos: [['Marcha rápida', 99], ['Declaraciones', 'Imprevisibles']], entera: true },
  { id: 'belen-esteban', nombre: 'Belén Esteban', apodo: 'La Princesa del Pueblo', datos: [['Resistencia', 99], ['Carácter', 100]], entera: true },
  { id: 'pocholo', nombre: 'Pocholo', apodo: 'El Rey de la Noche', datos: [['Energía', 'Infinita'], ['Concentración', 2]], entera: true },
  { id: 'kiko-matamoros', nombre: 'Kiko Matamoros', apodo: 'El Veterano', datos: [['Experiencia', 99], ['Recuperación', 5]], entera: true },
  { id: 'paquirrin', nombre: 'Paquirrín', apodo: 'El Talento Oculto', datos: [['Media', 'De 1 a 99']], mediaLoca: true, entera: true },
  { id: 'chuck-norris', nombre: 'Chuck Norris', apodo: 'El Ranger del Área', datos: [['Patada giratoria', 100], ['Miedo', 0]], entera: true },
  { id: 'nicolas-cage', nombre: 'Nicolas Cage', apodo: 'El Actor del Área Chica', datos: [['Piscinazos', 99], ['Intensidad', 100], ['Discreción', 1]], entera: true },
  { id: 'tomas-roncero', nombre: 'Tomás Roncero', apodo: 'El Vikingo de la Grada', datos: [['Madridismo', 100], ['Remontadas', 99], ['Objetividad', 1]], entera: true },
  { id: 'jota-jota-jordi', nombre: 'Jota Jota Jordi', apodo: 'El Culé del Plató', datos: [['Barcelonismo', 100], ['Volumen', 99], ['Calma', 2]], entera: true },
  { id: 'cristobal-soria', nombre: 'Cristóbal Soria', apodo: 'El Delegado del Área', datos: [['Sevillismo', 100], ['Señalar', 99], ['Silencio', 0]], entera: true },
  { id: 'tebas', nombre: 'Javier Tebas', apodo: 'El Patrón de los Horarios', datos: [['Control económico', 99], ['Partidos en lunes', 100], ['Fichajes', 'Denegados']], entera: true },
  { id: 'fernando-esteso', nombre: 'Fernando Esteso', apodo: 'El Galán del Destape', datos: [['Labia', 99], ['Bellotas', 100], ['Marcaje', 'Muy de cerca']], entera: true },
];

export const PERSONAJES = TODOS.filter((p) => !p.sinDibujo).map((p, i) => ({ ...p, numero: i + 1 }));

/** El personaje del sobre: uno al azar, todos con la misma probabilidad. */
export const personajeAlAzar = () => PERSONAJES[Math.floor(Math.random() * PERSONAJES.length)].id;
export const personaje = (id) => PERSONAJES.find((p) => p.id === id) || null;

/** Página del álbum: el conseguido con su ficha y los demás solo con el número. */
export function paginaInocentes(id) {
  const cartas = PERSONAJES.map((p) => (p.id === id ? p : { numero: p.numero }));
  return { cartas, tengo: cartas.filter((c) => c.id).length, total: cartas.length };
}
