// Previa del partido (5 dic, a petición del usuario): desde el cierre de las alineaciones (domingo a las 19:00) se
// puede abrir el partido: tiempo, estadio, místers con su avatar, escudos, alineaciones, espectadores y una
// introducción como la de los periódicos, hecha combinando frases de una bolsa grande. Todo sale de una semilla
// (liga|semana|local|visitante), así que la previa es la misma para todos y no cambia al volver a entrar. Funciones puras.

import { climaPorId, estiloArbitro } from './condiciones.js';

// ── Azar estable por semilla ──
function hash(t) { let x = 2166136261; for (const ch of String(t)) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; }
export function azarDe(semilla) {
  let a = hash(semilla) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const de = (r, lista) => lista[Math.floor(r() * lista.length)];

// ── Espectadores ──
// Aforo por medidas del estadio; la entrada crece con lo bien que va el local (puesto, victorias de la temporada,
// racha y moral), con el cartel (rival de arriba, partido entre los de arriba) y baja con el mal tiempo.
export const AFORO = { ancho: 42000, normal: 30000, estrecho: 18000 };
export function espectadores({ estadio = 'normal', local = {}, visitante = {}, equipos = 2, clima = 'despejado' }, semilla) {
  const r = azarDe(`espectadores|${semilla}`);
  const aforo = AFORO[estadio] || AFORO.normal;
  const n = Math.max(2, equipos);
  const arriba = (p) => (p ? 1 - (p - 1) / Math.max(1, n - 1) : 0.5); // 1 líder … 0 colista
  const victorias = (local.racha || []).filter((x) => x === 'G').length;
  const seguidas = rachaFinal(local.racha || []);
  let base = 6000 + 2000 * (local.ganados || 0) + 700 * (local.empatados || 0);
  base *= 0.85 + 0.35 * arriba(local.puesto); // líder ×1,2 · colista ×0,85
  base *= 0.9 + 0.2 * ((local.moral ?? 50) / 100); // moral
  if (seguidas.tipo === 'G' && seguidas.n >= 2) base *= 1 + 0.05 * Math.min(4, seguidas.n); // racha de victorias
  if (seguidas.tipo === 'P' && seguidas.n >= 3) base *= 0.9;
  if (arriba(visitante.puesto) > 0.75) base *= 1.15; // viene uno de los de arriba
  if (arriba(local.puesto) > 0.75 && arriba(visitante.puesto) > 0.75) base *= 1.2; // partido grande
  base *= { lluvia: 0.88, frio: 0.9, viento: 0.95, calor: 0.96 }[clima] || 1;
  base *= 0.92 + 0.16 * r(); // ±8 %
  base *= 1 + 0.02 * victorias;
  const total = Math.max(800, Math.min(aforo, Math.round(base / 10) * 10));
  return { total, aforo, lleno: total >= aforo, ocupacion: Math.round((total / aforo) * 100) };
}

/** Racha al final de una lista de resultados ('G' | 'E' | 'P', del más antiguo al último): { tipo, n }. */
export function rachaFinal(lista) {
  const ultimo = lista[lista.length - 1];
  if (!ultimo) return { tipo: null, n: 0 };
  let n = 0;
  for (let i = lista.length - 1; i >= 0 && lista[i] === ultimo; i -= 1) n += 1;
  return { tipo: ultimo, n };
}

// ── La bolsa de frases ──
// {L} local · {V} visitante · {ML}/{MV} místers · {E} estadio · {N} jornada · {X} espectadores · {PL}/{PV} puestos
const TITULARES = {
  // Amistosos del viernes (24 dic)
  amistoso: ['Amistoso en {E}: {L} contra {V}', '{L} y {V} se prueban antes del domingo', 'Viernes de pruebas en {E}', '{L} recibe a {V} para coger ritmo', 'Sin puntos, pero con ganas: {L} contra {V}'],
  // Copa (6 dic): partido único, {R} = la ronda
  copa: ['{R}: {L} contra {V}, a partido único', 'Noche de copa en {E}', '{L} y {V}, sin red: {R}', 'Todo o nada en {E}', '{R}: solo puede quedar uno'],
  copaFinal: ['La final: {L} y {V} se juegan la copa', 'Noche de final en {E}', 'Una copa en juego: {L} contra {V}', '{L} y {V}, a un partido del título'],
  estreno: [
    'Arranca la temporada: {L} y {V} abren el telón', 'Primera jornada y primeras dudas en {E}', '{L} estrena la liga ante {V}',
    'Echa a rodar el balón: {L} recibe a {V}', 'Todo por estrenar en {E}: {L} contra {V}', 'Primer examen para {ML} y {MV}',
  ],
  final: [
    'Última jornada: {L} y {V} se lo juegan todo', 'Noventa minutos para cerrar la temporada en {E}', 'El telón cae en {E}: {L} contra {V}',
    'Último baile para {L} y {V}', 'La temporada se despide con {L} - {V}', 'Fin de curso en {E}: no hay mañana',
  ],
  liderColista: [
    'David contra Goliat en {E}', '{LI} contra el farolillo rojo', '{L} contra {V}: lo de arriba frente a lo de abajo',
    'Partido trampa para {LI}', '{CO} sueña con dar la campanada', 'Todo a favor de {LI}… sobre el papel',
  ],
  cumbre: [
    'Duelo en la cumbre: {L} contra {V}', 'Partido grande en {E}', 'La jornada se decide en {E}', '{L} y {V}, cara a cara por el liderato',
    'Choque de gallos en lo más alto', 'El partido que todos señalaron en rojo',
  ],
  fondo: [
    'Final por la permanencia en {E}', 'Duelo de necesitados: {L} contra {V}', 'Prohibido perder en {E}', 'Los de abajo se miran a los ojos',
    'Un partido de los que se juegan con el corazón', 'Ganar o ganar en {E}',
  ],
  revancha: [
    '{L} y {V}, segunda parte', 'Hora de la revancha en {E}', 'Cuentas pendientes entre {L} y {V}', 'Vuelve el duelo entre {ML} y {MV}',
    'La vuelta llega a {E}', 'Nadie ha olvidado la ida',
  ],
  igualados: [
    'Todo por decidir entre {L} y {V}', 'Igualdad máxima en {E}', 'Dos equipos, los mismos puntos y una sola victoria en juego',
    'Nada separa a {L} de {V}', 'Partido de pronóstico reservado', 'Moneda al aire en {E}',
  ],
  normal: [
    '{L} recibe a {V} en {E}', 'Jornada {N}: {L} contra {V}', '{L} quiere hacerse fuerte en casa ante {V}', '{V} visita {E} con ganas de puntuar',
    '{ML} y {MV} se miden en {E}', 'Tres puntos en juego en {E}', 'Domingo de fútbol en {E}',
  ],
};
const CONTEXTO = {
  amistoso: ['No hay puntos en juego, pero sí ganas de llegar bien al domingo.', 'Un ensayo con público: buen día para probar cosas y mal día para lesionarse.',
    'Es un amistoso, aunque a ningún míster le gusta perder ni a las cartas.', 'Toca coger ritmo: los que llegan bajos de forma tienen una hora y media para despertar.'],
  copa: ['En la copa no hay mañana: el que gane sigue y el otro se despide.', 'Partido único: si hay empate, prórroga y, si hace falta, penaltis.',
    'La clasificación de la liga no cuenta esta noche: noventa minutos (o ciento veinte) deciden quién sigue.', 'Las eliminatorias no perdonan: un mal día y a casa.'],
  copaFinal: ['Noventa minutos, y si hace falta prórroga y penaltis, para levantar la copa.', 'Lo que pase esta noche quedará en el palmarés de la liga.',
    'Ya no hay rondas por delante: el que gane se lleva el trofeo.'],
  estreno: [
    'Es el primer partido de la temporada y nadie sabe todavía de qué pie cojea cada uno.', 'Pretemporada terminada: ahora sí, los puntos cuentan.',
    'Los dos llegan con el contador a cero y muchas ganas de empezar con buen pie.', 'Primera jornada, la de las sorpresas: cualquier cosa puede pasar.',
  ],
  final: [
    'Es la última jornada y lo que pase hoy quedará escrito en el palmarés.', 'Se acaba la temporada y no hay margen para guardar nada.',
    'Último partido del curso: después, solo quedará la clasificación final.', 'Noventa minutos y se acabó: el que tenga algo que decir, que lo diga hoy.',
  ],
  liderColista: [
    '{L} llega {PL}.º y {V}, {PV}.º: las quinielas lo tienen claro, pero el fútbol no siempre lee las quinielas.',
    'Sobre el papel no hay color entre el {PL}.º y el {PV}.º de la tabla, pero los partidos se juegan en el césped.',
    'El de arriba quiere seguir mandando y el de abajo, demostrar que no está ahí por casualidad.',
  ],
  cumbre: [
    'Se miden el {PL}.º y el {PV}.º: el que gane dormirá en lo más alto.', 'Los dos de arriba frente a frente: el partido de la jornada sin discusión.',
    'Duelo directo por el liderato: un tropiezo hoy se paga caro.', 'Lo mejor de la liga, en el mismo césped: hay cartel.',
  ],
  fondo: [
    'Los dos vienen de la parte de abajo y saben que hoy no vale otra cosa que ganar.', '{L} ({PL}.º) y {V} ({PV}.º) se juegan mucho más que tres puntos.',
    'Partido de los que dan y quitan temporadas: el que pierda mirará la tabla con miedo.', 'Ni rastro de lujos: hoy se gana con sudor.',
  ],
  igualados: [
    'Los dos llegan con los mismos puntos y el que gane dará un pequeño salto en la tabla.', 'La clasificación no los separa, y eso promete partido.',
    'Empatados en la tabla, igualados en el césped: pronóstico más que incierto.', 'Pocos partidos tan abiertos esta jornada.',
  ],
  normal: [
    '{L} ocupa la {PL}.ª plaza y {V}, la {PV}.ª.', 'En la tabla, {L} es {PL}.º y {V} llega {PV}.º.',
    '{V} se presenta {PV}.º en la clasificación; {L}, {PL}.º, juega en casa.', 'La tabla dice {PL}.º contra {PV}.º, pero cada domingo es un mundo.',
  ],
};
const FORMA = {
  victorias: [
    '{T} llega lanzado: {n} victorias seguidas.', '{T} encadena {n} triunfos y no quiere parar.', 'Nadie frena a {T}: {n} partidos ganando.',
    '{T} vive un momento dulce, con {n} victorias seguidas.',
  ],
  derrotas: [
    '{T} necesita reaccionar tras {n} derrotas seguidas.', 'A {T} se le atraganta la temporada: {n} partidos perdiendo.',
    '{T} busca salir del bache después de {n} tropiezos seguidos.', 'Las dudas pesan en {T}: {n} derrotas consecutivas.',
  ],
  empates: [
    '{T} no conoce la derrota ni la victoria últimamente: {n} empates seguidos.', '{T} viene de sumar de uno en uno: {n} empates.',
  ],
  sinGanar: [
    '{T} todavía no ha ganado en sus últimos {n} partidos.', '{T} sigue buscando su primera victoria en mucho tiempo: {n} partidos sin ganar.', 'A {T} se le resiste la victoria: {n} jornadas sin ganar.',
  ],
  mala: [
    '{T} solo ha ganado {g} de sus últimos {n} partidos.', 'A {T} le cuesta sumar: {g} victorias en los últimos {n}.', '{T} no termina de arrancar: {g} triunfos en {n} jornadas.',
  ],
  buena: [
    '{T} ha ganado {g} de sus últimos {n} partidos.', '{T} llega en buena forma: {g} victorias en las últimas {n}.', 'Los números acompañan a {T}: {g} de {n}.',
  ],
  irregular: [
    '{T} alterna lo bueno y lo malo: le falta regularidad.', '{T} ha mostrado dos caras esta temporada.', 'A {T} le cuesta encadenar resultados.',
  ],
};
const MORAL = {
  alta: ['El vestuario de {T} está por las nubes.', 'En {T} se respira optimismo.', 'La moral de {T} está en lo más alto.'],
  baja: ['La moral en {T} anda por los suelos.', 'Al vestuario de {T} le hace falta una alegría.', 'En {T} hay caras largas.'],
};
const IDA = {
  gana: ['En la ida ganó {G} por {R}.', '{G} se llevó la ida ({R}) y {P} quiere cobrarse la deuda.', 'La ida fue para {G} ({R}): hoy toca la vuelta.'],
  empate: ['La ida acabó en tablas ({R}).', 'En la ida nadie se llevó el gato al agua: {R}.', 'Empate en la ida ({R}) y todo por decidir.'],
};
const BAJAS = [
  '{T} no podrá contar con {B}, sancionado por la roja de la última jornada.', 'Baja importante en {T}: {B} cumple sanción.',
  '{B} se queda en la grada: {T} tendrá que reinventarse.',
];
const ESTRELLAS = [
  'Todas las miradas estarán puestas en {S1} ({L}) y {S2} ({V}).', '{S1} y {S2}, los mejores de cada equipo sobre el papel, prometen duelo particular.',
  'El público espera a {S1} por un lado y a {S2} por el otro.', 'Si hay que señalar a alguien: {S1} en {L} y {S2} en {V}.',
];
const BANQUILLOS = [
  'Duelo también en los banquillos: {ML} contra {MV}.', '{ML} y {MV} se conocen las pizarras de memoria.', 'Desde la banda, {ML} y {MV} moverán las piezas.',
  'Partido de ajedrez entre {ML} y {MV}.',
];
const AMBIENTE = {
  lleno: ['{E} cuelga el cartel de «no hay billetes»: {X} espectadores.', 'Lleno hasta la bandera en {E}: {X} gargantas.', 'No cabe un alfiler en {E} ({X} espectadores).'],
  bueno: ['Gran entrada en {E}: se esperan {X} espectadores.', '{E} se viste de gala con {X} aficionados.', 'Ambiente de los grandes días: {X} personas en la grada.'],
  medio: ['Se esperan unos {X} espectadores en {E}.', 'Media entrada en {E}: {X} aficionados.', '{E} abrirá sus puertas a unos {X} seguidores.'],
  flojo: ['Poca gente en {E}: apenas {X} espectadores.', 'Grada fría en {E}, con {X} valientes.', 'Entrada discreta en {E}: {X} aficionados.'],
};
const CLIMA = {
  despejado: ['Buen tiempo para jugar al fútbol.', 'El cielo, despejado: no hay excusas.', 'Tarde agradable, de las que invitan a ir al campo.'],
  lluvia: ['Llueve sobre el césped: el balón correrá más de la cuenta.', 'La lluvia promete un partido de resbalones.', 'Agua sobre el terreno de juego: atención a las segundas jugadas.'],
  calor: ['Aprieta el calor: el banquillo puede ser decisivo.', 'Hace calor de verdad y las piernas lo notarán tras el descanso.', 'Tarde de calor: mucha agua y pocas carreras inútiles.'],
  frio: ['Hace frío y se espera un partido trabado.', 'Noche helada: calentar bien será obligatorio.', 'El termómetro no acompaña y el partido puede hacerse largo.'],
  viento: ['Sopla el viento: los balones largos serán una lotería.', 'El viento puede jugar su propio partido.', 'Tarde ventosa: cuidado con los centros.'],
};
const CIERRE = [
  'El balón echa a rodar a las {H}.', 'A las {H}, el árbitro dirá la última palabra.', 'Que hable el césped: a las {H}, todos a sus puestos.',
  'Pitido inicial a las {H}. Se aceptan apuestas.', 'A las {H}, noventa minutos sin red.', 'Todo listo para las {H}.',
];

const rellenar = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? String(v[k]) : ''));
const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

