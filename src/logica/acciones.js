// Cómo fue cada acción del partido (6 dic, a petición del usuario: «revisa que haya variedad, que tenga sentido y sea
// acorde a lo que puede condicionar el resultado: táctica, jugadores, moral, cansancio, entrenador»).
// `describirAcciones` (servidor, al final de simularPartido) pone en cada gol, ocasión, tarjeta y cambio un `como`
// sacado de lo que lo provocó: la táctica de los dos, el rol y la habilidad especial del jugador, el cansancio del
// rival, el marcador y el minuto. Usa su propio azar: no toca el sorteo del partido (el resultado no cambia).
// `textoAccion` (navegador) lo convierte en una frase de una bolsa, elegida por el propio hecho (siempre la misma).
import { tactica } from './manager.js';

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function sortear(pesos, r) {
  const lista = Object.entries(pesos).filter(([, p]) => p > 0);
  const total = lista.reduce((s, [, p]) => s + p, 0);
  let x = r() * total;
  for (const [k, p] of lista) { x -= p; if (x <= 0) return k; }
  return lista[lista.length - 1]?.[0];
}
const tieneEsp = (j, efecto) => (j?.esp || []).some(([e]) => e === efecto);

/**
 * Pone `como` en goles y hechos. eq = { local: { e, campo }, visitante: { e, campo } } (e = equipo de la ficha con su
 * táctica; campo = jugadores del partido con sitio, rol, esp y desgaste).
 */
