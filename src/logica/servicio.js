// Acciones del álbum, el equipo de la semana y las ligas, sobre un «almacén» que pone cada
// adaptador (localStorage en la demo, Neon en el servidor). Así la lógica es la misma en los dos.
//
// almacen = {
//   catalogo(), cromos(jugador),
//   entrenador(jugador) → { nombre, club, colores, patron, habilidades } | null, guardarEntrenador(jugador, datos),
//   equipoGuardado(jugador, lunes) → { formacion, alineacion, tactica, capitan },
//   guardarEquipo(jugador, lunes, formacion, alineacion, tactica, capitan),
//   ligasDe(jugador), ligaPorCodigo(codigo), liga(id), crearLiga(jugador, nombre, codigo, equipo),
//   unirse(ligaId, jugador, equipo), miembros(ligaId), jornadas(ligaId), guardarJornada(ligaId, semana, datos)
// }

import { portadaAlbum, paginaClub, detalleCromo, repetidos, mejoresCromos, cromoVista } from './album.js';
import {
  FORMACIONES, FORMACION_INICIAL, semanaActual, cromosDeSemana, calcularEquipo, alinearAutomatico, candidatos,
  lunesDe, semanasEntre, semanaAnterior,
} from './equipo.js';
import { emparejar, simularPartido, clasificacion, codigoLiga } from './liga.js';
import {
  HABILIDADES, IDS_HABILIDAD, NIVEL_MAX, TACTICAS, TACTICA_INICIAL, tactica as tacticaDe, habilidadesLimpias,
  puntosDeRacha, formaDe, perfilLimpio, siglasDe,
} from './manager.js';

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

  async function equipoDe(jugador, lunes, catalogo) {
    const todos = await almacen.cromos(jugador);
    const semana = cromosDeSemana(todos, lunes);
    const guardado = await almacen.equipoGuardado(jugador, lunes);
    const ent = await entrenadorDe(jugador, todos);
    const formacion = FORMACIONES[guardado?.formacion] ? guardado.formacion : FORMACION_INICIAL;
    const opciones = opcionesDe(jugador, lunes, ent.habilidades, guardado?.capitan || null);
    const alineacion = guardado?.alineacion?.length ? guardado.alineacion : alinearAutomatico(catalogo, semana, formacion, opciones);
    const equipo = calcularEquipo(catalogo, semana, formacion, alineacion, opciones);
    equipo.tactica = tacticaDe(guardado?.tactica).id;
    return { equipo, semana, todos, guardado: !!guardado, alineacion, entrenador: ent, opciones };
  }

  /** Rival de esta semana en cada liga y la táctica que usó en su último partido. */
  async function rivalesDe(jugador, lunes) {
    const out = [];
    for (const l of await almacen.ligasDe(jugador)) {
      const jornadas = await ponerAlDia(l);
      const miembros = await almacen.miembros(l.id);
      const domingo = new Date(Date.parse(lunes) + 6 * 86400000).toISOString().slice(0, 10);
      const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingo);
      if (presentes.length < 2) { out.push({ liga: l.nombre, ligaId: l.id, rival: null }); continue; }
      const n = semanasEntre(lunesDe(String(l.creada).slice(0, 10)), lunes);
      const { partidos } = emparejar(presentes.map((m) => m.jugador), n);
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

  /** Juega las jornadas ya cerradas que falten (se calculan al consultarlas y se guardan). */
  async function ponerAlDia(liga) {
    const catalogo = await almacen.catalogo();
    const ahora = semanaAhora();
    const jugadas = await almacen.jornadas(liga.id);
    const hechas = new Set(jugadas.map((j) => j.semana));
    const inicio = lunesDe(String(liga.creada).slice(0, 10));
    const ultima = ahora.cerrada ? ahora.lunes : semanaAnterior(ahora.lunes);
    const miembros = await almacen.miembros(liga.id);
    for (let w = inicio; w <= ultima; w = new Date(Date.parse(w) + 7 * 86400000).toISOString().slice(0, 10)) {
      if (hechas.has(w)) continue;
      const domingo = new Date(Date.parse(w) + 6 * 86400000).toISOString().slice(0, 10);
      const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingo);
      if (presentes.length < 2) continue;
      const n = semanasEntre(inicio, w);
      const { partidos, descansa } = emparejar(presentes.map((m) => m.jugador), n);
      const fichas = {};
      for (const m of presentes) {
        const { equipo, entrenador } = await equipoDe(m.jugador, w, catalogo);
        fichas[m.jugador] = {
          id: m.jugador, nombre: m.equipo, puntuacion: equipo.puntuacion, formacion: equipo.formacion,
          tactica: equipo.tactica, habilidades: entrenador.habilidades,
          escudo: entrenador.creado ? { siglas: entrenador.siglas, colores: entrenador.colores, patron: entrenador.patron, nombre: m.equipo } : null,
          jugadores: equipo.casillas.map((c) => (c.cromo
            ? { nombre: c.cromo.nombre, pos: c.pos, ataque: c.cromo.atributos.ataque, media: c.media, rareza: c.cromo.rareza, camiseta: c.cromo.camiseta }
            : { nombre: 'Canterano', pos: c.pos, ataque: 45, media: c.media })),
        };
      }
      const resultados = partidos.map(([a, b]) => ({
        ...simularPartido(fichas[a], fichas[b], `${liga.id}|${w}|${a}|${b}`),
        equipos: { local: { nombre: fichas[a].nombre, formacion: fichas[a].formacion, puntuacion: fichas[a].puntuacion, tactica: fichas[a].tactica, escudo: fichas[a].escudo, jugadores: fichas[a].jugadores },
          visitante: { nombre: fichas[b].nombre, formacion: fichas[b].formacion, puntuacion: fichas[b].puntuacion, tactica: fichas[b].tactica, escudo: fichas[b].escudo, jugadores: fichas[b].jugadores } },
      }));
      const datos = { semana: w, numero: n + 1, partidos: resultados, descansa };
      await almacen.guardarJornada(liga.id, w, datos);
      jugadas.push(datos);
    }
    return jugadas.sort((a, b) => a.semana.localeCompare(b.semana));
  }

  return {
    async album(jugador) {
      return portadaAlbum(await almacen.catalogo(), await almacen.cromos(jugador));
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
      const { equipo, semana, todos, guardado, entrenador } = await equipoDe(jugador, s.lunes, catalogo);
      const deSemana = new Set(semana.map((c) => c.jugador));
      const otros = Object.values(mejoresCromos(todos)).filter((c) => !deSemana.has(c.jugador) && catalogo.futbolistas[c.jugador]).map((c) => cromoVista(catalogo, c));
      return {
        semana: s, equipo, guardado, cromosSemana: Object.keys(mejoresCromos(semana)).length, noDisponibles: otros, formaciones: Object.keys(FORMACIONES),
        entrenador, tacticas: TACTICAS, rivales: await rivalesDe(jugador, s.lunes),
      };
    },
    async candidatos(jugador, { formacion, alineacion, indice }) {
      const catalogo = await almacen.catalogo();
      const s = semanaAhora();
      const todos = await almacen.cromos(jugador);
      const semana = cromosDeSemana(todos, s.lunes);
      const i = Number(indice);
      if (!FORMACIONES[formacion] || !(i >= 0 && i < 7)) throw new ErrorServicio('Sitio no válido');
      const ent = await entrenadorDe(jugador, todos);
      const guardado = await almacen.equipoGuardado(jugador, s.lunes);
      return candidatos(catalogo, semana, formacion, Array.isArray(alineacion) ? alineacion.slice(0, 7) : [], i, opcionesDe(jugador, s.lunes, ent.habilidades, guardado?.capitan || null));
    },
    async guardarEquipo(jugador, { formacion, alineacion, tactica, capitan }) {
      const s = semanaAhora();
      if (s.cerrada) throw new ErrorServicio('El equipo de esta semana ya está cerrado', 'terminada', 409);
      if (!FORMACIONES[formacion]) throw new ErrorServicio('Formación no válida');
      const catalogo = await almacen.catalogo();
      const todos = await almacen.cromos(jugador);
      const semana = cromosDeSemana(todos, s.lunes);
      const validos = new Set(Object.keys(mejoresCromos(semana)));
      const lista = (Array.isArray(alineacion) ? alineacion : []).slice(0, 7).map((x) => (validos.has(x) ? x : null));
      while (lista.length < 7) lista.push(null);
      const sinDuplicados = lista.map((x, i) => (x && lista.indexOf(x) === i ? x : null));
      const anterior = await almacen.equipoGuardado(jugador, s.lunes);
      const t = TACTICAS.some((x) => x.id === tactica) ? tactica : tacticaDe(anterior?.tactica).id;
      const pedido = capitan === undefined ? anterior?.capitan : capitan;
      const cap = pedido && sinDuplicados.includes(pedido) ? pedido : null;
      await almacen.guardarEquipo(jugador, s.lunes, formacion, sinDuplicados, t, cap);
      const ent = await entrenadorDe(jugador, todos);
      const equipo = calcularEquipo(catalogo, semana, formacion, sinDuplicados, opcionesDe(jugador, s.lunes, ent.habilidades, cap));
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
      const ligas = await almacen.ligasDe(jugador);
      const out = [];
      for (const l of ligas) {
        const jornadas = await ponerAlDia(l);
        const miembros = await almacen.miembros(l.id);
        const nombres = Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo]));
        const tabla = clasificacion(miembros.map((m) => m.jugador), jornadas, nombres);
        const yo = tabla.find((x) => x.id === jugador);
        out.push({ id: l.id, nombre: l.nombre, codigo: l.codigo, equipos: miembros.length, posicion: yo?.posicion || null, puntos: yo?.pts || 0 });
      }
      return out;
    },
    async crearLiga(jugador, { nombre, equipo }) {
      const n = limpio(nombre, 30); const e = limpio(equipo) || (await almacen.entrenador(jugador))?.club || '';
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
      const e = limpio(equipo) || (await almacen.entrenador(jugador))?.club || '';
      if (e.length < 2) throw new ErrorServicio('Ponle un nombre a tu equipo', 'vacio');
      const liga = await almacen.ligaPorCodigo(c);
      if (!liga) throw new ErrorServicio('No hay ninguna liga con ese código', 'sin_reto', 404);
      const miembros = await almacen.miembros(liga.id);
      if (miembros.some((m) => m.jugador === jugador)) return liga;
      if (miembros.length >= 20) throw new ErrorServicio('Esa liga ya está llena (20 equipos)', 'limite', 409);
      await almacen.unirse(liga.id, jugador, e);
      return liga;
    },
    async liga(jugador, { id }) {
      const liga = await almacen.liga(id);
      const miembros = liga ? await almacen.miembros(liga.id) : [];
      if (!liga || !miembros.some((m) => m.jugador === jugador)) throw new ErrorServicio('No perteneces a esa liga', 'sin_reto', 404);
      const jornadas = await ponerAlDia(liga);
      const nombres = Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo]));
      const tabla = clasificacion(miembros.map((m) => m.jugador), jornadas, nombres).map((x) => ({ ...x, soyYo: x.id === jugador, id: undefined }));
      const anonimo = (j) => ({
        semana: j.semana, numero: j.numero,
        descansa: j.descansa ? nombres[j.descansa] || null : null,
        partidos: j.partidos.map((p) => ({ ...p, mio: p.local === jugador ? 'local' : p.visitante === jugador ? 'visitante' : null, local: undefined, visitante: undefined })),
      });
      return { id: liga.id, nombre: liga.nombre, codigo: liga.codigo, equipos: miembros.length, miEquipo: nombres[jugador], clasificacion: tabla, jornadas: jornadas.map(anonimo), semana: semanaAhora() };
    },
  };
}
