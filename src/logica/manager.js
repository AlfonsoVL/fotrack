// Mánager: el jugador es el entrenador de su club. Habilidades (puntos por aciertos, rachas y liga),
// tácticas tipo piedra-papel-tijera, capitán y forma de la semana. Funciones puras, comunes a la
// demo y al servidor. Así dos jugadores con los mismos cromos tienen equipos distintos.

// Puntos de habilidad (4 dic): un solo entrenador para todas las ligas.
//  · 1 punto cada ACIERTOS_POR_PUNTO aciertos de reto (no hace falta que sean seguidos);
//  · 1 punto extra por cada racha de PUNTOS_POR_RACHA días seguidos con algún acierto;
//  · 1 punto cada JORNADAS_POR_PUNTO jornadas de liga, ganes, pierdas o descanses (cada domingo cuenta una vez aunque estés
//    en varias ligas). Hasta el 20 dic era 1 por domingo con victoria: hacía bola de nieve; los ganados así se conservan;
//  · 1 punto por cada domingo con el signo de la quiniela acertado;
//  · PUNTOS_TITULO por cada liga ganada (en cada liga).
// Cada nivel cuesta su número (el 1 cuesta 1, el 5 cuesta 5): una habilidad al máximo, 15; todas (nueve desde el 22 dic), 135.
export const PUNTOS_POR_RACHA = 7; // días seguidos con algún acierto = 1 punto extra
export const ACIERTOS_POR_PUNTO = 7;
export const JORNADAS_POR_PUNTO = 3;
export const PUNTO_JORNADA_DESDE = '2026-12-21'; // lunes de la primera semana que cuenta por jornadas (domingo 27 dic); antes, por victorias
export const DOBLE_LEYENDA_DESDE = '2026-12-13';
export const PUNTOS_TITULO = 3;
export const NIVEL_MAX = 5;
export const costeNivel = (n) => n;
/** Puntos gastados en unas habilidades: cada nivel cuesta su número. */
export const costeHabilidades = (h = {}) => IDS_HABILIDAD.reduce((t, id) => t + ((h?.[id] || 0) * ((h?.[id] || 0) + 1)) / 2, 0);

export const HABILIDADES = [
  { id: 'vestuario', nombre: 'Gestión de vestuario', icono: 'users', descripcion: 'Cada nivel suaviza un punto la mala forma de la semana (sin bajar de −1), sube la forma de todos desde el nivel 2, saca más de las charlas tras el partido y amortigua las que salen mal.' },
  { id: 'quimica', nombre: 'Coordinación', icono: 'flask', descripcion: 'Cada nivel hace que la química entre jugadores valga un 25 % más.' },
  { id: 'ataque', nombre: 'Ataque', icono: 'goal', descripcion: 'Cada nivel, un 5 % más de ocasiones de gol.' },
  { id: 'defensa', nombre: 'Defensa', icono: 'shield', descripcion: 'Cada nivel, un 5 % menos de ocasiones para el rival.' },
  { id: 'contra', nombre: 'Contraataque', con: 'el contraataque', icono: 'zap', descripcion: 'Cada nivel, un 6 % más de goles contra rivales que juegan con presión alta o posesión.' },
  { id: 'cantera', nombre: 'Cantera', icono: 'sprout', descripcion: 'Cada nivel suma 2 a la media de los canteranos que tapan huecos.' },
  // 22 dic, a petición del usuario («más variedad a la hora de repartir las mejoras»)
  { id: 'libreta', nombre: 'Libreta táctica', icono: 'book-open', descripcion: 'Cada nivel, hasta un 5 % más de ocasiones con una táctica que tu equipo domina. Depende de la familiaridad: con el 40 % inicial no da nada y con el 100 % da todo.' },
  { id: 'fisico', nombre: 'Preparación física', icono: 'timer', descripcion: 'Cada nivel, tus jugadores se cansan menos en la segunda parte y se lesionan algo menos. Al máximo compensa de sobra lo que cansa el entrenamiento intenso.' },
  { id: 'balon', nombre: 'Balón parado', icono: 'corner-up-right', descripcion: 'Cada nivel, un 20 % más de peligro en tus faltas y córners y un 8 % menos en los del rival.' },
];
// Las tres nuevas (22 dic): simuladas con los equipos reales de la jornada del 20 dic (25.200 partidos por caso). Un nivel
// de ataque o defensa vale +0,05 puntos por partido; libreta con la táctica dominada, +0,05; balón parado, +0,04;
// físico, +0,03-0,04. Subir el encaje o la familiaridad a secas no servía: casi todos llegan ya al 100 % de encaje.
export const LIBRETA = 0.05;
export const QUIMICA_MISTER = 0.25; // Coordinación: lo que suma cada nivel a la química (0,15 hasta el 24 dic)
export const FORMA_VESTUARIO = [0, 0, 1, 2, 3, 3]; // Gestión de vestuario (24 dic): forma de más para todos en cada nivel
export const FISICO = 0.3; // puntos de desgaste que quita cada nivel, por jugador y tramo
export const BALON_MISTER = { propio: 0.2, rival: 0.08 };
/** Parte de la Libreta que se aprovecha con una familiaridad (40 → 0, 100 → 1). */
export const dominio = (familiaridad) => Math.max(0, Math.min(1, ((familiaridad ?? 40) - 40) / 60));
/** % de ocasiones de más que da la Libreta con esa familiaridad (para pintarlo). */
export const extraLibreta = (nivel, familiaridad) => Math.round(100 * LIBRETA * (nivel || 0) * dominio(familiaridad));

