// Estadio, césped y clima (4 dic). Funciones puras, comunes a la demo y al servidor.
//
// · Estadio: decisión del club (Mi club). Ancho, normal o estrecho. Se elige cuando quieras la primera vez;
//   después solo se puede cambiar cuando ninguna de tus ligas tiene la temporada en juego.
// · Césped: lo prepara el local cada semana (Mi equipo). Altura (corto, normal, alto) y riego (regado, normal,
//   seco). Solo cuenta en tus partidos en casa. El rival no lo ve hasta el partido.
// · Clima: uno por liga y domingo, fijo por semilla y anunciado desde el lunes. Depende de la época del año.
//
// Efecto: pequeño a propósito (la pizarra pesa más). Campo ancho, césped corto o regado ayudan a la posesión y al
// contraataque (el balón corre y hay espacios); campo estrecho, césped alto o seco, a la presión alta y al autobús.
// Cada cosa es ×1,05 (estadio) o ×1,025 (cada mitad del césped) para el equipo cuya táctica favorece; juntas, como
// mucho ×1,10. El clima afecta a los dos por igual.

export const ESTADIOS = [
  { id: 'ancho', nombre: 'Ancho', icono: 'move-horizontal', favorece: ['posesion', 'contra'], texto: 'Más espacios: ayuda a la posesión y al contraataque.' },
  { id: 'normal', nombre: 'Normal', icono: 'square', favorece: [], texto: 'Medidas de siempre: no favorece a nadie.' },
  { id: 'estrecho', nombre: 'Estrecho', icono: 'move-vertical', favorece: ['presion', 'autobus'], texto: 'Menos espacio que defender: ayuda a la presión alta y al autobús.' },
];
export const ALTURAS = [
  { id: 'corto', nombre: 'Corto', favorece: ['posesion', 'contra'] },
  { id: 'normal', nombre: 'Normal', favorece: [] },
  { id: 'alto', nombre: 'Alto', favorece: ['presion', 'autobus'] },
];
export const RIEGOS = [
  { id: 'regado', nombre: 'Regado', favorece: ['posesion', 'contra'] },
  { id: 'normal', nombre: 'Normal', favorece: [] },
  { id: 'seco', nombre: 'Seco', favorece: ['presion', 'autobus'] },
];

// Clima: efecto por táctica (multiplicador de ocasiones del equipo que la usa), ritmo (los dos equipos) y cansancio.
export const CLIMAS = [
  { id: 'despejado', nombre: 'Despejado', icono: 'sun', texto: 'Buen tiempo: no cambia nada.', tactica: {}, ritmo: 1, cansancio: 0 },
  { id: 'lluvia', nombre: 'Lluvia', icono: 'cloud-rain', texto: 'El balón resbala: peor para la posesión, mejor para el contraataque.', tactica: { posesion: 0.95, contra: 1.05 }, ritmo: 1, cansancio: 0 },
  { id: 'calor', nombre: 'Calor', icono: 'thermometer-sun', texto: 'Todos se cansan antes desde el descanso: sufre la presión alta y cuenta más el banquillo.', tactica: { presion: 0.95 }, ritmo: 1, cansancio: 1 },
  { id: 'frio', nombre: 'Frío', icono: 'snowflake', texto: 'Partido trabado: menos goles y mejor para el autobús.', tactica: { autobus: 1.05 }, ritmo: 0.92, cansancio: 0 },
  { id: 'viento', nombre: 'Viento', icono: 'wind', texto: 'Cuesta jugar al pie y el balón largo se va: algo menos de goles, peor para la posesión y el juego directo, mejor para el autobús.', tactica: { autobus: 1.05, posesion: 0.97, directo: 0.95 }, ritmo: 0.95, cansancio: 0 },
];
const porId = (lista, id, def) => lista.find((x) => x.id === id) || lista.find((x) => x.id === def);
export const estadioDe = (id) => porId(ESTADIOS, id, 'normal');
export const climaPorId = (id) => porId(CLIMAS, id, 'despejado');

