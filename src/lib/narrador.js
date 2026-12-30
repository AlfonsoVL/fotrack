// Voz del narrador (13 dic, a petición del usuario; audios suyos hechos en ElevenLabs): una frase al azar al empezar
// el partido en directo, en cada gol y al final. `rotulo()` llama a `narrar(tipo)` en los tres momentos; para añadir
// frases, poner el archivo en `public/narrador/` y su ruta en `FRASES`.
// Frases de marcador (13 dic, a petición del usuario): tras la frase del gol, otra según lo que cambia el gol
// (`jugadaMarcador`: se adelanta, empata, da la vuelta o gol decisivo), seguidas con `narrarGol(jugada)`.
// Un archivo que falta (404 o que no se puede decodificar) se apunta en `faltan` y se elige otro de su lista: así se
// pueden listar en `FRASES` audios que aún no se han subido sin que un gol se quede callado.
// Ocasiones (14 dic, a petición del usuario): paradas del portero y balones al palo (de jugada, falta directa o
// penalti) tienen su frase (`ocasionDe` + `narrarOcasion`); los tiros fuera, córners y tiros tapados, no.
// Últimos minutos (21 dic): entre el 86' y el 89', si van empatados o a un gol, una frase de tensión (`finalApretado`).
// Intro hablada (14 dic, decidido con el usuario: frases grabadas por situación, sin nombres): `narrarIntro(previa)`
// encadena qué partido es (`intro.situacion` de la previa), el tiempo y la grada; suena unos 12 s antes del pitido
// (o al empezar la repetición) y la frase de inicio espera a que acabe.
// Una frase no pisa a otra: si suena una, la siguiente espera a que acabe (si tuviera que esperar más de `ESPERA_MAX`, se salta).
// Suena por el mismo Web Audio que los pitidos (desbloqueado con el primer toque por `prepararAudio`); si el navegador
// no deja sonar, no pasa nada. Se apaga en Ajustes («Voz del narrador», `futrack.narrador`, por dispositivo) y
// también con el altavoz del directo (`sonidoActivo`).
import { leer, guardar } from './storage.js';
import { audio, sonidoActivo } from './sonidos.js';

