// Acciones del álbum, el equipo de la semana y las ligas, sobre un «almacén» que pone cada
// adaptador (localStorage en la demo, Neon en el servidor). Así la lógica es la misma en los dos.
//
// almacen = {
//   catalogo(), cromos(jugador),
//   entrenador(jugador) → { nombre, club, colores, patron, habilidades } | null, guardarEntrenador(jugador, datos),
//   equipoGuardado(jugador, lunes) → { formacion, alineacion, tactica, capitan },
//   guardarEquipo(jugador, lunes, formacion, alineacion, tactica, capitan),
//   ligasDe(jugador), ligaPorCodigo(codigo), liga(id) → { id, codigo, nombre, creada, creador, estado, temporada, inicio, total, palmares },
//   crearLiga(jugador, nombre, codigo, equipo), actualizarLiga(id, cambios), borrarVentajas(ligaId),
//   unirse(ligaId, jugador, equipo, ventaja), quitarMiembro(ligaId, jugador), renombrarEquipo(jugador, nombre), miembros(ligaId) → [{ jugador, equipo, unido, ventaja }],
//   jornadas(ligaId), guardarJornada(ligaId, semana, datos)
// }

import { portadaAlbum, paginaClub, detalleCromo, repetidos, mejoresCromos, cromoVista, coleccion } from './album.js';
import {
  FORMACIONES, FORMACION_INICIAL, CANTERANOS, semanaActual, cromosDeSemana, plantillaSemana, limitarVeteranos, MAX_VETERANOS, calcularEquipo, alinearAutomatico, candidatos,
  lunesDe, semanasEntre, semanaAnterior,
} from './equipo.js';
import { emparejar, simularPartido, clasificacion, codigoLiga, trofeosTemporada } from './liga.js';
import {
  HABILIDADES, IDS_HABILIDAD, NIVEL_MAX, TACTICAS, TACTICA_INICIAL, tactica as tacticaDe, habilidadesLimpias,
  puntosDeRacha, formaDe, perfilLimpio, siglasDe,
} from './manager.js';

/** Referencia opaca de un miembro para el navegador (al navegador no llegan los ids de los demás jugadores). */
function refMiembro(ligaId, jugadorId) {
  let x = 0x811c9dc5;
  for (const ch of `${ligaId}|${jugadorId}|futrack`) { x ^= ch.charCodeAt(0); x = Math.imul(x, 0x01000193) >>> 0; }
  return x.toString(36);
}

export class ErrorServicio extends Error {
  constructor(mensaje, tipo = 'servidor', estado = 400) { super(mensaje); this.tipo = tipo; this.estado = estado; }
}

const limpio = (t, max = 24) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, max);

