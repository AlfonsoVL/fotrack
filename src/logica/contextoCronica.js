// Lo que rodea a un partido, para la crónica escrita (21 dic, a petición del usuario: «teniendo en cuenta el historial de
// partidos y la clasificación»): cómo llegaban los dos equipos, qué se jugaban, sus rachas y sus partidos anteriores.
// Lógica pura. Todo se calcula aquí y al modelo solo le llega ya en palabras, para que no eche cuentas. Solo mira lo
// jugado ANTES de esa jornada y este partido: con los partidos escalonados, el resto de la jornada puede estar por jugar.
import { clasificacion, hash } from './liga.js';

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const juega = (p, x) => p.local === x || p.visitante === x;
const signo = (p, x) => { const d = (p.golesLocal - p.golesVisitante) * (p.local === x ? 1 : -1); return d > 0 ? 'G' : d < 0 ? 'P' : 'E'; };
/** Cuántos partidos seguidos, desde el último, cumplen `vale`. */
const seguidos = (signos, vale) => { let n = 0; while (n < signos.length && vale(signos[signos.length - 1 - n])) n += 1; return n; };

/** `entera` = `antes` son todos sus partidos de la temporada (quien entró con ella empezada trae un balance aparte). */
function rachaTexto(nombre, antes, ahora, entera) {
  const s = [...antes, ahora]; const out = [];
  const ganados = seguidos(s, (x) => x === 'G'); const perdidos = seguidos(s, (x) => x === 'P');
  const sinPerder = seguidos(s, (x) => x !== 'P'); const sinGanar = seguidos(s, (x) => x !== 'G');
  if (ganados >= 2) out.push(`lleva ${ganados} victorias seguidas, contando la de hoy`);
  else if (sinPerder >= 3) out.push(`lleva ${sinPerder} partidos sin perder`);
  if (perdidos >= 2) out.push(`lleva ${perdidos} derrotas seguidas, contando la de hoy`);
  else if (sinGanar >= 3) out.push(`lleva ${sinGanar} partidos sin ganar`);
  if (antes.length && entera) {
    if (ahora === 'G' && !antes.includes('G')) out.push('es su primera victoria de la temporada');
    if (ahora !== 'P' && antes.every((x) => x === 'P')) out.push(`${ahora === 'G' ? 'son sus primeros puntos' : 'es su primer punto'}`);
    if (ahora === 'P' && !antes.includes('P')) out.push('es su primera derrota de la temporada');
    if (ahora === 'P' && antes.every((x) => x === 'P')) out.push('lo ha perdido todo hasta ahora');
    if (ahora === 'G' && antes.every((x) => x === 'G')) out.push('lo ha ganado todo hasta ahora');
  }
  if (antes.length) {
    const corta = seguidos(antes, (x) => x === 'P');
    if (ahora !== 'P' && corta >= 2) out.push(`corta una racha de ${corta} derrotas`);
    const cortada = seguidos(antes, (x) => x === 'G');
    if (ahora !== 'G' && cortada >= 2) out.push(`se le acaba una racha de ${cortada} victorias`);
  }
  return out.length ? `${nombre}, contando este partido: ${out.join('; ')}` : null;
}