function situacion(d) {
  if (d.amistoso) return 'amistoso';
  if (d.copa) return d.copa.final ? 'copaFinal' : 'copa';
  const n = Math.max(2, d.equipos || 2);
  const L = d.local; const V = d.visitante;
  if (!(L.pj || V.pj)) return 'estreno';
  if (d.numero && d.total && d.numero === d.total) return 'final';
  if (n >= 4 && ((L.puesto === 1 && V.puesto === n) || (V.puesto === 1 && L.puesto === n))) return 'liderColista';
  if (n >= 4 && L.puesto <= 2 && V.puesto <= 2) return 'cumbre';
  if (n >= 5 && L.puesto >= n - 1 && V.puesto >= n - 1) return 'fondo';
  if (d.ida) return 'revancha';
  if (Math.abs((L.pts || 0) - (V.pts || 0)) <= 1) return 'igualados';
  return 'normal';
}

function forma(t, nombre, r) {
  const f = rachaFinal(t.racha || []);
  if (f.tipo === 'G' && f.n >= 2) return rellenar(de(r, FORMA.victorias), { T: nombre, n: f.n });
  if (f.tipo === 'P' && f.n >= 2) return rellenar(de(r, FORMA.derrotas), { T: nombre, n: f.n });
  if (f.tipo === 'E' && f.n >= 2) return rellenar(de(r, FORMA.empates), { T: nombre, n: f.n });
  const lista = t.racha || [];
  if (lista.length >= 3) {
    const g = lista.filter((x) => x === 'G').length;
    if (g / lista.length >= 0.6) return rellenar(de(r, FORMA.buena), { T: nombre, g, n: lista.length });
    if (g === 0) return rellenar(de(r, FORMA.sinGanar), { T: nombre, n: lista.length });
    if (g / lista.length <= 0.25) return rellenar(de(r, FORMA.mala), { T: nombre, g, n: lista.length });
    return rellenar(de(r, FORMA.irregular), { T: nombre });
  }
  return null;
}