export function crearServicio(almacen, { reloj = () => new Date() } = {}) {
  const semanaAhora = () => semanaActual(reloj());

  async function entrenadorDe(jugador, cromos = null) {
    const e = await almacen.entrenador(jugador);
    const habilidades = habilidadesLimpias(e?.habilidades);
    const lista = cromos || await almacen.cromos(jugador);
    const p = puntosDeRacha(lista, semanaAhora().hoy);
    const gastados = Object.values(habilidades).reduce((a, b) => a + b, 0);
    return {
      creado: !!(e && e.nombre && e.club),
      nombre: e?.nombre || '', club: e?.club || '', colores: e?.colores || null, patron: e?.patron || 'liso',
      siglas: siglasDe(e?.club), habilidades,
      puntos: { ganados: p.ganados, gastados, disponibles: Math.max(0, p.ganados - gastados), racha: p.racha, faltan: p.faltan },
    };
  }
  const vistaEntrenador = async (jugador) => ({ ...(await entrenadorDe(jugador)), catalogo: HABILIDADES, max: NIVEL_MAX });
  const opcionesDe = (jugador, lunes, habilidades, capitan) => ({
    habilidades, capitan, forma: (id) => formaDe(jugador, id, lunes, habilidades.vestuario || 0),
  });

  // La plantilla de una semana son sus cromos más, como veteranos, los de semanas anteriores (máximo MAX_VETERANOS alineados).
  // En las ligas, el equipo de quien ha creado su club es su club: nombre y escudo (el nombre guardado en
  // liga_miembros queda de reserva para quien no lo ha creado). Así «Mi equipo» y la liga siempre coinciden.
  const clubDe = async (jugador) => { const e = await almacen.entrenador(jugador); return e && e.nombre && e.club ? e.club : ''; };
  async function miembrosDe(ligaId) {
    const miembros = await almacen.miembros(ligaId);
    return Promise.all(miembros.map(async (m) => {
      const e = await almacen.entrenador(m.jugador);
      if (!(e && e.nombre && e.club)) return { ...m, escudo: null };
      return { ...m, equipo: e.club, escudo: { siglas: siglasDe(e.club), colores: e.colores, patron: e.patron || 'liso', nombre: e.club } };
    }));
  }

  async function equipoDe(jugador, lunes, catalogo) {
    const todos = await almacen.cromos(jugador);
    const semana = cromosDeSemana(todos, lunes);
    const plantilla = plantillaSemana(todos, lunes);
    const guardado = await almacen.equipoGuardado(jugador, lunes);
    const ent = await entrenadorDe(jugador, todos);
    const formacion = FORMACIONES[guardado?.formacion] ? guardado.formacion : FORMACION_INICIAL;
    const opciones = { ...opcionesDe(jugador, lunes, ent.habilidades, guardado?.capitan || null), veteranos: plantilla.veteranos };
    const alineacion = guardado?.alineacion?.length ? guardado.alineacion : alinearAutomatico(catalogo, plantilla.cromos, formacion, opciones);
    const equipo = calcularEquipo(catalogo, plantilla.cromos, formacion, alineacion, opciones);
    equipo.tactica = tacticaDe(guardado?.tactica).id;
    return { equipo, semana, plantilla, todos, guardado: !!guardado, alineacion, entrenador: ent, opciones };
  }

  const sumarSemanas = (lunes, n) => new Date(Date.parse(lunes) + n * 7 * 86400000).toISOString().slice(0, 10);
  const domingoDe = (lunes) => new Date(Date.parse(lunes) + 6 * 86400000).toISOString().slice(0, 10);
  /** Jornadas de una temporada a ida y vuelta: 2·(n−1) con número par de equipos, 2·n con impar (uno descansa). */
  const jornadasDeTemporada = (n) => (n < 2 ? 0 : n % 2 ? 2 * n : 2 * (n - 1));
  const temporadaDe = (j) => j.temporada || 1;

  /** Rival de esta semana en cada liga (solo con temporada en juego) y la táctica que usó en su último partido. */
  async function rivalesDe(jugador, lunes) {
    const out = [];
    for (const l0 of await almacen.ligasDe(jugador)) {
      const { liga: l, jornadas } = await ponerAlDia(l0);
      if (l.estado !== 'jugando' || !l.inicio) continue;
      const k = semanasEntre(l.inicio, lunes);
      if (k < 0 || k >= l.total) continue;
      const miembros = await miembrosDe(l.id);
      const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingoDe(lunes));
      if (presentes.length < 2) continue;
      const { partidos } = emparejar(presentes.map((m) => m.jugador), k);
      const par = partidos.find((p) => p.includes(jugador));
      if (!par) { out.push({ liga: l.nombre, ligaId: l.id, rival: null, descansa: true }); continue; }
      const rival = par[0] === jugador ? par[1] : par[0];
      let ultima = null;
      for (const j of [...jornadas].reverse()) {
        const p = (j.partidos || []).find((x) => x.local === rival || x.visitante === rival);
        if (p?.tacticas) { ultima = p.local === rival ? p.tacticas.local : p.tacticas.visitante; break; }
      }
      out.push({ liga: l.nombre, ligaId: l.id, rival: miembros.find((m) => m.jugador === rival)?.equipo || 'Rival', enCasa: par[0] === jugador, ultimaTactica: ultima });
    }
    return out;
  }

  /**
   * Juega las jornadas ya cerradas de la temporada en curso (se calculan al consultarlas y se guardan).
   * Temporada: la empieza el creador; dura `total` jornadas (ida y vuelta) y al acabar queda el campeón.
   * Devuelve { liga, jornadas } con las jornadas de todas las temporadas.
   */
  async function ponerAlDia(ligaIn) {
    let liga = ligaIn;
    const jugadas = await almacen.jornadas(liga.id);
    if (liga.estado !== 'jugando' || !liga.inicio) return { liga, jornadas: jugadas.sort((a, b) => a.semana.localeCompare(b.semana)) };
    const catalogo = await almacen.catalogo();
    const ahora = semanaAhora();
    const hechas = new Set(jugadas.map((j) => j.semana));
    const ultima = ahora.cerrada ? ahora.lunes : semanaAnterior(ahora.lunes);
    const miembros = await miembrosDe(liga.id);
    for (let k = 0; k < liga.total; k += 1) {
      const w = sumarSemanas(liga.inicio, k);
      if (w > ultima) break;
      if (hechas.has(w)) continue;
      const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingoDe(w));
      if (presentes.length < 2) continue;
      const { partidos, descansa } = emparejar(presentes.map((m) => m.jugador), k);
      const fichas = {};
      for (const m of presentes) {
        const { equipo, entrenador } = await equipoDe(m.jugador, w, catalogo);
        fichas[m.jugador] = {
          id: m.jugador, nombre: m.equipo, puntuacion: equipo.puntuacion, formacion: equipo.formacion,
          tactica: equipo.tactica, habilidades: entrenador.habilidades,
          escudo: m.escudo,
          jugadores: equipo.casillas.map((c) => (c.cromo
            ? { nombre: c.cromo.nombre, pos: c.pos, ataque: c.cromo.atributos.ataque, media: c.media, rareza: c.cromo.rareza, camiseta: c.cromo.camiseta }
            : { nombre: CANTERANOS[c.indice % CANTERANOS.length], cantera: true, pos: c.pos, ataque: 45, media: c.media })),
        };
      }
      const vista = (f) => ({ nombre: f.nombre, formacion: f.formacion, puntuacion: f.puntuacion, tactica: f.tactica, escudo: f.escudo, jugadores: f.jugadores });
      const resultados = partidos.map(([a, b]) => ({
        ...simularPartido(fichas[a], fichas[b], `${liga.id}|${w}|${a}|${b}`),
        equipos: { local: vista(fichas[a]), visitante: vista(fichas[b]) },
      }));
      const datos = { semana: w, temporada: liga.temporada, numero: k + 1, total: liga.total, partidos: resultados, descansa };
      await almacen.guardarJornada(liga.id, w, datos);
      jugadas.push(datos);
    }
    // ¿Se acabó la temporada? Campeón al palmarés y la liga queda terminada hasta que el creador empiece otra.
    const deEsta = jugadas.filter((j) => temporadaDe(j) === liga.temporada);
    if (deEsta.length >= liga.total) {
      const nombres = Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo]));
      const ventajas = Object.fromEntries(miembros.filter((m) => m.ventaja).map((m) => [m.jugador, m.ventaja]));
      const tabla = clasificacion(miembros.map((m) => m.jugador), deEsta, nombres, ventajas);
      const tr = trofeosTemporada(tabla, deEsta);
      const sinId = (x) => (x ? { equipo: x.equipo, valor: x.valor } : null);
      const palmares = [...(liga.palmares || []).filter((x) => x.temporada !== liga.temporada),
        { temporada: liga.temporada, campeon: tabla[0]?.equipo || null, puntos: tabla[0]?.pts || 0,
          ...(tr ? { trofeos: { goleador: sinId(tr.goleador), defensa: sinId(tr.defensa), racha: sinId(tr.racha) } } : {}) }];
      liga = { ...liga, estado: 'terminada', palmares };
      await almacen.actualizarLiga(liga.id, { estado: 'terminada', palmares });
    }
    return { liga, jornadas: jugadas.sort((a, b) => a.semana.localeCompare(b.semana)) };
  }

  /** Clasificación de la temporada en curso (o la última terminada), con el balance inicial de los que entraron tarde. */
  function tablaTemporada(liga, miembros, jornadas) {
    const nombres = Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo]));
    const deEsta = jornadas.filter((j) => temporadaDe(j) === (liga.temporada || 1));
    const ventajas = Object.fromEntries(miembros.filter((m) => m.ventaja).map((m) => [m.jugador, m.ventaja]));
    return { tabla: clasificacion(miembros.map((m) => m.jugador), deEsta, nombres, ventajas), deEsta, nombres, ventajas };
  }

  return {
    async album(jugador) {
      return portadaAlbum(await almacen.catalogo(), await almacen.cromos(jugador));
    },
    /** «Mis cromos»: el mejor cromo de cada futbolista conseguido, con fechas y copias. */
    async coleccion(jugador) {
      return coleccion(await almacen.catalogo(), await almacen.cromos(jugador));
    },
    async paginaClub(jugador, { club }) {
      const p = paginaClub(await almacen.catalogo(), await almacen.cromos(jugador), String(club || ''));
      if (!p) throw new ErrorServicio('Ese club no está en el álbum', 'sin_reto', 404);
      return p;
    },
    async cromo(jugador, { futbolista }) {
      const d = detalleCromo(await almacen.catalogo(), await almacen.cromos(jugador), String(futbolista || ''));
      if (!d) throw new ErrorServicio('Todavía no tienes ese cromo', 'sin_reto', 404);
      return d;
    },
    async repetidos(jugador) {
      return repetidos(await almacen.catalogo(), await almacen.cromos(jugador));
    },

    async equipo(jugador) {
      const catalogo = await almacen.catalogo();
      const s = semanaAhora();
      const { equipo, semana, plantilla, guardado, entrenador } = await equipoDe(jugador, s.lunes, catalogo);
      const veteranos = [...plantilla.veteranos].filter((id) => catalogo.futbolistas[id]).length;
      return {
        semana: s, equipo, guardado, cromosSemana: Object.keys(mejoresCromos(semana)).length, veteranosDisponibles: veteranos, maxVeteranos: MAX_VETERANOS,
        noDisponibles: [], formaciones: Object.keys(FORMACIONES),
        entrenador, tacticas: TACTICAS, rivales: await rivalesDe(jugador, s.lunes),
      };
    },
    async candidatos(jugador, { formacion, alineacion, indice }) {
      const catalogo = await almacen.catalogo();
      const s = semanaAhora();
      const todos = await almacen.cromos(jugador);
      const plantilla = plantillaSemana(todos, s.lunes);
      const i = Number(indice);
      if (!FORMACIONES[formacion] || !(i >= 0 && i < 7)) throw new ErrorServicio('Sitio no válido');
      const ent = await entrenadorDe(jugador, todos);
      const guardado = await almacen.equipoGuardado(jugador, s.lunes);
      return candidatos(catalogo, plantilla.cromos, formacion, Array.isArray(alineacion) ? alineacion.slice(0, 7) : [], i,
        { ...opcionesDe(jugador, s.lunes, ent.habilidades, guardado?.capitan || null), veteranos: plantilla.veteranos });
    },
    async guardarEquipo(jugador, { formacion, alineacion, tactica, capitan }) {
      const s = semanaAhora();
      if (s.cerrada) throw new ErrorServicio('El equipo de esta semana ya está cerrado', 'terminada', 409);
      if (!FORMACIONES[formacion]) throw new ErrorServicio('Formación no válida');
      const catalogo = await almacen.catalogo();
      const todos = await almacen.cromos(jugador);
      const plantilla = plantillaSemana(todos, s.lunes);
      const validos = new Set(Object.keys(mejoresCromos(plantilla.cromos)));
      const lista = (Array.isArray(alineacion) ? alineacion : []).slice(0, 7).map((x) => (validos.has(x) ? x : null));
      while (lista.length < 7) lista.push(null);
      const sinDuplicados = limitarVeteranos(lista.map((x, i) => (x && lista.indexOf(x) === i ? x : null)), plantilla.veteranos);
      const anterior = await almacen.equipoGuardado(jugador, s.lunes);
      const t = TACTICAS.some((x) => x.id === tactica) ? tactica : tacticaDe(anterior?.tactica).id;
      const pedido = capitan === undefined ? anterior?.capitan : capitan;
      const cap = pedido && sinDuplicados.includes(pedido) ? pedido : null;
      await almacen.guardarEquipo(jugador, s.lunes, formacion, sinDuplicados, t, cap);
      const ent = await entrenadorDe(jugador, todos);
      const equipo = calcularEquipo(catalogo, plantilla.cromos, formacion, sinDuplicados, { ...opcionesDe(jugador, s.lunes, ent.habilidades, cap), veteranos: plantilla.veteranos });
      equipo.tactica = t;
      return equipo;
    },

    entrenador: (jugador) => vistaEntrenador(jugador),
    async guardarEntrenador(jugador, datos) {
      const p = perfilLimpio(datos);
      if (p.nombre.length < 2) throw new ErrorServicio('Ponle nombre al entrenador (mínimo 2 letras)', 'vacio');
      if (p.club.length < 2) throw new ErrorServicio('Ponle nombre a tu club (mínimo 2 letras)', 'vacio');
      const e = await almacen.entrenador(jugador);
      await almacen.guardarEntrenador(jugador, { ...p, habilidades: habilidadesLimpias(e?.habilidades) });
      await almacen.renombrarEquipo(jugador, p.club); // el equipo de sus ligas pasa a llamarse como el club
      return vistaEntrenador(jugador);
    },
    async mejorarHabilidad(jugador, { habilidad }) {
      if (!IDS_HABILIDAD.includes(habilidad)) throw new ErrorServicio('Habilidad desconocida');
      const ent = await entrenadorDe(jugador);
      if (!ent.creado) throw new ErrorServicio('Primero crea tu club', 'vacio');
      if (ent.puntos.disponibles < 1) throw new ErrorServicio('No tienes puntos de habilidad', 'limite', 409);
      if (ent.habilidades[habilidad] >= NIVEL_MAX) throw new ErrorServicio('Esa habilidad ya está al máximo', 'limite', 409);
      const e = await almacen.entrenador(jugador);
      await almacen.guardarEntrenador(jugador, { ...perfilLimpio(e), habilidades: { ...ent.habilidades, [habilidad]: ent.habilidades[habilidad] + 1 } });
      return vistaEntrenador(jugador);
    },

    async ligas(jugador) {
      const out = [];
      for (const l0 of await almacen.ligasDe(jugador)) {
        const { liga: l, jornadas } = await ponerAlDia(l0);
        const miembros = await miembrosDe(l.id);
        const { tabla, deEsta } = tablaTemporada(l, miembros, jornadas);
        const yo = tabla.find((x) => x.id === jugador);
        out.push({
          id: l.id, nombre: l.nombre, codigo: l.codigo, equipos: miembros.length, posicion: l.estado === 'inscripcion' ? null : yo?.posicion || null,
          puntos: yo?.pts || 0, estado: l.estado, temporada: l.temporada, jornada: deEsta.length, total: l.total,
        });
      }
      return out;
    },
    async crearLiga(jugador, { nombre, equipo }) {
      const n = limpio(nombre, 30); const e = (await clubDe(jugador)) || limpio(equipo);
      if (n.length < 3) throw new ErrorServicio('Ponle un nombre a la liga (mínimo 3 letras)', 'vacio');
      if (e.length < 2) throw new ErrorServicio('Ponle un nombre a tu equipo', 'vacio');
      for (let i = 0; i < 5; i += 1) {
        const codigo = codigoLiga();
        if (!(await almacen.ligaPorCodigo(codigo))) return almacen.crearLiga(jugador, n, codigo, e);
      }
      throw new ErrorServicio('No se ha podido crear la liga, inténtalo otra vez');
    },
    async unirseLiga(jugador, { codigo, equipo }) {
      const c = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      const e = (await clubDe(jugador)) || limpio(equipo);
      if (e.length < 2) throw new ErrorServicio('Ponle un nombre a tu equipo', 'vacio');
      const liga0 = await almacen.ligaPorCodigo(c);
      if (!liga0) throw new ErrorServicio('No hay ninguna liga con ese código', 'sin_reto', 404);
      const miembros = await miembrosDe(liga0.id);
      if (miembros.some((m) => m.jugador === jugador)) return liga0;
      if (miembros.length >= 20) throw new ErrorServicio('Esa liga ya está llena (20 equipos)', 'limite', 409);
      // Con la temporada empezada se entra con el balance del último (puntos, partidos, goles…).
      let ventaja = null;
      const { liga, jornadas } = await ponerAlDia(liga0);
      if (liga.estado === 'jugando') {
        const { tabla, deEsta } = tablaTemporada(liga, miembros, jornadas);
        const ult = tabla[tabla.length - 1];
        if (deEsta.length && ult) ventaja = { pts: ult.pts, pj: ult.pj, g: ult.g, e: ult.e, p: ult.p, gf: ult.gf, gc: ult.gc, temporada: liga.temporada, jornada: deEsta.length };
      }
      await almacen.unirse(liga.id, jugador, e, ventaja);
      return liga;
    },
    async empezarTemporada(jugador, { id }) {
      const liga0 = await almacen.liga(id);
      if (!liga0) throw new ErrorServicio('No existe esa liga', 'sin_reto', 404);
      if (liga0.creador !== jugador) throw new ErrorServicio('Solo quien creó la liga puede empezar la temporada', 'limite', 403);
      const { liga } = await ponerAlDia(liga0);
      if (liga.estado === 'jugando') throw new ErrorServicio('La temporada ya está en juego', 'terminada', 409);
      const miembros = await miembrosDe(liga.id);
      if (miembros.length < 2) throw new ErrorServicio('Hacen falta al menos 2 equipos', 'limite', 409);
      const s = semanaAhora();
      const inicio = s.cerrada ? sumarSemanas(s.lunes, 1) : s.lunes;
      const cambios = { estado: 'jugando', temporada: (liga.temporada || 0) + 1, inicio, total: jornadasDeTemporada(miembros.length) };
      await almacen.actualizarLiga(liga.id, cambios);
      await almacen.borrarVentajas(liga.id);
      return { ok: true, ...cambios };
    },
    /** Solo el creador: saca a un equipo de la liga (`ref` viene de la clasificación). Con la temporada en juego, sus partidos se anulan. */
    async quitarEquipo(jugador, { id, ref }) {
      const liga = await almacen.liga(id);
      if (!liga) throw new ErrorServicio('No existe esa liga', 'sin_reto', 404);
      if (liga.creador !== jugador) throw new ErrorServicio('Solo quien creó la liga puede quitar equipos', 'limite', 403);
      const miembros = await miembrosDe(liga.id);
      const m = miembros.find((x) => refMiembro(liga.id, x.jugador) === String(ref || ''));
      if (!m) throw new ErrorServicio('Ese equipo ya no está en la liga', 'sin_reto', 404);
      if (m.jugador === jugador) throw new ErrorServicio('No puedes quitar tu propio equipo', 'limite', 409);
      await almacen.quitarMiembro(liga.id, m.jugador);
      return { ok: true, equipo: m.equipo };
    },
    async liga(jugador, { id }) {
      const liga0 = await almacen.liga(id);
      const miembros = liga0 ? await miembrosDe(liga0.id) : [];
      if (!liga0 || !miembros.some((m) => m.jugador === jugador)) throw new ErrorServicio('No perteneces a esa liga', 'sin_reto', 404);
      const { liga, jornadas } = await ponerAlDia(liga0);
      const { tabla, deEsta, nombres, ventajas } = tablaTemporada(liga, miembros, jornadas);
      const escudos = Object.fromEntries(miembros.map((m) => [m.jugador, m.escudo]));
      const anonimo = (j) => ({
        semana: j.semana, numero: j.numero, total: j.total || liga.total, temporada: temporadaDe(j),
        descansa: j.descansa ? nombres[j.descansa] || null : null,
        partidos: j.partidos.map((p) => ({ ...p, mio: p.local === jugador ? 'local' : p.visitante === jugador ? 'visitante' : null, local: undefined, visitante: undefined })),
      });
      const s = semanaAhora();
      const proxima = liga.estado === 'jugando' && liga.inicio ? sumarSemanas(liga.inicio, deEsta.length) : null;
      return {
        id: liga.id, nombre: liga.nombre, codigo: liga.codigo, equipos: miembros.length, miEquipo: nombres[jugador],
        estado: liga.estado, temporada: liga.temporada || 0, total: liga.total || jornadasDeTemporada(miembros.length), jornada: deEsta.length,
        totalSiEmpieza: jornadasDeTemporada(miembros.length), empiezaEsta: !s.cerrada,
        proximaJornada: proxima ? domingoDe(proxima) : null,
        soyCreador: liga.creador === jugador, palmares: liga.palmares || [],
        trofeos: (() => {
          const tr = trofeosTemporada(tabla, deEsta);
          const vista = (x) => ({ equipo: x.equipo, valor: x.valor, soyYo: x.id === jugador });
          return tr ? { goleador: vista(tr.goleador), defensa: vista(tr.defensa), racha: vista(tr.racha) } : null;
        })(),
        clasificacion: tabla.map((x) => ({
          ...x, soyYo: x.id === jugador, entroTarde: !!ventajas[x.id], id: undefined, escudo: escudos[x.id] || null,
          ...(liga.creador === jugador && x.id !== jugador ? { ref: refMiembro(liga.id, x.id) } : {}),
        })),
        jornadas: deEsta.map(anonimo), semana: s,
      };
    },
  };
}