export function describirAcciones({ goles, hechos, eq }, semilla) {
  const r = azar(hash(`${semilla}|acciones`));
  // El que acabó en el campo o, si le cambiaron, el titular (con su posición como sitio)
  const jugador = (lado, nombre) => (eq[lado]?.campo || []).find((j) => j.nombre === nombre)
    || ((eq[lado]?.e?.jugadores || []).filter((j) => j && j.nombre === nombre).map((j) => ({ ...j, sitio: j.pos }))[0]);
  const otro = (lado) => (lado === 'local' ? 'visitante' : 'local');
  // Con el plan B puesto (6 dic), desde su minuto cuenta la táctica nueva
  const tac = (lado, minuto = 0) => { const p = eq[lado]?.planB; return tactica(p && minuto >= p.minuto ? p.a : eq[lado]?.e?.tactica).id; };
  const desgaste = (lado) => { const c = (eq[lado]?.campo || []).filter((j) => !j.expulsado); return c.reduce((m, j) => m + (j.desgaste || 0), 0) / Math.max(1, c.length); };
  const equipoTiene = (lado, efecto) => (eq[lado]?.campo || []).some((j) => tieneEsp(j, efecto));

  for (const g of goles) {
    if (g.frase) continue; // momento del modo carrera: trae su frase
    if (g.jugada) { // balón parado: la frase sale de la jugada; si el autor es especialista, se nota
      const j = jugador(g.equipo, g.autor);
      g.como = g.jugada === 'falta' && tieneEsp(j, 'falta') ? 'falta_especialista'
        : g.jugada === 'penalti' && tieneEsp(j, 'penalti') ? 'penalti_especialista'
        : g.jugada === 'corner' && tieneEsp(j, 'cabeza') ? 'corner_especialista' : g.jugada;
      continue;
    }
    const j = jugador(g.equipo, g.autor) || {};
    const mia = tac(g.equipo, g.minuto); const suya = tac(otro(g.equipo), g.minuto);
    const tarde = g.minuto > 60;
    const pesos = {
      contra: (mia === 'contra' ? 3 : 0.4) + (suya === 'presion' ? 2 : 0) + (tieneEsp(j, 'velocidad') ? 2.5 : 0) + (mia === 'autobus' ? 1.5 : 0),
      robo: (mia === 'presion' ? 3 : 0.3) + (equipoTiene(g.equipo, 'recuperador') ? 1.5 : 0),
      toque: (mia === 'posesion' ? 3 : 0.5) + (equipoTiene(g.equipo, 'vision') ? 1.5 : 0) + (suya === 'autobus' ? 1 : 0),
      largo: mia === 'directo' && j.sitio === 'DEL' ? 3 : 0, // juego directo (17 dic)
      centro: 0.8 + (equipoTiene(g.equipo, 'centro') ? 2 : 0) + (j.rol === 'referencia' ? 0.5 : 0),
      cabeza: (j.sitio === 'DEF' || j.sitio === 'DEL' ? 0.7 : 0.2) + (tieneEsp(j, 'cabeza') ? 3 : 0),
      regate: (j.sitio === 'DEL' ? 0.6 : 0.2) + (tieneEsp(j, 'regate') ? 4 : 0) + (tieneEsp(j, 'proteccion') ? 1 : 0),
      lejana: (j.sitio === 'MC' ? 1 : 0.3) + (tieneEsp(j, 'disparo') ? 4 : 0),
      llegada: (j.rol === 'llegador' ? 3 : j.sitio === 'MC' ? 0.6 : 0) + (tieneEsp(j, 'llegada') ? 3 : 0),
      area: (j.rol === 'referencia' || (j.sitio === 'DEL' && !j.rol) ? 1.8 : 0.4) + (tieneEsp(j, 'remate') ? 3 : 0),
      falso9: j.rol === 'falso9' ? 3 : 0,
      lateral: j.rol === 'lateral' ? 3 : 0,
      rechace: 0.8,
      // Solo si el rival está de verdad más cansado y ya tarde (19 dic: salía «la defensa, ya sin piernas» en el minuto 20)
      error: tarde && desgaste(otro(g.equipo)) - desgaste(g.equipo) >= 1.5 ? 3 : tarde && desgaste(otro(g.equipo)) - desgaste(g.equipo) >= 0.5 ? 0.4 : 0,
      decisivo: g.minuto >= 80 && tieneEsp(j, 'decisivo') ? 4 : 0,
      liderazgo: tarde && tieneEsp(j, 'liderazgo') ? 2 : 0,
    };
    g.como = sortear(pesos, r);
  }

  for (const h of hechos) {
    if (h.frase) continue; // momento del modo carrera: trae su frase
    if (['parada', 'palo', 'fuera'].includes(h.tipo)) {
      const j = jugador(h.equipo, h.autor) || {};
      const mia = tac(h.equipo, h.minuto);
      h.como = sortear({
        normal: 2,
        lejana: (j.sitio === 'MC' ? 1.2 : 0.3) + (tieneEsp(j, 'disparo') ? 3 : 0),
        cabeza: (j.sitio === 'DEF' ? 1.5 : j.sitio === 'DEL' ? 0.7 : 0.2) + (tieneEsp(j, 'cabeza') ? 2.5 : 0),
        mano: (mia === 'contra' ? 1.5 : 0.3) + (tieneEsp(j, 'velocidad') ? 2 : 0) + (j.sitio === 'DEL' ? 0.5 : 0),
        regate: tieneEsp(j, 'regate') ? 2.5 : 0.2,
      }, r);
    } else if (h.tipo === 'amarilla' || h.tipo === 'roja') {
      if (h.motivo === 'segunda amarilla') continue;
      const j = jugador(h.equipo, h.autor) || {};
      const suya = tac(otro(h.equipo), h.minuto); const mia = tac(h.equipo, h.minuto);
      const antes = goles.filter((g) => g.minuto <= h.minuto);
      const mios = antes.filter((g) => g.equipo === h.equipo).length; const suyos = antes.length - mios;
      h.como = sortear({
        normal: 1.5,
        contra: suya === 'contra' || equipoTiene(otro(h.equipo), 'velocidad') ? 2.5 : 0.3,
        presion: mia === 'presion' && j.sitio !== 'POR' ? 2.5 : 0,
        cansado: h.minuto >= 65 && (j.desgaste || 0) >= 5 && !j.entro ? 3 : 0, // el que ha entrado del banquillo no está «sin piernas»
        nervios: h.minuto >= 70 && mios < suyos ? 3 : 0,
        regate: equipoTiene(otro(h.equipo), 'regate') ? 1.5 : 0,
        marcaje: h.marca ? 4 : 0, // 6 dic: el que marca al hombre se gana la tarjeta persiguiendo a su par
      }, r);
    }
  }

  // Frase de cada acción sin repetir dentro del partido: cada bolsa empieza en un sitio al azar y va gastando frases
  const usadas = {};
  for (const x of [...goles.map((g) => ({ g, t: 'gol' })), ...hechos.map((h) => ({ g: h, t: h.tipo }))].sort((a, b) => a.g.minuto - b.g.minuto)) {
    const [clave, lista] = listaDe({ ...x.g, tipo: x.t });
    if (!lista) continue;
    const u = (usadas[clave] ||= { set: new Set(), inicio: Math.floor(r() * lista.length) });
    let i = 0;
    while (i < lista.length && u.set.has((u.inicio + i) % lista.length)) i += 1;
    const v = i < lista.length ? (u.inicio + i) % lista.length : Math.floor(r() * lista.length);
    u.set.add(v); x.g.v = v;
  }
}

