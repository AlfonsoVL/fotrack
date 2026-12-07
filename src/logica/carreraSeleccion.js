// Selecciones del modo carrera (7 dic, a petición del usuario): al crear el futbolista se elige país; según el país es
// más o menos difícil ir convocado. En cada temporada hay dos parones de selecciones (VENTANAS): el primero quita 1
// partido de liga y el segundo 2, así que como mucho se pierden 3. Va convocado quien haya sido de los mejores en las 5
// jornadas anteriores, por su posición (media en su sitio) o por su especialidad (su mejor atributo), contando también
// la forma (nota media) y la categoría del club. A cambio, esas semanas su entrenamiento específico cuenta el doble y
// gana EXPERIENCIA_ESPECIALIDAD en su especialidad por cada partido con la selección.
import { ATRIBUTOS, PESOS, atributosDe, mediaDe } from './carrera.js';

// Lo difícil que es ir convocado: la puntuación (abajo) tiene que llegar al umbral
export const NIVELES_SELECCION = {
  // 8 dic: subidos con la economía nueva (antes 94/88/82/77/72 con bono de categoría hasta +9): con 28 puntos por semana,
  // fácil hacia el final de la 1.ª temporada, asequible en la 2.ª-3.ª, normal en la 3.ª-4.ª, difícil en la 4.ª-5.ª y muy
  // difícil (España, Brasil…) hacia la 6.ª-7.ª, ya en Primera
  elite: { nombre: 'Muy difícil', umbral: 96 },
  alta: { nombre: 'Difícil', umbral: 90 },
  media: { nombre: 'Normal', umbral: 85 },
  baja: { nombre: 'Asequible', umbral: 80 },
  minima: { nombre: 'Fácil', umbral: 75 },
};
const P = (id, nombre, bandera, nivel) => ({ id, nombre, bandera, nivel });
export const PAISES = [
  P('es', 'España', '🇪🇸', 'elite'), P('ar', 'Argentina', '🇦🇷', 'elite'), P('br', 'Brasil', '🇧🇷', 'elite'), P('fr', 'Francia', '🇫🇷', 'elite'),
  P('gb-eng', 'Inglaterra', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'elite'), P('de', 'Alemania', '🇩🇪', 'elite'), P('pt', 'Portugal', '🇵🇹', 'elite'),
  P('it', 'Italia', '🇮🇹', 'alta'), P('nl', 'Países Bajos', '🇳🇱', 'alta'), P('be', 'Bélgica', '🇧🇪', 'alta'), P('hr', 'Croacia', '🇭🇷', 'alta'),
  P('uy', 'Uruguay', '🇺🇾', 'alta'), P('co', 'Colombia', '🇨🇴', 'alta'), P('ma', 'Marruecos', '🇲🇦', 'alta'),
  P('mx', 'México', '🇲🇽', 'media'), P('us', 'Estados Unidos', '🇺🇸', 'media'), P('jp', 'Japón', '🇯🇵', 'media'), P('ch', 'Suiza', '🇨🇭', 'media'),
  P('dk', 'Dinamarca', '🇩🇰', 'media'), P('sn', 'Senegal', '🇸🇳', 'media'), P('ec', 'Ecuador', '🇪🇨', 'media'), P('at', 'Austria', '🇦🇹', 'media'),
  P('pl', 'Polonia', '🇵🇱', 'media'), P('rs', 'Serbia', '🇷🇸', 'media'), P('ng', 'Nigeria', '🇳🇬', 'media'), P('cl', 'Chile', '🇨🇱', 'media'),
  P('se', 'Suecia', '🇸🇪', 'media'), P('no', 'Noruega', '🇳🇴', 'media'), P('tr', 'Turquía', '🇹🇷', 'media'), P('kr', 'Corea del Sur', '🇰🇷', 'media'),
  P('pe', 'Perú', '🇵🇪', 'baja'), P('py', 'Paraguay', '🇵🇾', 'baja'), P('ve', 'Venezuela', '🇻🇪', 'baja'), P('cr', 'Costa Rica', '🇨🇷', 'baja'),
  P('gb-sct', 'Escocia', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 'baja'), P('gb-wls', 'Gales', '🏴󠁧󠁢󠁷󠁬󠁳󠁿', 'baja'), P('ie', 'Irlanda', '🇮🇪', 'baja'), P('gr', 'Grecia', '🇬🇷', 'baja'),
  P('ro', 'Rumanía', '🇷🇴', 'baja'), P('ua', 'Ucrania', '🇺🇦', 'baja'), P('dz', 'Argelia', '🇩🇿', 'baja'), P('eg', 'Egipto', '🇪🇬', 'baja'),
  P('gh', 'Ghana', '🇬🇭', 'baja'), P('cm', 'Camerún', '🇨🇲', 'baja'),
  P('bo', 'Bolivia', '🇧🇴', 'minima'), P('is', 'Islandia', '🇮🇸', 'minima'), P('mt', 'Malta', '🇲🇹', 'minima'), P('lu', 'Luxemburgo', '🇱🇺', 'minima'),
  P('ad', 'Andorra', '🇦🇩', 'minima'), P('gi', 'Gibraltar', '🇬🇮', 'minima'), P('sm', 'San Marino', '🇸🇲', 'minima'),
];
export const PAIS_POR_DEFECTO = 'es';
export const paisDe = (id) => PAISES.find((p) => p.id === id) || PAISES.find((p) => p.id === PAIS_POR_DEFECTO);
export const paisValido = (id) => (PAISES.some((p) => p.id === id) ? id : PAIS_POR_DEFECTO);

