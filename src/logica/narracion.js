// Más jugadas en la narración del partido de 11 (12 dic, a petición del usuario: «añade acciones en el resumen como
// córners y faltas directas, que en las estadísticas salen pero durante la narración no salen»).
// `narrarJugadas` (servidor, al final de simularPartido) añade hechos que solo cuentan lo que ya pasó:
//   - un `corner` por cada córner de las estadísticas que no acabó en gol (los goles de córner ya se narraban);
//   - una `falta` antes de cada falta directa (lanzada o gol), con quién la hizo y sobre quién;
//   - algunas faltas sin tarjeta de las que cuentan las estadísticas (como mucho FALTAS_NARRADAS por equipo), y alguna
//     falta al borde del área que acaba en la barrera.
// Usa su propio azar y no toca goles, tiros ni tarjetas: el resultado y las estadísticas no cambian. Los córners de la
// estadística quedan igual que los narrados (los no convertidos + los goles de córner).
// Solo en los partidos de 11 (modo carrera); los de 7 de la liga de cromos siguen como estaban.
// 13 dic (a petición del usuario: «que salgan más cosas escritas en el directo, para que sea más entretenido»): también
// en los de 7 de la liga y la copa (`MIN_JUGADORES_NARRACION` 7) y, en todos:
//   - `tiro_bloqueado`: los tiros de las estadísticas que no se narraban (los de `extra()` en liga.js), tapados por un
//     defensa; así los tiros del directo cuadran con los del final;
//   - `jugada`: acciones sin tiro que no cuentan en ninguna estadística (fuera de juego, centro sin rematador, contra
//     cortada, regate, robo arriba, pase al hueco, salida del portero, llegada sin tiro), según la táctica y la posesión
//     de cada equipo, unas pocas al azar y las que hagan falta para que no pasen más de `HUECO_MAX` minutos sin nada.
// Las jornadas ya guardadas no cambian (se narran al simularlas).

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

export const MIN_JUGADORES_NARRACION = 7;
export const FALTAS_NARRADAS = 3;
// Cómo acaba un córner que no es gol
export const FIN_CORNER = { despeje: 40, remate_fuera: 22, blocaje: 18, corto: 10, rechace: 10 };
// Quién remata un córner (como los goles de córner: centrales y delanteros)
const PESO_REMATE = { DEF: 3, DEL: 3, MC: 1, POR: 0 };
const PESO_FALTA = { DEF: 3, MC: 2.5, DEL: 1, POR: 0.1 }; // quién comete una falta
const PESO_RECIBE = { DEL: 3, MC: 2.5, DEF: 0.8, POR: 0 }; // sobre quién

export const HUECO_MAX = 6; // minutos seguidos sin nada narrado, como mucho (más o menos)
export const JUGADAS_BASE = [3, 6]; // jugadas al azar por partido, además de las que tapan huecos
// Qué jugada hace el equipo que ataca, según su táctica
const JUGADA_TACTICA = {
  posesion: { pase: 4, centro: 2, regate: 2, fuera_juego: 1, llegada: 2, salida: 1 },
  presion: { robo: 4, regate: 2, centro: 1, fuera_juego: 1, llegada: 2, salida: 1 },
  contra: { contra: 4, fuera_juego: 3, regate: 2, pase: 1, salida: 1 },
  autobus: { contra: 2, centro: 2, fuera_juego: 2, salida: 1 },
  directo: { largo: 4, fuera_juego: 3, centro: 2, regate: 1, salida: 2 }, // 17 dic: balón largo a los de arriba
  equilibrada: { pase: 2, centro: 2, regate: 2, fuera_juego: 2, contra: 1, robo: 1, llegada: 1, salida: 1 },
};
// Quién la protagoniza (del equipo que ataca) y quién la corta (del que defiende)
const AUTOR_JUGADA = {
  pase: { MC: 4, DEF: 1, DEL: 1 }, centro: { DEF: 2, MC: 2, DEL: 1 }, regate: { DEL: 3, MC: 2, DEF: 0.5 },
  fuera_juego: { DEL: 5, MC: 1 }, contra: { DEL: 3, MC: 2 }, robo: { MC: 3, DEL: 2, DEF: 1 }, llegada: { MC: 3, DEL: 2, DEF: 0.5 },
  largo: { DEF: 3, MC: 2 },
};
const CORTA_JUGADA = { pase: { DEF: 3, MC: 2 }, centro: { DEF: 4, MC: 1 }, regate: { DEF: 3, MC: 2 }, contra: { DEF: 3, MC: 2 }, robo: { MC: 3, DEF: 2, DEL: 1 }, llegada: { DEF: 4, MC: 1 }, largo: { DEF: 4, MC: 1 } };
const otro = (lado) => (lado === 'local' ? 'visitante' : 'local');
const sitioDe = (j) => j.sitio || j.pos;