// ── Frases ──────────────────────────────────────────────────────────────────────────────────────────────────────
// {A} autor, {P} portero, {M} marcador tras el gol, {E} quien entra, {S} quien sale
const GOL = {
  prorroga: ['¡Gol de {A} en la prórroga! Las piernas pesan, pero él llega ({M})', '¡{A} marca en la prórroga y desata la locura! ({M})', '¡Gol de {A}! Con el partido roto, encuentra el hueco en la prórroga ({M})', '¡{A} aparece en la prórroga para marcar! ({M})'],
  contra: ['¡Gol de {A} a la contra! Salida en tromba y definición perfecta ({M})', '¡{A} culmina un contragolpe de manual! ({M})', '¡Gol de {A}! Robo, tres pases y para dentro ({M})', '¡{A} se va solo al espacio y no perdona! ({M})'],
  robo: ['¡Gol de {A} tras un robo en campo rival! ({M})', '¡La presión da premio: {A} roba y marca! ({M})', '¡{A} aprovecha la pérdida del rival y la mete! ({M})', '¡Gol de {A}! Presión arriba, error del rival y a la red ({M})'],
  toque: ['¡Gol de {A} tras una jugada de veinte pases! ({M})', '¡Golazo de {A}! Combinación de tiralíneas ({M})', '¡{A} remata una jugada colectiva de manual! ({M})', '¡Gol de {A}! El balón circula hasta encontrar el hueco ({M})'],
  largo: ['¡Gol de {A}! Balón largo, control orientado y para dentro ({M})', '¡{A} caza un pelotazo a la espalda de la defensa y marca! ({M})', '¡Un balón largo desde atrás y {A} no perdona! ({M})', '¡{A} gana el duelo en el aire tras un envío largo y la mete! ({M})'],
  centro: ['¡Gol de {A}, que remata un centro medido! ({M})', '¡{A} empuja un centro desde la banda! ({M})', '¡Centro al corazón del área y {A} no falla! ({M})'],
  cabeza: ['¡Gol de cabeza de {A}! ({M})', '¡{A} se eleva más que nadie y la pone en la escuadra! ({M})', '¡Testarazo de {A} imparable! ({M})', '¡{A} gana el salto y marca de cabeza! ({M})'],
  regate: ['¡Golazo de {A}! Se deshace de dos defensas y define ({M})', '¡{A} regatea hasta al portero y marca! ({M})', '¡Gol de {A} tras una jugada individual de fantasía! ({M})', '¡{A} encara, recorta y la cruza! ({M})'],
  lejana: ['¡Zapatazo de {A} desde fuera del área! ({M})', '¡Golazo de {A} desde lejos, a la escuadra! ({M})', '¡{A} se la saca desde treinta metros! ({M})', '¡Disparo lejano de {A} y para dentro! ({M})'],
  llegada: ['¡Gol de {A}, que llega desde segunda línea! ({M})', '¡{A} aparece por sorpresa en el área y marca! ({M})', '¡Llegada de {A} desde atrás y gol! ({M})'],
  area: ['¡Gol de {A}, oportunista dentro del área! ({M})', '¡{A} remata a bocajarro! ({M})', '¡{A} no perdona en el área pequeña! ({M})', '¡Gol de {A}, que estaba donde tenía que estar! ({M})'],
  falso9: ['¡{A} baja a recibir, gira y marca! ({M})', '¡Gol de {A}! Sale del área, combina y llega para rematar ({M})'],
  lateral: ['¡Gol de {A}, que se incorpora por la banda! ({M})', '¡El lateral {A} sube y la clava! ({M})'],
  rechace: ['¡Gol de {A} tras un rechace! ({M})', '¡{A} caza el balón suelto y marca! ({M})', '¡{A} aprovecha un rebote en el área! ({M})'],
  error: ['¡Gol de {A}! La defensa rival, ya sin piernas, se lo regala ({M})', '¡{A} aprovecha el cansancio del rival y marca! ({M})', '¡Gol de {A}! El rival ya no llega a todo ({M})'],
  decisivo: ['¡{A} aparece cuando más quema! ({M})', '¡Gol de {A}, que siempre marca los que valen! ({M})'],
  liderazgo: ['¡{A} tira del equipo y marca! ({M})', '¡Gol de {A}, el que manda en el vestuario! ({M})'],
  penalti: ['¡Gol de {A} de penalti! ({M})', '¡{A} engaña al portero desde los once metros! ({M})', '¡{A} no falla desde el punto de penalti! ({M})'],
  penalti_especialista: ['¡{A} transforma el penalti con su sangre fría de siempre! ({M})', '¡Penalti marca de la casa: {A} no falla! ({M})'],
  falta: ['¡Gol de {A} de falta directa! ({M})', '¡{A} la mete por encima de la barrera! ({M})', '¡Golazo de falta de {A}! ({M})'],
  falta_especialista: ['¡{A} la clava de falta, su especialidad! ({M})', '¡Falta directa de {A} a la escuadra, como tantas veces! ({M})'],
  corner: ['¡Gol de {A} de cabeza tras un córner! ({M})', '¡{A} cabecea el saque de esquina a la red! ({M})', '¡Córner, cabezazo de {A} y gol! ({M})'],
  corner_especialista: ['¡{A} se impone en el córner como siempre y marca de cabeza! ({M})', '¡Nadie salta como {A}: gol de cabeza tras el córner! ({M})'],
};
const FALLO = {
  parada: {
    normal: ['Paradón de {P} a un tiro de {A}', '{P} se estira y saca el disparo de {A}', '{P} ataja sin problemas el tiro de {A}', '{P} despeja a córner el remate de {A}', '{P} bloca el disparo de {A}', 'Buena mano de {P} ante {A}', '{P} saca con el pie el tiro de {A}'],
    lejana: ['{A} prueba desde lejos y {P} la saca a mano cambiada', 'Disparo lejano de {A}: {P} vuela y la desvía', 'Misil de {A} desde fuera del área que despeja {P}', '{P} ve venir el tiro lejano de {A} y lo atrapa'],
    cabeza: ['Cabezazo de {A} que atrapa {P}', '{P} saca bajo palos el remate de cabeza de {A}'],
    mano: ['{A} se planta solo ante {P}, que gana el mano a mano', 'Mano a mano de {A} y {P} lo tapa todo', '{P} sale a los pies de {A} y le roba el gol', '{A} se va solo, pero {P} le gana la partida'],
    regate: ['{A} se va de dos, pero {P} le cierra el ángulo', 'Jugadón de {A} que acaba en las manos de {P}'],
  },
  palo: {
    normal: ['{A} la estrella en el palo', '¡Al palo! El tiro de {A} se topa con la madera', '{A} manda el balón al larguero'],
    lejana: ['Zapatazo de {A} desde lejos que repele el larguero', 'El disparo lejano de {A} se estrella en el poste'],
    cabeza: ['El cabezazo de {A} se va al palo', '{A} cabecea y la madera lo evita'],
    mano: ['{A} se queda solo y la manda al palo', 'Mano a mano de {A}… ¡y al poste!'],
    regate: ['{A} se va de todos y la estrella en el palo', 'Tras un regate, el tiro de {A} se topa con el poste'],
  },
  fuera: {
    normal: ['{A} la manda fuera', 'El tiro de {A} se marcha desviado', '{A} remata alto', 'Ocasión de {A}, que no encuentra portería'],
    lejana: ['{A} lo intenta desde lejos, pero se va fuera', 'Disparo lejano de {A} que se marcha por encima'],
    cabeza: ['El cabezazo de {A} se va por poco', '{A} remata de cabeza, desviado'],
    mano: ['{A} se queda solo y la manda fuera', 'Increíble lo que falla {A} solo ante el portero'],
    regate: ['{A} se deshace de su par, pero tira fuera', 'Buena jugada de {A} que acaba en la grada'],
  },
};
const MOTIVO = { 'falta táctica': 'una falta táctica', 'entrada a destiempo': 'una entrada a destiempo', 'entrada dura': 'una entrada dura', 'entrada temeraria': 'una entrada temeraria' };
const TARJETA = {
  normal: ['Amarilla para {A} por {MOT}', '{A} ve la amarilla por {MOT}', 'Tarjeta para {A}: {MOT}', 'El árbitro saca la amarilla a {A} por {MOT}', '{A} se gana la amarilla con {MOT}', 'Amonestado {A} por {MOT}'],
  contra: ['Amarilla para {A}, que corta una contra con {MOT}', '{A} frena el contraataque con {MOT}: amarilla', '{A} se lleva la amarilla para cortar una salida rápida', '{A} para la contra como sea: amarilla', 'Amarilla a {A}, que agarra al rival que salía lanzado'],
  presion: ['{A} se pasa de frenada en la presión: amarilla', 'Amarilla para {A}, que aprieta arriba con {MOT}', '{A} llega tarde en la presión y ve la amarilla', 'La presión alta le cuesta una amarilla a {A}', '{A} muerde arriba demasiado fuerte: amarilla', 'Amarilla a {A}, que va al choque al presionar'],
  cansado: ['{A}, ya sin piernas, llega tarde: amarilla', 'Amarilla para {A}, que no llega por el cansancio', '{A}, fundido, comete {MOT}: amarilla'],
  nervios: ['{A} pierde los nervios: amarilla por {MOT}', 'Con el marcador en contra, {A} se desespera: amarilla', 'Amarilla para {A}, desquiciado por el resultado'],
  regate: ['{A} no puede con el regateador y le hace {MOT}: amarilla', 'Amarilla para {A}, superado en el uno contra uno'],
  marcaje: ['{A} se gana la amarilla persiguiendo a {O}', 'Tanto marcar a {O} le cuesta una amarilla a {A}', '{A}, pegado a {O}, llega tarde: amarilla', 'Amarilla para {A}: {O} le estaba volviendo loco'],
};
const ROJA = {
  normal: ['¡Roja directa a {A} por {MOT}!', '¡{A} a la calle por {MOT}!'],
  contra: ['¡Roja directa a {A}, que corta una contra con {MOT}!', '¡{A} derriba al rival que se iba solo y ve la roja!'],
  marcaje: ['¡Roja directa a {A}, que se lleva por delante a {O}!', '¡{A} pierde la cabeza con {O} y ve la roja!'],
  presion: ['¡Roja para {A}, que se pasa de frenada en la presión!'],
  cansado: ['¡Roja para {A}, que llega tarde y sin piernas con {MOT}!'],
  nervios: ['¡{A} pierde la cabeza y se va expulsado!', '¡Roja a {A}, desquiciado por el marcador!'],
  regate: ['¡Roja a {A}, que derriba al regateador con {MOT}!'],
};
const SEGUNDA = ['¡Segunda amarilla y a la calle, {A}!', '¡{A} ve la segunda amarilla y deja a los suyos con diez!', '¡Doble amarilla para {A}: expulsado!'];
const CAMBIO = {
  tocado: ['{S} venía tocado del entrenamiento y no aguanta más: entra {E}', 'Estaba tocado: {S} deja su sitio a {E}', 'Cambio previsto: {S}, tocado, sale por {E}'],
  'decisión del capitán': ['Orden del capitán: entra {E} por {S}', 'El capitán mueve ficha: {E} por {S}', 'Cambio del capitán: sale {S}, entra {E}'],
  cansado: ['Entra {E} por {S}, que ya no podía más', 'Cambio: {E} por un {S} fundido', '{S} pide el cambio, agotado: entra {E}', 'Piernas frescas: {E} entra por {S}'],
  'sin chispa': ['Entra {E} por {S}, que no estaba fino', 'El míster quita a un apagado {S}: entra {E}', 'Cambio: {E} por {S}, sin chispa hoy'],
  'amonestado y cansado': ['Entra {E} por {S}, amonestado y sin piernas', 'El míster protege a {S}, con amarilla: entra {E}', 'Fuera {S}, al límite con la amarilla: entra {E}', 'Cambio por precaución: {E} por un {S} amonestado y fundido', '{S}, tocado y con tarjeta, deja su sitio a {E}', 'Antes de quedarse con diez, el míster cambia a {S} por {E}'],
  // El único cambio que mueve el dibujo (30 dic): el que acompaña al plan B
  'plan B': ['Plan B también en el dibujo: {E} por {S}', 'El plan B pide otra cosa: sale {S} y entra {E}', 'Cambio de dibujo: {E} entra por {S}', 'Con la táctica nueva, {S} deja su sitio a {E}', 'El míster completa el plan B: {E} por {S}'],
  // Cambios del míster por el marcador (6 dic): desde el 30 dic, por uno de la misma línea que ataca o defiende más
  arriesgar: ['Todo al ataque: fuera {S}, dentro {E}', 'El míster lo arriesga todo: entra {E} por {S}', 'Más pólvora: {E} por {S}', 'A la desesperada: sale {S} y entra {E}', '{S} deja su sitio a {E}: toca ir a por el gol', 'Cambio ofensivo: {E} entra por {S}'],
  'a por el partido': ['El míster no se conforma con el empate: {E} por {S}', 'A por la victoria: entra {E} por {S}', 'Un paso adelante: sale {S}, entra {E}', 'Cambio para ganarlo: {E} por {S}'],
  cerrar: ['Cerrojo: entra {E} por {S} para guardar la ventaja', 'El míster cierra el partido: {E} por {S}', 'Más músculo atrás: {E} entra por {S}', 'A guardar el resultado: sale {S}, entra {E}', 'Cambio defensivo: {E} por {S}', 'Toca sufrir: {E} entra por {S} para amarrar la victoria'],
  amarrar: ['El punto vale: entra {E} por {S}', 'Cambio para amarrar el empate: {E} por {S}', 'Sin riesgos: sale {S}, entra {E}', 'A no perder: {E} por {S}'],
  descanso: ['Partido resuelto: descanso para {S}, entra {E}', 'Minutos para {E}, que entra por {S}', 'El míster da aire a {S}: entra {E}', '{S} se va entre aplausos; entra {E}', 'Con el partido encarrilado, {E} por {S}'],
  amonestado: ['Fuera {S} antes de que vea la segunda: entra {E}', 'Entra {E} por {S}, que tiene amarilla', 'El míster no se la juega con {S}, amonestado: entra {E}', 'Sin jugársela: {S}, con tarjeta, deja su sitio a {E}'],
  portero: ['Sin portero, el míster sacrifica a {S}: entra {E} a la portería', 'Cambio obligado por la roja: {E} bajo palos, se va {S}', 'Entra {E}, el portero suplente, por {S}'],
  lesion: ['Cambio obligado: {E} entra por el lesionado {S}', 'Entra {E} por {S}, que se retira lesionado', '{S} no puede seguir: entra {E}', 'Por la lesión de {S}, al campo {E}'],
  // Lesión sin más suplentes que el portero: entra a jugar de campo antes que quedarse con uno menos (19 dic)
  lesionPortero: ['No quedan más cambios: el portero suplente {E} entra a jugar de campo por el lesionado {S}', 'Se lesiona {S} y solo queda un portero en el banquillo: {E} sale a jugar de campo', '{S} no puede seguir y el míster tira de lo que hay: {E}, portero, entra de jugador de campo'],
  otro: ['Entra {E} por {S}', 'Cambio: sale {S}, entra {E}'],
};