// ── Maestría (24 dic, a petición del usuario: «si los jugadores eligen caminos distintos») ──
// La primera habilidad que llega al nivel 5 es la maestría del míster y da un premio extra; solo hay una por míster (las
// demás pueden llegar al 5, sin premio). Antes, repartir los puntos ganaba siempre a especializarse, porque los niveles
// altos cuestan más y dan lo mismo. `nivel` = lo que rinde ese 5 en el partido (ataque: como un nivel 8, +40 %). Cantera
// no tiene. La elegida se guarda en `entrenadores.habilidades.maestria` (sin migración); medido en CLAUDE.md.
export const MAESTRIA = {
  ataque: { nivel: 8 }, defensa: { nivel: 6.5 }, contra: { nivel: 11 }, libreta: { nivel: 10 }, balon: { nivel: 7.5 },
  fisico: { nivel: 9, ocasiones: 0.075 }, quimica: { puntuacion: 3 }, vestuario: { forma: 3 },
};
/** Id de la habilidad en la que el míster es maestro (la guardada o, si no hay, la primera al máximo) o null. */
export function maestriaDe(h) {
  const vale = (id) => !!MAESTRIA[id] && h?.[id] >= NIVEL_MAX;
  return vale(h?.maestria) ? h.maestria : IDS_HABILIDAD.find(vale) || null;
}
const premioMaestria = (h, id, que) => (maestriaDe(h) === id ? MAESTRIA[id][que] || 0 : 0);
/** Nivel con el que rinde una habilidad en el partido: el suyo o, con la maestría, el del premio. */
export const nivelHabilidad = (h, id) => premioMaestria(h, id, 'nivel') || h?.[id] || 0;
/** Multiplicador de ocasiones de la maestría en Preparación física. */
export const ocasionesMaestria = (h) => 1 + premioMaestria(h, 'fisico', 'ocasiones');
/** Puntuación que suma la maestría en Coordinación, aparte de la química. */
export const puntuacionMaestria = (h) => premioMaestria(h, 'quimica', 'puntuacion');
/** Forma de más para todos por Gestión de vestuario (nivel y maestría). */
export const formaVestuario = (h) => (FORMA_VESTUARIO[h?.vestuario || 0] || 0) + premioMaestria(h, 'vestuario', 'forma');
// Redistribución gratis (22 dic): al salir las tres nuevas, cada míster puede recuperar una vez los puntos gastados.
// Hasta el 31 de enero desde el 24 dic (antes, el 10): llegar a una maestría cuesta 15 puntos y nadie los tenía aún.
// La marca `redistribuido` va dentro de `entrenadores.habilidades` (sin migración).
export const REDISTRIBUIR_HASTA = '2027-01-31';
export const IDS_HABILIDAD = HABILIDADES.map((x) => x.id);