/** Qué se jugaban, según la tabla de antes del partido. `zona` = { suben, bajan } (modo carrera) o null. */
function loQueSeJugaban({ a, b, na, nb, tabla, p, numero, total, zona }) {
  const n = tabla.length; const out = [];
  const [arriba, abajo] = a.posicion < b.posicion ? [a, b] : [b, a];
  const nom = (x) => (x === a ? na : nb);
  const dif = arriba.pts - abajo.pts;
  const lejos = dif ? `a ${plural(dif, 'punto', 'puntos')}` : 'empatados a puntos';
  if (abajo.posicion === n && arriba.posicion === n - 1) out.push(`duelo directo entre el penúltimo (${nom(arriba)}) y el último (${nom(abajo)}), ${lejos}: se jugaban no ser el colista`);
  else if (arriba.posicion === 1 && abajo.posicion === 2) out.push(`duelo directo por el liderato entre el primero (${nom(arriba)}) y el segundo (${nom(abajo)}), ${lejos}`);
  else if (arriba.posicion === 1 && abajo.posicion === n) out.push(`el líder (${nom(arriba)}) contra el último (${nom(abajo)}), ${lejos}`);
  else if (abajo.posicion - arriba.posicion === 1 && dif <= 3) out.push(`duelo directo entre vecinos de la tabla, ${arriba.posicion}.º y ${abajo.posicion}.º, ${lejos}`);
  else if (abajo.posicion - arriba.posicion >= Math.ceil(n / 2)) out.push(`uno de arriba (${nom(arriba)}, ${arriba.posicion}.º) contra uno de abajo (${nom(abajo)}, ${abajo.posicion}.º)`);
  const quedan = total - numero + 1; // jornadas que quedaban contando esta: tope de partidos de cualquiera
  if (total && quedan === 1) out.push('era la última jornada de la temporada');
  if (zona && total && numero > total / 2) {
    for (const x of [a, b]) {
      if (x.posicion <= zona.suben) out.push(`${nom(x)} llegaba en puestos de ascenso`);
      else if (x.posicion > n - zona.bajan) out.push(`${nom(x)} llegaba en puestos de descenso`);
    }
  }
  if (total && numero > total * 0.6) {
    const lider = tabla[0];
    for (const x of [a, b]) {
      const otro = x === a ? b : a; const pts = { G: 3, E: 1, P: 0 }; const mio = signo(p, x === a ? p.local : p.visitante);
      if (x !== lider && x.pts + 3 * quedan < lider.pts) continue; // ya no tenía opciones: no es noticia
      const tope = (y) => (y === otro ? y.pts + pts[signo(p, y === a ? p.local : p.visitante)] + 3 * (quedan - 1) : y.pts + 3 * quedan);
      const demas = tabla.filter((y) => y !== x);
      const yaEra = demas.every((y) => x.pts > y.pts + 3 * quedan);
      if (yaEra) out.push(`${nom(x)} ya era campeón matemático`);
      else if (demas.every((y) => x.pts + pts[mio] > tope(y))) out.push(`con este resultado ${nom(x)} es CAMPEÓN matemático de la liga`);
      else if (x.pts + pts[mio] + 3 * (quedan - 1) < lider.pts) out.push(`con este resultado ${nom(x)} se queda sin opciones matemáticas de ganar la liga`);
      else if (x === lider) out.push(`${nom(x)} llegaba líder con ${plural(x.pts - tabla[1].pts, 'punto', 'puntos')} sobre el segundo`);
      else out.push(`${nom(x)} llegaba a ${plural(lider.pts - x.pts, 'punto', 'puntos')} del líder`);
    }
  }
  return out;
}