/** Césped limpio: { altura, riego } con valores válidos (normal por defecto). */
export function cespedLimpio(c) {
  return { altura: ALTURAS.some((x) => x.id === c?.altura) ? c.altura : 'normal', riego: RIEGOS.some((x) => x.id === c?.riego) ? c.riego : 'normal' };
}

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Probabilidad de cada clima según la época (mes del domingo de la jornada)
const EPOCAS = {
  invierno: { despejado: 35, lluvia: 25, frio: 25, viento: 15 }, // diciembre a febrero
  entretiempo: { despejado: 45, lluvia: 25, viento: 20, calor: 10 }, // marzo a mayo y septiembre a noviembre
  verano: { despejado: 50, calor: 35, lluvia: 5, viento: 10 }, // junio a agosto
};
/** Clima de una liga un domingo (fijo por semilla; se puede anunciar desde el lunes). */
export function climaDe(ligaId, lunes) {
  const mes = new Date(Date.parse(lunes) + 6 * 86400000).getUTCMonth() + 1;
  const epoca = [12, 1, 2].includes(mes) ? 'invierno' : [6, 7, 8].includes(mes) ? 'verano' : 'entretiempo';
  const reparto = EPOCAS[epoca];
  let x = hash(`clima|${ligaId}|${lunes}`) % 100;
  for (const [id, p] of Object.entries(reparto)) { if (x < p) return id; x -= p; }
  return 'despejado';
}

// ── Árbitro (6 dic, a petición del usuario) ──
// Uno por partido, de una rueda de 80 por liga (`arbitrosJornada`): se anuncia en la previa. Su estilo cambia cuánto
// cuesta una falta: umbral de tarjeta (intensidad ≥ 0,80 + umbral), rojas directas, penaltis pitados y lo que el míster
// protege a sus amonestados. Con uno tarjetero, la presión alta y los defensas duros se arriesgan más; con uno
// permisivo, apretar sale más barato.
export const ESTILOS_ARBITRO = [
  { id: 'tarjetero', nombre: 'Tarjetero', icono: 'square', peso: 30, umbral: -0.03, temeraria: 1.3, penaltis: 1.15, protege: 1.3,
    texto: 'Saca tarjeta a la mínima: cuidado con la presión alta y con los amonestados.' },
  { id: 'normal', nombre: 'Normal', icono: 'flag', peso: 45, umbral: 0, temeraria: 1, penaltis: 1, protege: 1, texto: 'Ni muy duro ni muy blando.' },
  { id: 'permisivo', nombre: 'Permisivo', icono: 'hand', peso: 25, umbral: 0.03, temeraria: 0.7, penaltis: 0.85, protege: 0.8,
    texto: 'Deja jugar: se puede apretar más sin ver tarjeta.' },
];
// Colegiados inventados (no son árbitros reales). 6 dic, a petición del usuario («una pool grande, que vayan
// alternando»): 80, cada uno con su estilo fijo (24 tarjeteros, 36 normales y 20 permisivos, repartidos por hash), así
// el jugador aprende a quién le toca. Cada liga los recorre en un orden propio, n por jornada, sin repetir ninguno
// hasta haber pasado por todos (80 / 5 partidos = 16 jornadas).
const COLEGIADOS = ['Ortega Ribas', 'Iglesias Peñalver', 'Sáez Navarrete', 'Prieto Ballester', 'Cuadra Ferrer', 'Hidalgo Roca', 'Vidal Escartín',
  'Ramos Ugarte', 'Domínguez Sala', 'Molina Arrieta', 'Benítez Corral', 'Lozano Quintana', 'Pascual Oliveros', 'Herrero Campillo', 'Marín Calvet',
  'Soler Aranda', 'Cabello Urquiza', 'Montero Albiol', 'Ferrándiz Toledo', 'Castaño Rivas',
  'Aguado Besga', 'Barrera Llobet', 'Bermejo Salinas', 'Bravo Echarri', 'Calvo Ripoll', 'Cano Elizalde', 'Carmona Vidaurre', 'Cervera Lastra',
  'Crespo Albarracín', 'Durán Mestre', 'Escobar Lizarraga', 'Esteve Molins', 'Fuentes Garmendia', 'Gallego Pujadas', 'Garrido Ostolaza',
  'Gimeno Barral', 'Guerrero Tormo', 'Ibáñez Cifuentes', 'Jurado Amezcua', 'León Mascaró', 'Lorente Viñuales', 'Luque Aldazabal',
  'Maldonado Cots', 'Manzano Ezquerra', 'Mora Bellido', 'Morales Uribarri', 'Nieto Valcárcel', 'Núñez Salvatierra', 'Pastor Irigoyen',
  'Peña Casals', 'Quesada Arnau', 'Reyes Olabarri', 'Rico Santamarta', 'Rojas Bonilla', 'Rubio Echevarne', 'Salas Montoliu', 'Sanz Arrizabalaga',
  'Santos Villaverde', 'Serrano Puigdomènech', 'Suárez Mendiola', 'Tapia Garcés', 'Torres Lucientes', 'Valero Zubiri', 'Vargas Riudavets',
  'Vega Altamira', 'Velázquez Oyarzun', 'Zamora Pallarés', 'Andrade Beltri', 'Blanco Isasi', 'Campos Ferrús', 'Delgado Urkiola', 'Esteban Codina',
  'Fajardo Retuerta', 'Gil Aramburu', 'Hurtado Sangüesa', 'Lara Bellver', 'Medina Arteche', 'Navarro Soldevila', 'Ortiz Bengoa', 'Parra Aldecoa'];