// Cada táctica gana a la siguiente del círculo y pierde con la anterior:
// presión > posesión > autobús > contraataque > presión. Las opuestas (presión-autobús y
// posesión-contraataque) se neutralizan.
export const TACTICAS = [
  { id: 'presion', nombre: 'Presión alta', con: 'la presión alta', icono: 'flame', gana: 'posesion', ritmo: 1.12, descripcion: 'Robar arriba. Ahoga a los que tocan, pero deja la espalda libre.' },
  { id: 'posesion', nombre: 'Posesión', con: 'la posesión', icono: 'repeat', gana: 'autobus', ritmo: 1, descripcion: 'Balón y paciencia. Desmonta a los que se encierran.' },
  { id: 'autobus', nombre: 'Autobús', con: 'el autobús', icono: 'bus', gana: 'contra', ritmo: 0.78, descripcion: 'Todos atrás. Deja sin espacios al que vive de la contra.' },
  { id: 'contra', nombre: 'Contraataque', con: 'el contraataque', icono: 'zap', gana: 'presion', ritmo: 1.04, descripcion: 'Esperar y salir rápido. Castiga a los que presionan.' },
  // Fuera del círculo (4 dic): no gana ni pierde contra ninguna; su encaje sale de la media del once. La opción segura.
  // Juego directo (17 dic, a petición del usuario: una táctica para quien tiene una delantera de mucha media). Fuera del
  // círculo, como la equilibrada: no gana ni pierde la pizarra; su efecto va en factorOcasiones (liga.js, JUEGO_DIRECTO).
  { id: 'directo', nombre: 'Juego directo', con: 'el juego directo', icono: 'crosshair', gana: null, ritmo: 1.08, descripcion: 'Balón largo a los de arriba. Rinde según tu delantera: va bien contra la presión y mal contra el autobús, y te pueden robar más.' },
  { id: 'equilibrada', nombre: 'Equilibrada', con: 'el planteamiento equilibrado', icono: 'scale', gana: null, ritmo: 1, descripcion: 'Ni arriesgas ni te pillan: no gana ni pierde la pizarra contra nadie. Rinde según el nivel de tu once.' },
];
/** Las cuatro del círculo piedra-papel-tijera (sin la equilibrada). */
export const CICLO_TACTICAS = TACTICAS.filter((t) => t.gana);
export const TACTICA_INICIAL = 'posesion';
const TACTICA = Object.fromEntries(TACTICAS.map((t) => [t.id, t]));
export const tactica = (id) => TACTICA[id] || TACTICA[TACTICA_INICIAL];

/** 1 si a gana a b, -1 si pierde, 0 si se neutralizan o son iguales. */
export function ventajaTactica(a, b) {
  if (tactica(a).gana === tactica(b).id) return 1;
  if (tactica(b).gana === tactica(a).id) return -1;
  return 0;
}

// ── Encaje táctico (3 dic) ──
// Lo bien que le va a tu once la táctica elegida (0-100). Sale de lo que ya tienen los cromos:
//  · Presión alta: forma media del equipo (35 %), moral (25 %), defensa de medios y delanteros (20 %) y delanteros que
//    presionan arriba (20 %: tres = todo, dos = 0,6, uno = 0,2; 13 dic, a petición del usuario).
//  · Posesión: creación de los medios (60 %) y química (40 %).
//  · Contraataque: ataque de los delanteros (45 %), el mejor pasador entre medios y delanteros (30 %) y jugadores por
//    detrás del balón (25 %: un delantero = todo, dos = 0,6, tres = 0,2; 13 dic: todos defienden, roban y salen).
//  · Autobús: defensa de los defensas (50 %), el portero (25 %) y jugar con tres atrás (25 %).
//  · Juego directo (17 dic): ataque de los delanteros (50 %), su media (25 %) y cuántos hay arriba (25 %: tres = todo,
//    dos = 0,7, uno = 0,3). El falso 9 no cuenta como delantero (baja a recibir).
// Un jugador fuera de su sitio cuenta con 10 puntos menos en el encaje (su media en ese sitio sale de logica/posiciones.js);
// los canteranos, con 55 en todo + 2 por nivel de cantera.
const entre = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const promedio = (l) => (l.length ? l.reduce((t, x) => t + x, 0) / l.length : 0);
const mayus = (t) => t[0].toUpperCase() + t.slice(1);

