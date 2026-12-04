// Moral del equipo y charla tras el partido (3 dic). Funciones puras, comunes a la demo y al servidor.
//
// Moral (0-100, empieza en 50 cada temporada y es de cada liga): tras cada partido se acerca un 15 % a 50
// y luego suma el resultado: victoria +8, empate 0, derrota −8; ±3 si el rival era claramente mejor o peor
// (3 o más puntos de diferencia en la puntuación: ganar a uno mejor sube más, perder con uno peor baja más,
// empatar con uno mejor suma 2 y con uno peor resta 2); ±3 por goleada (3 o más goles) y ±3 desde la tercera
// victoria o derrota seguida. Después, la charla del entrenador (si la dio) suma o resta lo que salió.
//
// Efecto en el partido: un 15 % más de ocasiones con la moral a 100 y un 15 % menos a 0 (desde el 4 dic; antes 8 %) (lineal), y cuenta en el
// encaje de la presión alta (manager.js).
//
// Charla: tras cada partido de la temporada (no tras la última jornada), hasta el domingo siguiente a las 20:00.
// Las opciones dependen del resultado; unas son seguras (poco premio) y otras arriesgadas (salen bien o mal según
// una semilla fija por liga, semana, equipo y opción). Gestión de vestuario: +6 % de probabilidad de que salga
// bien por nivel, lo positivo ×(1 + 0,1·nivel) y lo negativo ×(1 − 0,15·nivel).

export const MORAL_INICIAL = 50;
export const PUNTOS_RESULTADO = { V: 8, E: 0, D: -8 };

const limitar = (m) => Math.max(0, Math.min(100, Math.round(m)));

export function estadoMoral(m) {
  if (m >= 80) return { id: 'nubes', nombre: 'Por las nubes', icono: 'flame' };
  if (m >= 60) return { id: 'alta', nombre: 'Alta', icono: 'arrow-up' };
  if (m >= 41) return { id: 'normal', nombre: 'Normal', icono: 'minus' };
  if (m >= 21) return { id: 'baja', nombre: 'Baja', icono: 'arrow-down' };
  return { id: 'suelos', nombre: 'Por los suelos', icono: 'cloud-rain' };
}

/** Multiplicador de ocasiones por la moral: 0,92 a 1,08. */
export const factorMoral = (m) => 1 + (0.3 * ((m ?? MORAL_INICIAL) - 50)) / 100; // ±15 % (4 dic; antes ±8 % y apenas se notaba)

/** Lo que cambia la moral un resultado (sin la charla). ctx = { resultado: 'V'|'E'|'D', gf, gc, diferencia (mi puntuación − la del rival), racha }. */
export function deltaResultado({ resultado, gf, gc, diferencia = 0, racha = 1 }) {
  let d = PUNTOS_RESULTADO[resultado];
  const rivalMejor = diferencia <= -3; const rivalPeor = diferencia >= 3;
  if (resultado === 'V' && rivalMejor) d += 3;
  if (resultado === 'D' && rivalPeor) d -= 3;
  if (resultado === 'E') d += rivalMejor ? 2 : rivalPeor ? -2 : 0;
  if (Math.abs(gf - gc) >= 3) d += resultado === 'V' ? 3 : -3;
  if (racha >= 3 && resultado !== 'E') d += resultado === 'V' ? 3 : -3;
  return d;
}

/**
 * Moral de `jugador` en una liga a partir de las jornadas jugadas de la temporada (ordenadas) y sus charlas.
 * charlas = { semana: { opcion, efecto } }. Devuelve { valor, pasos }: un paso por partido con la moral antes,
 * tras el resultado (`tras`) y al final (`despues`, con la charla), y el contexto para la charla.
 */
// Igual que RESCATE.moral en rescate.js (no se importa para no cerrar un ciclo con liga.js)
export const CONJURA = 5;