/** Situaciones de las cuñas publicitarias del descanso (14 dic, a petición del usuario). */
export const CUNAS = ['aburrido', 'goleada', 'locura', 'tarjetas', 'local-pierde', 'nervios', 'grada-vacia', 'comodin'];
/** Cuántas cuñas hay de cada situación (24 dic). Las que más salen (en 31 partidos, grada vacía 10, local pierde 9 y aburrido 8) llevan cinco. */
const CUANTAS_CUNAS = { aburrido: 5, goleada: 3, locura: 3, tarjetas: 3, 'local-pierde': 5, nervios: 3, 'grada-vacia': 5, comodin: 6 };
/** El comodín casi nunca encajaba por situación: entra en uno de cada tres descansos (24 dic). */
const PARTE_COMODIN = 1 / 3;
/** Frases de la intro con más de un audio (21 dic): cuántos hay; el primero va sin número (`grada-media.mp3`, `grada-media-2.mp3`…). */
const VARIAS = { 'intro-amistoso': 2, 'clima-calor': 2, 'intro-carrera': 3, 'intro-revancha': 2, 'intro-igualados': 2, 'intro-normal': 2, 'clima-lluvia': 2, 'clima-despejado': 2, 'clima-viento': 2, 'clima-frio': 2, 'grada-media': 3 };
const deIntro = (x) => [`/narrador/${x}.mp3`, ...Array.from({ length: (VARIAS[x] || 1) - 1 }, (_, i) => `/narrador/${x}-${i + 2}.mp3`)];
// Asistencias (30 dic): las de pase valen para cualquier jugada y acompañan a las de centro y contra mientras falten audios
const PASES = [1, 2, 3, 4].map((n) => `/narrador/asist-pase-${n}.mp3`);
export const FRASES = {
  inicio: ['/narrador/inicio-1.mp3', '/narrador/inicio-2.mp3', '/narrador/inicio-3.mp3'],
  gol: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `/narrador/gol-${n}.mp3`),
  final: ['/narrador/final-1.mp3', '/narrador/final-2.mp3', '/narrador/final-3.mp3'],
  // Tras la frase del gol (ver `jugadaMarcador`)
  adelanta: [1, 2, 3].map((n) => `/narrador/adelanta-${n}.mp3`),
  empata: [1, 2, 3].map((n) => `/narrador/empata-${n}.mp3`),
  remonta: [1, 2, 3, 4].map((n) => `/narrador/remonta-${n}.mp3`),
  decisivo: ['/narrador/decisivo-1.mp3', '/narrador/decisivo-2.mp3'],
  // Asistencias (30 dic, ver `vozGol`), sin nombres. Por grabar: asist-centro-2..3 y asist-contra-1..3; al subirlos,
  // añadirlos aquí y quitar PASES de su lista
  asist_pase: PASES,
  asist_centro: ['/narrador/asist-centro-1.mp3', ...PASES],
  asist_contra: PASES,
  // Ocasiones (ver `ocasionDe`); sin audios subidos aún, callan solas
  parada: [1, 2, 3, 4, 5, 6].map((n) => `/narrador/parada-${n}.mp3`),
  palo: [1, 2, 3, 4, 5].map((n) => `/narrador/palo-${n}.mp3`),
  penalti_parado: [1, 2, 3].map((n) => `/narrador/penalti-parado-${n}.mp3`),
  lesion: [1, 2].map((n) => `/narrador/lesion-${n}.mp3`),
  roja: [1, 2].map((n) => `/narrador/roja-${n}.mp3`),
  // Últimos minutos con el partido apretado (ver `finalApretado`)
  ultimo_empate: [1, 2].map((n) => `/narrador/ultimo-empate-${n}.mp3`),
  ultimo_justo: [1, 2].map((n) => `/narrador/ultimo-justo-${n}.mp3`),
  // Intro (ver `narrarIntro`): una por situación, tiempo y grada (o varias: `VARIAS`)
  ...Object.fromEntries(['normal', 'igualados', 'estreno', 'cumbre', 'lider-colista', 'fondo', 'revancha', 'final', 'copa', 'copa-final', 'carrera', 'amistoso']
    .map((x) => [`intro-${x}`, deIntro(`intro-${x}`)])),
  ...Object.fromEntries(['despejado', 'lluvia', 'calor', 'frio', 'viento'].map((x) => [`clima-${x}`, deIntro(`clima-${x}`)])),
  ...Object.fromEntries(['llena', 'buena', 'media'].map((x) => [`grada-${x}`, deIntro(`grada-${x}`)])),
  // Cuñas del descanso (ver `situacionCuna`): las de `CUANTAS_CUNAS` por situación; las que falten se saltan y queda el comodín
  ...Object.fromEntries(CUNAS.map((x) => [`cuna-${x}`, Array.from({ length: CUANTAS_CUNAS[x] }, (_, i) => `/narrador/cuna-${x}-${i + 1}.mp3`)])),
};
/** Retraso tras el rótulo para no pisar el pitido (s). */
const RETRASO = { cuna: 1.2, inicio: 0.9, intro: 0.1, gol: 0.6, final: 1.4, parada: 0.2, palo: 0.2, penalti_parado: 0.2, lesion: 0.2, roja: 0.2, ultimo_empate: 0.2, ultimo_justo: 0.2 };
/** Pausa entre la frase del gol y la del marcador (s). */
const PAUSA_SEGUIDA = 0.2;
/** Desde este minuto, un gol que pone por delante es «decisivo» (también en la prórroga). */
export const MINUTO_DECISIVO = 80;