/** jugadores = [{ pos (sitio), posNatural?, forma?, atributos? }] · opciones = { quimica, moral (0-100), cantera (nivel) }. */
export function encajeTactico(jugadores = [], { quimica = 0, moral = 50, cantera = 0, familiaridad = null } = {}) {
  const lista = jugadores.map((j) => {
    const a = j.atributos || { ataque: 55, creacion: 55, defensa: 55, porteria: 55 };
    const extra = j.atributos ? (j.posNatural && j.posNatural !== j.pos ? -10 : 0) : 2 * cantera;
    return { pos: j.pos, rol: j.rol || null, forma: j.forma || 0, media: j.media ?? 75, ataque: a.ataque + extra, creacion: a.creacion + extra, defensa: a.defensa + extra, porteria: a.porteria + extra };
  });
  const de = (...pos) => lista.filter((j) => pos.includes(j.pos));
  // Roles de la pizarra (4 dic): el falso 9 y el lateral que sube cuentan en la posesión; el llegador, en el
  // contraataque; el pivote, en el autobús (y el lateral que sube deja de contar en él).
  const deRol = (...roles) => lista.filter((j) => roles.includes(j.rol));
  const creadores = [...de('MC'), ...deRol('falso9', 'lateral')];
  const rematadores = [...de('DEL').filter((j) => j.rol !== 'falso9'), ...deRol('llegador')];
  const zagueros = [...de('DEF').filter((j) => j.rol !== 'lateral'), ...deRol('pivote')];
  const o = (l, alt) => (l.length ? l : alt);
  const campo = de('DEF', 'MC', 'DEL');
  const delanteros = de('DEL').length; // presión y contraataque (13 dic)
  const arriba = de('DEL').filter((j) => j.rol !== 'falso9'); // juego directo (17 dic)
  const factores = {
    presion: [
      [0.35, entre(promedio(lista.map((j) => j.forma)), -2, 2), 'el equipo llega en forma', 'el equipo no llega en forma'],
      [0.25, entre(moral, 20, 80), 'la moral está alta', 'la moral está baja'],
      [0.2, entre(promedio(o(de('MC', 'DEL'), campo).map((j) => j.defensa)), 45, 80), 'medios y delanteros ayudan atrás', 'arriba no ayudan a defender'],
      [0.2, delanteros >= 3 ? 1 : delanteros === 2 ? 0.6 : 0.2, 'presionas arriba con varios delanteros', 'con un solo delantero cuesta presionar arriba'],
    ],
    posesion: [
      [0.6, entre(promedio(o(creadores, campo).map((j) => j.creacion)), 80, 99), 'tus medios mueven bien el balón', 'te falta un medio que mueva el balón'],
      [0.4, entre(quimica, 0, 14), 'el equipo se entiende', 'falta química para tocar'],
    ],
    contra: [
      [0.45, entre(promedio(o(rematadores, o(de('DEL'), o(de('MC'), campo))).map((j) => j.ataque)), 85, 99), 'tus delanteros tienen gol', 'arriba falta pegada'],
      [0.3, entre(Math.max(0, ...o(de('MC', 'DEL'), campo).map((j) => j.creacion)), 88, 99), 'tienes quien dé el último pase', 'nadie da el último pase'],
      [0.25, delanteros <= 1 ? 1 : delanteros === 2 ? 0.6 : 0.2, 'todos defienden detrás del balón', 'con tantos arriba cuesta robar y salir'],
    ],
    autobus: [
      [0.5, entre(promedio(o(zagueros, o(de('DEF'), campo)).map((j) => j.defensa)), 80, 99), 'tu defensa es sólida', 'tu defensa hace aguas'],
      [0.25, entre(Math.max(0, ...de('POR').map((j) => j.porteria)), 80, 99), 'el portero da seguridad', 'el portero no da seguridad'],
      [0.25, zagueros.length >= 3 ? 1 : zagueros.length === 2 ? 0.5 : 0, 'juegas con tres atrás', 'con dos defensas cuesta encerrarse'],
    ],
    directo: [
      [0.5, entre(promedio(o(arriba, o(de('MC'), campo)).map((j) => j.ataque)), 86, 99), 'tus delanteros tienen gol', 'arriba falta pegada'],
      [0.25, entre(promedio(o(arriba, o(de('MC'), campo)).map((j) => j.media)), 85, 97), 'tienes delanteros de mucho nivel', 'tus delanteros no tienen nivel para ganar balones largos'],
      [0.25, arriba.length >= 3 ? 1 : arriba.length === 2 ? 0.7 : 0.3, 'tienes varios arriba para recibir', 'con un solo delantero los balones largos no llegan a nadie'],
    ],
    equilibrada: [
      [1, entre(promedio(lista.map((j) => j.media)), 72, 92), 'el once tiene nivel para todo', 'al once le falta nivel'],
    ],
  };
  return Object.fromEntries(Object.entries(factores).map(([id, fs]) => {
    const base = Math.round(100 * fs.reduce((t, [p, v]) => t + p * v, 0));
    const orden = [...fs].sort((a, b) => b[1] - a[1]);
    const mejor = orden[0]; const peor = orden[orden.length - 1];
    const motivo = base >= 60 ? mayus(mejor[2]) : base < 40 ? mayus(peor[3]) : `${mayus(mejor[2])}, pero ${peor[3]}`;
    // Familiaridad (4 dic): lo que suma haberla usado los domingos anteriores
    const f = familiaridad?.[id] || 0;
    const extra = extraFamiliaridad(f);
    return [id, { valor: Math.min(100, base + extra), motivo, familiaridad: f, extra }];
  }));
}