// Parones de selecciones: `desde` = primera jornada de liga que se pierde; `partidos` = cuántas seguidas
export const VENTANAS = [
  { id: 'otono', nombre: 'Parón de selecciones', desde: 7, partidos: 1 },
  { id: 'primavera', nombre: 'Doble parón de selecciones', desde: 13, partidos: 2 },
];
export const JORNADAS_EVALUADAS = 5; // las anteriores al parón
export const MIN_PARTIDOS = 3; // jugados (titular o saliendo) entre esas 5: «de los mejores varias jornadas»
export const PESO_FORMA = 4; // puntos de puntuación por cada punto de nota media por encima o por debajo de la normal de su puesto
// Nota normal de cada demarcación (medida en temporadas simuladas): al portero y a los defensas les suben las porterías a
// cero y las paradas, así que se les compara con lo suyo
export const NOTA_REFERENCIA = { POR: 7.9, DFC: 7.1, LAT: 6.8, MCD: 6.6, MC: 6.5, EXT: 6.7, MCO: 6.6, DC: 6.9 };
export const BONO_DIVISION = { 4: 0, 3: 2, 2: 4, 1: 6 }; // los seleccionadores miran más a las categorías de arriba
export const DESCUENTO_ESPECIALIDAD = 10; // la vía de la especialidad pide destacar mucho en un atributo
export const FACTOR_ENTRENO = 2; // el entrenamiento específico de la semana con la selección cuenta el doble
export const EXPERIENCIA_ESPECIALIDAD = 2; // y suma esto en su especialidad por partido convocado

/** Ventana del parón al que pertenece la jornada `numero` (o null) y si es su primera jornada. */
export function ventanaDe(numero) {
  for (const v of VENTANAS) if (numero >= v.desde && numero < v.desde + v.partidos) return { ...v, primera: numero === v.desde, indice: numero - v.desde + 1 };
  return null;
}
/** Próximo parón desde la jornada `numero` (incluida), o null. */
export const proximaVentana = (numero) => VENTANAS.find((v) => v.desde + v.partidos - 1 >= numero) || null;

/** Especialidad: el atributo más alto de los que cuentan en su posición (con empate, el que más pesa). */
export function especialidadDe(posicion, mejoras) {
  const a = atributosDe(posicion, mejoras); const w = PESOS[posicion] || PESOS.MC;
  return Object.keys(w).filter((x) => w[x] >= 0.1).sort((x, y) => a[y] - a[x] || w[y] - w[x] || ATRIBUTOS.indexOf(x) - ATRIBUTOS.indexOf(y))[0];
}

/**
 * Puntuación ante el seleccionador: la mejor de las dos vías.
 * - Posición: media en su posición + forma + categoría.
 * - Especialidad: su mejor atributo − DESCUENTO_ESPECIALIDAD + forma + categoría.
 * forma = PESO_FORMA × (nota media − la normal de su demarcación). Sin MIN_PARTIDOS jugados no hay convocatoria.
 */
export function puntuacionSeleccion({ posicion, mejoras, nota, pj, division }) {
  const a = atributosDe(posicion, mejoras); const media = mediaDe(posicion, a);
  const esp = especialidadDe(posicion, mejoras);
  const forma = nota == null ? 0 : Math.round(PESO_FORMA * (nota - (NOTA_REFERENCIA[posicion] ?? 6.7)) * 10) / 10;
  const bono = BONO_DIVISION[division] ?? 0;
  const viaPosicion = Math.round((media + forma + bono) * 10) / 10;
  const viaEspecialidad = Math.round((a[esp] - DESCUENTO_ESPECIALIDAD + forma + bono) * 10) / 10;
  return { media, especialidad: esp, valorEspecialidad: a[esp], forma, bono, viaPosicion, viaEspecialidad,
    puntuacion: Math.max(viaPosicion, viaEspecialidad), via: viaEspecialidad > viaPosicion ? 'especialidad' : 'posicion', pj: pj || 0, nota: nota ?? null, suficientes: (pj || 0) >= MIN_PARTIDOS };
}

/**
 * Convocatoria del parón que empieza en `ventana.desde`: { ref: { pais, puntuacion, via, especialidad } } con los que
 * llegan al umbral de su país. `jugadores` = estadisticasCarrera(partidos de las 5 jornadas anteriores).jugadores;
 * `excluir` = refs que no pueden ir (lesionados).
 */
export function convocatoria(humanos, jugadores, division, excluir = new Set()) {
  const candidatos = [];
  for (const x of humanos) {
    if (excluir.has(x.ref)) continue;
    const t = jugadores[x.ref] || {};
    const p = puntuacionSeleccion({ posicion: x.posicion, mejoras: x.mejoras, nota: t.nota, pj: t.pj, division });
    const pais = paisDe(x.pais);
    if (p.suficientes && p.puntuacion >= NIVELES_SELECCION[pais.nivel].umbral) candidatos.push({ ref: x.ref, posicion: x.posicion, pais: pais.id, puntuacion: p.puntuacion, via: p.via, especialidad: p.especialidad });
  }
  // «De los mejores en su posición»: de un mismo club, como mucho uno por país y demarcación (el de más puntuación)
  const out = {}; const tomados = new Set();
  for (const c of candidatos.sort((a, b) => b.puntuacion - a.puntuacion || a.ref.localeCompare(b.ref))) {
    const k = `${c.pais}|${c.posicion}`; if (tomados.has(k)) continue;
    tomados.add(k); out[c.ref] = { pais: c.pais, puntuacion: c.puntuacion, via: c.via, especialidad: c.especialidad };
  }
  return out;
}