/**
 * Introducción de periódico: { titular, texto } a partir de los datos de la previa.
 * d = { numero, total, equipos, estadio (nombre), clima (id), espectadores { total, lleno, ocupacion },
 *       local / visitante = { nombre, mister, puesto, pts, pj, racha [G|E|P], moral, estrella { nombre }, bajas [nombre] },
 *       ida { ganador: 'local'|'visitante'|null, marcador: '2-1' } }
 */
export function introPartido(d, semilla) {
  const r = azarDe(`intro|${semilla}`);
  const L = d.local; const V = d.visitante;
  const sinMister = (n) => String(n || '').replace(/^m[ií]ster\s+/i, '').trim();
  const v = {
    L: L.nombre, V: V.nombre, ML: sinMister(L.mister) ? `el míster ${sinMister(L.mister)}` : `el técnico de ${L.nombre}`, MV: sinMister(V.mister) ? `el míster ${sinMister(V.mister)}` : `el técnico de ${V.nombre}`,
    E: d.estadio, N: d.numero, PL: L.puesto, PV: V.puesto, X: miles(d.espectadores?.total || 0),
    R: d.copa?.ronda || '', LI: L.puesto === 1 ? L.nombre : V.nombre, CO: L.puesto === 1 ? V.nombre : L.nombre, // líder y colista
  };
  const sit = situacion(d);
  const titular = rellenar(de(r, TITULARES[sit]), v);
  const frases = [];
  frases.push(rellenar(de(r, CONTEXTO[sit] || CONTEXTO.normal), v));
  if (d.ida) {
    const g = d.ida.ganador === 'local' ? L.nombre : d.ida.ganador === 'visitante' ? V.nombre : null;
    const p = d.ida.ganador === 'local' ? V.nombre : L.nombre;
    frases.push(rellenar(de(r, g ? IDA.gana : IDA.empate), { G: g, P: p, R: d.ida.marcador }));
  }
  const fl = forma(L, L.nombre, r); const fv = forma(V, V.nombre, r);
  if (fl) frases.push(fl);
  if (fv) frases.push(fv);
  for (const [t, nombre] of [[L, L.nombre], [V, V.nombre]]) {
    if ((t.moral ?? 50) >= 68 && r() < 0.6) frases.push(rellenar(de(r, MORAL.alta), { T: nombre }));
    else if ((t.moral ?? 50) <= 32 && r() < 0.6) frases.push(rellenar(de(r, MORAL.baja), { T: nombre }));
  }
  for (const [t, nombre] of [[L, L.nombre], [V, V.nombre]]) {
    if (t.bajas?.length) frases.push(rellenar(de(r, BAJAS), { T: nombre, B: t.bajas.join(' y ') }));
  }
  if (L.estrella && V.estrella && r() < 0.65) frases.push(rellenar(de(r, ESTRELLAS), { ...v, S1: L.estrella.nombre, S2: V.estrella.nombre }));
  else frases.push(rellenar(de(r, BANQUILLOS), v));
  const e = d.espectadores || {};
  const ambiente = e.lleno ? 'lleno' : e.ocupacion >= 70 ? 'bueno' : e.ocupacion >= 35 ? 'medio' : 'flojo';
  frases.push(rellenar(de(r, AMBIENTE[ambiente]), v));
  if (r() < 0.7) frases.push(de(r, CLIMA[d.clima] || CLIMA.despejado));
  frases.push(rellenar(de(r, CIERRE), { H: d.hora || '20:00' })); // hora del partido (13 dic: escalonados)
  return { titular, texto: frases.join(' '), situacion: sit }; // situación: para la intro hablada del narrador (14 dic)
}