export function historialMoral(jornadas, jugador, charlas = {}, conjuras = []) {
  let m = MORAL_INICIAL;
  let racha = 0; let ultimo = null;
  const pasos = [];
  for (const j of jornadas) {
    const p = (j.partidos || []).find((x) => x.local === jugador || x.visitante === jugador);
    if (!p) continue;
    const lado = p.local === jugador ? 'local' : 'visitante';
    const otro = lado === 'local' ? 'visitante' : 'local';
    const gf = lado === 'local' ? p.golesLocal : p.golesVisitante;
    const gc = lado === 'local' ? p.golesVisitante : p.golesLocal;
    const resultado = gf > gc ? 'V' : gf < gc ? 'D' : 'E';
    racha = resultado === ultimo ? racha + 1 : 1; ultimo = resultado;
    const diferencia = (p.equipos?.[lado]?.puntuacion ?? 0) - (p.equipos?.[otro]?.puntuacion ?? 0);
    const antes = m;
    const tras = limitar(MORAL_INICIAL + (m - MORAL_INICIAL) * 0.85 + deltaResultado({ resultado, gf, gc, diferencia, racha }));
    const charla = charlas[j.semana] || null;
    m = limitar(tras + (charla?.efecto || 0));
    // Sobre de rescate (4 dic): 2 jornadas seguidas último → «el vestuario se conjura» (+5, RESCATE.moral en rescate.js)
    const conjura = conjuras.includes(j.semana) ? CONJURA : 0;
    m = limitar(m + conjura);
    const expulsado = (p.hechos || []).some((x) => x.tipo === 'roja' && x.equipo === lado);
    const tacticas = p.tacticas || {};
    pasos.push({
      semana: j.semana, numero: j.numero, total: j.total, antes, tras, despues: m, charla, conjura,
      contexto: { resultado, gf, gc, diferencia, racha, expulsado, rival: p.equipos?.[otro]?.nombre || 'el rival',
        pizarra: tacticas[lado] && tacticas[otro] ? pizarra(tacticas[lado], tacticas[otro]) : 0 },
    });
  }
  return { valor: m, pasos };
}

// Para no importar manager.js aquí (evita ciclos): presión > posesión > autobús > contra > presión.
const GANA = { presion: 'posesion', posesion: 'autobus', autobus: 'contra', contra: 'presion' };
const pizarra = (a, b) => (GANA[a] === b ? 1 : GANA[b] === a ? -1 : 0);

