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

export const MIN_JUGADORES_NARRACION = 11;
export const FALTAS_NARRADAS = 3;
// Cómo acaba un córner que no es gol
export const FIN_CORNER = { despeje: 40, remate_fuera: 22, blocaje: 18, corto: 10, rechace: 10 };
// Quién remata un córner (como los goles de córner: centrales y delanteros)
const PESO_REMATE = { DEF: 3, DEL: 3, MC: 1, POR: 0 };
const PESO_FALTA = { DEF: 3, MC: 2.5, DEL: 1, POR: 0.1 }; // quién comete una falta
const PESO_RECIBE = { DEL: 3, MC: 2.5, DEF: 0.8, POR: 0 }; // sobre quién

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
    const p = Object.fromEntries(lista.map((j, i) => [i, pesos[sitioDe(j)] ?? 1]));
    const k = sortear(p, r);
    return k == null ? null : lista[Number(k)];
  };
  const porteroDe = (lado, minuto) => enCampo(lado, minuto).find((j) => sitioDe(j) === 'POR')?.nombre || 'el portero';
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
        ...(fin === 'blocaje' ? { portero: porteroDe(otro(lado), minuto) } : {}) });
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
      const comete = elegir(enCampo(lado, minuto), PESO_FALTA);
      const recibe = elegir(enCampo(otro(lado), minuto).filter((j) => sitioDe(j) !== 'POR'), PESO_RECIBE);
      const peligrosa = r() < 0.3;
      nuevos.push({ minuto, equipo: lado, tipo: 'falta', zona: peligrosa ? 'frontal' : sortear({ medio: 3, banda: 2 }, r), autor: comete?.nombre || 'un jugador', sobre: recibe?.nombre || null });
      if (peligrosa) {
        const tira = elegir(enCampo(otro(lado), minuto).filter((j) => j.nombre !== recibe?.nombre && sitioDe(j) !== 'POR'), { MC: 3, DEL: 2, DEF: 0.5 });
        nuevos.push({ minuto, equipo: otro(lado), tipo: 'falta_barrera', autor: tira?.nombre || recibe?.nombre || 'su lanzador' });
      }
    }
  }
  // Frase de cada uno (`v`, como en acciones.js): cada bolsa empieza al azar y va seguida, así no se repite frase
  // dentro del partido hasta agotarla
  const inicio = new Map();
  for (const x of nuevos.sort((a, b) => a.minuto - b.minuto)) {
    const k = `${x.tipo}|${x.resultado || x.zona || ''}`;
    if (!inicio.has(k)) inicio.set(k, Math.floor(r() * 1000));
    x.v = inicio.get(k); inicio.set(k, x.v + 1);
  }
  hechos.push(...nuevos);
}