// Plan B (6 dic): el equipo cambia de táctica por el marcador ({T} = «la presión alta», «el autobús»…)
const TACTICA = [
  'Cambio de plan desde la banda: ahora, {T}', 'El míster cambia el guion: toca {T}', 'Plan B en marcha: {T}',
  'Nueva consigna desde la banda: {T}', 'Cambio de pizarra: ahora toca {T}', 'Se acabó lo de antes: {T}',
];

// Portero expulsado sin portero en el banquillo (6 dic)
const GUANTES = ['¡{A} se pone los guantes! No hay otro portero', 'Sin portero en el banquillo, {A} se va bajo palos', '{A} se viste de portero: toca improvisar'];

// Lesiones (6 dic)
const LESION = {
  entrada: ['¡Se duele {A}! La entrada le ha hecho daño y no puede seguir', '{A} cae lesionado tras una entrada dura', 'Mala noticia: {A} se retira tocado tras el golpe', '{A} no se levanta: lesionado tras la entrada'],
  muscular: ['{A} se echa la mano al muslo: lesión muscular', '{A} se para en seco: molestias musculares', '{A} pide el cambio, tocado', 'Pinchazo para {A}: no puede seguir'],
  sin: ['{A} se retira lesionado y, sin cambios, su equipo se queda con uno menos', 'Sin cambios disponibles: la lesión de {A} deja a su equipo con uno menos', '{A} no puede seguir y ya no quedan cambios: a jugar con uno menos'],
};