// ── Familiaridad (4 dic, decidido con el usuario) ──
// Cada táctica tiene una familiaridad de 40 a 100 por entrenador: todas empiezan en 40 (se entrenan todas; 4 dic, a
// petición del usuario) y nunca bajan de ahí; +25 cada domingo que se juega con ella (al máximo en 3 domingos) y −10
// cada domingo que no (desde la primera semana con equipo guardado; las semanas sin guardar cuentan como la táctica de
// serie, que es la que se juega). Suma al encaje hasta +12 con 100 (+5 con 40). El precio: en «Rival del domingo» los
// demás ven la táctica de tu última jornada, así que especializarte te hace previsible.
export const FAMILIARIDAD = { base: 40, sube: 25, ensayo: 15, baja: 10, maxEncaje: 12 };
export const extraFamiliaridad = (f) => Math.round((FAMILIARIDAD.maxEncaje * Math.max(0, Math.min(100, f || 0))) / 100);
const sumaSemana = (lunes, n) => new Date(Date.parse(`${lunes}T12:00:00Z`) + n * 7 * 86400000).toISOString().slice(0, 10);
// ── Entrenamiento de la semana (4 dic, decidido con el usuario) ──
// Cada semana se entrena una táctica (no hace falta que sea la que se juega) con una intensidad: suma familiaridad a
// esa táctica (cuenta ya para el domingo de esa semana y se queda, como la que se gana jugando) y cambia la forma y el
// cansancio del domingo. La intensa quita 1 de forma (no con «Gestión de vestuario» 3 o más) y cansa: +1 de desgaste
// por tramo en la segunda parte. Sin elegir: normal, de la táctica puesta.
export const INTENSIDADES = [
  { id: 'suave', nombre: 'Suave', familiaridad: 10, forma: 1, cansancio: 0, texto: 'Llegan frescos: +1 de forma a todos.' },
  { id: 'normal', nombre: 'Normal', familiaridad: 20, forma: 0, cansancio: 0, texto: 'Sin coste.' },
  { id: 'intensa', nombre: 'Intensa', familiaridad: 35, forma: -1, cansancio: 1, texto: '−1 de forma a todos y se cansan antes en la segunda parte.' },
];
const INTENSIDAD = Object.fromEntries(INTENSIDADES.map((x) => [x.id, x]));
export const intensidadDe = (id) => INTENSIDAD[id] || INTENSIDAD.normal;
/** Entrenamiento válido: { tactica, intensidad }; sin elegir, normal de la táctica que se juega. */
export function entrenamientoLimpio(e, tacticaJugada = TACTICA_INICIAL) {
  return { tactica: TACTICA[e?.tactica] ? e.tactica : tactica(tacticaJugada).id, intensidad: INTENSIDAD[e?.intensidad] ? e.intensidad : 'normal' };
}
// ── Plan B (6 dic, decidido con el usuario) ──
// Una regla opcional por semana: «si en el minuto 61 (o 76) voy perdiendo / empatando / ganando, paso a <táctica>».
// La decide el jugador (no el míster solo, para que la táctica de la semana siga siendo la gran decisión), el rival no
// la ve y, si se cumple, desde ese tramo la pizarra se recalcula con la táctica nueva y su encaje (con su familiaridad).
export const PLAN_B_MINUTOS = [61, 76];
export const PLAN_B_CUANDO = [
  { id: 'perdiendo', nombre: 'perdiendo' }, { id: 'empatando', nombre: 'empatando' }, { id: 'ganando', nombre: 'ganando' },
];
/** Plan B válido ({ tactica, cuando, minuto }) o null (sin plan, táctica no válida o la misma que la de la semana). */
export function planBLimpio(p, tacticaSemana = null) {
  if (!p || !TACTICA[p.tactica] || p.tactica === tacticaSemana) return null;
  if (!PLAN_B_CUANDO.some((c) => c.id === p.cuando)) return null;
  return { tactica: p.tactica, cuando: p.cuando, minuto: PLAN_B_MINUTOS.includes(Number(p.minuto)) ? Number(p.minuto) : PLAN_B_MINUTOS[0] };
}
/** ¿Se cumple la condición del plan B con este marcador (goles propios − del rival)? */
export const cumplePlanB = (p, dif) => !!p && (p.cuando === 'perdiendo' ? dif < 0 : p.cuando === 'ganando' ? dif > 0 : dif === 0);