/** El gancho de la crónica: lo que hace especial el partido, ya con su punto de broma. Null si no hay nada que destacar. */
function gancho({ a, b, na, nb, tabla, p, numero, total, copa, suyos }) {
  const d = p.golesLocal - p.golesVisitante;
  const [gana, pierde] = d > 0 ? [na, nb] : [nb, na];
  const res = d ? `gana ${gana} y pierde ${pierde}` : 'empatan';
  if (copa) return copa.final ? `era la final de la copa: ${copa.gana} levanta el trofeo y ${copa.pierde} se queda con cara de foto de familia` : null;
  if (!a || !b || !tabla) return null;
  const n = tabla.length; const [x, y] = a.posicion < b.posicion ? [a, b] : [b, a];
  const nom = (z) => (z === a ? na : nb); const final = total && numero > total * 0.8;
  if (y.posicion === n && x.posicion === n - 1) {
    return `último contra penúltimo: se jugaban la temporada en un partido, la final de los que miran la tabla empezando por abajo${final ? ', y en plena recta final' : ''}; ${res}${d ? `, y el farolillo rojo le mira a los ojos a ${pierde}` : ', y ninguno de los dos se quita el farolillo rojo de encima'}`;
  }
  if (x.posicion === 1 && y.posicion === 2) return `primero contra segundo: duelo directo por el liderato${final ? ' en plena recta final, media liga en un partido' : ''}; ${res}`;
  if (x.posicion === 1 && y.posicion === n) return `el líder contra el último${(d > 0 ? a : b) === y && d ? `: el colista ${nom(y)} le saca los colores al líder ${nom(x)}` : d ? ': no hubo milagro' : `: el colista ${nom(y)} le rasca un empate al líder ${nom(x)}`}`;
  if (d && y.posicion - x.posicion >= Math.ceil(n / 2) && (d > 0 ? a : b) === y) return `campanada: ${nom(y)}, ${y.posicion}.º, tumba a ${nom(x)}, ${x.posicion}.º`;
  const u = suyos[suyos.length - 1]?.q;
  if (u && d) {
    const antes = signo(u, d > 0 ? p.local : p.visitante);
    if (antes === 'P') return `revancha: ${pierde} ganó el partido anterior entre los dos y ahora ${gana} se la devuelve`;
    if (antes === 'G') return `${gana} vuelve a ganar a ${pierde}, que ya le tiene tomada la medida`;
  }
  return null;
}

/**
 * Líneas de contexto de un partido `p` ya jugado. `jornadas` = las terminadas o no de la competición regular, con
 * { numero, temporada, partidos }; solo se usan las anteriores a (temporada, numero). `equipos` = ids que competían en esa
 * jornada; `ventajas` = id → balance con el que entró. `copa` = { ronda, final } si el partido es de copa (la tabla y el
 * historial son los de su liga). `total` = jornadas de la temporada.
 */
export function contextoCronica(p, { jornadas, temporada = 1, numero, total = 0, equipos, ventajas = {}, zona = null, copa = null }) {
  const na = p.equipos.local.nombre; const nb = p.equipos.visitante.nombre;
  const previas = jornadas.filter((j) => (j.temporada || 1) < temporada || ((j.temporada || 1) === temporada && j.numero < numero))
    .sort((x, y) => (x.temporada || 1) - (y.temporada || 1) || x.numero - y.numero);
  const deEsta = previas.filter((j) => (j.temporada || 1) === temporada);
  const tabla = clasificacion(equipos, deEsta, {}, ventajas);
  const a = tabla.find((x) => x.id === p.local); const b = tabla.find((x) => x.id === p.visitante);
  const lineas = [];
  if (copa) lineas.push(copa.final ? 'Era la final de la copa: el que ganaba se llevaba el título' : `Eliminatoria a partido único (${copa.ronda}): el que perdía quedaba eliminado`);
  else if (total) lineas.push(`Jornada ${numero} de ${total}${numero <= total / 4 ? ' (la temporada acaba de empezar)' : numero > total * 0.8 ? ' (recta final)' : ''}`);
  if (deEsta.length) {
    for (const [x, nombre, id] of [[a, na, p.local], [b, nb, p.visitante]]) {
      if (!x) { lineas.push(`${nombre}: equipo invitado, no juega la liga`); continue; }
      const s = deEsta.flatMap((j) => j.partidos.filter((q) => juega(q, id)).map((q) => signo(q, id)));
      lineas.push(`${nombre} llegaba ${x.posicion}.º de ${tabla.length}${copa ? ' en la liga' : ''}, con ${plural(x.pts, 'punto', 'puntos')} (${plural(x.g, 'victoria', 'victorias')}, ${plural(x.e, 'empate', 'empates')}, ${plural(x.p, 'derrota', 'derrotas')}; ${plural(x.gf, 'gol', 'goles')} a favor y ${x.gc} en contra)${s.length > 1 ? `. Últimos resultados, del más antiguo al más reciente: ${s.slice(-5).map((r) => ({ G: 'ganó', E: 'empató', P: 'perdió' }[r])).join(', ')}` : ''}`);
      if (!copa) { const r = rachaTexto(nombre, s, signo(p, id), x.pj === s.length); if (r) lineas.push(r); }
    }
    if (a && b && !copa) lineas.push(...loQueSeJugaban({ a, b, na, nb, tabla, p, numero, total, zona }).map((x) => `Lo que se jugaban: ${x}`));
  } else if (!copa) lineas.push('Primer partido de la temporada para los dos: aún no había clasificación');
  // Historial entre los dos: todos los partidos de liga anteriores
  const suyos = previas.flatMap((j) => j.partidos.filter((q) => juega(q, p.local) && juega(q, p.visitante)).map((q) => ({ q, j })));
  if (!suyos.length) lineas.push('Historial: nunca se habían enfrentado');
  else {
    const n = (id) => (id === p.local ? na : nb); const g = (id) => suyos.filter(({ q }) => signo(q, id) === 'G').length;
    lineas.push(`Historial entre los dos antes de este partido: ${plural(suyos.length, 'partido', 'partidos')}; ${na} ganó ${g(p.local)}, ${nb} ganó ${g(p.visitante)}, ${plural(suyos.length - g(p.local) - g(p.visitante), 'empate', 'empates')}`,
      ...suyos.slice(-3).map(({ q, j }) => `Partido anterior: ${n(q.local)} ${q.golesLocal}-${q.golesVisitante} ${n(q.visitante)} (${(j.temporada || 1) === temporada ? 'esta temporada' : `temporada ${j.temporada || 1}`}, jornada ${j.numero})`));
  }
  const d = p.golesLocal - p.golesVisitante || (p.ganador === 'local' ? 1 : -1);
  const g = gancho({ a, b, na, nb, tabla: deEsta.length ? tabla : null, p, numero, total, suyos, copa: copa && { ...copa, gana: d > 0 ? na : nb, pierde: d > 0 ? nb : na } });
  return g ? [`LA HISTORIA DEL PARTIDO: ${g}`, ...lineas] : lineas;
}