// ── Charlas ──
// tipo: 'segura' (rango de efecto) o 'arriesgada' (probabilidad de salir bien; bien = +x, mal = −y).
const CHARLAS = {
  V: [
    { id: 'elogiar', titulo: 'Felicitar al grupo', frase: 'Hoy habéis estado enormes. Disfrutadlo, os lo habéis ganado.', tipo: 'segura',
      efecto: (c) => (c.moral >= 80 ? [1, 3] : [3, 6]),
      bien: 'El vestuario lo celebra contigo. Buen ambiente para la semana.', igual: 'Ya estaban en una nube: lo agradecen, sin más.' },
    { id: 'pies', titulo: 'Pies en el suelo', frase: 'Bien, pero aquí no hemos ganado nada todavía.', tipo: 'segura',
      efecto: (c) => (c.moral >= 65 ? [5, 7] : [0, 3]),
      bien: 'Mensaje recibido: nadie se relaja.', igual: 'Asienten, aunque a alguno le habría gustado celebrarlo un poco más.' },
    { id: 'fiesta', titulo: 'Celebrarlo a lo grande', frase: '¡Esta noche invita el míster!', tipo: 'arriesgada',
      probabilidad: (c) => (c.moral >= 75 ? 0.45 : 0.62), premio: 10, castigo: 5,
      bien: 'Noche para el recuerdo: el grupo sale más unido que nunca.', mal: 'Se pasaron de vueltas. El lunes llegaron al entrenamiento con la cabeza en otra parte.' },
  ],
  E: [
    { id: 'valorar', titulo: 'Valorar el punto', frase: 'Un punto es un punto. Seguimos sumando.', tipo: 'segura',
      efecto: (c) => (c.diferencia <= -3 ? [4, 6] : c.diferencia >= 3 ? [0, 1] : [1, 3]),
      bien: 'Contra un rival así, el punto sabe a gloria.', igual: 'Nadie se lo cree del todo: sabían que se podía ganar.' },
    { id: 'exigir', titulo: 'Exigir más', frase: 'Con esto no nos llega. Quiero más hambre.', tipo: 'arriesgada',
      probabilidad: () => 0.55, premio: 8, castigo: 6,
      bien: 'Les has picado el orgullo: entrenan con otra cara.', mal: 'Se lo han tomado como un reproche. Hay caras largas en el vestuario.' },
    { id: 'pasar', titulo: 'Pasar página', frase: 'Olvidadlo. El domingo, otro partido.', tipo: 'segura',
      efecto: () => [0, 2], bien: 'Cabeza fría: ni euforia ni drama.', igual: 'Pasan página. Ni fu ni fa.' },
  ],
  D: [
    { id: 'arropar', titulo: 'Arropar al equipo', frase: 'Cabeza alta. Esto lo sacamos entre todos.', tipo: 'segura',
      efecto: (c) => (c.moral < 35 ? [5, 8] : [3, 5]),
      bien: 'Se sienten respaldados. El golpe duele menos.', igual: 'Lo agradecen, pero la derrota pesa.' },
    { id: 'bronca', titulo: 'Echar una bronca', frase: '¡Así no se puede competir! Esto no se vuelve a repetir.', tipo: 'arriesgada',
      probabilidad: (c) => (c.moral >= 60 ? 0.6 : 0.5), premio: 9, castigo: 9,
      bien: 'Golpe en la mesa: el equipo reacciona y entrena como nunca.', mal: 'La bronca no ha sentado nada bien. Algunos ya no te miran a la cara.' },
    { id: 'culpa', titulo: 'Asumir la culpa', frase: 'La culpa es mía: os planteé mal el partido.', tipo: 'segura',
      efecto: (c) => (c.pizarra < 0 ? [6, 8] : [2, 4]),
      bien: 'Valoran que des la cara, y más cuando la pizarra la ganó el rival.', igual: 'Lo agradecen, aunque saben que en el campo también fallaron.' },
  ],
};
const ARBITRO = { id: 'arbitro', titulo: 'Culpar al árbitro', frase: 'Hoy no hemos perdido nosotros: nos han dejado con uno menos.', tipo: 'segura',
  efecto: () => [3, 5], bien: 'El vestuario cierra filas: todos contra el mundo.', igual: 'Cierran filas, aunque la expulsión fue de los nuestros.' };

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const azar = (semilla) => (hash(semilla) % 10000) / 10000;

/** Opciones de charla para un partido (sin el efecto: se sabe al elegir). ctx = contexto del paso + moral (tras el resultado). */
export function opcionesCharla(ctx) {
  const lista = [...(CHARLAS[ctx.resultado] || [])];
  if (ctx.expulsado && ctx.resultado !== 'V') lista.push(ARBITRO);
  return lista.map(({ id, titulo, frase, tipo }) => ({ id, titulo, frase, riesgo: tipo === 'arriesgada' }));
}

/** Resultado de la charla elegida: { efecto, reaccion, bien }. vestuario = nivel de Gestión de vestuario (0-5). */
export function resolverCharla(opcion, ctx, vestuario = 0, semilla = '') {
  const o = [...(CHARLAS[ctx.resultado] || []), ...(ctx.expulsado && ctx.resultado !== 'V' ? [ARBITRO] : [])].find((x) => x.id === opcion);
  if (!o) return null;
  const x = azar(`${semilla}|${opcion}`);
  const positivo = (n) => Math.round(n * (1 + 0.1 * vestuario));
  const negativo = (n) => Math.round(n * (1 - 0.15 * vestuario));
  if (o.tipo === 'arriesgada') {
    const sale = x < Math.min(0.95, o.probabilidad(ctx) + 0.06 * vestuario);
    return sale ? { efecto: positivo(o.premio), reaccion: o.bien, bien: true } : { efecto: -negativo(o.castigo), reaccion: o.mal, bien: false };
  }
  const [a, b] = o.efecto(ctx);
  const efecto = positivo(a + Math.floor(x * (b - a + 1)));
  return { efecto, reaccion: efecto >= 3 ? o.bien : o.igual, bien: efecto >= 3 };
}

export const titulosCharla = Object.fromEntries([...Object.values(CHARLAS).flat(), ARBITRO].map((o) => [o.id, { titulo: o.titulo, frase: o.frase }]));