/** Cambio de forma por el entrenamiento (la intensa no quita forma con vestuario 3 o más). */
export const formaEntrenamiento = (e, vestuario = 0) => { const x = intensidadDe(e?.intensidad).forma; return x < 0 && vestuario >= 3 ? 0 : x; };
export const cansancioEntrenamiento = (e) => intensidadDe(e?.intensidad).cansancio;

/**
 * Familiaridad de cada táctica para el domingo de la semana `lunes`. historial = [{ semana (lunes), tactica,
 * entrenamiento, ensayo (táctica del amistoso del viernes, +15; amistosos.js) }] de las semanas con equipo guardado. Las semanas anteriores cuentan entero (entrenamiento + domingo
 * jugado; −10 a las que ni se entrenan ni se juegan) desde la primera guardada; la semana `lunes`, solo su
 * entrenamiento (el domingo aún no se ha jugado), salvo con `conActual: false`. Devuelve { presion: 40-100, … }.
 */
export function familiaridades(historial = [], lunes, { conActual = true } = {}) {
  const f = Object.fromEntries(TACTICAS.map((t) => [t.id, FAMILIARIDAD.base]));
  const filas = new Map((historial || []).map((x) => [String(x.semana).slice(0, 10), x]));
  const tope = (x) => Math.max(FAMILIARIDAD.base, Math.min(100, x));
  const semanas = [...filas.keys()].filter((w) => w < lunes).sort();
  if (semanas.length) {
    for (let w = semanas[0]; w < lunes; w = sumaSemana(w, 1)) {
      const fila = filas.get(w);
      const t = tactica(fila?.tactica || TACTICA_INICIAL).id;
      const e = entrenamientoLimpio(fila?.entrenamiento, t);
      // Táctica por liga (16 dic): sube cada táctica que se jugó ese domingo en alguna de sus ligas
      const usadas = Array.isArray(fila?.porLiga?.usadas) && fila.porLiga.usadas.length ? fila.porLiga.usadas : [t];
      for (const id of Object.keys(f)) {
        const suma = (usadas.includes(id) ? FAMILIARIDAD.sube : 0) + (id === fila?.ensayo ? FAMILIARIDAD.ensayo : 0) + (id === e.tactica ? intensidadDe(e.intensidad).familiaridad : 0);
        f[id] = tope(suma ? f[id] + suma : f[id] - FAMILIARIDAD.baja);
      }
    }
  }
  if (conActual) {
    const fila = filas.get(lunes);
    const e = entrenamientoLimpio(fila?.entrenamiento, fila?.tactica || TACTICA_INICIAL);
    f[e.tactica] = tope(f[e.tactica] + intensidadDe(e.intensidad).familiaridad);
    if (fila?.ensayo) f[fila.ensayo] = tope(f[fila.ensayo] + FAMILIARIDAD.ensayo);
  }
  return f;
}

/** Nivel del encaje para pintarlo: alto (≥ 70), medio o bajo (< 40, la táctica puede salir mal). */
export const nivelEncaje = (v) => (v >= 70 ? 'alto' : v < 40 ? 'bajo' : 'medio');

export const COLORES_CLUB = ['#d6202a', '#1d4fa3', '#0f8a3c', '#f2c200', '#111111', '#ffffff', '#6a2c91', '#f07a12', '#7ec8f2', '#7a1630'];
export const PATRONES_CLUB = ['liso', 'rayas', 'mitad', 'banda', 'franja'];

export function habilidadesLimpias(h = {}) {
  const niveles = Object.fromEntries(IDS_HABILIDAD.map((id) => [id, Math.max(0, Math.min(NIVEL_MAX, Math.floor(Number(h?.[id]) || 0)))]));
  const maestria = maestriaDe({ ...niveles, maestria: h?.maestria });
  return maestria ? { ...niveles, maestria } : niveles;
}