/**
 * Qué cambia en el marcador el gol `i` de `goles` (ordenados por minuto, cada uno con `equipo` 'local'|'visitante'
 * y `minuto`): 'remonta' (se pone por delante tras ir perdiendo en algún momento), 'decisivo' (se pone por delante
 * desde el 80'), 'adelanta' (rompe un empate), 'empata' (iguala) o null (amplía la ventaja o recorta sin empatar).
 */
export function jugadaMarcador(goles, i) {
  const g = goles?.[i];
  if (!g) return null;
  const lado = g.equipo;
  let mios = 0; let suyos = 0; let perdio = false;
  for (let k = 0; k < i; k += 1) {
    if (goles[k].equipo === lado) mios += 1; else suyos += 1;
    if (suyos > mios) perdio = true;
  }
  if (mios + 1 === suyos) return 'empata';
  if (mios !== suyos) return null;
  if (perdio) return 'remonta';
  if ((g.minuto ?? 0) >= MINUTO_DECISIVO) return 'decisivo';
  return 'adelanta';
}

/** Frase de la asistencia de un gol según cómo fue: 'asist_centro' (por alto), 'asist_contra' (al espacio), 'asist_pase' o null. */
export function asistenciaDe(g) {
  if (!g?.asistencia) return null;
  if (['centro', 'cabeza', 'corner', 'corner_especialista'].includes(g.como)) return 'asist_centro';
  return ['contra', 'largo'].includes(g.como) ? 'asist_contra' : 'asist_pase';
}
/** De los goles que solo rompen el empate, cuántos cuentan el pase en vez del marcador. */
const PARTE_ASISTENCIA = 0.5;
/**
 * Qué se dice tras la frase del gol `i` (30 dic, a petición del usuario: audios para las asistencias): una sola cosa,
 * porque gol y marcador ya son unos 10 s. La asistencia, si el gol no cambia nada en el marcador o, a medias, si solo
 * rompe el empate; empatar, remontar o decidir mandan siempre. Devuelve las frases por orden de preferencia.
 */
export function vozGol(goles, i) {
  const marcador = jugadaMarcador(goles, i); const pase = asistenciaDe(goles?.[i]);
  const antes = pase && (!marcador || (marcador === 'adelanta' && Math.random() < PARTE_ASISTENCIA));
  return (antes ? [pase, marcador] : [marcador]).filter(Boolean);
}

/** Frase de una ocasión del partido (un hecho de la cronología): 'parada', 'palo', 'penalti_parado', 'lesion', 'roja' o null. */
export function ocasionDe(x) {
  if (!x) return null;
  if (x.tipo === 'parada') return 'parada';
  if (x.tipo === 'palo') return 'palo';
  if (x.tipo === 'lesion' || x.tipo === 'roja') return x.tipo;
  if (x.tipo === 'falta_directa' && (x.resultado === 'parada' || x.resultado === 'palo')) return x.resultado;
  if (x.tipo === 'penalti') return x.resultado === 'parada' ? 'penalti_parado' : x.resultado === 'palo' ? 'palo' : null;
  return null;
}

/** Últimos minutos (86'-89') de un partido apretado: 'ultimo_empate', 'ultimo_justo' (a un gol) o null. */
export function finalApretado(minuto, golesLocal, golesVisitante) {
  if (!(minuto >= 86 && minuto < 90)) return null;
  const dif = Math.abs((golesLocal ?? 0) - (golesVisitante ?? 0));
  return dif === 0 ? 'ultimo_empate' : dif === 1 ? 'ultimo_justo' : null;
}
/** Dice la frase de los últimos minutos, si no hay cola. */
export const narrarUltimo = (frase) => narrar(frase, { esperaMax: ESPERA_OCASION });

/** De varias ocasiones que llegan a la vez, la que se cuenta: una roja o una lesión antes que una parada o un palo; si no, la última. */
export const ocasionPrincipal = (hechos) => ['roja', 'lesion'].map((t) => hechos.find((x) => x.tipo === t)).find(Boolean) || hechos[hechos.length - 1] || null;

