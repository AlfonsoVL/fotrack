// Acciones del álbum, el equipo de la semana y las ligas, sobre un «almacén» que pone cada
// adaptador (localStorage en la demo, Neon en el servidor). Así la lógica es la misma en los dos.
//
// almacen = {
//   catalogo(), cromos(jugador),
//   equipoGuardado(jugador, lunes), guardarEquipo(jugador, lunes, formacion, alineacion),
//   ligasDe(jugador), ligaPorCodigo(codigo), liga(id), crearLiga(jugador, nombre, codigo, equipo),
//   unirse(ligaId, jugador, equipo), miembros(ligaId), jornadas(ligaId), guardarJornada(ligaId, semana, datos)
// }

import { portadaAlbum, paginaClub, detalleCromo, repetidos, mejoresCromos, cromoVista } from './album.js';
import {
  FORMACIONES, FORMACION_INICIAL, semanaActual, cromosDeSemana, calcularEquipo, alinearAutomatico, candidatos,
  lunesDe, semanasEntre, semanaAnterior,
} from './equipo.js';
import { emparejar, simularPartido, clasificacion, codigoLiga } from './liga.js';

export class ErrorServicio extends Error {
  constructor(mensaje, tipo = 'servidor', estado = 400) { super(mensaje); this.tipo = tipo; this.estado = estado; }
}

const limpio = (t, max = 24) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, max);

export function crearServicio(almacen, { reloj = () => new Date() } = {}) {
  const semanaAhora = () => semanaActual(reloj());
  async function equipoDe(jugador, lunes, catalogo) {
    const todos = await almacen.cromos(jugador);
    const semana = cromosDeSemana(todos, lunes);
    const guardado = await almacen.equipoGuardado(jugador, lunes);
    const formacion = FORMACIONES[guardado?.formacion] ? guardado.formacion : FORMACION_INICIAL;
    const alineacion = guardado?.alineacion?.length ? guardado.alineacion : alinearAutomatico(catalogo, semana, formacion);
    return { equipo: calcularEquipo(catalogo, semana, formacion, alineacion), semana, todos, guardado: !!guardado, alineacion };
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
        const { equipo } = await equipoDe(m.jugador, w, catalogo);
        fichas[m.jugador] = {
          id: m.jugador, nombre: m.equipo, puntuacion: equipo.puntuacion, formacion: equipo.formacion,
          jugadores: equipo.casillas.map((c) => (c.cromo
            ? { nombre: c.cromo.nombre, pos: c.pos, ataque: c.cromo.atributos.ataque, media: c.media, rareza: c.cromo.rareza, camiseta: c.cromo.camiseta }
            : { nombre: 'Canterano', pos: c.pos, ataque: 45, media: c.media })),
        };
      }
      const resultados = partidos.map(([a, b]) => ({
        ...simularPartido(fichas[a], fichas[b], `${liga.id}|${w}|${a}|${b}`),
        equipos: { local: { nombre: fichas[a].nombre, formacion: fichas[a].formacion, puntuacion: fichas[a].puntuacion, jugadores: fichas[a].jugadores },
          visitante: { nombre: fichas[b].nombre, formacion: fichas[b].formacion, puntuacion: fichas[b].puntuacion, jugadores: fichas[b].jugadores } },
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
      const { equipo, semana, todos, guardado } = await equipoDe(jugador, s.lunes, catalogo);
      const deSemana = new Set(semana.map((c) => c.jugador));
      const otros = Object.values(mejoresCromos(todos)).filter((c) => !deSemana.has(c.jugador)).map((c) => cromoVista(catalogo, c));
      return { semana: s, equipo, guardado, cromosSemana: Object.keys(mejoresCromos(semana)).length, noDisponibles: otros, formaciones: Object.keys(FORMACIONES) };
    },
    async candidatos(jugador, { formacion, alineacion, indice }) {
      const catalogo = await almacen.catalogo();
      const s = semanaAhora();
      const semana = cromosDeSemana(await almacen.cromos(jugador), s.lunes);
      const i = Number(indice);
      if (!FORMACIONES[formacion] || !(i >= 0 && i < 7)) throw new ErrorServicio('Sitio no válido');
      return candidatos(catalogo, semana, formacion, Array.isArray(alineacion) ? alineacion.slice(0, 7) : [], i);
    },
    async guardarEquipo(jugador, { formacion, alineacion }) {
      const s = semanaAhora();
      if (s.cerrada) throw new ErrorServicio('El equipo de esta semana ya está cerrado', 'terminada', 409);
      if (!FORMACIONES[formacion]) throw new ErrorServicio('Formación no válida');
      const catalogo = await almacen.catalogo();
      const semana = cromosDeSemana(await almacen.cromos(jugador), s.lunes);
      const validos = new Set(Object.keys(mejoresCromos(semana)));
      const lista = (Array.isArray(alineacion) ? alineacion : []).slice(0, 7).map((x) => (validos.has(x) ? x : null));
      while (lista.length < 7) lista.push(null);
      const sinDuplicados = lista.map((x, i) => (x && lista.indexOf(x) === i ? x : null));
      await almacen.guardarEquipo(jugador, s.lunes, formacion, sinDuplicados);
      return calcularEquipo(catalogo, semana, formacion, sinDuplicados);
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
      const n = limpio(nombre, 30); const e = limpio(equipo);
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
      const e = limpio(equipo);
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