/** Lo que se guarda en la base: las habilidades (con la maestría, si la hay) y, si ya la usó, la marca de la redistribución gratis. */
export const habilidadesGuardables = (h = {}, cambios = {}) => ({ ...habilidadesLimpias({ ...h, ...cambios }), ...(h?.redistribuido || cambios.redistribuido ? { redistribuido: true } : {}) });

/**
 * Puntos de habilidad ganados por todas las vías. cromos = los del jugador; jornadas = jornadas de liga desde
 * PUNTO_JORNADA_DESDE; victorias = domingos ganados antes de esa fecha; titulos = ligas ganadas. Devuelve { ganados, desglose, racha, faltan (días para el extra de racha),
 * aciertos, faltanAciertos }.
 */
export function puntosEntrenador(cromos, hoy, { victorias = 0, jornadas = 0, titulos = 0, quinielas = 0 } = {}) {
  const r = puntosDeRacha(cromos, hoy);
  // 12 dic (a petición del usuario: premiar a quien elige Leyenda): desde DOBLE_LEYENDA_DESDE, un acierto en Leyenda
  // cuenta doble para el próximo punto (los de antes, sencillos, para no regalar puntos de golpe)
  const aciertos = cromos.filter((c) => !c.origen || c.origen === 'reto')
    .reduce((t, c) => t + (c.nivel === 'leyenda' && String(c.fecha).slice(0, 10) >= DOBLE_LEYENDA_DESDE ? 2 : 1), 0);
  // quinielas (4 dic): 1 por cada domingo con el signo de la quiniela acertado en alguna liga
  const desglose = { aciertos: Math.floor(aciertos / ACIERTOS_POR_PUNTO), racha: r.ganados, jornadas: Math.floor(jornadas / JORNADAS_POR_PUNTO), victorias, titulos: titulos * PUNTOS_TITULO, quinielas };
  return {
    ganados: desglose.aciertos + desglose.racha + desglose.jornadas + desglose.victorias + desglose.titulos + desglose.quinielas, desglose,
    racha: r.racha, faltan: r.faltan, aciertos, faltanAciertos: ACIERTOS_POR_PUNTO - (aciertos % ACIERTOS_POR_PUNTO), jornadas,
  };
}

/**
 * Lo que falta para el próximo punto de habilidad (4 dic, para que se vea): la vía más cercana entre aciertos
 * (cada 7) y racha (7 días seguidos); a igualdad, aciertos. Devuelve { via, faltan, hechos, total, texto }.
 * Las jornadas de liga (1 cada 3) se enseñan aparte.
 */
export function proximoPunto(p) {
  const aciertos = { via: 'aciertos', faltan: p.faltanAciertos, hechos: ACIERTOS_POR_PUNTO - p.faltanAciertos, total: ACIERTOS_POR_PUNTO };
  const racha = { via: 'racha', faltan: p.faltan, hechos: PUNTOS_POR_RACHA - p.faltan, total: PUNTOS_POR_RACHA };
  const x = racha.faltan < aciertos.faltan ? racha : aciertos;
  const que = x.via === 'aciertos' ? (x.faltan === 1 ? 'acierto' : 'aciertos') : (x.faltan === 1 ? 'día de racha' : 'días de racha');
  return { ...x, texto: `Te ${x.faltan === 1 ? 'falta' : 'faltan'} ${x.faltan} ${que} para mejorar a tu entrenador` };
}

/** Qué da una habilidad en el nivel `n` (para «Mejorar» en Mi club). Mismos números que la simulación. */
export function efectoNivel(id, n) {
  switch (id) {
    case 'vestuario': return `${FORMA_VESTUARIO[n] ? `+${FORMA_VESTUARIO[n]} de forma a todos, ` : ''}forma más estable y charlas mejores (+${6 * n} % de que salga bien una arriesgada)`;
    case 'quimica': return `la química vale un ${Math.round(100 * QUIMICA_MISTER * n)} % más`;
    case 'ataque': return `+${5 * n} % de ocasiones de gol`;
    case 'defensa': return `−${5 * n} % de ocasiones para el rival`;
    case 'contra': return `+${6 * n} % de goles contra presión alta o posesión`;
    case 'cantera': return `+${2 * n} de media a los canteranos`;
    case 'libreta': return `hasta +${5 * n} % de ocasiones con una táctica dominada (familiaridad 100 %)`;
    case 'fisico': return `cada jugador se cansa ${String(Math.round(3 * n) / 10).replace('.', ',')} puntos menos cada cuarto de hora desde el descanso`;
    case 'balon': return `+${20 * n} % de peligro en tus faltas y córners y −${8 * n} % en los del rival`;
    default: return '';
  }
}