// Marcaje al hombre (6 dic): antes del pitido
const MARCAJE = ['Marcaje al hombre: {A} se pega a {O}', '{A} será la sombra de {O}', 'Orden del míster: {A}, a por {O} todo el partido', '{A} no dejará respirar a {O}'];
// Sin estrella clara en el rival, el marcador juega libre
const MARCAJE_LIBRE = ['Sin una estrella clara a la que marcar, {A} juega libre', '{A} no tiene a quién perseguir: juega a lo suyo', 'El rival no tiene estrella: {A} se olvida del marcaje'];

// Córners y faltas narrados (12 dic, narracion.js; solo en los partidos de 11). {A} saca o comete, {R} remata,
// {D} despeja, {P} portero, {B} recibe la falta.
const CORNER = {
  despeje: ['Córner de {A}: {D} la despeja de cabeza', 'Saca {A} el córner y {D} se impone por arriba', 'Córner botado por {A}; {D} la manda lejos', 'Centro de {A} desde la esquina: {D} despeja sin contemplaciones', 'Córner de {A} al primer palo, donde aparece {D} para alejarla'],
  remate_fuera: ['Córner de {A} y cabezazo de {R} que se va por encima', '{R} se eleva en el córner de {A}, pero la manda fuera', 'Saca {A} y {R} remata de cabeza: rozando el palo', 'Córner de {A}: {R} la toca de cabeza y se marcha desviada', '{R} gana el salto en el córner y el balón se pierde por la línea de fondo'],
  blocaje: ['Córner de {A}: sale {P} y la atrapa por arriba', '{P} bloca sin problemas el córner de {A}', 'Córner al segundo palo de {A}: {P} sale de puños', 'Saca {A} el córner y {P} se hace con el balón entre una nube de piernas'],
  corto: ['{A} saca en corto el córner, pero la jugada no prospera', 'Córner jugado en corto por {A}: el centro final se queda en nada', '{A} la toca corta desde la esquina y la defensa corta el centro'],
  rechace: ['Córner de {A}: el rechace le cae a {R}, que no acierta a rematar', 'Barullo en el área tras el córner de {A}; {R} remata mordido y la defensa despeja', 'El córner de {A} acaba en un rechace que {R} empalma fuera'],
};
const FALTA = {
  frontal: ['Falta de {A} sobre {B} en la frontal del área', '{A} derriba a {B} al borde del área: falta peligrosa', '{B} cae en la frontal tras el contacto de {A}', '{A} llega tarde y comete falta sobre {B} cerca del área'],
  medio: ['Falta de {A} sobre {B} en el centro del campo', '{A} corta el avance de {B} con falta', '{A} se lleva por delante a {B} en la medular', 'El árbitro pita falta de {A} sobre {B}'],
  banda: ['Falta de {A} sobre {B} junto a la banda', '{A} frena a {B} con falta pegado a la línea', '{B} se va de {A} por la banda y este lo agarra: falta'],
};
const BARRERA = ['{A} lanza la falta y el balón da en la barrera', 'Falta directa de {A}: se estrella en la barrera', '{A} la intenta por encima de la barrera, pero un defensor salta y la toca', 'Disparo de {A} desde la frontal que rebota en la barrera'];