/**
 * Hechos de una jornada entera de liga, para «La Gaceta»: resultados con lo que se jugaban, la tabla de antes y la de
 * después, las rachas y los nombres propios. `j` = la jornada terminada; el resto, como en contextoCronica.
 */
export function hechosJornada(j, { liga, jornadas, total = 0, ventajas = {}, notas = [] }) {
  const temporada = j.temporada || 1;
  const ids = [...j.partidos.flatMap((p) => [p.local, p.visitante]), ...(j.descansa ? [j.descansa] : [])];
  const nombres = Object.fromEntries(j.partidos.flatMap((p) => [[p.local, p.equipos.local.nombre], [p.visitante, p.equipos.visitante.nombre]]));
  const deEsta = jornadas.filter((x) => (x.temporada || 1) === temporada && x.numero < j.numero);
  if (j.descansa) nombres[j.descansa] = deEsta.flatMap((x) => x.partidos).map((p) => (p.local === j.descansa ? p.equipos.local.nombre : p.visitante === j.descansa ? p.equipos.visitante.nombre : null)).filter(Boolean).pop() || 'Otro equipo';
  const tabla = clasificacion(ids, [...deEsta, j], nombres, ventajas);
  const antes = deEsta.length ? Object.fromEntries(clasificacion(ids, deEsta, nombres, ventajas).map((x) => [x.id, x.posicion])) : null;
  const mueve = (x) => { const d = antes ? antes[x.id] - x.posicion : 0; return d ? `, ${d > 0 ? 'sube' : 'baja'} ${plural(Math.abs(d), 'puesto', 'puestos')}` : antes ? ', no se mueve' : ''; };
  return [
    `Liga: ${liga}. Jornada ${j.numero}${total ? ` de ${total}` : ''}`,
    'Resultados (local-visitante) y su contexto:',
    ...j.partidos.flatMap((p) => {
      const de = (l) => { const n = {}; for (const g of p.goles.filter((x) => x.equipo === l)) n[g.autor] = (n[g.autor] || 0) + 1; return Object.entries(n).map(([a, k]) => (k > 1 ? `${a} (${k} goles)` : a)).join(', '); };
      const ctx = contextoCronica(p, { jornadas, temporada, numero: j.numero, total, equipos: ids, ventajas })
        .filter((x) => /^(LA HISTORIA|Lo que se jugaban|Partido anterior)|contando este partido/.test(x));
      const goles = ['local', 'visitante'].map((l) => de(l) && `goles de ${p.equipos[l].nombre}: ${de(l)}`).filter(Boolean);
      const rojas = (p.hechos || []).filter((h) => h.tipo === 'roja').map((h) => `expulsado ${h.autor}, de ${p.equipos[h.equipo].nombre}`);
      // ¿Remontó? Quien gana fue perdiendo en algún momento
      const gana = p.golesLocal > p.golesVisitante ? 1 : p.golesLocal < p.golesVisitante ? -1 : 0;
      const remontada = gana && p.goles.some((g) => { const [x, y] = String(g.marcador).split('-').map(Number); return (x - y) * gana < 0; })
        ? [`remontada de ${p.equipos[gana > 0 ? 'local' : 'visitante'].nombre}, que fue perdiendo`] : [];
      const tarde = p.goles.slice(-1).filter((g) => g.minuto >= 85).map((g) => `el último gol, de ${g.autor}, en el ${g.minuto}'`);
      return [`* ${p.equipos.local.nombre} ${p.golesLocal}-${p.golesVisitante} ${p.equipos.visitante.nombre}. ${[...goles, ...remontada, ...rojas, ...tarde].join('; ')}`, ...ctx.map((x) => `  ${x}`)];
    }),
    j.descansa && `Descansaba ${nombres[j.descansa]}`,
    notas.length && `Mejores futbolistas de la jornada: ${notas.map((x) => `${x.nombre} (${x.equipo}), nota ${x.nota}`).join('; ')}`,
    `Cómo queda la tabla (${tabla.length} equipos; solo la cabeza, la cola y quien más se mueve):`,
    ...tabla.filter((x) => x.posicion <= 3 || x.posicion >= tabla.length - 1 || (antes && Math.abs(antes[x.id] - x.posicion) >= 3)).map((x) => `${x.posicion}.º ${x.equipo}, ${plural(x.pts, 'punto', 'puntos')}${x.id === j.descansa ? ', descansaba' : ''}${mueve(x)}`),
  ].filter(Boolean).join('\n');
}