/** Qué da la maestría de una habilidad, en total con su nivel 5 (null = no tiene). Mismos números que la simulación. */
export function efectoMaestria(id) {
  const m = MAESTRIA[id]; const x = (n) => String(Math.round(10 * n) / 10).replace('.', ',');
  switch (id) {
    case 'vestuario': return `+${FORMA_VESTUARIO[NIVEL_MAX] + m.forma} de forma a todos, en vez de +${FORMA_VESTUARIO[NIVEL_MAX]}`;
    case 'quimica': return `además de la química, +${m.puntuacion} de puntuación al equipo`;
    case 'ataque': return `+${x(5 * m.nivel)} % de ocasiones de gol, en vez de +25 %`;
    case 'defensa': return `−${x(5 * m.nivel)} % de ocasiones para el rival, en vez de −25 %`;
    case 'contra': return `+${x(6 * m.nivel)} % de ocasiones contra presión alta o posesión, en vez de +30 %`;
    case 'libreta': return `hasta +${x(100 * LIBRETA * m.nivel)} % de ocasiones con una táctica dominada, en vez de +25 %`;
    case 'fisico': return `cada jugador se cansa ${x(FISICO * m.nivel)} puntos menos cada cuarto de hora, en vez de 1,5, y +${x(100 * m.ocasiones)} % de ocasiones`;
    case 'balon': return `+${x(100 * BALON_MISTER.propio * m.nivel)} % de peligro en tus faltas y córners y −${x(100 * BALON_MISTER.rival * m.nivel)} % en los del rival, en vez de +100 % y −40 %`;
    default: return null;
  }
}

/** Puntos extra por racha: 1 por cada 7 días seguidos con algún acierto (según la fecha del reto). */
export function puntosDeRacha(cromos, hoy) {
  const dias = [...new Set(cromos.filter((c) => !c.origen || c.origen === 'reto').map((c) => String(c.fecha).slice(0, 10)))].sort();
  let ganados = 0; let largo = 0; let anterior = null; let ultimoFin = null;
  for (const d of dias) {
    largo = anterior && Date.parse(d) - Date.parse(anterior) === 86400000 ? largo + 1 : 1;
    if (largo % PUNTOS_POR_RACHA === 0) ganados += 1;
    anterior = d; ultimoFin = d;
  }
  const viva = ultimoFin && hoy && (Date.parse(hoy) - Date.parse(ultimoFin)) <= 86400000;
  const actual = viva ? largo : 0;
  return { ganados, racha: actual, faltan: PUNTOS_POR_RACHA - (actual % PUNTOS_POR_RACHA) };
}

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * Forma de la semana de un cromo (−4 a +4), distinta para cada entrenador. El vestuario suaviza los bajones un punto
 * por nivel, pero desde el 12 dic (a petición del usuario) nunca los borra del todo: un bajón se queda al menos en −1,
 * para que rotar a los que están mal siga siendo una decisión aunque el vestuario esté al máximo.
 */
export function formaDe(jugador, futbolista, lunes, vestuario = 0) {
  const v = (hash(`${jugador}|${futbolista}|${lunes}`) % 9) - 4;
  return v < 0 ? Math.min(-1, v + vestuario) : v;
}

/** Datos de entrenador y club que se pueden guardar (texto limpio y valores de listas cerradas). */
export function perfilLimpio({ nombre, club, colores, patron } = {}) {
  const limpio = (t, max) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, max);
  const c = Array.isArray(colores) ? colores.filter((x) => COLORES_CLUB.includes(x)).slice(0, 2) : [];
  return {
    nombre: limpio(nombre, 24),
    club: limpio(club, 24),
    colores: c.length === 2 && c[0] !== c[1] ? c : [COLORES_CLUB[0], COLORES_CLUB[5]],
    patron: PATRONES_CLUB.includes(patron) ? patron : 'liso',
  };
}

/** Siglas para el escudo del club propio (3 letras como mucho). */
export function siglasDe(nombre) {
  const palabras = String(nombre || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9 ]/g, '').split(' ').filter(Boolean);
  const utiles = palabras.filter((p) => !['DE', 'DEL', 'LA', 'EL', 'LOS', 'LAS', 'Y'].includes(p));
  const base = utiles.length ? utiles : palabras;
  if (base.length >= 2) return base.slice(0, 3).map((p) => p[0]).join('');
  return (base[0] || 'FT').slice(0, 3);
}