/** Claves del partido para la previa: el mejor de cada equipo, las bajas y la ida. */
export function clavesPartido(d) {
  const out = [];
  if (d.local.estrella) out.push({ icono: 'star', texto: `A seguir en ${d.local.nombre}: ${d.local.estrella.nombre} (${d.local.estrella.media})` });
  if (d.visitante.estrella) out.push({ icono: 'star', texto: `A seguir en ${d.visitante.nombre}: ${d.visitante.estrella.nombre} (${d.visitante.estrella.media})` });
  for (const t of [d.local, d.visitante]) if (t.bajas?.length) out.push({ icono: 'ban', texto: `Baja en ${t.nombre}: ${t.bajas.join(', ')} (sancionado)` });
  for (const t of [d.local, d.visitante]) if (t.lesionados?.length) out.push({ icono: 'ban', texto: `Baja en ${t.nombre}: ${t.lesionados.join(', ')} (lesionado en la copa)` });
  for (const t of [d.local, d.visitante]) if (t.lesionadosAmistoso?.length) out.push({ icono: 'ban', texto: `Baja en ${t.nombre}: ${t.lesionadosAmistoso.join(', ')} (lesionado en el amistoso)` });
  if (d.ida) out.push({ icono: 'repeat', texto: `En la ida: ${d.ida.texto}` });
  // Árbitro (6 dic): solo si no es el normal
  if (d.arbitro && d.arbitro.estilo !== 'normal') out.push({ icono: estiloArbitro(d.arbitro.estilo).icono, texto: `Árbitro ${estiloArbitro(d.arbitro.estilo).nombre.toLowerCase()}, ${d.arbitro.nombre}: ${estiloArbitro(d.arbitro.estilo).texto.charAt(0).toLowerCase()}${estiloArbitro(d.arbitro.estilo).texto.slice(1)}` });
  if (d.espectadores?.lleno) out.push({ icono: 'users', texto: `Estadio lleno: la grada empujará a ${d.local.nombre}, sobre todo al final` });
  return out;
}

/** Nombre del clima para la previa. */
export const climaTexto = (id) => climaPorId(id).nombre;
