// PÁGINA DE PRUEBA TEMPORAL (6 dic, a petición del usuario: «una página de test con un partido fake y luego borramos
// esa url»). Ruta #/prueba-partido. Un partido inventado, simulado en el móvil (no toca el servidor ni la base), para
// ver el directo con los rótulos INICIO / GOL / FINAL, los sonidos, el plan B, el marcaje, el árbitro y las lesiones.
// Para quitarla: borrar este archivo, la ruta en main.js y la opción `prueba` de DirectoScreen.
import { simularPartido } from '../logica/liga.js';
import { arbitroDe } from '../logica/condiciones.js';

const ATR = { POR: { ataque: 15, creacion: 45, defensa: 55, porteria: 88 }, DEF: { ataque: 55, creacion: 62, defensa: 90, porteria: 10 },
  MC: { ataque: 76, creacion: 88, defensa: 70, porteria: 10 }, DEL: { ataque: 92, creacion: 74, defensa: 42, porteria: 10 } };
const SITIOS = ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'];
const RAREZAS = ['bronce', 'plata', 'oro', 'plata', 'bronce', 'oro', 'leyenda'];
const NOMBRES = {
  local: ['Toni Prats', 'Marc Soler', 'Dani Ferrer', 'Pau Roca', 'Jordi Vila', 'Álex Puig', 'Sergi Mas', 'Iván Gil', 'Rubén Sanz'],
  visitante: ['Hugo Lara', 'Óscar Peña', 'Raúl Cano', 'Mario Vega', 'Diego Luna', 'Adrián Mora', 'Nico Ríos', 'Saúl Prieto', 'Eloy Navas'],
};
function equipo(lado, nombre, opciones) {
  const n = NOMBRES[lado]; const l = lado[0];
  const jugador = (i, pos, media) => ({ id: `${l}${i}`, nombre: n[i], pos, posNatural: pos, ataque: ATR[pos].ataque, media, forma: 0, rareza: RAREZAS[i % RAREZAS.length], atributos: { ...ATR[pos] } });
  return { id: lado, nombre, puntuacion: 95, quimica: 10, formacion: '2-3-1', encaje: 65, moral: 55, habilidades: { ataque: 2, defensa: 2 }, ...opciones,
    jugadores: SITIOS.map((pos, i) => jugador(i, pos, i === 6 ? 92 : 84 + (i % 4))), suplentes: [jugador(7, 'DEF', 82), jugador(8, 'DEL', 83)] };
}

/** Datos con la forma de la acción `directo` (partido ya jugado: se ve como repetición). */
export function partidoDePrueba() {
  const local = equipo('local', 'Prueba FC', { tactica: 'posesion', planB: { tactica: 'contra', cuando: 'perdiendo', minuto: 61, encaje: 70 } });
  const visitante = equipo('visitante', 'Ensayo CF', { tactica: 'presion', marcaje: 'v1' });
  // Un partido con goles: se prueban semillas hasta que haya 3 o más, alguno del local y el plan B se active
  let p = null;
  for (let i = 0; i < 200; i += 1) {
    const semilla = `prueba|${Date.now()}|${i}`;
    const condiciones = { estadio: 'normal', nombre: 'Estadio de Pruebas', cesped: { altura: 'normal', riego: 'normal' }, clima: 'lluvia',
      arbitro: { ...arbitroDe(semilla), estilo: 'tarjetero' }, espectadores: 29000, aforo: 30000 };
    p = simularPartido(local, visitante, semilla, condiciones);
    const conTodo = p.hechos.some((h) => h.tipo === 'tactica'); // que salte el plan B (casi siempre se logra)
    if (p.golesLocal + p.golesVisitante >= 3 && p.golesLocal >= 1 && (conTodo || i > 150)) break;
  }
  const vista = (e) => ({ nombre: e.nombre, formacion: e.formacion, tactica: e.tactica, puntuacion: e.puntuacion,
    jugadores: e.jugadores.map(({ atributos, ...j }) => j), suplentes: e.suplentes.map(({ atributos, ...j }) => j) }); // eslint-disable-line no-unused-vars
  const ahora = Date.now();
  return {
    charla: null, liga: { id: 'prueba', nombre: 'Partido de prueba' }, numero: 1, total: 1, semana: '2026-12-07',
    inicio: ahora - 600000, fin: ahora - 300000, ahora, enCurso: false, terminado: true, minuto: 90, descansa: null,
    partidos: [{ ...p, mio: 'local', equipos: { local: vista(local), visitante: vista(visitante) } }],
  };
}