/** Qué partido era, en corto, para la pantalla: { etiqueta, antetitulo } o null. Mismos casos que `gancho`. */
function etiquetaDe({ a, b, tabla, p, copa, suyos }) {
  if (copa) return copa.final ? { etiqueta: 'La final de la copa', antetitulo: 'Se jugaban el título' } : { etiqueta: `${copa.ronda} de la copa`, antetitulo: 'El que perdía, a casa' };
  if (!a || !b || !tabla) return null;
  const n = tabla.length; const d = p.golesLocal - p.golesVisitante;
  const [x, y] = a.posicion < b.posicion ? [a, b] : [b, a];
  if (y.posicion === n && x.posicion === n - 1) return { etiqueta: 'Duelo directo · último contra penúltimo', antetitulo: 'Se jugaban no ser colistas' };
  if (x.posicion === 1 && y.posicion === 2) return { etiqueta: 'Duelo directo · primero contra segundo', antetitulo: 'Se jugaban el liderato' };
  if (x.posicion === 1 && y.posicion === n) return { etiqueta: 'El líder contra el último', antetitulo: d && (d > 0 ? a : b) === y ? 'El colista se rebela' : 'La punta y la cola' };
  if (d && y.posicion - x.posicion >= Math.ceil(n / 2) && (d > 0 ? a : b) === y) return { etiqueta: `Campanada · el ${y.posicion}.º tumba al ${x.posicion}.º`, antetitulo: 'Nadie lo vio venir' };
  const u = suyos[suyos.length - 1]?.q;
  if (u && d && signo(u, d > 0 ? p.local : p.visitante) === 'P') return { etiqueta: 'La revancha', antetitulo: 'Había cuentas pendientes' };
  if (y.posicion - x.posicion === 1 && x.pts - y.pts <= 3) return { etiqueta: `Duelo directo · ${x.posicion}.º contra ${y.posicion}.º`, antetitulo: 'Vecinos y rivales' };
  return null;
}