// Estilo de cada colegiado: ordenados por hash, los primeros 30 % tarjeteros, el 45 % siguiente normales y el resto permisivos
const ESTILO_DE = (() => {
  const orden = [...COLEGIADOS].sort((a, b) => hash(`estilo|${a}`) - hash(`estilo|${b}`) || a.localeCompare(b));
  const n = orden.length; const corte1 = Math.round(n * 0.3); const corte2 = corte1 + Math.round(n * 0.45);
  return Object.fromEntries(orden.map((x, i) => [x, i < corte1 ? 'tarjetero' : i < corte2 ? 'normal' : 'permisivo']));
})();
export const NUM_COLEGIADOS = COLEGIADOS.length;
const colegiado = (nombre) => ({ nombre, estilo: ESTILO_DE[nombre] });
export const estiloArbitro = (id) => porId(ESTILOS_ARBITRO, id, 'normal');
/** Árbitro de un partido suelto: { nombre, estilo } (fijo por semilla; para pruebas: en liga, `arbitrosJornada`). */
export function arbitroDe(semilla) {
  return colegiado(COLEGIADOS[hash(`arbitro|${semilla}`) % COLEGIADOS.length]);
}

/**
 * Árbitros de una jornada de liga (6 dic): `pares` = [[local, visitante], …] → { 'local|visitante': { nombre, estilo } }.
 * Cada liga recorre los 80 en su propio orden (barajado por su id), n por jornada según la semana: nadie repite en la
 * misma jornada ni vuelve hasta haber pasado todos. No depende del orden de `pares` (se ordenan). Si con 3 o más
 * partidos salieran todos del mismo estilo, el último se cambia por el siguiente de la rueda con otro estilo.
 */
export function arbitrosJornada(ligaId, lunes, pares) {
  const rueda = [...COLEGIADOS].sort((a, b) => hash(`rueda|${ligaId}|${a}`) - hash(`rueda|${ligaId}|${b}`) || a.localeCompare(b));
  const N = rueda.length;
  const claves = pares.map(([a, b]) => `${a}|${b}`).sort();
  const semana = Math.floor(Date.parse(`${lunes}T12:00:00Z`) / (7 * 86400000));
  const inicio = ((semana * claves.length) % N + N) % N;
  const elegidos = claves.map((_, i) => rueda[(inicio + i) % N]);
  if (elegidos.length >= 3 && elegidos.every((x) => ESTILO_DE[x] === ESTILO_DE[elegidos[0]])) {
    for (let k = elegidos.length; k < N; k += 1) {
      const otro = rueda[(inicio + k) % N];
      if (ESTILO_DE[otro] !== ESTILO_DE[elegidos[0]]) { elegidos[elegidos.length - 1] = otro; break; }
    }
  }
  return Object.fromEntries(claves.map((c, i) => [c, colegiado(elegidos[i])]));
}
const arbitroLimpio = (a) => (a && a.nombre ? { nombre: String(a.nombre).slice(0, 40), estilo: estiloArbitro(a.estilo).id } : null);