/** Dice la frase de una ocasión; un penalti parado sin frase propia usa la de la parada. */
export async function narrarOcasion(ocasion) {
  if (!ocasion) return false;
  // Una parada o un palo cantados tarde suenan raros: si hay cola de más de `ESPERA_OCASION`, se calla
  if (await narrar(ocasion, { esperaMax: ESPERA_OCASION })) return true;
  return ocasion === 'penalti_parado' ? narrar('parada', { esperaMax: ESPERA_OCASION }) : false;
}

/** Situación de la previa (`intro.situacion`) → frase de la intro. */
const SITUACION = { liderColista: 'lider-colista', copaFinal: 'copa-final' };
/** Las tres partes de la intro de un partido con su previa: qué partido es, el tiempo y la grada. */
export function partesIntro(previa) {
  if (!previa) return [];
  const sit = previa.intro?.situacion || 'normal';
  const clima = previa.condiciones?.clima || 'despejado';
  const e = previa.espectadores || {};
  const ocupa = e.ocupacion ?? (e.total && e.aforo ? (100 * e.total) / e.aforo : null);
  const grada = e.lleno || ocupa >= 85 ? 'llena' : ocupa >= 50 ? 'buena' : ocupa != null ? 'media' : null;
  return [`intro-${SITUACION[sit] || sit}`, `clima-${clima}`, grada ? `grada-${grada}` : null].filter((x) => x && FRASES[x]);
}
let introFin = 0; // instante (reloj del audio) en que acaba la intro: la frase de inicio la espera
/** Intro hablada: las partes que haya grabadas, seguidas. Devuelve true si ha sonado alguna. */
export async function narrarIntro(previa) {
  let alguna = false;
  for (const parte of partesIntro(previa)) {
    if (await narrar(parte, { seguida: alguna, esperaMax: 1 })) alguna = true;
  }
  if (alguna) introFin = libre;
  return alguna;
}
/** Cómo va el partido al descanso → situación de la cuña (la primera que encaja). */
export function situacionCuna(p) {
  const goles = (p?.goles || []).filter((g) => (g.minuto ?? 0) <= 45);
  const gl = goles.filter((g) => g.equipo === 'local').length; const gv = goles.length - gl;
  const tarjetas = (p?.hechos || []).filter((x) => (x.tipo === 'amarilla' || x.tipo === 'roja') && (x.minuto ?? 0) <= 45).length;
  const e = p?.previa?.espectadores || {};
  const ocupa = e.ocupacion ?? (e.total && e.aforo ? (100 * e.total) / e.aforo : null);
  if (Math.abs(gl - gv) >= 3) return 'goleada';
  if (gl + gv >= 4) return 'locura';
  if (gl + gv === 0) return 'aburrido';
  if (tarjetas >= 4) return 'tarjetas';
  if (gl < gv) return 'local-pierde';
  if (ocupa != null && ocupa < 35) return 'grada-vacia';
  if (Math.abs(gl - gv) <= 1) return 'nervios';
  return 'comodin';
}
/** Cuña del descanso: la de la situación o, si no hay audio, el comodín. */
// Devuelve los milisegundos que faltan para que acabe la cuña (0 si no ha sonado): la repetición se queda en el descanso hasta entonces
export async function narrarCuna(p) {
  const sit = Math.random() < PARTE_COMODIN ? 'comodin' : situacionCuna(p);
  let ok = await narrar(`cuna-${sit}`, { esperaMax: 3, retraso: RETRASO.cuna });
  if (!ok && sit !== 'comodin') ok = await narrar('cuna-comodin', { esperaMax: 3, retraso: RETRASO.cuna });
  const c = ok ? audio() : null;
  return c ? Math.max(0, (libre - c.currentTime) * 1000) : 0;
}
const VOLUMEN = 0.9;

const CLAVE = 'narrador'; // storage.js pone el prefijo «futrack.»
export const narradorActivo = () => leer(CLAVE, true) !== false;
export const ponerNarrador = (on) => guardar(CLAVE, !!on);