/**
 * Lo mismo que `contextoCronica`, en datos para la pantalla de la crónica: qué partido era, cómo llegaban (puesto, puntos
 * y últimos 5) y el cara a cara. Tampoco mira nada posterior al partido.
 */
export function vistaContexto(p, { jornadas, temporada = 1, numero, equipos, ventajas = {}, copa = null }) {
  const previas = jornadas.filter((j) => (j.temporada || 1) < temporada || ((j.temporada || 1) === temporada && j.numero < numero))
    .sort((x, y) => (x.temporada || 1) - (y.temporada || 1) || x.numero - y.numero);
  const deEsta = previas.filter((j) => (j.temporada || 1) === temporada);
  const tabla = deEsta.length ? clasificacion(equipos, deEsta, {}, ventajas) : null;
  const fila = (id) => tabla?.find((x) => x.id === id) || null;
  const suyos = previas.flatMap((j) => j.partidos.filter((q) => juega(q, p.local) && juega(q, p.visitante)).map((q) => ({ q, j })));
  const llegaba = (id) => { const x = fila(id); return x && { puesto: x.posicion, pts: x.pts,
    ultimos: deEsta.flatMap((j) => j.partidos.filter((q) => juega(q, id)).map((q) => signo(q, id))).slice(-5) }; };
  const gana = (id) => suyos.filter(({ q }) => signo(q, id) === 'G').length;
  const u = suyos[suyos.length - 1]?.q;
  const n = (id) => p.equipos[id === p.local ? 'local' : 'visitante'].nombre;
  return {
    ...(etiquetaDe({ a: fila(p.local), b: fila(p.visitante), tabla, p, copa, suyos }) || {}),
    llegaban: tabla ? { local: llegaba(p.local), visitante: llegaba(p.visitante) } : null,
    cara: { local: gana(p.local), visitante: gana(p.visitante), empates: suyos.length - gana(p.local) - gana(p.visitante),
      ultimo: u ? `${n(u.local)} ${u.golesLocal}-${u.golesVisitante} ${n(u.visitante)}` : null },
  };
}

/** Datos de la portada de «La Gaceta»: la tabla con lo que se ha movido cada uno y el palo de la jornada. */
export function vistaJornada(j, { jornadas, nombres, ventajas = {} }) {
  const temporada = j.temporada || 1;
  const ids = [...j.partidos.flatMap((p) => [p.local, p.visitante]), ...(j.descansa ? [j.descansa] : [])];
  const deEsta = jornadas.filter((x) => (x.temporada || 1) === temporada && x.numero < j.numero);
  const antes = deEsta.length ? Object.fromEntries(clasificacion(ids, deEsta, nombres, ventajas).map((x) => [x.id, x.posicion])) : null;
  const tabla = clasificacion(ids, [...deEsta, j], nombres, ventajas)
    .map((x) => ({ id: x.id, puesto: x.posicion, equipo: x.equipo, pts: x.pts, mueve: antes ? Math.sign(antes[x.id] - x.posicion) : 0 }));
  // El palo: la derrota más abultada; a igualdad, la de quien iba más arriba
  const palo = j.partidos.filter((p) => p.golesLocal !== p.golesVisitante)
    .map((p) => { const id = p.golesLocal < p.golesVisitante ? p.local : p.visitante;
      return { id, equipo: nombres[id], marcador: `${p.golesLocal}-${p.golesVisitante}`, dif: Math.abs(p.golesLocal - p.golesVisitante) }; })
    .sort((x, y) => y.dif - x.dif || (antes ? antes[x.id] - antes[y.id] : 0))[0] || null;
  return { tabla, palo };
}