// Tiros tapados y jugadas sin tiro (13 dic, narracion.js; liga, copa y carrera). {A} protagoniza, {D} corta,
// {B} compañero (o el atacante, en la salida del portero).
const BLOQUEO = ['Disparo de {A} que tapa {D} con el cuerpo', '{A} prueba desde fuera, pero {D} se cruza y la desvía', 'Tiro de {A} bloqueado por {D}', '{A} arma la pierna y {D} se tira al suelo para tapar el disparo', '{A} busca el gol, pero el balón se estrella en {D}'];
const JUGADA = {
  pase: ['Gran pase de {A} buscando a {B}, pero {D} llega antes', '{A} filtra un balón entre líneas para {B}; corta {D}', 'Combinación rápida: {A} y {B} tocan, pero {D} corta la jugada', '{A} abre a banda para {B}, que no consigue desbordar', 'Paciencia: {A} mueve el balón de lado a lado buscando el hueco', 'Balón en largo de {A} para {B}: lo controla {D}'],
  centro: ['Centro de {A} al área que despeja {D}', '{A} pone el balón al segundo palo, pero no llega {B}', 'Centro tenso de {A}: {D} se anticipa a {B}', '{A} llega a línea de fondo y su centro se queda sin rematador', 'Centro pasado de {A}: nadie llega'],
  regate: ['{A} se va de uno en una baldosa, pero {D} le cierra el paso', 'Qué jugada de {A}: dribla a dos y al final {D} se la quita', '{A} encara a {D} y le gana la espalda, pero se le va largo el balón', 'Bicicleta de {A} ante {D}: la grada se levanta', '{A} intenta el caño a {D}; no le sale'],
  fuera_juego: ['{A} se escapa solo… pero el asistente levanta la bandera: fuera de juego', 'Fuera de juego de {A}, que había salido medio metro antes', '{A} cae en la trampa del fuera de juego', 'Bandera arriba: {A} estaba adelantado'],
  contra: ['Contraataque de {A}: tres contra dos, pero {D} corta la jugada', '¡Salida rápida! {A} corre todo el campo y {D} llega justo a tiempo', '{A} lanza la contra, pero el último pase no llega', 'Transición rapidísima con {A}, que se queda sin compañeros'],
  robo: ['{A} roba arriba y busca a {B}, pero {D} recupera', 'Presión de {A} y balón recuperado en campo rival', '{A} le pisa los talones al rival y le roba la cartera; {B} no llega al pase', 'Recuperación de {A} en tres cuartos: la jugada muere en {D}'],
  llegada: ['{A} llega desde atrás y {D} le cierra en el último momento', 'Llegada de {A} al área: se le escapa el control', '{A} pide el balón en el área, pero {D} se lo impide', 'Aparece {A} por sorpresa… y {D} despeja'],
  largo: ['Balón largo de {A} buscando a {B}: {D} gana el salto', '{A} se salta el centro del campo con un pelotazo para {B}, pero {D} lo controla', 'Envío largo de {A}; {B} la baja con el pecho, pero {D} le roba la cartera', '{A} busca la carrera de {B} a la espalda de la defensa: se le va larga', 'Pelotazo de {A}: {B} pelea el balón con {D}, que se lo lleva'],
  salida: ['Sale {A} de su área y se anticipa a {B}', '{A} sale a por el balón largo y gana a {B}', '{A}, atento, atrapa el balón antes de que llegue {B}', 'Buena salida de {A} ante {B}: el peligro se acaba'],
};
const rellenar = (f, v) => f.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const de = (lista, x) => lista[hash(`${x.tipo}|${x.minuto}|${x.autor || x.entra || ''}|${x.equipo}`) % lista.length];

