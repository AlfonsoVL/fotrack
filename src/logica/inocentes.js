// Evento de los Santos Inocentes (28 dic 2026, idea del usuario): cromos de broma que NO influyen en el juego. Viven en su
// propia tabla (`inocentes`), aparte de `cromos`, así que no se alinean ni cuentan para álbum, química, fichajes,
// reciclaje, logros o ligas. Solo lo importa servicio.js: los nombres llegan al navegador al abrir los sobres.
//
// Es una inocentada: nada lo anuncia. Quien acierta el reto del 28 (Madrid) recibe antes de sus sobres uno que parece de los
// de siempre y trae a todos los personajes. Uno por jugador.

export const DIA_INOCENTES = '2026-12-28';

// datos: [nombre, valor]; un número (0-100) pinta su barra y un texto sale tal cual. mediaLoca: la media cambia cada vez
// que se mira. sinDibujo: aún no hay ilustración en public/inocentes/<id>.webp (sale una silueta).
export const PERSONAJES = [
  { id: 'carmen-de-mairena', nombre: 'Carmen de Mairena', apodo: 'La Reina del Área', datos: [['Carisma', 99], ['Remate', 'Imprevisible']] },
  { id: 'laporta', nombre: 'Joan Laporta', apodo: 'El Presidente', datos: [['Negociación', 99], ['Motivación', 95], ['Defensa', 12]] },
  { id: 'chiquito', nombre: 'Chiquito de la Calzada', apodo: 'El Matador de Málaga', datos: [['Regate', 'Imprevisible'], ['Fintas', 'Imposibles']] },
  { id: 'torrente', nombre: 'Torrente', apodo: 'El Killer del Bar', datos: [['Entrada', 99], ['Velocidad', 8], ['Polémicas', 100]] },
  { id: 'el-fary', nombre: 'El Fary', apodo: 'El Torito Guapo', datos: [['Garganta', 99], ['Conducción', 95]] },
  { id: 'jesulin', nombre: 'Jesulín de Ubrique', apodo: 'El Matador', datos: [['Remate', 'De cabeza'], ['Celebración', 'Taurina']] },
  { id: 'ramon-garcia', nombre: 'Ramón García', apodo: 'El Rey de la Capa', datos: [['Campanadas', 100], ['Vaquillas', 95], ['Frío', 0]] },
  { id: 'la-turuta', nombre: 'La Turuta', apodo: 'La Jefa de la Grada', datos: [['Marcaje', 99], ['Paciencia', 3]] },
  { id: 'tamara', nombre: 'Tamara / Yurena', apodo: 'La Diva del Vestuario', datos: [['Estilo', 100], ['Disparo', 'Con espectáculo']] },
  { id: 'el-risitas', nombre: 'El Risitas', apodo: 'El Cuñado del Gol', datos: [['Risa', 100], ['Seriedad', 0]] },
  { id: 'rajoy', nombre: 'Mariano Rajoy', apodo: 'El Registrador del Área', datos: [['Marcha rápida', 99], ['Declaraciones', 'Imprevisibles']] },
  { id: 'arevalo', nombre: 'Arévalo', apodo: 'El Rey del Casete', datos: [['Chistes', 99], ['Silencio', 4]] },
  { id: 'belen-esteban', nombre: 'Belén Esteban', apodo: 'La Princesa del Pueblo', datos: [['Resistencia', 99], ['Carácter', 100]], sinDibujo: true },
  { id: 'pocholo', nombre: 'Pocholo', apodo: 'El Rey de la Noche', datos: [['Energía', 'Infinita'], ['Concentración', 2]], sinDibujo: true },
  { id: 'kiko-matamoros', nombre: 'Kiko Matamoros', apodo: 'El Veterano', datos: [['Experiencia', 99], ['Recuperación', 5]], sinDibujo: true },
  { id: 'paquirrin', nombre: 'Paquirrín', apodo: 'El Talento Oculto', datos: [['Media', 'De 1 a 99']], mediaLoca: true, sinDibujo: true },
];

const huella = (t) => { let x = 0x811c9dc5; for (const c of t) { x ^= c.charCodeAt(0); x = Math.imul(x, 0x01000193) >>> 0; } return x; };

/** Personajes del sobre: todos, en un orden propio de cada jugador (el primero es el que sale con la animación). */
export function contenidoSobre(jugador) {
  return PERSONAJES.map((p) => p.id).sort((a, b) => huella(`${jugador}|${a}`) - huella(`${jugador}|${b}`) || a.localeCompare(b));
}

const POR_ID = new Map(PERSONAJES.map((p, i) => [p.id, { ...p, numero: i + 1 }]));
export const personaje = (id) => POR_ID.get(id) || null;

/** Página del álbum: los conseguidos con su ficha y los demás solo con el número. */
export function paginaInocentes(ids) {
  const mios = new Set(ids);
  const cartas = PERSONAJES.map((p) => (mios.has(p.id) ? personaje(p.id) : { numero: personaje(p.id).numero }));
  return { cartas, tengo: cartas.filter((c) => c.id).length, total: cartas.length };
}