/** Nombre del estadio (4 dic): libre, hasta 40 caracteres, sin signos raros. '' si no hay. */
export const nombreEstadioLimpio = (t) => String(t || '').replace(/[<>{}\[\]"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);

/** Condiciones de un partido: { estadio, nombre?, cesped: { altura, riego }, clima } (todas con valores válidos). */
export const condicionesLimpias = (c = {}) => ({ estadio: estadioDe(c.estadio).id, ...(nombreEstadioLimpio(c.nombre) ? { nombre: nombreEstadioLimpio(c.nombre) } : {}),
  cesped: cespedLimpio(c.cesped), clima: climaPorId(c.clima).id,
  // Desde el 6 dic: árbitro y público (los de la previa)
  ...(arbitroLimpio(c.arbitro) ? { arbitro: arbitroLimpio(c.arbitro) } : {}),
  ...(Number(c.espectadores) > 0 && Number(c.aforo) > 0 ? { espectadores: Math.round(Number(c.espectadores)), aforo: Math.round(Number(c.aforo)) } : {}) });
/** Nombre del estadio de un partido, o «Estadio de <local>» si el local no le ha puesto nombre. */
export const nombreEstadioDe = (c, local) => nombreEstadioLimpio(c?.nombre) || (local ? `Estadio de ${local}` : 'Estadio');

/** Multiplicador de ocasiones de un equipo con la táctica `t` por el estadio, el césped y el clima. */
export function factorCondiciones(t, c) {
  if (!c) return 1;
  const k = condicionesLimpias(c);
  let f = 1;
  if (estadioDe(k.estadio).favorece.includes(t)) f *= 1.05;
  if (porId(ALTURAS, k.cesped.altura).favorece.includes(t)) f *= 1.025;
  if (porId(RIEGOS, k.cesped.riego).favorece.includes(t)) f *= 1.025;
  const clima = climaPorId(k.clima);
  f *= (clima.tactica[t] || 1) * clima.ritmo;
  return f;
}
/** Desgaste extra por tramo desde el descanso (calor). */
export const cansancioClima = (c) => (c ? climaPorId(c.clima).cansancio : 0);

/** «Lluvia · campo ancho · césped corto y regado» (lo normal no se dice). */
export function textoCondiciones(c) {
  if (!c) return '';
  const k = condicionesLimpias(c);
  const partes = [climaPorId(k.clima).nombre];
  if (k.estadio !== 'normal') partes.push(`campo ${k.estadio}`);
  const cesped = [k.cesped.altura !== 'normal' ? k.cesped.altura : null, k.cesped.riego !== 'normal' ? k.cesped.riego : null].filter(Boolean);
  if (cesped.length) partes.push(`césped ${cesped.join(' y ')}`);
  return partes.join(' · ');
}

/** Frase de la crónica: qué condiciones hubo y a quién le vinieron bien (si a alguien). */
export function lineaCondiciones(c, local, visitante) {
  if (!c) return '';
  const k = condicionesLimpias(c);
  const sinNada = k.clima === 'despejado' && k.estadio === 'normal' && k.cesped.altura === 'normal' && k.cesped.riego === 'normal';
  if (sinNada) return '';
  const fl = factorCondiciones(local.tactica, k); const fv = factorCondiciones(visitante.tactica, k);
  const intro = { despejado: 'Con buen tiempo', lluvia: 'Bajo la lluvia', calor: 'Con mucho calor', frio: 'Con frío', viento: 'Con viento' }[k.clima];
  const campo = k.estadio !== 'normal' ? ` en un campo ${k.estadio}` : '';
  if (Math.abs(fl - fv) < 0.02) return k.clima === 'despejado' ? '' : ` ${intro}${campo}, ninguno sacó ventaja del terreno.`;
  const [g, f] = fl > fv ? [local, visitante] : [visitante, local];
  return ` ${intro}${campo}, el terreno le vino mejor a ${g.nombre} que a ${f.nombre}.`;
}