const buffers = new Map(); // url → Promise<AudioBuffer|null>
const faltan = new Set(); // audios que no están (aún no subidos) o no se pueden decodificar: no se vuelven a pedir
const ultima = {}; // última frase de cada evento, para no repetirla seguida
let libre = 0; // instante (en el reloj del audio) en que acaba la última frase
const ESPERA_MAX = 4;
const ESPERA_OCASION = 1.5;

function cargar(c, url) {
  if (!buffers.has(url)) {
    buffers.set(url, fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => new Promise((ok, mal) => {
        // Con las dos formas (callbacks para Safari antiguo y promesa en los demás): la promesa rechazada se recoge aquí,
        // si no un archivo que no es audio (p. ej. aún no subido) da «Unable to decode audio data» sin capturar
        const p = c.decodeAudioData(b, ok, mal);
        if (p && typeof p.catch === 'function') p.catch(mal);
      }))
      .catch(() => { faltan.add(url); return null; }));
  }
  return buffers.get(url);
}

/** Descarga y decodifica de antemano las frases (al entrar en el directo), para que suenen a tiempo. */
export function precargarNarrador(eventos = Object.keys(FRASES)) {
  if (!narradorActivo()) return;
  const c = audio(); if (!c) return;
  for (const e of eventos) for (const url of FRASES[e] || []) if (!faltan.has(url)) cargar(c, url);
}

/** Al entrar en el directo: con el primer toque (cuando el navegador ya deja crear el audio) precarga las frases. */
export function prepararNarrador() {
  window.addEventListener('pointerdown', () => precargarNarrador(), { once: true, capture: true });
}

/** Dice una frase al azar del evento ('inicio' | 'gol' | 'final' | 'adelanta'…). Sin frases, apagado o sin audio: nada.
 * `seguida`: va justo detrás de la anterior (la del marcador tras la del gol), sin el límite de espera.
 * Devuelve true si ha sonado (o va a sonar). */
export async function narrar(evento, { seguida = false, esperaMax = ESPERA_MAX, retraso = null } = {}) {
  const lista = (FRASES[evento] || []).filter((u) => !faltan.has(u));
  if (!lista.length || !narradorActivo() || !sonidoActivo()) return false;
  const c = audio(); if (!c) return false;
  // Al azar, sin repetir la última de ese evento; si una falta, la siguiente del sorteo
  const sorteo = lista.map((u) => [Math.random() + (u === ultima[evento] && lista.length > 1 ? 1 : 0), u]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const t0 = c.currentTime + (seguida ? PAUSA_SEGUIDA : (retraso ?? RETRASO[evento] ?? 0.5));
  try {
    let buf = null; let url = null;
    for (const u of sorteo) { buf = await cargar(c, u); if (buf) { url = u; break; } }
    if (!buf || c.state !== 'running') return false; // sin audios o bloqueado por el navegador: sin voz
    ultima[evento] = url;
    const ahora = c.currentTime;
    const empieza = Math.max(t0, ahora, libre + (seguida ? PAUSA_SEGUIDA : 0.15));
    // La frase de inicio espera a la intro si la hay (como mucho 12 s)
    const espera = evento === 'inicio' && introFin > ahora ? Math.max(esperaMax, Math.min(12, introFin - ahora + 1)) : esperaMax;
    if (!seguida && empieza - Math.max(t0, ahora) > espera) return false; // demasiada cola: mejor callar que llegar tarde
    const fuente = c.createBufferSource(); fuente.buffer = buf;
    const g = c.createGain(); g.gain.value = VOLUMEN;
    fuente.connect(g).connect(c.destination);
    fuente.start(empieza);
    libre = empieza + buf.duration;
    return true;
  } catch { return false; /* sin voz */ }
}

/** Gol: su frase y, justo después, la primera de `voces` (`vozGol`: la asistencia o lo que cambia en el marcador) que tenga audio. */
export async function narrarGol(voces = []) {
  if (!await narrar('gol')) return;
  for (const v of [].concat(voces || [])) if (await narrar(v, { seguida: true })) return;
}