/**
 * goles, hechos y estadisticas del partido (se modifican: se añaden hechos). equipos = { local, visitante } con
 * `jugadores` (titulares con `pos`) y `campo` (los del final, con los que entraron).
 */
export function narrarJugadas({ goles, hechos, estadisticas, equipos }, semilla) {
  if (!equipos?.local || !equipos?.visitante) return;
  if ((equipos.local.jugadores || []).length < MIN_JUGADORES_NARRACION && (equipos.visitante.jugadores || []).length < MIN_JUGADORES_NARRACION) return;
  const r = azar(hash(`${semilla}|narracion`));
  const nuevos = [];
  // Quién está en el campo en cada minuto: titulares y los que entraron, menos los que salieron, expulsados o lesionados
  const enCampo = (lado, minuto) => {
    const e = equipos[lado];
    const sale = new Map(); const entra = new Map();
    for (const h of hechos) {
      if (h.equipo !== lado) continue;
      if (h.tipo === 'cambio') { sale.set(h.sale, h.minuto); entra.set(h.entra, h.minuto); }
      if (h.tipo === 'roja' || h.tipo === 'lesion') sale.set(h.autor, Math.min(sale.get(h.autor) ?? 999, h.minuto));
    }
    const titulares = (e.jugadores || []).filter((j) => !j.cantera || j.nombre);
    const entrados = (e.campo || []).filter((j) => j.entro);
    return [...titulares, ...entrados].filter((j) => j.nombre && (sale.get(j.nombre) ?? 999) > minuto && (!entra.has(j.nombre) || entra.get(j.nombre) <= minuto));
  };
  const elegir = (lista, pesos) => {
    // Una posición que no está en la tabla no protagoniza esa jugada (19 dic: valía 1 y salían fueras de juego y contras
    // de los defensas); si no queda nadie, cualquiera
    const con = lista.some((j) => (pesos[sitioDe(j)] ?? 0) > 0);
    const p = Object.fromEntries(lista.map((j, i) => [i, con ? pesos[sitioDe(j)] ?? 0 : 1]));
    const k = sortear(p, r);
    return k == null ? null : lista[Number(k)];
  };
  const porteroDe = (lado, minuto) => enCampo(lado, minuto).find((j) => sitioDe(j) === 'POR')?.nombre || null;
  const ocupados = new Set([...goles, ...hechos].map((x) => `${x.minuto}`));
  const minutoLibre = () => {
    for (let i = 0; i < 20; i += 1) { const m = 1 + Math.floor(r() * 90); if (!ocupados.has(`${m}`)) { ocupados.add(`${m}`); return m; } }
    return 1 + Math.floor(r() * 90);
  };

  // 1. Córners que no acabaron en gol
  for (const lado of ['local', 'visitante']) {
    const i = lado === 'local' ? 0 : 1;
    const conGol = goles.filter((g) => g.equipo === lado && g.jugada === 'corner').length;
    const quedan = Math.max(0, (estadisticas?.corners?.[i] || 0) - conGol);
    for (let k = 0; k < quedan; k += 1) {
      const minuto = minutoLibre();
      const fin = sortear(FIN_CORNER, r);
      const rematador = fin === 'remate_fuera' || fin === 'rechace' ? elegir(enCampo(lado, minuto).filter((j) => sitioDe(j) !== 'POR'), PESO_REMATE) : null;
      const lanzador = elegir(enCampo(lado, minuto).filter((j) => sitioDe(j) !== 'POR' && j !== rematador), { MC: 3, DEL: 1.5, DEF: 0.5 });
      const defensor = fin === 'despeje' ? elegir(enCampo(otro(lado), minuto).filter((j) => sitioDe(j) !== 'POR'), { DEF: 4, MC: 1.5, DEL: 0.5 }) : null;
      nuevos.push({ minuto, equipo: lado, tipo: 'corner', resultado: fin, autor: lanzador?.nombre || 'un compañero',
        ...(rematador ? { rematador: rematador.nombre } : {}), ...(defensor ? { defensor: defensor.nombre } : {}),
        ...(fin === 'blocaje' ? { portero: porteroDe(otro(lado), minuto) || 'el portero' } : {}) });
    }
  }

  // 2. La falta antes de cada falta directa (la lanzada y la que acabó en gol)
  const directas = [...hechos.filter((h) => h.tipo === 'falta_directa'), ...goles.filter((g) => g.jugada === 'falta')];
  for (const d of directas) {
    const recibe = elegir(enCampo(d.equipo, d.minuto).filter((j) => j.nombre !== d.autor && sitioDe(j) !== 'POR'), PESO_RECIBE);
    const comete = elegir(enCampo(otro(d.equipo), d.minuto).filter((j) => sitioDe(j) !== 'POR'), { DEF: 4, MC: 2, DEL: 0.3 });
    nuevos.push({ minuto: d.minuto, previo: true, equipo: otro(d.equipo), tipo: 'falta', zona: 'frontal', autor: comete?.nombre || 'un rival', sobre: recibe?.nombre || null });
  }

  // 3. Algunas faltas sin tarjeta de las que cuentan las estadísticas (y alguna en la frontal que acaba en la barrera)
  for (const lado of ['local', 'visitante']) {
    const i = lado === 'local' ? 0 : 1;
    const conTarjeta = hechos.filter((h) => h.equipo === lado && (h.tipo === 'amarilla' || h.tipo === 'roja')).length;
    const yaNarradas = nuevos.filter((x) => x.tipo === 'falta' && x.equipo === lado).length;
    const sueltas = Math.max(0, (estadisticas?.faltas?.[i] || 0) - conTarjeta - yaNarradas);
    const n = Math.min(FALTAS_NARRADAS, Math.round(sueltas * 0.2));
    for (let k = 0; k < n; k += 1) {
      const minuto = minutoLibre();
      const comete = elegir(enCampo(lado, minuto).filter((j) => sitioDe(j) !== 'POR'), PESO_FALTA); // el portero no hace faltas en la medular
      const recibe = elegir(enCampo(otro(lado), minuto).filter((j) => sitioDe(j) !== 'POR'), PESO_RECIBE);
      const peligrosa = r() < 0.3;
      nuevos.push({ minuto, equipo: lado, tipo: 'falta', zona: peligrosa ? 'frontal' : sortear({ medio: 3, banda: 2 }, r), autor: comete?.nombre || 'un jugador', sobre: recibe?.nombre || null });
      if (peligrosa) {
        const tira = elegir(enCampo(otro(lado), minuto).filter((j) => j.nombre !== recibe?.nombre && sitioDe(j) !== 'POR'), { MC: 3, DEL: 2, DEF: 0.5 });
        nuevos.push({ minuto, equipo: otro(lado), tipo: 'falta_barrera', autor: tira?.nombre || recibe?.nombre || 'su lanzador' });
      }
    }
  }
  // 4. Tiros tapados: los tiros de las estadísticas que no tienen línea (ni gol ni parada, palo o fuera)
  for (const lado of ['local', 'visitante']) {
    const i = lado === 'local' ? 0 : 1;
    const narrados = goles.filter((g) => g.equipo === lado).length
      + hechos.filter((h) => h.equipo === lado && ['parada', 'palo', 'fuera', 'penalti', 'falta_directa'].includes(h.tipo)).length;
    const quedan = Math.max(0, (estadisticas?.tiros?.[i] || 0) - narrados);
    for (let k = 0; k < quedan; k += 1) {
      const minuto = minutoLibre();
      const tira = elegir(enCampo(lado, minuto).filter((j) => sitioDe(j) !== 'POR'), { DEL: 4, MC: 3, DEF: 0.7 });
      const tapa = elegir(enCampo(otro(lado), minuto).filter((j) => sitioDe(j) !== 'POR'), { DEF: 4, MC: 2, DEL: 0.3 });
      nuevos.push({ minuto, equipo: lado, tipo: 'tiro_bloqueado', autor: tira?.nombre || 'un jugador', defensor: tapa?.nombre || null });
    }
  }

  // 5. Jugadas sin tiro: unas pocas al azar y las que tapen los huecos largos sin nada narrado
  const tacticas = { local: equipos.local.tactica, visitante: equipos.visitante.tactica };
  const pos = (estadisticas?.posesion?.[0] ?? 50) / 100;
  const jugada = (minuto) => {
    const lado = r() < pos ? 'local' : 'visitante';
    let clase = sortear(JUGADA_TACTICA[tacticas[lado]] || JUGADA_TACTICA.equilibrada, r);
    if (clase === 'salida' && !porteroDe(otro(lado), minuto)) clase = 'centro'; // sin portero a la vista (expulsado, lesionado), otra jugada
    if (clase === 'salida') {
      const ataca = elegir(enCampo(lado, minuto).filter((j) => sitioDe(j) !== 'POR'), { DEL: 4, MC: 2 });
      return { minuto, equipo: otro(lado), tipo: 'jugada', clase, autor: porteroDe(otro(lado), minuto), sobre: ataca?.nombre || null };
    }
    const autor = elegir(enCampo(lado, minuto).filter((j) => sitioDe(j) !== 'POR'), AUTOR_JUGADA[clase]);
    const corta = CORTA_JUGADA[clase] ? elegir(enCampo(otro(lado), minuto).filter((j) => sitioDe(j) !== 'POR'), CORTA_JUGADA[clase]) : null;
    const companero = ['pase', 'centro', 'robo', 'largo'].includes(clase) ? elegir(enCampo(lado, minuto).filter((j) => sitioDe(j) !== 'POR' && j !== autor), { DEL: 4, MC: 2, DEF: 0.5 }) : null;
    return { minuto, equipo: lado, tipo: 'jugada', clase, autor: autor?.nombre || 'un jugador',
      ...(corta ? { defensor: corta.nombre } : {}), ...(['pase', 'centro', 'robo', 'largo'].includes(clase) ? { sobre: companero?.nombre || 'un compañero' } : {}) };
  };
  const base = JUGADAS_BASE[0] + Math.floor(r() * (JUGADAS_BASE[1] - JUGADAS_BASE[0] + 1));
  for (let k = 0; k < base; k += 1) nuevos.push(jugada(minutoLibre()));
  const minutos = () => [...new Set([...goles, ...hechos, ...nuevos].map((x) => x.minuto).filter((m) => m > 0 && m <= 90))].sort((a, b) => a - b);
  for (let vuelta = 0; vuelta < 40; vuelta += 1) {
    const ms = [0, ...minutos(), 91];
    let hueco = null;
    for (let k = 1; k < ms.length; k += 1) if (ms[k] - ms[k - 1] > HUECO_MAX + 1 && (!hueco || ms[k] - ms[k - 1] > hueco[1] - hueco[0])) hueco = [ms[k - 1], ms[k]];
    if (!hueco) break;
    const [a, b] = hueco;
    const m = Math.min(90, a + 2 + Math.floor(r() * (b - a - 3)));
    ocupados.add(`${m}`);
    nuevos.push(jugada(m));
  }

  // Frase de cada uno (`v`, como en acciones.js): cada bolsa empieza al azar y va seguida, así no se repite frase
  // dentro del partido hasta agotarla
  const inicio = new Map();
  for (const x of nuevos.sort((a, b) => a.minuto - b.minuto)) {
    const k = `${x.tipo}|${x.resultado || x.zona || x.clase || ''}`;
    if (!inicio.has(k)) inicio.set(k, Math.floor(r() * 1000));
    x.v = inicio.get(k); inicio.set(k, x.v + 1);
  }
  hechos.push(...nuevos);
}