/**
 * Foto de portada de La Gaceta (public/gaceta/<foto>.webp) y su pie. Se juntan todas las que cuadran con lo que pasó en la
 * jornada y se elige una por semilla: siempre la misma para esa jornada, y distinta de unas a otras.
 */
export function fotoPortada(j, { tabla, palo, heroe = null }) {
  const deEquipo = (x, p) => ({ ...x, p, club: p.equipos[x.equipo]?.nombre });
  const goles = j.partidos.flatMap((p) => (p.goles || []).map((g) => deEquipo(g, p)));
  const roja = j.partidos.flatMap((p) => (p.hechos || []).filter((x) => x.tipo === 'roja').map((x) => deEquipo(x, p)))[0];
  const falta = goles.find((g) => g.jugada === 'falta');
  // Penalti que decide: lo marca quien gana por un gol
  const penalti = goles.find((g) => g.jugada === 'penalti' && (g.p.golesLocal - g.p.golesVisitante) * (g.equipo === 'local' ? 1 : -1) === 1);
  const empates = j.partidos.filter((p) => p.golesLocal === p.golesVisitante).length;
  const total = j.partidos.reduce((n, p) => n + p.golesLocal + p.golesVisitante, 0);
  const lider = tabla[0]; const ultimo = tabla[tabla.length - 1];

  const opciones = [];
  const cabe = (si, pie, ...fotos) => { if (si) fotos.forEach((foto) => opciones.push({ foto, pie: pie() })); };
  const clima = j.partidos[0]?.condiciones?.clima;
  cabe(clima === 'lluvia', () => 'Una jornada pasada por agua', 'lluvia', 'charco');
  cabe(clima === 'viento', () => 'Una jornada contra el viento', 'viento');
  cabe(clima === 'frio', () => 'Una jornada bajo cero', 'frio');
  cabe(clima === 'calor', () => 'Una jornada a pleno sol', 'calor');
  cabe(palo?.dif >= 4, () => `Así acabó ${palo.equipo} su ${palo.marcador}`, 'hundido', 'goleado', 'poste');
  cabe(palo?.dif === 3, () => `El banquillo de ${palo.equipo}, viendo venir el ${palo.marcador}`, 'mister');
  cabe(roja, () => `Roja para ${roja.autor}, de ${roja.club}`, 'tarjeta');
  cabe(falta, () => `${falta.autor} marcó de falta para ${falta.club}`, 'falta');
  cabe(penalti, () => `${penalti.autor} marcó de penalti en la victoria de ${penalti.club}`, 'penalti');
  cabe(heroe?.portero, () => `${heroe.nombre}, un muro para ${heroe.equipo}`, 'portero', 'paradon');
  cabe(heroe?.goles > 1, () => `${heroe.nombre}, ${heroe.goles} goles con ${heroe.equipo}`, 'celebra', 'rodillas', 'puno');
  cabe(total >= 4 * j.partidos.length, () => `${total} goles en la jornada`, 'chilena', 'aficion');
  cabe(empates && empates * 2 >= j.partidos.length, () => (empates === 1 ? 'Nadie quiso soltar el punto' : `${empates} empates en la jornada`), 'duelo', 'cabezazo');
  cabe(lider?.mueve > 0, () => `${lider.equipo}, nuevo líder`, 'equipo', 'manteo');
  cabe(tabla.length > 3 && ultimo.mueve < 0, () => `${ultimo.equipo} se queda con el farolillo rojo`, 'farolillo');
  if (!opciones.length) cabe(true, () => 'Se peleó cada balón', 'duelo', 'cabezazo', 'aficion');
  return opciones[hash(`portada|${j.semana}|${j.partidos[0]?.local}`) % opciones.length];
}