/** Bolsa de frases de una acción (y su clave, para no repetir frase dentro del mismo partido). */
function listaDe(x) {
  switch (x.tipo) {
    case 'gol': return GOL[x.como] ? [`gol|${x.como}`, GOL[x.como]] : GOL[x.jugada] ? [`gol|${x.jugada}`, GOL[x.jugada]] : ['gol|otro', GOL.rechace.concat(GOL.area)];
    case 'parada': case 'palo': case 'fuera': return [`${x.tipo}|${x.como || 'normal'}`, FALLO[x.tipo][x.como] || FALLO[x.tipo].normal];
    case 'amarilla': return [`amarilla|${x.como || 'normal'}`, TARJETA[x.como] || TARJETA.normal];
    case 'roja': return x.motivo === 'segunda amarilla' ? ['segunda', SEGUNDA] : [`roja|${x.como || 'normal'}`, ROJA[x.como] || ROJA.normal];
    case 'cambio': return x.deCampo ? ['cambio|lesionPortero', CAMBIO.lesionPortero] : [`cambio|${x.motivo}`, CAMBIO[x.motivo] || CAMBIO.otro];
    case 'tactica': return ['tactica', TACTICA];
    case 'guantes': return ['guantes', GUANTES];
    case 'lesion': return x.sinCambio ? ['lesion|sin', LESION.sin] : [`lesion|${x.causa}`, LESION[x.causa] || LESION.muscular];
    case 'marcaje': return x.libre ? ['marcaje|libre', MARCAJE_LIBRE] : ['marcaje', MARCAJE];
    case 'corner': return [`corner|${x.resultado}`, CORNER[x.resultado] || CORNER.despeje];
    case 'falta': return [`falta|${x.zona}`, FALTA[x.zona] || FALTA.medio];
    case 'falta_barrera': return ['falta_barrera', BARRERA];
    case 'tiro_bloqueado': return ['tiro_bloqueado', x.defensor ? BLOQUEO : BLOQUEO.slice(2, 3)];
    case 'jugada': return [`jugada|${x.clase}`, JUGADA[x.clase] || JUGADA.pase];
    default: return [null, null];
  }
}

/**
 * Frase de una acción (gol o hecho). `v` (puesto en describirAcciones) elige la frase sin repetir dentro del partido;
 * las jornadas guardadas antes del 6 dic no traen `como` ni `v`: frase general elegida por el propio hecho.
 */
export function textoAccion(x) {
  const [, lista] = listaDe(x);
  if (!lista) return null;
  const vars = { T: x.a ? tactica(x.a).con : '', O: x.marca || x.objetivo, A: x.autor, P: x.portero, M: x.marcador, E: x.entra, S: x.sale, R: x.rematador, D: x.defensor || 'la defensa', B: x.sobre || 'un rival', MOT: MOTIVO[x.motivo] || x.motivo || 'una falta' };
  return rellenar(Number.isInteger(x.v) ? lista[x.v % lista.length] : de(lista, x), vars);
}
