// Acciones del álbum, el equipo de la semana y las ligas, sobre un «almacén» que pone cada
// adaptador (localStorage en la demo, Neon en el servidor). Así la lógica es la misma en los dos.
//
// almacen = {
//   catalogo(), cromos(jugador),
//   entrenador(jugador) → { nombre, club, colores, patron, habilidades, estadio } | null, guardarEntrenador(jugador, datos),
//   equipoGuardado(jugador, lunes) → { formacion, alineacion, tactica, capitan, suplentes, cesped },
//   guardarEquipo(jugador, lunes, formacion, alineacion, tactica, capitan),
//   ligasDe(jugador), ligaPorCodigo(codigo), liga(id) → { id, codigo, nombre, creada, creador, estado, temporada, inicio, total, palmares },
//   crearLiga(jugador, nombre, codigo, equipo), actualizarLiga(id, cambios), borrarVentajas(ligaId),
//   unirse(ligaId, jugador, equipo, ventaja), quitarMiembro(ligaId, jugador), renombrarEquipo(jugador, nombre), miembros(ligaId) → [{ jugador, equipo, unido, ventaja }],
//   jornadas(ligaId), guardarJornada(ligaId, semana, datos),
//   favoritas(jugador) → [{ id, nombre, formacion, alineacion, suplentes, capitan, tactica, roles, guardada }], guardarFavoritas(jugador, lista),
//   charlas(ligaId) → [{ jugador, semana, opcion, efecto, reaccion }], guardarCharla(ligaId, jugador, semana, { opcion, efecto, reaccion }) → true si se guardó (una por partido),
//   fichajes: ofertas(jugadores) → [{ id, jugador, futbolista, creada }], ponerOferta(jugador, futbolista), quitarOferta(jugador, futbolista),
//   propuestas(jugador) → [{ id, de, para, liga, pide: [ids], da: [ids], estado, creada, resuelta }], propuesta(id), crearPropuesta({ de, para, liga, pide, da }), marcarPropuesta(id, estado),
//   cerrarFichaje(id, { pide, da, max }) con los ids de los cromos que entrega cada uno (atómico; lanza si ya no se puede),
//   cedidos(jugador) → [{ futbolista, fecha }], protegidos(jugadores) → [{ jugador, futbolista }], proteger(jugador, futbolista, si),
//   interes(jugador) → [{ de, para, futbolista }], ponerInteres(de, para, futbolista, si), buscos(jugadores) → [{ id, jugador, pos, rareza, pais }], ponerBusco(jugador, x), quitarBusco(jugador, id),
//   ocultos(jugadores) → Map(jugador → Set de futbolistas con un reto suyo por jugar en 21 días: nunca se le enseñan ni se le dan)
//   reciclaje: reciclajes(jugador) → [{ creado }], reciclar(jugador, cromoIds, rareza) → futbolista (atómico; lanza si ya no se puede)
//   escudos subidos: guardarImagen(jugador, base64, tipo) → clave, guardarEscudoClub(jugador, clave|null), guardarEscudoLiga(ligaId, clave|null);
//   amistosos (24 dic): amistososDe(jugador, semana) → [{ id, de, para|null, estado, tacticaDe, tacticaPara, rival, datos }] (pendientes y aceptados), amistososOcupados(semana) → [jugador],
//   ensayosAmistoso(jugador) → [{ semana, tactica }] (jugados), tacticaAmistoso(jugador, semana, tactica|null), retarAmistoso(de, para|null, semana, tactica|null, rival|null), responderAmistoso(id, jugador, acepta), retirarAmistoso(jugador, semana) → código,
//   amistosoContraIA(id) (un reto sin contestar), guardarAmistoso(id, datos) (gana el primero)
//   entrenador() y las ligas traen `escudoImg` (clave guardada o null); avatar del míster: guardarAvatar(jugador, avatar), entrenador().avatar
// }

import { avatarDe } from './avatar.js';
import { contextoCronica, hechosJornada, vistaContexto, vistaJornada, fotoPortada } from './contextoCronica.js';
import { portadaAlbum, paginaClub, detalleCromo, repetidos, mejoresCromos, cromoVista, coleccion } from './album.js';
import { descansoDe,
  FORMACIONES, FORMACION_INICIAL, CANTERANOS, MEDIA_CANTERANO, MAX_SUPLENTES, canteranosBanca, posCantera, idSuplente, candidatosBanquillo, semanaActual, limiteDe, HORA_LIMITE, cromosDeSemana, plantillaSemana, limitarVeteranos, MAX_VETERANOS, MAX_VETERANOS_DESCANSO, calcularEquipo, alinearAutomatico, candidatos, rolesLimpios,
  lunesDe, semanasEntre, semanaAnterior, directoDe, directoJornadaDe, partidoEnJornada, turnoPartido, horaDe, MAX_PARTIDOS_JORNADA, ESCALONADO_DESDE, TURNOS_LIGAS_DESDE, turnosSinChoques, cierreDe, DURACION_DIRECTO, limiteCopaDe, directoCopaDe, limiteAmistosoDe, directoAmistosoDe, aporteQuimica,
  usosVeteranos, limitarUsosVeteranos,
  encajesEnOnce,
} from './equipo.js';
import { formacionesUsadas } from './colocacion.js';
import { emparejar, simularPartido, clasificacion, codigoLiga, trofeosTemporada, lanzadorAuto, valorBalonParado } from './liga.js';
import { tiposAvisoLimpios, IDS_AVISO } from './avisosTipos.js';
import { MAX_RECIBIDOS_SEMANA, MAX_POR_LADO, MAX_PENDIENTES, MAX_INTERES, MAX_BUSCO, CADUCA_HORAS, copias, copiaParaCambiar, comoFichado, cambioValido, cambiosBuenos, caducada, recibidosSemana, diaMadrid } from './fichajes.js';
import { MAX_RECICLAJES_SEMANA, MAX_ENTREGA, PREMIO_RECICLAJE, reciclables, rarezaReciclaje } from './reciclaje.js';
import { rarezaJugador, atributos as atributosFutbolista, media as mediaAtributos, mediaConForma } from './atributos.js';
import { mediaFuera } from './posiciones.js';
import { validarImagen, urlImagen } from './imagen.js';
import { avatarEntrenadorLimpio, avatarPorDefecto } from './avatarEntrenador.js';
import {
  HABILIDADES, IDS_HABILIDAD, NIVEL_MAX, TACTICAS, TACTICA_INICIAL, tactica as tacticaDe, habilidadesLimpias, habilidadesGuardables, REDISTRIBUIR_HASTA, maestriaDe, puntuacionMaestria, formaVestuario,
  puntosEntrenador, PUNTO_JORNADA_DESDE, proximoPunto, FAMILIARIDAD, familiaridades, entrenamientoLimpio, planBLimpio, formaEntrenamiento, cansancioEntrenamiento, costeHabilidades, costeNivel, formaDe, perfilLimpio, siglasDe, COLORES_CLUB, PATRONES_CLUB, encajeTactico,
} from './manager.js';
import { ESTADIOS, estadioDe, cespedLimpio, climaDe, climaPorId, nombreEstadioLimpio, arbitroDe, arbitrosJornada } from './condiciones.js';
import { JUGADOR_SEMANA_DESDE, FORMA_CRECIDO, jugadorDeLaSemana, galonesDe, notasCompletas, NOTA_MAX } from './notas.js';
import { rescatesTemporada } from './rescate.js';
import { espectadores, introPartido, clavesPartido } from './previa.js';
import { planCopa, sortear, crucesRonda, ganadorDe, fichaInvitado, desempatar, esInvitado, invitadosDe, MIN_JORNADAS_COPA } from './copa.js';
import { AMISTOSOS_DESDE, ERRORES_AMISTOSO, NIVELES_IA, nivelIA, rivalIALimpio, tacticaValida, efectosAmistoso, ladoDe } from './amistosos.js';
import { espSimulacion, especialesDe, ESPECIALISTAS } from './especialistas.js';
import { POLIVALENTES } from './polivalentes.js';
import { puntosInforme, hechosInforme } from './informeAmistoso.js';
import { DUELO_DESDE, tablaDuelo, ganadoresDuelo, quinielaLimpia, resultadoQuiniela, golesQuiniela, SIGNOS } from './duelo.js';
import { metricasLiga } from './logrosLiga.js';
import { RESUMEN, resumenRetos, resumenPartidos } from './resumenAnual.js';
import { EQUIPOS_LIGA as EQUIPOS_LIGA_C, JORNADAS as JORNADAS_CARRERA, FORMACIONES_11, ROLES_11, formacion11, rolValido, alinear, fichaClub, fichaRival, generarRivales,
  primeraFecha, fechasTemporada, inicioJornada, cierreJornada, sumarDias, escudoDe as escudoCarrera, riesgoFisico,
  DIVISIONES, ASCIENDEN, DESCIENDEN, DIVISION_INICIAL, divisionesClub, divisionSiguiente, movimientoDivision, TACTICAS_CARRERA } from './carreraLiga.js';
import { TIPOS as TIPOS_MOMENTO, ORDENES, ENERGIAS, ENTRENAMIENTOS, momentosJornada, momentosExtra, todosMomentos, extrasPorConectados, EXTRA as EXTRA_MOMENTOS, resolverMomento, escalasMomentos, escalaDe, factorGolesMotor, bajasCarrera,
  amarillasCarrera, estiloDe, estilosDe, conEstilo, tipoExtra, opcionValida, minutoDirecto, horaMinuto, CICLO_AMARILLAS, formaCarrera } from './carreraMomentos.js';
import { estadisticasCarrera, lideresCarrera, premiosTemporada, trofeosDe } from './carreraEstadisticas.js';
import { habilidadesDe, validarElegidas, fichasDe, TROFEOS_FICHA } from './carreraHabilidades.js';
import { PAISES, NIVELES_SELECCION, VENTANAS, JORNADAS_EVALUADAS, MIN_PARTIDOS, FACTOR_ENTRENO, EXPERIENCIA_ESPECIALIDAD, paisDe, ventanaDe, proximaVentana,
  puntuacionSeleccion, convocatoria, especialidadDe } from './carreraSeleccion.js';
import { INTENSIDADES_ENTRENO, TRAMOS_CARGA, cargaDe, riesgoEntreno, resolverEntreno, tramoCarga } from './carreraEntreno.js';
import { MAX_PLANTILLA, POSICIONES, ATRIBUTOS, MAX_ATRIBUTO, atributosDe as atributosCarrera, gastoMejora, puntosCarrera, futbolistaVista, futbolistaLimpio, nombreClubLimpio, factorProgreso, recargoAtributo, repartoAuto, repartoValido } from './carrera.js';
import { DIA_INOCENTES, paginaInocentes, personaje, personajeAlAzar } from './inocentes.js';
import { MORAL_INICIAL, historialMoral, estadoMoral, opcionesCharla, resolverCharla, titulosCharla } from './moral.js';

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

/** Nombre de equipo sin tildes, signos ni siglas de club: «Richmond FC» y «richmond» son el mismo (22 dic, al unirse a una liga). */
export function claveEquipo(nombre) {
  const t = String(nombre || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\./g, '');
  const palabras = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const sin = palabras.filter((p) => !['fc', 'cf', 'cd', 'ud', 'sd', 'ad', 'club'].includes(p));
  return (sin.length ? sin : palabras).join('') || t.trim();
}

// Alineaciones favoritas (20 dic): varias por jugador, con nombre. Se guardan en la misma fila de siempre como
// { lista: [...] }; una fila vieja (una sola favorita, sin id ni nombre) se lee como la primera de la lista.
export const MAX_FAVORITAS = 5;
/**
 * Minutos de partido que el directo manda por delante del minuto en curso (20 dic). El móvil pregunta cada 8 s (unos
 * 2,4 minutos de partido) y enseña lo recibido al llegar su minuto: 5 minutos (unos 17 s) cubren un sondeo y un fallo.
 */
export const ADELANTO_DIRECTO = 5;
export const MAX_NOMBRE_FAVORITA = 24;
export function listaFavoritas(datos, guardada = null) {
  if (!datos) return [];
  if (Array.isArray(datos.lista)) return datos.lista.filter((f) => f && f.id);
  if (!datos.formacion) return [];
  return [{ id: 'f1', nombre: datos.formacion, ...datos, guardada: datos.guardada || guardada }];
}
const idFavorita = (lista) => { let n = 1; while (lista.some((f) => f.id === `f${n}`)) n += 1; return `f${n}`; };
function nombreFavorita(lista, formacion) {
  const base = formacion || 'Favorita';
  if (!lista.some((f) => f.nombre === base)) return base;
  let n = 2; while (lista.some((f) => f.nombre === `${base} (${n})`)) n += 1;
  return `${base} (${n})`;
}

export function crearServicio(almacen, { reloj = () => new Date() } = {}) {
  const semanaAhora = () => semanaActual(reloj());
  // Habilidades especiales (5 dic): se cuelgan del catálogo para que cromoVista las enseñe sin importar
  // especialistas.js (album.js viaja al navegador a través de equipo.js)
  const catalogoBase = almacen.catalogo;
  almacen.catalogo = async (...args) => {
    const cat = await catalogoBase.apply(almacen, args);
    for (const id of Object.keys(ESPECIALISTAS)) { const f = cat?.futbolistas?.[id]; if (f && !f.especiales) f.especiales = especialesDe(id); }
    for (const id of Object.keys(POLIVALENTES)) { const f = cat?.futbolistas?.[id]; if (f) f.puestos = POLIVALENTES[id]; }
    return cat;
  };

  // El club existe con su nombre (17 dic): quien entró en una liga sin crearlo ya tiene el club con el nombre de su
  // equipo y el míster sin nombre (`sinMister`) hasta que lo ponga en «Editar mi club».
  const tieneClub = (e) => !!(e && String(e.club || '').trim());
  /** Al crear una liga o entrar en una sin club, el equipo pasa a ser su club (colores fijos por el nombre). */
  async function clubDesdeEquipo(jugador, equipo) {
    if (await almacen.entrenador(jugador)) return;
    let h = 0; for (const ch of equipo) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const a = COLORES_CLUB[h % COLORES_CLUB.length]; let b = COLORES_CLUB[(h >>> 4) % COLORES_CLUB.length];
    if (b === a) b = a === '#ffffff' ? '#111111' : '#ffffff';
    const p = perfilLimpio({ club: equipo, colores: [a, b], patron: PATRONES_CLUB[(h >>> 8) % PATRONES_CLUB.length] });
    await almacen.guardarEntrenador(jugador, { ...p, nombre: '', habilidades: {}, estadio: null, estadioNombre: null });
  }
  /**
   * Entrenador con sus habilidades y puntos. Los puntos de liga (victorias y títulos) solo se cuentan con
   * `conLigas` (leen las jornadas de todas sus ligas); en la simulación no hacen falta y así no hay ciclos.
   */
  async function entrenadorDe(jugador, cromos = null, { conLigas = false } = {}) {
    const e = await almacen.entrenador(jugador);
    const habilidades = habilidadesLimpias(e?.habilidades);
    const lista = cromos || await almacen.cromos(jugador);
    const p = puntosEntrenador(lista, semanaAhora().hoy, conLigas ? await puntosDeLiga(jugador) : {});
    const gastados = costeHabilidades(habilidades);
    return {
      creado: tieneClub(e), sinMister: tieneClub(e) && !e.nombre,
      nombre: e?.nombre || '', club: e?.club || '', colores: e?.colores || null, patron: e?.patron || 'liso', escudoUrl: urlImagen(e?.escudoImg), avatar: avatarEntrenadorLimpio(e?.avatar),
      // 6 dic: quien no ha montado a su míster lleva uno por defecto (traje con la corbata de su color y su escudo)
      avatarDefecto: tieneClub(e) ? avatarPorDefecto(`${e.nombre || ''}|${e.club}`, e.colores) : null,
      siglas: siglasDe(e?.club), habilidades,
      redistribuir: gastados > 0 && !e?.habilidades?.redistribuido && semanaAhora().hoy <= REDISTRIBUIR_HASTA ? { hasta: REDISTRIBUIR_HASTA } : null,
      estadio: estadioDe(e?.estadio).id, estadioElegido: !!e?.estadio, estadioNombre: nombreEstadioLimpio(e?.estadioNombre),
      puntos: { ganados: p.ganados, gastados, disponibles: Math.max(0, p.ganados - gastados), racha: p.racha, faltan: p.faltan,
        desglose: p.desglose, aciertos: p.aciertos, faltanAciertos: p.faltanAciertos, jornadas: p.jornadas, completo: conLigas, proximo: proximoPunto(p) },
    };
  }
  /**
   * Puntos de liga: jornadas desde PUNTO_JORNADA_DESDE (jugadas o de descanso; cada domingo una vez aunque estés en varias
   * ligas), domingos con victoria de antes de esa fecha (se conservan), quinielas acertadas y títulos
   * (temporadas terminadas en las que quedó primero). Con las jornadas ya guardadas y terminadas (sin el directo).
   */
  async function puntosDeLiga(jugador) {
    const domingos = new Set(); // con victoria, antes de PUNTO_JORNADA_DESDE
    const conJornada = new Set();
    const quinielasBien = new Set(); // domingos con algún signo acertado (como mucho 1 punto por domingo)
    let titulos = 0;
    const ahora = reloj();
    const quinielas = await almacen.quinielasDe(jugador);
    for (const l of await almacen.ligasDe(jugador)) {
      const jornadas = (await almacen.jornadas(l.id)).filter((j) => directoJornadaDe(j, ahora).terminado);
      for (const j of jornadas) {
        const p = (j.partidos || []).find((x) => x.local === jugador || x.visitante === jugador);
        if (j.semana >= PUNTO_JORNADA_DESDE) { if (p || j.descansa === jugador) conJornada.add(j.semana); }
        else if (p && (p.local === jugador ? p.golesLocal > p.golesVisitante : p.golesVisitante > p.golesLocal)) domingos.add(j.semana);
        const q = quinielas.find((x) => String(x.liga) === String(l.id) && x.semana === j.semana);
        const goles = q && golesQuiniela(q, j, jugador);
        if (goles && resultadoQuiniela(q, ...goles).signo) quinielasBien.add(j.semana);
      }
      const terminadas = (l.palmares || []).map((x) => x.temporada);
      if (!terminadas.length) continue;
      const miembros = await almacen.miembros(l.id);
      for (const t of terminadas) {
        const deEsa = jornadas.filter((j) => temporadaDe(j) === t);
        const ventajas = Object.fromEntries(miembros.filter((m) => m.ventaja?.temporada === t).map((m) => [m.jugador, m.ventaja]));
        const tabla = clasificacion(miembros.map((m) => m.jugador), deEsa, Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo])), ventajas);
        if (tabla[0]?.id === jugador) titulos += 1;
      }
    }
    return { victorias: domingos.size, jornadas: conJornada.size, titulos, quinielas: quinielasBien.size };
  }

  /** Métricas de las medallas de partidos (5 dic, `logrosLiga.js`): solo jornadas guardadas y terminadas (sin el directo). */
  async function metricasDeLiga(jugador) {
    const ahora = reloj();
    const jornadas = [];
    for (const l of await almacen.ligasDe(jugador)) jornadas.push(...(await almacen.jornadas(l.id)).filter((j) => directoJornadaDe(j, ahora).terminado).map((j) => ({ ...j, liga: l.id })));
    return metricasLiga(jugador, jornadas);
  }

  // ── Duelo de retos y quiniela (4 dic) ──
  const sumaDias = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
  /** Clasificación del duelo de retos de una liga en la semana `lunes` (lunes a domingo). */
  async function dueloDe(ligaId, miembros, lunes) {
    const partidas = await almacen.retosDeJugadores(miembros.map((m) => m.jugador), lunes, sumaDias(lunes, 6));
    return tablaDuelo(miembros, partidas);
  }
  /**
   * Premios pendientes de dar: el duelo de las dos últimas semanas cerradas (si fuiste el que más sumó, o empataste
   * arriba) y los marcadores exactos de la quiniela. Los apunta (una sola vez cada uno) y devuelve todos los premios.
   */
  /** Comprueba una imagen subida y la guarda: devuelve su clave. */
  async function guardarImagenValida(jugador, dataUrl) {
    let v;
    try { v = validarImagen(dataUrl); } catch (e) { throw new ErrorServicio(e.message || 'Imagen no válida', 'vacio', 400); }
    return almacen.guardarImagen(jugador, v.base64, v.tipo);
  }
  /** Reciclajes hechos en la semana que empieza en `lunes` (de lunes a domingo, Madrid). */
  async function reciclajesSemana(jugador, lunes) {
    const domingo = sumaDias(lunes, 6);
    return (await almacen.reciclajes(jugador)).filter((r) => r.creado && diaMadrid(r.creado) >= lunes && diaMadrid(r.creado) <= domingo).length;
  }
  // ── Santos Inocentes (28 dic) ──
  /** { ids: los del sobre abierto o null, porAbrir }; null si no hay nada que enseñar (antes del 28, sin tocar la base). */
  async function inocentesDe(jugador) {
    const { hoy } = semanaAhora();
    if (hoy < DIA_INOCENTES) return null;
    const id = await almacen.inocente(jugador);
    if (id) return { id, porAbrir: false };
    const terminado = hoy === DIA_INOCENTES && (await almacen.retosDeJugadores([jugador], hoy, hoy)).length > 0;
    return terminado ? { id: null, porAbrir: true } : null;
  }
  async function premiosAlDia(jugador) {
    const s = semanaAhora();
    const quinielas = await almacen.quinielasDe(jugador);
    const ahora = reloj();
    // Los premios que ya tiene no se vuelven a apuntar (19 dic: antes, una escritura por premio en cada consulta de avisos)
    const antes = await almacen.premios(jugador);
    const dados = new Set(antes.map((p) => `${p.tipo}|${p.clave}`));
    let nuevos = 0;
    const dar = async (tipo, clave, datos) => {
      if (dados.has(`${tipo}|${clave}`)) return;
      dados.add(`${tipo}|${clave}`); nuevos += 1;
      await almacen.darPremio(jugador, tipo, clave, datos);
    };
    // Sobre de Navidad (23 dic): uno por jugador para quien entre el 25 de diciembre (hora de Madrid); se puede abrir después
    const hoy = diaMadrid(ahora.toISOString());
    if (hoy.slice(5) === '12-25') await dar('regalo', `navidad|${hoy.slice(0, 4)}`, { navidad: true, motivo: 'Por pasarte por Futrack el día de Navidad' });
    for (const l of await almacen.ligasDe(jugador)) {
      const miembros = await miembrosDe(l.id);
      if (!miembros.some((m) => m.jugador === jugador)) continue;
      for (const w of [semanaAnterior(s.lunes), semanaAnterior(semanaAnterior(s.lunes))]) {
        if (w < DUELO_DESDE) continue;
        const tabla = await dueloDe(l.id, miembros, w);
        const yo = ganadoresDuelo(tabla).find((f) => f.jugador === jugador);
        if (yo) await dar('duelo', `${l.id}|${w}`, { liga: l.nombre, semana: w, puntos: yo.puntos, empate: ganadoresDuelo(tabla).length > 1 });
      }
      const jornadas = (await almacen.jornadas(l.id)).filter((j) => directoJornadaDe(j, ahora).terminado);
      // Sobre de rescate (4 dic): 2 jornadas jugadas seguidas último de la liga (rescate.js)
      for (const t of new Set(jornadas.map(temporadaDe))) {
        for (const r of rescatesTemporada(jornadas.filter((j) => temporadaDe(j) === t)).filter((x) => x.jugador === jugador)) {
          await dar('rescate', `${l.id}|${t}|${r.numero}`, { liga: l.nombre, semana: r.semana, numero: r.numero, temporada: t });
        }
      }
      // Campeón de copa (6 dic): un sobre con cromo de oro asegurado, cuando acaba el directo de la final
      const copa = l.temporada ? await almacen.copa?.(l.id, l.temporada) : null;
      const rf = copa?.rondas?.[copa.rondas.length - 1];
      if (copa?.campeon === jugador && rf?.partidos && directoCopaDe(rf.semana, ahora, duracionRonda(rf)).terminado) {
        await dar('copa', `${l.id}|${l.temporada}`, { liga: l.nombre, temporada: l.temporada, rareza: 'oro' });
      }
      const mias = quinielas.filter((q) => String(q.liga) === String(l.id) && q.mios != null);
      if (!mias.length) continue;
      for (const q of mias) {
        const goles = golesQuiniela(q, jornadas.find((j) => j.semana === q.semana), jugador);
        if (!goles) continue;
        const [mios, suyos] = goles;
        if (resultadoQuiniela(q, mios, suyos).exacto) await dar('quiniela', `${l.id}|${q.semana}`, { liga: l.nombre, semana: q.semana, marcador: `${mios}-${suyos}` });
      }
    }
    return nuevos ? almacen.premios(jugador) : antes;
  }
  const vistaEntrenador = async (jugador) => {
    const ent = await entrenadorDe(jugador, null, { conLigas: true });
    const enJuego = ent.estadioElegido ? (await almacen.ligasDe(jugador)).filter((l) => l.estado === 'jugando').map((l) => l.nombre) : [];
    return { ...ent, catalogo: HABILIDADES, max: NIVEL_MAX, estadios: ESTADIOS, estadioBloqueado: enJuego.length ? enJuego : null };
  };
  // La forma de la semana lleva además lo del entrenamiento (suave +1, intensa −1) y, desde el 4 dic, +2 para el
  // jugador de la semana anterior (`crecido`: llega con la moral por las nubes).
  const opcionesDe = (jugador, lunes, habilidades, capitan, entrenamiento = null, crecido = null) => ({
    habilidades, capitan, forma: (id) => formaDe(jugador, id, lunes, habilidades.vestuario || 0) + formaVestuario(habilidades) + formaEntrenamiento(entrenamiento, habilidades.vestuario || 0)
      + (crecido && id === crecido ? FORMA_CRECIDO : 0),
  });
  /**
   * Jugador de la semana anterior a `lunes` (futbolista o null): la fila guardada o, si aún no se ha calculado (quien no
   * ha abierto la app desde el domingo), se saca de las jornadas ya guardadas sin poner nada al día (sin ciclos).
   */
  async function crecidoDe(jugador, lunes) {
    const w = semanaAnterior(lunes);
    if (w < JUGADOR_SEMANA_DESDE) return null;
    const fila = (await almacen.jugadoresSemana(jugador)).find((x) => x.semana === w);
    if (fila) return fila.futbolista || null;
    const partidos = [];
    for (const l of await almacen.ligasDe(jugador)) {
      const p = ((await almacen.jornadas(l.id)).find((j) => j.semana === w)?.partidos || []).find((x) => x.local === jugador || x.visitante === jugador);
      if (p) partidos.push({ liga: l, partido: p, lado: p.local === jugador ? 'local' : 'visitante' });
    }
    return jugadorDeLaSemana(partidos)?.futbolista || null;
  }

  // La plantilla de una semana son sus cromos más, como veteranos, los de semanas anteriores (máximo MAX_VETERANOS alineados).
  // En las ligas, el equipo de quien ha creado su club es su club: nombre y escudo (el nombre guardado en
  // liga_miembros queda de reserva para quien no lo ha creado). Así «Mi equipo» y la liga siempre coinciden.
  const clubDe = async (jugador) => { const e = await almacen.entrenador(jugador); return tieneClub(e) ? e.club : ''; };
  async function miembrosDe(ligaId) {
    const miembros = await almacen.miembros(ligaId);
    // Los entrenadores de todos, en una consulta si el almacén sabe (19 dic: antes, una por miembro en cada lectura de la liga)
    const todos = almacen.entrenadores ? await almacen.entrenadores(miembros.map((m) => m.jugador)) : null;
    return Promise.all(miembros.map(async (m) => conClub(m, todos ? todos.get(m.jugador) || null : await almacen.entrenador(m.jugador))));
  }
  /** Un miembro con lo público de su club: nombre, escudo, míster y estadio. */
  function conClub(m, e) {
    // Estadio (6 dic, ficha pública del equipo): nombre y medidas, públicos (salen en la previa y en el partido)
    const estadio = { nombre: nombreEstadioLimpio(e?.estadioNombre) || `Estadio de ${(e && e.club) || m.equipo}`, medidas: estadioDe(e?.estadio).id };
    if (!tieneClub(e)) return { ...m, escudo: null, mister: null, misterAvatar: null, estadio };
    return { ...m, estadio, equipo: e.club, mister: e.nombre || null, misterAvatar: e.nombre ? avatarEntrenadorLimpio(e.avatar) || avatarPorDefecto(`${e.nombre}|${e.club}`, e.colores) : null, escudo: { siglas: siglasDe(e.club), colores: e.colores, patron: e.patron || 'liso', nombre: e.club, url: urlImagen(e.escudoImg) } };
  }

  /** Compañeros de liga: Map(jugador → { equipo, escudo, liga, ligaId }) de todos los equipos de mis ligas menos el mío. */
  async function companerosDe(jugador) {
    const out = new Map();
    for (const l of await almacen.ligasDe(jugador)) {
      for (const m of await miembrosDe(l.id)) {
        if (m.jugador !== jugador && !out.has(m.jugador)) out.set(m.jugador, { equipo: m.equipo, escudo: m.escudo, liga: l.nombre, ligaId: l.id });
      }
    }
    return out;
  }
  /** Propuestas del jugador, pasando a «caducada» las que llevan más de CADUCA_HORAS sin respuesta. */
  async function propuestasAlDia(jugador) {
    const props = await almacen.propuestas(jugador);
    for (const p of props) if (caducada(p)) { await almacen.marcarPropuesta(p.id, 'caducada'); p.estado = 'caducada'; p.resuelta = new Date().toISOString(); }
    return props;
  }
  /** Cromos para el álbum: los suyos y, delante, los que cambió en el mercado y ya no tiene (`cedido`: pegados, sin poder alinearse). */
  async function cromosAlbum(jugador) {
    const [suyos, cedidos] = await Promise.all([almacen.cromos(jugador), almacen.cedidos(jugador)]);
    if (!cedidos.length) return suyos;
    const tiene = new Set(suyos.map((c) => c.jugador));
    return [...cedidos.filter((x) => !tiene.has(x.futbolista)).map((x) => ({ ...comoFichado(x.futbolista, x.fecha), cedido: true })), ...suyos];
  }
  /** Referencia de un equipo en el mercado (al navegador no llegan los ids de los demás). */
  const claveInteres = (lista) => refMiembro('interes', lista.map((x) => `${x.de}${x.futbolista}`).sort().join());
  const refFichaje = (jugador) => refMiembro('fichajes', jugador);
  /** El compañero de liga de esa referencia: { id, equipo, escudo, liga, ligaId }. */
  async function companero(jugador, ref) {
    for (const [id, c] of await companerosDe(jugador)) if (refFichaje(id) === String(ref || '')) return { id, ...c };
    throw new ErrorServicio('Solo puedes fichar de equipos de tus ligas', 'limite', 403);
  }
  /** La forma con la que jugaría cada futbolista con él esta semana: la misma que en Mi equipo (con el entrenamiento y el crecido). */
  async function formaSemana(jugador, lunes, habilidades) {
    const [g, crecido] = await Promise.all([almacen.equipoGuardado(jugador, lunes), crecidoDe(jugador, lunes)]);
    return opcionesDe(jugador, lunes, habilidades, null, entrenamientoLimpio(g?.entrenamiento, tacticaDe(g?.tactica).id), crecido).forma;
  }
  /** Sus onces de esta semana, uno por liga: [{ l, e }] (`e` = equipoDe). También el automático de quien no ha guardado. */
  async function oncesSemana(jugador, lunes, catalogo) {
    const ligas = await ligasSemana(jugador, lunes);
    return Promise.all((ligas.length ? ligas : [null]).map(async (l) => ({ l, e: await equipoDe(jugador, lunes, catalogo, null, l?.id ?? null) })));
  }
  /**
   * Lo que cambiaría su once con cada futbolista de `ids` si lo fichara (31 dic, a petición del usuario): { id: encaje }. Con 2 o
   * más ligas y onces distintos, el de la liga en la que más gana, con su nombre. Solo mira el equipo del propio jugador.
   */
  function encajesFichados(onces, catalogo, ids) {
    const huella = ({ e }) => JSON.stringify([e.equipo.formacion, e.alineacion, e.equipo.roles, e.equipo.capitan, e.equipo.tactica]);
    const distintos = onces.filter((x, i) => onces.findIndex((y) => huella(y) === huella(x)) === i);
    const cromos = ids.map((f) => comoFichado(f)); const out = {};
    for (const { l, e } of distintos) {
      const r = encajesEnOnce(catalogo, e.plantilla.cromos, e.equipo.formacion, Array.from({ length: 7 }, (_, i) => e.alineacion[i] || null), cromos, e.opciones);
      for (const [f, x] of Object.entries(r)) if (!out[f] || x.sube > out[f].sube) out[f] = { ...x, liga: distintos.length > 1 ? l.nombre : null };
    }
    return out;
  }
  /** Futbolistas que tiene puestos esta semana, en cualquiera de sus ligas. */
  async function alineados(jugador, lunes) {
    const g = await almacen.equipoGuardado(jugador, lunes);
    return new Set([g, ...Object.values(g?.porLiga?.ligas || {})].flatMap((x) => [...(x?.alineacion || []), ...(x?.suplentes || [])]).filter(Boolean));
  }
  /**
   * Lo que `jugador` puede saber de los cromos de los demás (31 dic, a petición del usuario: «debería ser secreto»): los
   * futbolistas que ya jugaron con cada equipo (titulares o entrando de suplentes) en partidos terminados de sus ligas o su
   * copa, y los que su dueño ofrece porque quiere. Map(jugador → Set). Lo demás no se enseña ni se puede pedir.
   */
  async function conocidosDe(jugador) {
    const out = new Map(); const ahora = reloj();
    const apuntar = (j, f) => { if (!out.has(j)) out.set(j, new Set()); out.get(j).add(f); };
    const partido = (p) => {
      for (const lado of ['local', 'visitante']) {
        for (const x of p.equipos?.[lado]?.jugadores || []) if (x?.id) apuntar(p[lado], x.id);
        for (const h of p.hechos || []) if (h.tipo === 'cambio' && h.equipo === lado && h.id) apuntar(p[lado], h.id);
      }
    };
    const ids = new Set();
    for (const l of await almacen.ligasDe(jugador)) {
      const [miembros, jornadas, copa] = await Promise.all([almacen.miembros(l.id), almacen.jornadas(l.id), Number.isInteger(l.temporada) ? almacen.copa(l.id, l.temporada) : null]);
      for (const m of miembros) if (m.jugador !== jugador) ids.add(m.jugador);
      for (const j of jornadas) if (j?.semana && directoJornadaDe(j, ahora).terminado) (j.partidos || []).forEach(partido);
      for (const ro of copa?.rondas || []) if (ro.partidos && directoCopaDe(ro.semana, ahora, duracionRonda(ro)).terminado) ro.partidos.forEach(partido);
    }
    if (ids.size) for (const o of await almacen.ofertas([...ids])) apuntar(o.jugador, o.futbolista);
    return out;
  }
  const NO_DISPONIBLE = 'Ese cromo no está en el mercado estos días'; // la misma frase para todo: no debe delatar un reto futuro
  /**
   * ¿Puede `de` recibir `pide` de `para` a cambio de `da`? Lanza el motivo o devuelve las copias que se cambiarían.
   * `aceptando`: contesta `para`, así que sus propios «no se cambia» ya no cuentan.
   */
  async function comprobarCambio(de, para, pide, da, { aceptando = false } = {}) {
    const catalogo = await almacen.catalogo();
    if (new Set(pide).size !== pide.length || new Set(da).size !== da.length || [...pide, ...da].some((id) => !Object.hasOwn(catalogo.futbolistas, id))) throw new ErrorServicio(NO_DISPONIBLE, 'sin_reto', 404);
    const color = (ids) => ids.map((id) => rarezaJugador(catalogo.futbolistas[id]));
    const mal = cambioValido(color(da), color(pide));
    if (mal) throw new ErrorServicio(mal, 'limite', 409);
    // Antes que nada, y con la misma frase que si no lo tuviera: lo que no se conoce del otro equipo no se puede pedir
    if (!aceptando) { const sabe = (await conocidosDe(de)).get(para); if (pide.some((id) => !sabe?.has(id))) throw new ErrorServicio(NO_DISPONIBLE, 'limite', 409); }
    const { hoy, lunes } = semanaAhora();
    const [cDe, cPara, ocultos, protegidos, prDe, prPara] = await Promise.all([almacen.cromos(de), almacen.cromos(para), almacen.ocultos([de, para]),
      aceptando ? [] : almacen.protegidos([para]), almacen.propuestas(de), almacen.propuestas(para)]);
    const noSeCambia = new Set(protegidos.map((x) => x.futbolista));
    const cromosPide = pide.map((id) => copiaParaCambiar(cPara, id, hoy)); const cromosDa = da.map((id) => copiaParaCambiar(cDe, id, hoy));
    if (cromosDa.some((c) => !c)) throw new ErrorServicio(aceptando ? 'El otro equipo ya no tiene ese cromo' : 'Los cromos conseguidos hoy se pueden cambiar desde mañana', 'terminada', 409);
    if (cromosPide.some((c) => !c)) throw new ErrorServicio(aceptando ? 'Ya no tienes ese cromo, o es de hoy y se puede cambiar desde mañana' : NO_DISPONIBLE, 'terminada', 409);
    const tiene = (lista, id) => lista.some((c) => c.jugador === id);
    if ((aceptando ? da : pide).some((id) => tiene(aceptando ? cPara : cDe, id))) throw new ErrorServicio('Solo se cambian cromos que te falten', 'limite', 409);
    // Si el otro ya lo tiene, la misma frase que si le toca en un reto: no dice cuál de las dos cosas pasa
    if ((aceptando ? pide : da).some((id) => tiene(aceptando ? cDe : cPara, id))) throw new ErrorServicio(aceptando ? 'El otro equipo ya no necesita ese cromo' : 'Ese cromo no se lo puedes dar estos días', 'limite', 409);
    if (!aceptando && da.some((id) => ocultos.get(para)?.has(id))) throw new ErrorServicio('Ese cromo no se lo puedes dar estos días', 'limite', 409);
    if (pide.some((id) => noSeCambia.has(id) || ocultos.get(de)?.has(id)) || da.some((id) => ocultos.get(para)?.has(id))) throw new ErrorServicio(NO_DISPONIBLE, 'limite', 409);
    const cabe = (props, j, n) => recibidosSemana(props, j, lunes) + n <= MAX_RECIBIDOS_SEMANA;
    const yo = aceptando ? para : de;
    for (const [props, j, n] of [[prDe, de, pide.length], [prPara, para, da.length]]) {
      if (!cabe(props, j, n)) throw new ErrorServicio(j === yo ? `Pasarías de ${MAX_RECIBIDOS_SEMANA} cromos recibidos esta semana` : `El otro equipo pasaría de ${MAX_RECIBIDOS_SEMANA} cromos recibidos esta semana`, 'limite', 409);
    }
    return { pide: cromosPide.map((c) => c.id), da: cromosDa.map((c) => c.id) };
  }
  /** Juega lo que ya estaba cerrado antes de que cambien los cromos de un jugador (jornada, copa y amistoso sin consultar). */
  async function alDiaAntesDeCambiar(jugador, s) {
    for (const l of await almacen.ligasDe(jugador)) if (l.estado === 'jugando') await ponerAlDia(l);
    await congelarCopa(jugador, s);
    await amistosoAlDia(jugador, s.lunes);
  }
  const memo = (fn) => { const c = new Map(); return (k) => { if (!c.has(k)) c.set(k, fn(k)); return c.get(k); }; };

  // Semana de descanso (6 dic, a petición del usuario: «los cromos de la semana que descansas pasan a veteranos y solo
  // puedes usar 2»): quien el domingo anterior descansó en una liga puede alinear en ella MAX_VETERANOS_DESCANSO veteranos
  // esa semana (28 dic: cada liga por su lado; sin `ligaId`, quien no jugó en ninguna de sus ligas). Sale de los cruces (`emparejar`, como al jugar la jornada), no de las
  // jornadas guardadas, para que cuente aunque nadie haya abierto la liga.
  const esLiga = (l, ligaId) => ligaId == null || String(l.id) === String(ligaId);
  const cacheDescanso = new Map();
  async function descansoAnterior(jugador, lunes, ligaId = null) {
    const ant = semanaAnterior(lunes);
    const clave = `${jugador}|${ant}|${ligaId ?? ''}`;
    if (cacheDescanso.has(clave)) return cacheDescanso.get(clave);
    let descanso = false; let jugo = false;
    for (const l of await almacen.ligasDe(jugador)) {
      if (!l.inicio || !l.total || l.estado === 'inscripcion' || !esLiga(l, ligaId)) continue;
      const k = semanasEntre(l.inicio, ant);
      if (k < 0 || k >= l.total) continue;
      const presentes = (await almacen.miembros(l.id)).filter((m) => String(m.unido).slice(0, 10) <= domingoDe(ant)).map((m) => m.jugador);
      if (presentes.length < 2 || !presentes.includes(jugador)) continue;
      const { partidos, descansa } = emparejar(presentes, k);
      if (descansa === jugador) descanso = true;
      else if (partidos.some(([a, b]) => a === jugador || b === jugador)) jugo = true;
    }
    const r = descanso && !jugo;
    if (cacheDescanso.size > 5000) cacheDescanso.clear();
    cacheDescanso.set(clave, r);
    return r;
  }
  /**
   * Orden de los partidos de la jornada sin choques entre ligas (17 dic, a petición del usuario): quien juega en
   * varias ligas no tiene dos partidos a la misma hora. Las ligas en juego se ordenan por id; la primera sigue con el
   * orden de siempre (`turnoPartido`) y cada una de las siguientes coloca sus partidos en los turnos libres sin que
   * ninguno de sus dos equipos juegue a esa hora en otra liga ya colocada (los más difíciles primero y, entre los
   * turnos posibles, el más cercano al de siempre). Si no hay forma, el que menos choques tenga. Todas las ligas
   * empiezan a las 20:00 y llevan el mismo hueco, así que el turno n es la misma hora en todas. La jornada guarda
   * sus `turnos` al jugarse (`tiempoPartido` usa los guardados); antes, desde el lunes, se calculan aquí.
   */
  const cacheTurnos = new Map();
  async function turnosSemana(lunes) {
    const c = cacheTurnos.get(lunes);
    if (c && Date.now() - c.t < 60000) return c.v;
    const v = new Map();
    if (lunes >= TURNOS_LIGAS_DESDE && almacen.ligasJugando) {
      const ligas = (await almacen.ligasJugando()).filter((l) => l.inicio && l.total)
        .sort((a, b) => (Number(a.id) - Number(b.id)) || String(a.id).localeCompare(String(b.id)));
      const lista = [];
      for (const l of ligas) {
        const k = semanasEntre(l.inicio, lunes);
        if (k < 0 || k >= l.total) continue;
        const presentes = (await almacen.miembros(l.id)).filter((m) => String(m.unido).slice(0, 10) <= domingoDe(lunes)).map((m) => m.jugador);
        if (presentes.length < 2) continue;
        const { partidos } = emparejar(presentes, k);
        lista.push({ id: String(l.id), partidos, base: partidos.map((_, i) => turnoPartido(i, partidos.length, k + 1)) });
      }
      for (const [id, t] of turnosSinChoques(lista)) v.set(id, t);
    }
    if (cacheTurnos.size > 60) cacheTurnos.clear();
    cacheTurnos.set(lunes, { t: Date.now(), v });
    return v;
  }
  /** Turno del partido `i` (orden de `emparejar`) de la liga en la jornada k + 1, sin choques con sus otras ligas. */
  async function turnoEnLiga(liga, lunes, i, n, k) {
    const t = (await turnosSemana(lunes)).get(String(liga.id));
    return t && t.length === n ? t[i] : turnoPartido(i, n, k + 1);
  }

  /**
   * Plantilla de la semana con el máximo de veteranos que toca (`veteranos.max`, ver `maxVeteranosDe`). Con `ligaId` (28
   * dic, a petición del usuario: «los veteranos solo cuentan para su alineación»), los partidos gastados y el descanso
   * son los de esa liga: quien juega en dos tiene en cada una lo mismo que quien solo juega en ella.
   */
  async function plantillaDe(jugador, todos, lunes, ligaId = null) {
    const plantilla = plantillaSemana(todos, lunes);
    if (await descansoAnterior(jugador, lunes, ligaId)) plantilla.veteranos.max = MAX_VETERANOS_DESCANSO;
    // Partidos como veterano (12 dic): los agotados esta temporada salen de la plantilla
    const catalogo = await almacen.catalogo();
    const usos = usosVeteranos(todos, await jugadasDe(jugador, lunes, ligaId));
    return limitarUsosVeteranos(plantilla, todos, usos, (id) => catalogo.futbolistas[id]?.posicion || null);
  }
  /**
   * Quién jugó en cada jornada de liga de la temporada antes de `lunes`: [{ semana, ids }] (titulares y los que
   * entraron desde el banquillo) en la liga `ligaId` o, sin ella, en todas las suyas (una entrada por semana). La temporada de cada liga
   * empieza en su `inicio`. Con caché corta: las jornadas pasadas no cambian.
   */
  const cacheJugadas = new Map();
  async function jugadasDe(jugador, lunes, ligaId = null) {
    const clave = `${jugador}|${lunes}|${ligaId ?? ''}`;
    const c = cacheJugadas.get(clave);
    if (c && Date.now() - c.t < 5 * 60000) return c.v;
    const porSemana = new Map(); const ahora = reloj();
    for (const l of await almacen.ligasDe(jugador)) {
      if (!l.inicio || !esLiga(l, ligaId)) continue;
      for (const j of await almacen.jornadas(l.id)) {
        if (!j?.semana || j.semana < l.inicio || j.semana >= lunes || !directoJornadaDe(j, ahora).terminado) continue;
        const p = (j.partidos || []).find((x) => x.local === jugador || x.visitante === jugador);
        if (!p) continue;
        const lado = p.local === jugador ? 'local' : 'visitante';
        const ids = porSemana.get(j.semana) || new Set();
        for (const x of p.equipos?.[lado]?.jugadores || []) if (x?.id) ids.add(x.id);
        for (const h of p.hechos || []) if (h.tipo === 'cambio' && h.equipo === lado && h.id) ids.add(h.id);
        porSemana.set(j.semana, ids);
      }
    }
    const v = [...porSemana].map(([semana, ids]) => ({ semana, ids }));
    if (cacheJugadas.size > 5000) cacheJugadas.clear();
    cacheJugadas.set(clave, { t: Date.now(), v });
    return v;
  }

  /** El equipo con el que `jugador` juega esa semana en la liga `ligaId`. `tacticaPropia`: la del amistoso. */
  async function equipoDe(jugador, lunes, catalogo, corte = null, ligaId = null, tacticaPropia = null) {
    // `corte` (jornadas): fuera los cromos conseguidos después del cierre de la alineación (sin `creado`, los de antes)
    const todos = (await almacen.cromos(jugador)).filter((c) => !corte || !c.creado || Date.parse(c.creado) <= corte.getTime());
    const semana = cromosDeSemana(todos, lunes);
    const plantilla = await plantillaDe(jugador, todos, lunes, ligaId);
    const guardado = await almacen.equipoGuardado(jugador, lunes);
    const ent = await entrenadorDe(jugador, todos);
    const dl = decisionesLiga(guardado, ligaId);
    if (tacticaPropia) dl.tactica = tacticaPropia;
    const entrenamiento = entrenamientoLimpio(guardado?.entrenamiento, tacticaDe(guardado?.tactica).id);
    const crecido = await crecidoDe(jugador, lunes);
    const tras = await trasAmistoso(jugador, lunes, corte);
    const opciones = { ...opcionesDe(jugador, lunes, ent.habilidades, dl.capitan, entrenamiento, crecido), veteranos: plantilla.veteranos,
      ...(Array.isArray(dl.suplentes) ? { suplentes: dl.suplentes } : {}), roles: rolesLimpios(dl.formacion, dl.roles), tactica: dl.tactica };
    let alineacion = dl.alineacion.length ? dl.alineacion : alinearAutomatico(catalogo, plantilla.cromos, dl.formacion, opciones);
    if (dl.sigue && dl.alineacion.length) {
      // La alineación viene de otra liga: quien aquí ya no puede jugar (veterano agotado) deja su sitio a la automática
      const validos = new Set(Object.keys(mejoresCromos(plantilla.cromos)));
      alineacion = ajustarOnce(catalogo, plantilla, dl.formacion, alineacion, opciones).alineacion;
      if (opciones.suplentes) opciones.suplentes = opciones.suplentes.filter((x) => !x || validos.has(x) || posCantera(x));
    }
    const equipo = calcularEquipo(catalogo, plantilla.cromos, dl.formacion, alineacion, opciones);
    equipo.tactica = dl.tactica;
    equipo.entrenamiento = entrenamiento;
    equipo.planB = planBLimpio(dl.planB, equipo.tactica);
    equipo.marcaje = marcajeDe(equipo, dl.marcaje);
    equipo.crecido = crecido;
    equipo.lanzador = dl.lanzador && alineacion.includes(dl.lanzador) ? dl.lanzador : null;
    equipo.balonParado = balonParadoDe(equipo);
    equipo.cesped = cespedLimpio(guardado?.cesped);
    return { equipo, semana, plantilla, todos, guardado: !!guardado, alineacion, entrenador: ent, opciones, cesped: equipo.cesped, tras, sigue: dl.sigue };
  }
  /**
   * Un once pensado para otra semana u otra liga, con quien se puede alinear en esta: los que no están en `plantilla` o
   * pasan del máximo de veteranos se cubren con la alineación automática. Devuelve { alineacion, faltan }.
   */
  function ajustarOnce(catalogo, plantilla, formacion, pedida, opciones) {
    const validos = new Set(Object.keys(mejoresCromos(plantilla.cromos)));
    const lista = Array.from({ length: 7 }, (_, i) => (pedida[i] && validos.has(pedida[i]) ? pedida[i] : null));
    const limpia = limitarVeteranos(lista, plantilla.veteranos);
    const faltan = Math.max(0, pedida.filter(Boolean).length - limpia.filter(Boolean).length);
    if (faltan) {
      const auto = alinearAutomatico(catalogo, plantilla.cromos, formacion, { ...opciones, capitan: null, veteranos: plantilla.veteranos });
      limpia.forEach((x, i) => { if (!x && pedida[i] && auto[i] && !limpia.includes(auto[i])) limpia[i] = auto[i]; });
    }
    return { alineacion: limitarVeteranos(limpia, plantilla.veteranos), faltan };
  }

  /**
   * Decisiones por liga (16 dic la táctica, el plan B y el marcaje; 28 dic también la alineación, a petición del usuario:
   * «así todas las decisiones son exclusivas de su liga»). Quien juega en 2 o más ligas tiene en cada una su once,
   * banquillo, capitán, roles, lanzador, táctica, plan B y marcaje; el entrenamiento y el césped son los mismos en todas.
   * Las columnas de `equipos_semana` son las decisiones generales y `por_liga` = { de, ligas, usadas, amistoso }:
   *  · `de`: la liga cuyas decisiones son las generales (la primera que se toca en la semana);
   *  · `ligas`: { <id>: decisiones } de cada otra liga que se ha tocado (hasta el 28 dic, solo táctica, plan B y marcaje);
   *  · `usadas`: tácticas que se juegan esa semana, para la familiaridad;
   *  · `amistoso`: la liga con cuya alineación se juega el amistoso del viernes.
   * Una liga sin tocar juega con las generales y `sigue` dice de qué liga son (null si son suyas o no son de ninguna).
   */
  function decisionesLiga(guardado, ligaId) {
    const once = (x) => ({ formacion: FORMACIONES[x?.formacion] ? x.formacion : FORMACION_INICIAL, alineacion: x?.alineacion || [], suplentes: x?.suplentes ?? null,
      capitan: x?.capitan || null, roles: x?.roles ?? null, lanzador: x?.lanzador || null });
    const orden = (x) => ({ tactica: tacticaDe(x?.tactica).id, planB: x?.planB ?? null, marcaje: x?.marcaje ?? null });
    const suyas = ligaId != null ? guardado?.porLiga?.ligas?.[String(ligaId)] : null;
    if (suyas && TACTICAS.some((t) => t.id === suyas.tactica)) return { ...once(Array.isArray(suyas.alineacion) ? suyas : guardado), ...orden(suyas), sigue: null };
    const de = guardado?.porLiga?.de ?? null;
    return { ...once(guardado), ...orden(guardado), sigue: ligaId != null && de !== String(ligaId) ? de : null };
  }
  /** Ligas en las que juega (o descansa) esa semana, con la temporada en juego: las de «Rival del domingo». */
  async function ligasSemana(jugador, lunes) {
    return (await almacen.ligasDe(jugador)).filter((l) => {
      const k = l.estado === 'jugando' && l.inicio ? semanasEntre(l.inicio, lunes) : -1;
      return k >= 0 && k < l.total;
    }).map((l) => ({ id: String(l.id), nombre: l.nombre, escudo: urlImagen(l.escudoImg) || null }));
  }
  /** La liga que se está mirando en Mi equipo: la pedida, la única que juega o null (sin ligas; o varias y sin pedir). */
  function ligaPedida(ligas, liga) {
    if (liga == null || liga === '') return ligas.length === 1 ? ligas[0].id : null;
    if (!ligas.some((l) => l.id === String(liga))) throw new ErrorServicio('Esa liga no juega esta semana');
    return String(liga);
  }
  /** Guarda la fila de la semana: `x` con las columnas de `equipos_semana` (como las da `almacen.equipoGuardado`). */
  const guardarFila = (jugador, lunes, x) => almacen.guardarEquipo(jugador, lunes, x.formacion || FORMACION_INICIAL, x.alineacion || [], x.tactica || null, x.capitan || null, x.suplentes ?? null,
    x.cesped ?? null, x.roles ?? null, x.entrenamiento ?? null, x.lanzador || null, x.planB ?? null, x.marcaje ?? null, x.porLiga ?? null);

  /**
   * El equipo de una liga como lo enseña Mi equipo: el de `equipoDe` con el encaje de cada táctica (con la moral de esa
   * liga), galones, especialistas sin jugar y veteranos. `ligaId` null: sin ligas esta semana.
   */
  async function vistaEquipo(jugador, lunes, catalogo, ligaId, rivales, galones) {
    const { equipo, semana, plantilla, guardado, entrenador, sigue } = await equipoDe(jugador, lunes, catalogo, null, ligaId);
    const historial = await historialDe(jugador, lunes);
    equipo.familiaridadPrevia = familiaridades(historial, lunes, { conActual: false });
    equipo.entrenamientoElegido = !!historial.find((x) => x.semana === lunes)?.entrenamiento;
    equipo.encajes = encajesDe(equipo, entrenador.habilidades, rivales.find((r) => String(r.ligaId) === ligaId)?.moral?.valor ?? MORAL_INICIAL, familiaridades(historial, lunes));
    for (const c of [...equipo.casillas, ...(equipo.banquillo || [])]) if (c?.cromo && galones[c.cromo.jugador]) c.cromo.galones = galones[c.cromo.jugador];
    // Habilidades especiales (5 dic): los de la plantilla de la semana con habilidad que no juegan (ni de suplentes)
    const enUso = new Set([...equipo.casillas, ...(equipo.banquillo || [])].map((c) => c?.cromo?.jugador).filter(Boolean));
    const bloqueados = (equipo.veteranos || 0) >= equipo.maxVeteranos;
    equipo.especialistasFuera = Object.values(mejoresCromos(plantilla.cromos))
      .filter((c) => !enUso.has(c.jugador) && catalogo.futbolistas[c.jugador]?.especiales)
      .map((c) => ({ ...cromoVista(catalogo, c), veterano: plantilla.veteranos.has(c.jugador) }))
      .filter((c) => !(c.veterano && bloqueados));
    if (equipo.balonParado) {
      equipo.balonParado.fuera = equipo.especialistasFuera.filter((c) => c.especiales.some((e) => e.efecto === 'falta' || e.efecto === 'penalti'))
        .map((c) => ({ id: c.jugador, nombre: c.nombre, pos: c.pos, penalti: c.especiales.some((e) => e.efecto === 'penalti'), falta: c.especiales.some((e) => e.efecto === 'falta') }));
    }
    const existe = (id) => !!catalogo.futbolistas[id];
    equipo.veteranosDisponibles = [...plantilla.veteranos].filter(existe).length;
    // Partidos como veterano (12 dic): los agotados esta temporada, con su límite, para explicar por qué no salen
    equipo.veteranosAgotados = (plantilla.veteranos.agotados || []).filter(existe).map((id) => ({ id, nombre: catalogo.futbolistas[id].nombre,
      pos: ({ Portero: 'POR', Defensa: 'DEF', Centrocampista: 'MC', Delantero: 'DEL' })[catalogo.futbolistas[id].posicion] || null, ...plantilla.veteranos.usos[id] }));
    equipo.descanso = equipo.maxVeteranos > MAX_VETERANOS;
    equipo.liga = ligaId;
    equipo.sigue = sigue; // liga cuyas decisiones usa por no haber tocado las suyas
    return { equipo, cromosSemana: Object.keys(mejoresCromos(semana)).length, guardado, entrenador };
  }
  /**
   * Lo que devuelven las acciones que tocan la alineación: el equipo de la liga `ligaId` y, con 2 o más ligas, `equipos`
   * { <id>: equipo } con todos (al tocar una pueden cambiar las que la siguen).
   */
  async function vistasEquipo(jugador, lunes, catalogo, ligas, ligaId, rivales = null) {
    const rs = rivales || await rivalesDe(jugador, lunes);
    const galones = galonesDe(await almacen.jugadoresSemana(jugador));
    const vistas = await Promise.all((ligas.length ? ligas.map((l) => l.id) : [null]).map((id) => vistaEquipo(jugador, lunes, catalogo, id, rs, galones)));
    const una = vistas.find((v) => v.equipo.liga === ligaId) || vistas[0];
    return { ...una, equipos: vistas.length > 1 ? Object.fromEntries(vistas.map((v) => [v.equipo.liga, v.equipo])) : null };
  }

  /** Pone un once (de una favorita o de otra liga) en `liga`, cubriendo a los que no pueden jugar en ella. Devuelve { equipo, faltan }. */
  async function ponerOnce(jugador, liga, datos) {
    const s = semanaAhora();
    if (s.cerrada) throw new ErrorServicio('El equipo de esta semana ya está cerrado', 'terminada', 409);
    const catalogo = await almacen.catalogo();
    const todos = await almacen.cromos(jugador);
    const plantilla = await plantillaDe(jugador, todos, s.lunes, ligaPedida(await ligasSemana(jugador, s.lunes), liga));
    const formacion = FORMACIONES[datos.formacion] ? datos.formacion : FORMACION_INICIAL;
    const { alineacion, faltan } = ajustarOnce(catalogo, plantilla, formacion, datos.alineacion || [], opcionesDe(jugador, s.lunes, (await entrenadorDe(jugador, todos)).habilidades, null));
    return { equipo: await acciones.guardarEquipo(jugador, { ...datos, formacion, alineacion, liga }), faltan };
  }

  /**
   * Marcaje al hombre (6 dic): el marcador elegido si es titular de campo (si no, sin marcaje). '*' (solo los rivales de la
   * demo) = el titular de campo con más defensa.
   */
  function marcajeDe(equipo, pedido) {
    const campo = equipo.casillas.filter((c) => c.cromo && c.pos !== 'POR');
    if (pedido === '*') return campo.sort((a, b) => (b.cromo.atributos?.defensa || 0) - (a.cromo.atributos?.defensa || 0))[0]?.cromo.jugador || null;
    return pedido && campo.some((c) => c.cromo.jugador === pedido) ? pedido : null;
  }

  /** Lanzador de faltas y penaltis: el elegido (si juega) o el automático, y las opciones (titulares de campo con su valor). */
  function balonParadoDe(equipo) {
    // Habilidades especiales (5 dic): los especialistas en faltas o penaltis van primero (un portero, solo si lo es)
    const opciones = equipo.casillas.filter((c) => c.cromo && (c.pos !== 'POR' || especialesDe(c.cromo.jugador).some((e) => e.efecto === 'falta' || e.efecto === 'penalti')))
      .map((c) => ({ id: c.cromo.jugador, nombre: c.cromo.nombre, pos: c.pos, atributos: atributosDe(c.cromo), esp: espSimulacion(c.cromo.jugador) }))
      .map((j) => ({ id: j.id, nombre: j.nombre, pos: j.pos, valor: valorBalonParado(j), esp: j.esp,
        especial: especialesDe(j.id).filter((e) => e.efecto === 'falta' || e.efecto === 'penalti').map((e) => e.nombre).join(' · ') || null,
        penalti: especialesDe(j.id).some((e) => e.efecto === 'penalti'), falta: especialesDe(j.id).some((e) => e.efecto === 'falta') }))
      .sort((a, b) => b.valor - a.valor);
    const como = opciones.map((o) => ({ ...o, ataque: o.valor, creacion: o.valor }));
    const auto = lanzadorAuto(como) || null;
    // Sin elegir, los penaltis los tira el especialista en penaltis y las faltas el de faltas (si juegan)
    const autoPenalti = lanzadorAuto(como, 'penalti')?.id || null; const autoFalta = lanzadorAuto(como, 'falta')?.id || null;
    return { elegido: equipo.lanzador || null, auto: auto ? auto.id : null, autoPenalti, autoFalta, opciones: opciones.map(({ esp, ...o }) => o) }; // eslint-disable-line no-unused-vars
  }

  const sumarSemanas = (lunes, n) => new Date(Date.parse(lunes) + n * 7 * 86400000).toISOString().slice(0, 10);
  const domingoDe = (lunes) => new Date(Date.parse(lunes) + 6 * 86400000).toISOString().slice(0, 10);
  /** Jornadas de una temporada a ida y vuelta: 2·(n−1) con número par de equipos, 2·n con impar (uno descansa). */
  const jornadasDeTemporada = (n) => (n < 2 ? 0 : n % 2 ? 2 * n : 2 * (n - 1));
  const temporadaDe = (j) => j.temporada || 1;

  /** Rival de esta semana en cada liga (solo con temporada en juego) y la táctica que usó en su último partido. */
  // ── Liga del modo carrera (fase 2): 10 equipos, 18 jornadas, una por semana (jueves a las 21:00) ──
  const MAX_AMISTOSOS_DIA = 3;
  const NIVELES_AMISTOSO = ['flojo', 'medio', 'fuerte'];
  const DIRECTO_CARRERA_MS = DURACION_DIRECTO * 1000; // hasta que acaba el partido no se ve el resultado (fase 3: directo)
  const CONECTADO_S = 15; // conectado al directo de la carrera = ha sondeado (cada 3 s) hace menos de 15 s
  // Amistosos en directo (8 dic, a petición del usuario: «que sean como los partidos de liga, a modo de práctica y tutorial»):
  // empiezan ESPERA_AMISTOSO_MS después de que el capitán los convoque y se juegan igual que la liga (momentos con cuenta
  // atrás, órdenes del capitán), con sus decisiones en carrera_decisiones con temporada 0 y número = el del amistoso.
  const ESPERA_AMISTOSO_MS = 2 * 60000;
  const PREVIA_DIRECTO_MS = 2 * 60000; // la liga: el directo abre con cuenta atrás 2 min antes de las 21:00
  const amistosoVivo = (club) => { const a = (club.amistosos || [])[0]; return a && a.pend && !a.partido ? a : null; };
  // Cada humano lleva sus fichas de habilidad (trofeos de temporada) para que el motor sepa qué habilidades tiene activas
  const humanosCarrera = (club, futbolistas) => futbolistas.map((f) => { const ref = refMiembro(`c${club.id}`, f.jugador);
    return { ...f, ref, fichas: fichasDe(trofeosDe(club.palmares, ref)) }; });
  /** Habilidades especiales del futbolista (7 dic): huecos, activas y opciones. */
  const habilidadesCarrera = (club, f) => { const ref = refMiembro(`c${club.id}`, f.jugador);
    return habilidadesDe(f.posicion, atributosCarrera(f.posicion, f.mejoras), f.especiales ?? null, fichasDe(trofeosDe(club.palmares, ref))); };
  /** Métricas de las medallas del modo carrera (7 dic): todas las temporadas del club en el que está. */
  /**
   * Desde cuándo cuentan los retos para los puntos del futbolista (8 dic, a petición del usuario: «en esta semana ya
   * contaría lo conseguido desde el lunes»): desde el lunes de la semana en que entró en el club, no desde el momento
   * exacto. Así quien entra un jueves no empieza por detrás de quien entró el lunes.
   */
  const desdeCarrera = (yo) => lunesDe(diaMadrid(yo.unido || reloj().toISOString()));
  async function metricasDeCarrera(jugador) {
    const cd = await almacen.carreraDe(jugador);
    if (!cd) return {};
    const al = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
    const club = al.club; const yo = cd.futbolistas.find((x) => x.jugador === jugador);
    const ref = refMiembro(`c${club.id}`, jugador);
    const hum = humanosCarrera(club, cd.futbolistas);
    const m = { carrera_partidos: 0, carrera_goles: 0, carrera_asistencias: 0, carrera_momentos: 0 };
    for (let t = 1; t <= (club.temporada || 0); t += 1) {
      const js = t === club.temporada ? al.jornadas : await almacen.carreraJornadas(club.id, t);
      const e = estadisticasCarrera(partidosClubDe(js), hum).jugadores[ref];
      if (e) { m.carrera_partidos += e.pj; m.carrera_goles += e.goles; m.carrera_asistencias += e.asistencias; m.carrera_momentos += e.ganados; }
    }
    const tro = trofeosDe(club.palmares, ref);
    const cuenta = (tipo) => tro.filter((x) => x.tipo === tipo).length;
    m.carrera_titulos = cuenta('campeon'); m.carrera_ascensos = cuenta('ascenso'); m.carrera_pichichi = cuenta('pichichi'); m.carrera_mejor = cuenta('mejor');
    m.carrera_internacional = (club.palmares || []).reduce((t, x) => t + (x.internacionales?.[ref] || 0), 0)
      + (club.estado === 'jugando' ? al.jornadas.filter((j) => j.convocados?.[ref]).length : 0); // la temporada en juego aún no está en el palmarés
    m.carrera_primera = (club.palmares || []).some((x) => (!x.miembros || x.miembros.includes(ref)) && (x.division === 1 || x.siguiente === 1)) || club.division === 1 ? 1 : 0;
    m.carrera_especiales = habilidadesCarrera(club, yo).activas.length;
    return m;
  }
  /** Su futbolista del modo carrera en el año del resumen (partidos de liga del club jugados hasta el 31 de diciembre) o null. */
  async function carreraDelAnio(jugador) {
    const cd = await almacen.carreraDe(jugador);
    if (!cd) return null;
    const { club, jornadas } = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
    const ref = refMiembro(`c${club.id}`, jugador);
    const delAnio = jornadas.filter((j) => j.fecha && j.fecha <= RESUMEN.hasta);
    const e = estadisticasCarrera(partidosClubDe(delAnio), humanosCarrera(club, cd.futbolistas)).jugadores[ref];
    if (!e?.pj) return null;
    const v = cd.futbolistas.find((x) => x.jugador === jugador);
    return { club: club.nombre, escudo: escudoCarrera({ ...club, escudoUrl: urlImagen(club.escudoImg) }), nombre: v.nombre, avatar: v.avatar,
      partidos: e.pj, goles: e.goles, asistencias: e.asistencias, mvp: e.mvp, momentos: e.ganados, nota: e.nota };
  }
  const semillaCarrera = (club) => `carrera|${club.id}|${club.temporada}`;
  const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  const semanaCarrera = (club, fecha) => Math.max(0, Math.floor(diasEntre(club.inicio, fecha) / 7));
  const sinAtributosC = (l) => l.map(({ atributos, esp, avatar, ...j }) => j); // eslint-disable-line no-unused-vars
  const vistaFichaC = (f) => ({ nombre: f.nombre, formacion: f.formacion, puntuacion: f.puntuacion, tactica: f.tactica, escudo: f.escudo,
    jugadores: sinAtributosC(f.jugadores), suplentes: sinAtributosC(f.suplentes) });
  const nombresCarrera = (club) => ({ club: club.nombre, ...Object.fromEntries((club.rivales || []).map((r) => [r.id, r.nombre])) });
  const escudosCarrera = (club) => ({ club: escudoCarrera({ ...club, escudoUrl: urlImagen(club.escudoImg) }), ...Object.fromEntries((club.rivales || []).map((r) => [r.id, escudoCarrera(r)])) });

  // Partido del club (fase 3): se guarda «pendiente» a las 21:00 (fichas, condiciones y momentos) y se juega con las
  // decisiones que haya hasta cada minuto; al acabar el directo se guarda el definitivo.
  const tramoDe = (m) => (m <= 15 ? 0 : m <= 30 ? 1 : m <= 45 ? 2 : m <= 60 ? 3 : m <= 75 ? 4 : 5);
  const partidosClubDe = (jornadas) => jornadas.map((j) => { const p = j.partidos.find((x) => (x.local === 'club' || x.visitante === 'club') && !x.pendiente); return p ? { ...p, jornada: j.numero } : null; }).filter(Boolean);
  function jugarClub(pend, decisiones, futbolistas, club, limite = null) {
    const lado = pend.local === 'club' ? 'local' : 'visitante';
    const fichas = { local: structuredClone(pend.fichas.local), visitante: structuredClone(pend.fichas.visitante) };
    const mia = fichas[lado]; const suya = fichas[lado === 'local' ? 'visitante' : 'local'];
    const porRef = new Map(humanosCarrera(club, futbolistas).map((x) => [x.ref, x]));
    const decDe = (ref) => decisiones.find((d) => d.jugador === porRef.get(ref)?.jugador)?.datos || {};
    const enFicha = (ref) => [...mia.jugadores, ...mia.suplentes].find((j) => j.ref === ref);
    const base = pend.momentos.filter((m) => enFicha(m.ref));
    // Los extra (15 dic) no cambian la escala ni lo que el motor quita: así la primera parte no se mueve al añadirlos
    const escalas = escalasMomentos(base);
    const momentos = todosMomentos(pend).filter((m) => enFicha(m.ref));
    const mediaRival = Math.max(40, (suya.puntuacion || 80) - 15);
    const opcionDe = (m) => { const f = porRef.get(m.ref); return opcionValida(m.tipo, decDe(m.ref).momentos?.[m.id]) || estiloDe(f?.estilo, m.tipo, f?.posicion); };
    // Córner con el central arriba (25 dic): si un mediocentro defensivo del club le cubre (`tras`), la contra es su momento
    const titular = (ref) => mia.jugadores.find((x) => x.ref === ref);
    const cornerDe = (m) => { const c = m.tras && titular(m.ref) ? momentos.find((x) => x.id === m.tras) : null; return c && titular(c.ref) ? c : null; };
    const cubiertos = new Set(momentos.map((m) => cornerDe(m)?.id).filter(Boolean));
    mia.momentos = momentos.filter((m) => limite == null || m.minuto <= limite).map((m) => {
      const j = enFicha(m.ref); const opcion = opcionDe(m);
      const comps = mia.jugadores.filter((x) => x.ref !== m.ref && ['DEL', 'MC'].includes(x.pos));
      const cubre = ['MCD', 'MC'].map((e) => mia.jugadores.find((x) => x.etiqueta === e && x.ref !== m.ref)).find(Boolean) || null;
      const corner = cornerDe(m);
      return { ...m, tramo: tramoDe(m.minuto), nombre: j.nombre, opcion,
        ...resolverMomento(m, opcion, { semilla: pend.semilla, atributos: j.carrera || j.atributos, mediaRival, escala: escalaDe(escalas, m.tipo), nombre: j.nombre,
          companeros: comps, cubre, sinContra: cubiertos.has(m.id), ayuda: corner && opcionDe(corner) === 'atras' ? enFicha(corner.ref).nombre : null }) };
    });
    // Citas (19 dic): quién tiene un momento por jugar y cuándo, sin el límite del directo, para que el míster automático no
    // le cambie antes (y para que lo jugado hasta un minuto no dependa de hasta dónde se mira)
    mia.citas = momentos.map((m) => ({ nombre: enFicha(m.ref).nombre, minuto: m.minuto }));
    // Órdenes del capitán (descanso y 75'): solo las que llegaron antes de su minuto
    const capitan = decisiones.find((d) => d.jugador === club.capitan)?.datos?.ordenes || {};
    mia.ordenes = {};
    for (const o of ORDENES) if ((limite == null || limite >= o.minuto) && capitan[o.tramo]) mia.ordenes[o.tramo] = capitan[o.tramo];
    const p = simularPartido(fichas.local, fichas.visitante, pend.semilla, { ...pend.condiciones, factorGoles: factorGolesMotor(base, lado) });
    return { ...p, equipos: { local: vistaFichaC(pend.fichas.local), visitante: vistaFichaC(pend.fichas.visitante) }, momentos: momentos.map((m) => ({ id: m.id, minuto: m.minuto, ref: m.ref })) };
  }

  /** Entrenamientos específicos de la jornada `numero` (los de quien tenga uno elegido): { ref: resultado }. */
  function entrenosJornada(club, humanos, jornadas, numero, sem) {
    const out = {};
    const previas = [...jornadas].filter((j) => j.numero < numero).sort((a, b) => a.numero - b.numero);
    for (const x of humanos) {
      const e = x.entreno; if (!e?.atributo || !e?.intensidad) continue;
      const carga = cargaDe(previas.map((j) => j.entrenos?.[x.ref]?.intensidad || null));
      const a = atributosCarrera(x.posicion, x.mejoras);
      const r = resolverEntreno({ semilla: sem, numero, ref: x.ref, atributo: e.atributo, intensidad: e.intensidad, valor: a[e.atributo], carga, recargo: recargoAtributo(x.posicion, e.atributo),
        riesgoFisico: riesgoFisico(a), forzarEquipo: x.entrenamiento === 'fuerte' });
      if (r) out[x.ref] = r;
    }
    return out;
  }
  /** Carga del jugador para la semana de la jornada `numero` (con las intensidades que ya entrenó). */
  const cargaCarrera = (jornadas, numero, ref) => cargaDe([...jornadas].filter((j) => j.numero < numero).sort((a, b) => a.numero - b.numero).map((j) => j.entrenos?.[ref]?.intensidad || null));

  /**
   * Convocados para la jornada `numero` si cae en un parón de selecciones: en la primera jornada del parón se decide con
   * las 5 jornadas anteriores (y las mejoras de ese momento); en las siguientes se copia de la jornada anterior guardada.
   * `excluir` = lesionados. Devuelve { ref: {...} } (vacío fuera de los parones).
   */
  function convocadosCarrera(club, humanos, jornadas, numero, excluir = new Set()) {
    const v = ventanaDe(numero);
    if (!v) return {};
    if (!v.primera) {
      const previa = jornadas.find((j) => j.numero === numero - 1);
      if (previa?.convocados) return Object.fromEntries(Object.entries(previa.convocados).filter(([r]) => !excluir.has(r)));
    }
    const evaluadas = partidosClubDe(jornadas).filter((p) => p.jornada >= v.desde - JORNADAS_EVALUADAS && p.jornada < v.desde);
    const est = estadisticasCarrera(evaluadas, humanos);
    return convocatoria(humanos, est.jugadores, club.division, excluir);
  }
  /** Bajas previstas para la jornada `numero` (aún sin crear): las del partido anterior y los convocados con lo jugado hasta hoy. */
  function bajasPrevistas(club, humanos, jornadas, numero) {
    const bajas = bajasCarrera(partidosClubDe(jornadas), numero);
    const lesionados = new Set([...bajas].filter(([, m]) => m === 'lesion').map(([r]) => r));
    for (const ref of Object.keys(convocadosCarrera(club, humanos, jornadas, numero, lesionados))) bajas.set(ref, 'seleccion');
    return bajas;
  }
  /** Lo que el jugador ve de su selección: país, nivel, próximo parón y su puntuación con las jornadas ya jugadas. */
  function vistaSeleccion(club, yo, jornadas, enJuego) {
    const pais = paisDe(yo.pais); const nivel = NIVELES_SELECCION[pais.nivel];
    const jugadas = partidosClubDe(jornadas).length;
    const todas = [...jornadas, ...(enJuego ? [enJuego] : [])];
    const siguiente = club.estado === 'jugando' ? (enJuego?.numero || jugadas + 1) : 1;
    const v = proximaVentana(siguiente);
    let previsto = null;
    if (v) {
      const hasta = Math.min(v.desde, siguiente);
      const evaluadas = partidosClubDe(jornadas).filter((p) => p.jornada >= v.desde - JORNADAS_EVALUADAS && p.jornada < hasta);
      const t = estadisticasCarrera(evaluadas, [yo]).jugadores[yo.ref] || {};
      previsto = { ...puntuacionSeleccion({ posicion: yo.posicion, mejoras: yo.mejoras, nota: t.nota, pj: t.pj, division: club.division }),
        desde: v.desde - JORNADAS_EVALUADAS, hasta: v.desde - 1, jugadasEvaluadas: Math.max(0, Math.min(jugadas, v.desde - 1) - (v.desde - JORNADAS_EVALUADAS) + 1),
        enCurso: siguiente >= v.desde };
    }
    const convocadoAhora = todas.find((j) => j.numero === siguiente)?.convocados?.[yo.ref] || null;
    const historial = todas.filter((j) => j.convocados?.[yo.ref]).map((j) => ({ numero: j.numero, ...j.convocados[yo.ref] }));
    return {
      pais: pais.id, nombre: pais.nombre, bandera: pais.bandera, nivel: pais.nivel, nivelNombre: nivel.nombre, umbral: nivel.umbral,
      ventana: v ? { nombre: v.nombre, desde: v.desde, partidos: v.partidos, jornadas: Array.from({ length: v.partidos }, (_, i) => v.desde + i) } : null,
      previsto, convocadoAhora, historial, minPartidos: MIN_PARTIDOS, evaluadas: JORNADAS_EVALUADAS,
      premio: { entreno: FACTOR_ENTRENO, especialidad: EXPERIENCIA_ESPECIALIDAD, atributo: especialidadDe(yo.posicion, yo.mejoras) },
    };
  }

  /** Aviso del modo carrera para el inicio (7 dic): partido de hoy o en juego, momentos y entrenamiento por decidir, baja. */
  async function avisoCarrera(jugador) {
    const cd = await almacen.carreraDe(jugador);
    if (!cd) return null;
    const al = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
    const c = al.club;
    const am = amistosoVivo(c);
    if (am && reloj().getTime() < am.inicio + DIRECTO_CARRERA_MS) return { club: c.nombre, estado: c.estado, soyCapitan: c.capitan === jugador, amistoso: { inicio: am.inicio, rival: am.rival.nombre, enJuego: reloj().getTime() >= am.inicio } };
    if (c.estado !== 'jugando') return { club: c.nombre, estado: c.estado, soyCapitan: c.capitan === jugador };
    const dec = await decisionesCarrera(c, cd.futbolistas, al, jugador);
    if (!dec) return null;
    const hoy = diaMadrid(reloj().toISOString());
    return {
      club: c.nombre, estado: c.estado, numero: dec.numero, fecha: dec.fecha, hoy: dec.fecha === hoy, enJuego: dec.enJuego, inicio: dec.inicio,
      momentosPendientes: dec.momentos.filter((m) => !m.opcion && !m.cerrado).length,
      sinEntreno: !dec.entreno?.elegido && !dec.preferenciasCerradas,
      baja: dec.baja, soyCapitan: c.capitan === jugador,
    };
  }

  /** Juega las jornadas que ya tocan (se guardan) y cierra la temporada al acabar la última. */
  async function ponerAlDiaCarrera(club, futbolistas) {
    club = { ...club, division: divisionesClub(club).actual }; // eslint-disable-line no-param-reassign
    if (!club.inicio || !club.rivales) return { club, jornadas: [], enJuego: null };
    const jornadas = await almacen.carreraJornadas(club.id, club.temporada);
    const ahora = reloj().getTime();
    const finDe = (j) => inicioJornada(j.fecha, j.numero) + DIRECTO_CARRERA_MS;
    // Primero cierra los partidos del club ya acabados (las bajas de la jornada siguiente salen de ellos)
    async function cerrar(j) {
      const i = j.partidos.findIndex((x) => x.pendiente);
      if (i < 0 || finDe(j) > ahora) return;
      const dec = await almacen.carreraDecisiones(club.id, club.temporada, j.numero);
      j.partidos[i] = jugarClub(j.partidos[i], dec, futbolistas, club);
      await almacen.actualizarCarreraJornada(club.id, club.temporada, j.numero, j);
    }
    for (const j of jornadas) await cerrar(j);
    if (club.estado === 'jugando') {
      const fechas = fechasTemporada(club.inicio, JORNADAS_CARRERA);
      const ids = ['club', ...club.rivales.map((r) => r.id)];
      const humanos = humanosCarrera(club, futbolistas);
      const sem = semillaCarrera(club);
      for (let k = 0; k < JORNADAS_CARRERA; k += 1) {
        if (jornadas.some((j) => j.numero === k + 1)) continue;
        if (inicioJornada(fechas[k], k + 1) > ahora) break;
        const semana = semanaCarrera(club, fechas[k]);
        const { partidos } = emparejar(ids, k);
        const bajas = bajasCarrera(partidosClubDe(jornadas), k + 1);
        // Entrenamiento específico de la semana: mejora (para siempre), lesión (no juega hoy) o tocado (sale en el 61')
        const entrenos = entrenosJornada(club, humanos, jornadas, k + 1, sem);
        const tocados = new Set();
        for (const [ref, e] of Object.entries(entrenos)) {
          if (e.estado === 'lesion' && !bajas.has(ref)) bajas.set(ref, 'entreno');
          if (e.estado === 'tocado') tocados.add(ref);
          const x = humanos.find((h) => h.ref === ref);
          if (x && e.sube) x.mejoras = { ...(x.mejoras || {}), [e.atributo]: ((x.mejoras || {})[e.atributo] || 0) + e.sube };
        }
        // Selecciones (7 dic): los convocados se pierden el partido; su entrenamiento de la semana cuenta doble y ganan
        // experiencia en su especialidad. Un lesionado (del partido anterior o del entrenamiento) no va.
        const lesionados = new Set([...bajas].filter(([, m]) => m === 'lesion' || m === 'entreno').map(([r]) => r));
        const convocados = convocadosCarrera(club, humanos, jornadas, k + 1, lesionados);
        for (const [ref, c] of Object.entries(convocados)) {
          bajas.set(ref, 'seleccion'); tocados.delete(ref);
          const x = humanos.find((h) => h.ref === ref);
          const e = entrenos[ref];
          if (e?.sube) { const extra = Math.round(e.sube * (FACTOR_ENTRENO - 1) * 100) / 100; e.sube = Math.round(e.sube * FACTOR_ENTRENO * 100) / 100; e.seleccion = true;
            if (x) x.mejoras = { ...(x.mejoras || {}), [e.atributo]: ((x.mejoras || {})[e.atributo] || 0) + extra }; }
          if (e?.estado === 'tocado') e.estado = null; // con la selección no juega: el «tocado» no cuenta
          const atributo = c.especialidad || (x ? especialidadDe(x.posicion, x.mejoras) : null);
          // Como el entrenamiento, rinde menos cuanto más alto está el atributo (8 dic)
          const valorEsp = x && atributo ? atributosCarrera(x.posicion, x.mejoras)[atributo] : 65;
          const exp = Math.round(EXPERIENCIA_ESPECIALIDAD * factorProgreso(valorEsp) * 100) / 100;
          convocados[ref] = { ...c, sube: { atributo, valor: exp } };
          if (x && atributo) x.mejoras = { ...(x.mejoras || {}), [atributo]: ((x.mejoras || {})[atributo] || 0) + exp };
        }
        const ficha = (id) => (id === 'club' ? fichaClub(club, humanos, club.plan, semana, { numero: k + 1, semilla: sem, bajas, tocados })
          : fichaRival(club.rivales.find((r) => r.id === id), semana, k + 1, sem));
        const arbitros = arbitrosJornada(`c${club.id}`, sumarDias(club.inicio, 7 * k), partidos);
        const res = partidos.map(([a, b]) => {
          const fa = ficha(a); const fb = ficha(b);
          const condiciones = { clima: climaDe(`c${club.id}`, fechas[k]), arbitro: arbitros[`${a}|${b}`] };
          const semilla = `${sem}|${k + 1}|${a}|${b}`;
          if (a === 'club' || b === 'club') {
            return { pendiente: true, local: a, visitante: b, fichas: { local: fa, visitante: fb }, semilla, condiciones,
              momentos: momentosJornada(sem, k + 1, humanos.filter((x) => !bajas.has(x.ref))) };
          }
          const p = simularPartido(fa, fb, semilla, condiciones);
          return { ...p, equipos: { local: vistaFichaC(fa), visitante: vistaFichaC(fb) } };
        });
        const datos = { numero: k + 1, fecha: fechas[k], temporada: club.temporada, partidos: res, bajas: Object.fromEntries(bajas), entrenos,
          ...(Object.keys(convocados).length ? { convocados } : {}) };
        const nueva = await almacen.guardarCarreraJornada(club.id, club.temporada, k + 1, fechas[k], datos);
        // La mejora del entrenamiento se guarda una sola vez (la jornada solo se inserta una vez, aunque lean dos a la vez)
        if (nueva) {
          for (const [ref, e] of Object.entries(entrenos)) if (e.sube) await almacen.sumarMejoraCarrera(humanos.find((h) => h.ref === ref).jugador, e.atributo, e.sube);
          for (const [ref, c] of Object.entries(convocados)) if (c.sube?.atributo) await almacen.sumarMejoraCarrera(humanos.find((h) => h.ref === ref).jugador, c.sube.atributo, c.sube.valor);
        }
        jornadas.push(datos);
        await cerrar(datos);
      }
    }
    jornadas.sort((a, b) => a.numero - b.numero);
    const visible = (j) => finDe(j) <= ahora && !j.partidos.some((x) => x.pendiente);
    const terminadas = jornadas.filter(visible);
    const enJuego = jornadas.find((j) => !visible(j)) || null;
    if (club.estado === 'jugando' && terminadas.length >= JORNADAS_CARRERA) {
      const tabla = clasificacion(Object.keys(nombresCarrera(club)), terminadas, nombresCarrera(club));
      const mio = tabla.find((x) => x.id === 'club');
      // Fin de temporada (fase 4): categoría, ascenso o descenso y premios; todo queda en el palmarés
      const hum = humanosCarrera(club, futbolistas);
      const nombres = Object.fromEntries(hum.map((x) => [x.ref, x.nombre]));
      const est = estadisticasCarrera(partidosClubDe(terminadas), hum);
      const division = club.division || DIVISION_INICIAL;
      const siguiente = divisionSiguiente(division, mio?.posicion);
      const palmares = [...(club.palmares || []).filter((x) => x.temporada !== club.temporada),
        { temporada: club.temporada, campeon: tabla[0]?.equipo || null, puesto: mio?.posicion || null, puntos: mio?.pts || 0,
          division, divisionNombre: DIVISIONES[division], siguiente, siguienteNombre: DIVISIONES[siguiente], movimiento: movimientoDivision(division, siguiente),
          premios: premiosTemporada(terminadas, est.jugadores, nombres, nombresCarrera(club), JORNADAS_CARRERA), miembros: hum.map((x) => x.ref),
          internacionales: terminadas.reduce((o, j) => { for (const [r, c] of Object.entries(j.convocados || {})) o[r] = (o[r] || 0) + 1; return o; }, {}),
          paises: Object.fromEntries(hum.map((x) => [x.ref, x.pais || null])) }];
      club = { ...club, estado: 'terminada', palmares };
      await almacen.actualizarCarreraClub(club.id, { estado: 'terminada', palmares });
    }
    return { club, jornadas: terminadas, enJuego };
  }

  /** Decisiones del jugador para la próxima jornada (o la que está en juego): sus momentos y lo que tiene elegido. */
  async function decisionesCarrera(club, futbolistas, al, jugador) {
    if (!club.inicio || !club.rivales || club.estado !== 'jugando') return null;
    const fechas = fechasTemporada(club.inicio, JORNADAS_CARRERA);
    const numero = al.enJuego?.numero || (al.jornadas.length < JORNADAS_CARRERA ? al.jornadas.length + 1 : null);
    if (!numero) return null;
    const humanos = humanosCarrera(club, futbolistas);
    const yo = humanos.find((x) => x.jugador === jugador);
    const bajas = al.enJuego ? new Map(Object.entries(al.enJuego.bajas || {})) : bajasPrevistas(club, humanos, al.jornadas, numero);
    const pend = al.enJuego?.partidos.find((x) => x.pendiente);
    const momentos = (pend ? todosMomentos(pend) : momentosJornada(semillaCarrera(club), numero, humanos.filter((x) => !bajas.has(x.ref)))).filter((m) => m.ref === yo.ref);
    const dec = (await almacen.carreraDecisiones(club.id, club.temporada, numero)).find((d) => d.jugador === jugador)?.datos || {};
    const inicio = inicioJornada(fechas[numero - 1], numero);
    const ahora = reloj().getTime();
    const minuto = minutoDirecto(inicio, ahora, DIRECTO_CARRERA_MS);
    return {
      numero, fecha: fechas[numero - 1], inicio, enJuego: !!al.enJuego, minuto,
      baja: bajas.get(yo.ref) || null,
      forma: { base: formaCarrera(semillaCarrera(club), numero, yo.ref, 'normal'), total: formaCarrera(semillaCarrera(club), numero, yo.ref, yo.entrenamiento) },
      amarillas: (amarillasCarrera(partidosClubDe(al.jornadas)).get(yo.ref) || 0) % CICLO_AMARILLAS, ciclo: CICLO_AMARILLAS,
      estilos: estilosDe(yo.estilo, yo.posicion), energia: yo.energia || 'normal', entrenamiento: yo.entrenamiento || 'normal',
      entreno: (() => {
        const todas = [...al.jornadas, ...(al.enJuego ? [al.enJuego] : [])];
        const carga = cargaCarrera(todas, numero, yo.ref);
        const a = atributosCarrera(yo.posicion, yo.mejoras);
        const rf = riesgoFisico(a);
        const ultima = [...todas].filter((j) => j.entrenos?.[yo.ref]).sort((x, y) => y.numero - x.numero)[0];
        return { elegido: yo.entreno || null, carga, estado: tramoCarga(carga).nombre,
          opciones: INTENSIDADES_ENTRENO.map((i) => ({ id: i.id, nombre: i.nombre, ...riesgoEntreno(i.id, carga, { riesgoFisico: rf, forzarEquipo: yo.entrenamiento === 'fuerte' }) })),
          ultimo: ultima ? { numero: ultima.numero, ...ultima.entrenos[yo.ref] } : null,
          estaSemana: al.enJuego?.entrenos?.[yo.ref] || null };
      })(),
      preferenciasCerradas: ahora >= cierreJornada(fechas[numero - 1], numero) && ahora < inicio + DIRECTO_CARRERA_MS,
      momentos: momentos.map((m) => {
        const cerrado = ahora >= horaMinuto(inicio, m.minuto, DIRECTO_CARRERA_MS);
        return { id: m.id, parte: m.parte, tipo: m.tipo, opcion: opcionValida(m.tipo, dec.momentos?.[m.id]), cerrado, ...(m.extra ? { extra: true } : {}),
          // el minuto exacto solo se enseña en el directo (si no, se sabría cuándo mirar sin estar)
          minuto: minuto != null ? m.minuto : null };
      }),
      ordenes: club.capitan === jugador ? ORDENES.map((o) => ({ ...o, orden: dec.ordenes?.[o.tramo] || null, cerrado: ahora >= horaMinuto(inicio, o.minuto, DIRECTO_CARRERA_MS) })) : null,
    };
  }

  /** Alineación del club para la próxima jornada (o la de pretemporada, para los amistosos), sin las bajas. */
  function alineacionCarrera(club, futbolistas, jornadas, numero, jugador) {
    const todos = humanosCarrera(club, futbolistas);
    const bajas = numero ? bajasPrevistas(club, todos, jornadas, numero) : new Map();
    const humanos = todos.filter((x) => !bajas.has(x.ref));
    const amarillas = amarillasCarrera(partidosClubDe(jornadas));
    const plan = club.plan || {};
    const al = alinear(humanos, plan.formacion, { elegidos: plan.puestos || [], roles: plan.roles || [] });
    const yoRef = refMiembro(`c${club.id}`, jugador);
    const casilla = (c) => ({ sitio: c.sitio, d: c.d, x: c.x, y: c.y, rol: c.rol, media: c.media, encaje: c.encaje,
      humano: c.humano ? { ref: c.humano.ref, nombre: c.humano.nombre, posicion: c.humano.posicion, secundaria: c.humano.secundaria || null, yo: c.humano.ref === yoRef } : null,
      elegido: !!(plan.puestos || [])[c.sitio] });
    return { formacion: al.formacion, tactica: plan.tactica || 'equilibrada', casillas: al.casillas.map(casilla), fuera: al.fuera,
        banquillo: al.banquillo.map((x) => ({ ref: x.ref, nombre: x.nombre, posicion: x.posicion, secundaria: x.secundaria || null, yo: x.ref === yoRef })),
        noConvocados: humanos.filter((x) => !al.casillas.some((c) => c.humano?.ref === x.ref) && !al.banquillo.some((b) => b.ref === x.ref)).map((x) => ({ ref: x.ref, nombre: x.nombre, posicion: x.posicion })),
        bajas: todos.filter((x) => bajas.has(x.ref)).map((x) => ({ ref: x.ref, nombre: x.nombre, posicion: x.posicion, motivo: bajas.get(x.ref) })),
        lanzador: plan.lanzador || null, planB: plan.planB || null,
        amarillas: Object.fromEntries(todos.map((x) => [x.ref, (amarillas.get(x.ref) || 0) % CICLO_AMARILLAS])) };
  }
  /** Lo que ve el navegador de la liga de la carrera. */
  const zonaCarrera = (division, puesto) => (divisionSiguiente(division || DIVISION_INICIAL, puesto) < (division || DIVISION_INICIAL) ? 'asciende'
    : divisionSiguiente(division || DIVISION_INICIAL, puesto) > (division || DIVISION_INICIAL) ? 'desciende' : null);
  function vistaLigaCarrera(club, futbolistas, { jornadas, enJuego }, jugador) {
    if (!club.inicio || !club.rivales) return null;
    const nombres = nombresCarrera(club); const escudos = escudosCarrera(club);
    const tabla = clasificacion(Object.keys(nombres), jornadas, nombres).map((x) => ({ ...x, escudo: escudos[x.id], soyYo: x.id === 'club',
      nivel: x.id === 'club' ? null : club.rivales.find((r) => r.id === x.id)?.nivel }));
    const fechas = fechasTemporada(club.inicio, JORNADAS_CARRERA);
    const ids = Object.keys(nombres);
    const jugadas = new Set(jornadas.map((j) => j.numero));
    const resumen = (p, indice) => ({ local: p.local, visitante: p.visitante, golesLocal: p.golesLocal, golesVisitante: p.golesVisitante, indice });
    // Jornada en juego (pestaña Jornada, 17 dic): los partidos de los rivales se ven hasta el minuto en curso; el del
    // club, sin marcador (se sigue en su directo, que es donde se deciden los momentos)
    const minutoVivo = enJuego ? minutoDirecto(inicioJornada(enJuego.fecha, enJuego.numero), reloj().getTime(), DIRECTO_CARRERA_MS) ?? 0 : null;
    const enVivo = (p, indice) => {
      if (p.local === 'club' || p.visitante === 'club') return { local: p.local, visitante: p.visitante, indice };
      const x = partidoHasta(p, null, Math.min(90, minutoVivo), false);
      return { local: p.local, visitante: p.visitante, golesLocal: x.golesLocal, golesVisitante: x.golesVisitante, indice, vivo: true };
    };
    const calendario = fechas.map((fecha, k) => {
      const j = jornadas.find((x) => x.numero === k + 1);
      const cruces = j ? j.partidos.map(resumen) : enJuego?.numero === k + 1 ? enJuego.partidos.map(enVivo)
        : emparejar(ids, k).partidos.map(([a, b]) => ({ local: a, visitante: b }));
      return { numero: k + 1, fecha, hora: inicioJornada(fecha, k + 1), jugada: jugadas.has(k + 1), enJuego: enJuego?.numero === k + 1, partidos: cruces };
    });
    const proxima = calendario.find((c) => !c.jugada) || null;
    const mio = (c) => c?.partidos.find((p) => p.local === 'club' || p.visitante === 'club') || null;
    const alineacion = alineacionCarrera(club, futbolistas, jornadas, proxima?.numero || null, jugador);
    const ahora = reloj().getTime();
    const cerrada = proxima ? ahora >= cierreJornada(proxima.fecha, proxima.numero) : false;
    return {
      temporada: club.temporada, inicio: club.inicio, total: JORNADAS_CARRERA, jugadas: jornadas.length,
      equipos: Object.fromEntries(ids.map((id) => [id, { nombre: nombres[id], escudo: escudos[id] }])),
      clasificacion: tabla.map((x) => ({ ...x, zona: zonaCarrera(club.division, x.posicion) })), calendario,
      division: { numero: club.division || DIVISION_INICIAL, nombre: DIVISIONES[club.division || DIVISION_INICIAL], ascienden: club.division > 1 ? ASCIENDEN : 0,
        descienden: (club.division || DIVISION_INICIAL) < DIVISION_INICIAL ? DESCIENDEN : 0, proxima: divisionesClub(club).proxima, proximaNombre: DIVISIONES[divisionesClub(club).proxima] },
      proxima: proxima ? { ...proxima, mio: mio(proxima), cerrada } : null,
      enJuego: enJuego ? { numero: enJuego.numero, fecha: enJuego.fecha, termina: inicioJornada(enJuego.fecha, enJuego.numero) + DIRECTO_CARRERA_MS, minuto: Math.min(90, minutoVivo) } : null,
      ultimo: (() => { const j = jornadas[jornadas.length - 1]; const p = j && mio(calendario[j.numero - 1]); return p ? { numero: j.numero, fecha: j.fecha, ...p } : null; })(),
      alineacion,
      palmares: club.palmares || [],
    };
  }

  /** Si el amistoso en directo ya acabó, lo juega con las decisiones guardadas y lo deja como cualquier otro. */
  async function cerrarAmistoso(club, futbolistas) {
    const a = amistosoVivo(club);
    if (!a || reloj().getTime() < a.inicio + DIRECTO_CARRERA_MS) return club;
    const dec = await almacen.carreraDecisiones(club.id, 0, a.n);
    const partido = jugarClub(a.pend, dec, futbolistas, club);
    const { pend, ...resto } = a; // eslint-disable-line no-unused-vars
    const amistosos = [{ ...resto, partido }, ...(club.amistosos || []).slice(1)];
    await almacen.actualizarCarreraClub(club.id, { amistosos });
    return { ...club, amistosos };
  }
  /** Decisiones del jugador para el amistoso en directo (mismo formato que las de la liga; número negativo). */
  async function decisionesAmistoso(club, futbolistas, a, jugador) {
    const humanos = humanosCarrera(club, futbolistas);
    const yo = humanos.find((x) => x.jugador === jugador);
    const dec = (await almacen.carreraDecisiones(club.id, 0, a.n)).find((d) => d.jugador === jugador)?.datos || {};
    const ahora = reloj().getTime();
    const minuto = minutoDirecto(a.inicio, ahora, DIRECTO_CARRERA_MS);
    const momentos = yo ? todosMomentos(a.pend).filter((m) => m.ref === yo.ref) : [];
    return {
      numero: -a.n, amistoso: a.n, inicio: a.inicio, enJuego: true, minuto, baja: null,
      estilos: yo ? estilosDe(yo.estilo, yo.posicion) : null, energia: yo?.energia || 'normal', entrenamiento: yo?.entrenamiento || 'normal',
      preferenciasCerradas: true,
      // En el amistoso se enseña el minuto de cada momento desde el principio: es para aprender
      momentos: momentos.map((m) => ({ id: m.id, parte: m.parte, tipo: m.tipo, opcion: opcionValida(m.tipo, dec.momentos?.[m.id]), ...(m.extra ? { extra: true } : {}),
        cerrado: ahora >= horaMinuto(a.inicio, m.minuto, DIRECTO_CARRERA_MS), minuto: m.minuto })),
      ordenes: club.capitan === jugador ? ORDENES.map((o) => ({ ...o, orden: dec.ordenes?.[o.tramo] || null, cerrado: ahora >= horaMinuto(a.inicio, o.minuto, DIRECTO_CARRERA_MS) })) : null,
    };
  }
  /**
   * Momentos extra (15 dic): en el descanso, con pocos conectados, algunos de ellos reciben un 3.er momento en la
   * segunda parte. Se decide una vez (con el primer sondeo desde el 45') y queda en el partido pendiente (`pend.extras`).
   * Cuentan los conectados que tienen momentos en este partido; lo reciben los que están en el campo. Devuelve si cambió.
   */
  async function decidirExtras(pend, semilla, numero, conectadosRefs, minuto) {
    if (!pend || pend.extras || minuto == null || minuto < EXTRA_MOMENTOS.decide) return false;
    const lado = pend.local === 'club' ? 'local' : 'visitante';
    const con = new Set(conectadosRefs);
    const conMomentos = [...new Set(pend.momentos.map((m) => m.ref))].filter((r) => con.has(r));
    const enCampo = new Set(pend.fichas[lado].jugadores.map((x) => x.ref).filter(Boolean));
    const extras = momentosExtra(semilla, numero, pend.momentos, conMomentos.filter((r) => enCampo.has(r)).map((ref) => ({ ref, posicion: pend.momentos.find((m) => m.ref === ref)?.posicion, tipo: tipoExtra(pend.momentos, ref) })), minuto)
      // Cuántos, por todos los conectados que juegan hoy (alguno puede estar en el banquillo y no recibirlo)
      .slice(0, extrasPorConectados(conMomentos.length));
    pend.extras = { minuto, conectados: conMomentos.length, momentos: extras };
    return true;
  }
  /** Lo que ve el directo (liga o amistoso) en el minuto `minuto`: partido hasta ahí, campo y banquillo para las órdenes. */
  function vistaDirectoC(pend, dec, futbolistas, club, inicio, minuto) {
    const p = jugarClub(pend, dec, futbolistas, club, minuto);
    const lado = pend.local === 'club' ? 'local' : 'visitante';
    const vista = partidoHasta({ ...p, local: pend.local, visitante: pend.visitante }, 'club', minuto, false);
    const hechos = vista.hechos.filter((x) => x.equipo === lado);
    const fuera = new Set(hechos.filter((x) => ['roja', 'lesion'].includes(x.tipo)).map((x) => x.autor));
    const salen = new Set(hechos.filter((x) => x.tipo === 'cambio').map((x) => x.sale));
    const entran = new Set(hechos.filter((x) => x.tipo === 'cambio').map((x) => x.entra));
    const eq = pend.fichas[lado];
    const campo = [...eq.jugadores.filter((x) => !salen.has(x.nombre)), ...eq.suplentes.filter((x) => entran.has(x.nombre))].filter((x) => !fuera.has(x.nombre));
    const banquillo = eq.suplentes.filter((x) => !entran.has(x.nombre));
    const cambios = hechos.filter((x) => x.tipo === 'cambio').length;
    return { inicio, duracion: DIRECTO_CARRERA_MS, minuto, ahora: reloj().getTime(), partido: vista, lado,
      campo: campo.map((x) => ({ nombre: x.nombre, pos: x.etiqueta || x.pos, humano: !!x.humano })),
      banquillo: banquillo.map((x) => ({ nombre: x.nombre, pos: x.etiqueta || x.pos, humano: !!x.humano })),
      cambiosQuedan: Math.max(0, eq.suplentes.length - cambios) };
  }

  async function vistaCarrera(jugador) {
    const cd = await almacen.carreraDe(jugador);
    if (!cd) return { club: null };
    const { futbolistas } = cd;
    cd.club = await cerrarAmistoso(cd.club, futbolistas);
    const al = await ponerAlDiaCarrera(cd.club, futbolistas);
    const club = al.club;
    const yo = futbolistas.find((f) => f.jugador === jugador);
    const hoy = diaMadrid(reloj().toISOString());
    const desde = desdeCarrera(yo);
    const puntos = puntosCarrera(await almacen.retosDeJugadores([jugador], desde, hoy));
    const orden = (f) => POSICIONES.indexOf(f.posicion);
    // Habilidades especiales activas de cada compañero (8 dic): solo los efectos, para su ficha
    // Forma de la semana (17 dic, a petición del usuario): la base (−2 a +2) de la próxima jornada y el total con su entrenamiento
    const numForma = club.estado === 'jugando' && club.inicio ? (al.enJuego?.numero || (al.jornadas.length < JORNADAS_CARRERA ? al.jornadas.length + 1 : null)) : null;
    const formaVista = (f) => { if (!numForma) return null; const ref = refMiembro(`c${club.id}`, f.jugador);
      return { base: formaCarrera(semillaCarrera(club), numForma, ref, 'normal'), total: formaCarrera(semillaCarrera(club), numForma, ref, f.entrenamiento), numero: numForma }; };
    const vista = (f) => ({ ...futbolistaVista({ ...f, ref: refMiembro(`c${club.id}`, f.jugador) }, { yo: f.jugador === jugador, capitan: f.jugador === club.capitan }),
      habilidades: habilidadesCarrera(club, f).activas.map((x) => x.efecto), formaSemana: formaVista(f) });
    const liga = vistaLigaCarrera(club, futbolistas, al, jugador);
    return {
      club: {
        nombre: club.nombre, codigo: club.codigo, colores: club.colores, patron: club.patron, estado: club.estado, temporada: club.temporada,
        division: divisionesClub(club).actual, divisionNombre: DIVISIONES[divisionesClub(club).actual], proximaDivision: divisionesClub(club).proxima, proximaDivisionNombre: DIVISIONES[divisionesClub(club).proxima],
        escudo: { siglas: siglasDe(club.nombre), colores: club.colores, patron: club.patron || 'liso', nombre: club.nombre, url: urlImagen(club.escudoImg) },
        soyCapitan: club.capitan === jugador, plazas: futbolistas.length, max: MAX_PLANTILLA,
      },
      yo: futbolistaVista({ ...yo, ref: refMiembro(`c${club.id}`, yo.jugador) }, { yo: true, capitan: club.capitan === jugador, puntos }),
      plantilla: futbolistas.map(vista).sort((a, b) => orden(a) - orden(b) || b.media - a.media || String(a.nombre).localeCompare(String(b.nombre))),
      liga,
      alineacion: liga?.alineacion && club.estado === 'jugando' ? liga.alineacion : alineacionCarrera(club, futbolistas, [], null, jugador),
      decisiones: await decisionesCarrera(club, futbolistas, al, jugador),
      amistosos: {
        max: MAX_AMISTOSOS_DIA, niveles: NIVELES_AMISTOSO,
        hoy: (club.amistosos || []).filter((a) => diaMadrid(a.fecha) === diaMadrid(reloj().toISOString())).length,
        lista: (club.amistosos || []).filter((a) => a.partido).map((a) => ({ n: a.n, fecha: a.fecha, nivel: a.nivel, rival: a.rival, golesLocal: a.partido.golesLocal, golesVisitante: a.partido.golesVisitante })),
        vivo: (() => { const a = amistosoVivo(club); return a ? { n: a.n, inicio: a.inicio, fin: a.inicio + DIRECTO_CARRERA_MS, ahora: reloj().getTime(), nivel: a.nivel, rival: a.rival } : null; })(),
      },
      opciones: { energias: ENERGIAS, entrenamientos: ENTRENAMIENTOS, tipos: TIPOS_MOMENTO },
      habilidades: { ...habilidadesCarrera(club, yo), trofeosFicha: TROFEOS_FICHA, cerradas: club.estado === 'jugando' && Array.isArray(yo.especiales) },
      seleccion: { ...vistaSeleccion(club, { ...yo, ref: refMiembro(`c${club.id}`, yo.jugador) }, al.jornadas, al.enJuego),
        internacional: (club.palmares || []).reduce((t, x) => t + (x.internacionales?.[refMiembro(`c${club.id}`, yo.jugador)] || 0), 0) },
      estadisticas: (() => {
        const hum = humanosCarrera(club, futbolistas);
        const nombres = Object.fromEntries(hum.map((x) => [x.ref, x.nombre]));
        const est = estadisticasCarrera(partidosClubDe(al.jornadas), hum);
        const equipos = liga?.equipos || {};
        const yoRef = refMiembro(`c${club.id}`, jugador);
        return {
          temporada: club.temporada, jugados: partidosClubDe(al.jornadas).length,
          jugadores: hum.map((x) => ({ ref: x.ref, nombre: x.nombre, posicion: x.posicion, yo: x.ref === yoRef, ...est.jugadores[x.ref] }))
            .sort((a, b) => b.goles - a.goles || b.asistencias - a.asistencias || (b.nota || 0) - (a.nota || 0)),
          lideres: lideresCarrera(est.jugadores, nombres),
          trofeos: trofeosDe(club.palmares, yoRef),
          misPartidos: (est.porPartido[yoRef] || []).map((f) => ({ ...f, rival: equipos[f.rival]?.nombre || f.rival, escudo: equipos[f.rival]?.escudo || null })).reverse(),
        };
      })(),
      desde,
    };
  }

  /**
   * Tu calendario en una liga (7 dic, a petición del usuario: en Mi equipo › Liga): cada jornada de la temporada con tu
   * rival, en casa o fuera y, si ya se jugó, el marcador desde tu lado. Las por jugar, con los cruces de
   * `calendarioTemporada` (los mismos que al jugarlas). La jornada en directo cuenta como por jugar (antispoiler).
   */
  async function miCalendario(liga, miembros, jornadas, jugador) {
    const deEsta = jornadas.filter((j) => temporadaDe(j) === (liga.temporada || 1));
    const nombre = (x) => miembros.find((m) => m.jugador === x)?.equipo || 'Rival';
    const escudo = (x) => miembros.find((m) => m.jugador === x)?.escudo || null;
    return (await calendarioTemporada(liga, miembros, deEsta, jugador)).map((c) => {
      const domingo = domingoDe(c.semana);
      if (c.jugada) {
        const j = deEsta.find((x) => x.numero === c.numero);
        const p = (j?.partidos || []).find((x) => x.local === jugador || x.visitante === jugador);
        if (!p) return { numero: c.numero, fecha: domingo, jugada: true, descansa: true };
        const enCasa = p.local === jugador;
        const rival = enCasa ? p.visitante : p.local;
        const [mios, suyos] = enCasa ? [p.golesLocal, p.golesVisitante] : [p.golesVisitante, p.golesLocal];
        return { numero: c.numero, fecha: domingo, jugada: true, enCasa, rival: p.equipos?.[enCasa ? 'visitante' : 'local']?.nombre || nombre(rival),
          escudo: escudo(rival) || p.equipos?.[enCasa ? 'visitante' : 'local']?.escudo || null, mios, suyos, letra: mios > suyos ? 'G' : mios < suyos ? 'P' : 'E' };
      }
      const p = (c.partidos || []).find((x) => x.mio);
      if (!p) return { numero: c.numero, fecha: domingo, jugada: false, descansa: true };
      const enCasa = p.mio === 'local';
      const otro = p.equipos[enCasa ? 'visitante' : 'local'] || {};
      return { numero: c.numero, fecha: domingo, jugada: false, enCasa, rival: otro.nombre || 'Rival', escudo: otro.escudo || null };
    });
  }

  /**
   * Futbolistas de `jugador` que no pueden jugar esa semana en la liga `l`: [{ id, nombre, motivo }] con motivo `sancion`
   * (roja en la última jornada), `lesion_copa` (el miércoles) o `sancion_copa` (roja en la ronda anterior, hasta que se
   * juega la de esta semana). Lo mismo que aplican ponerAlDia y jugarRondaCopa; de la copa, nada hasta que acaba su directo.
   */
  function bajasLiga(jugador, lunes, { ultimaJornada = null, copa = null, juegaDomingo }) {
    const lista = (motivo, m) => [...(m || [])].map(([id, nombre]) => ({ id, nombre, motivo }));
    const out = juegaDomingo ? lista('sancion', sancionadosDe(ultimaJornada, jugador)) : [];
    if (!copa) return out;
    if (juegaDomingo) out.push(...lista('lesion_copa', lesionadosCopa(copaVisible(copa), lunes).get(jugador)));
    const i = copa.rondas.findIndex((r) => r.semana === lunes);
    if (i > 0 && !copa.rondas[i].partidos && copa.rondas[i - 1].partidos
      && crucesRonda(copa, i).some((c) => c.local === jugador || c.visitante === jugador)) {
      out.push(...lista('sancion_copa', sancionadosDe({ partidos: copa.rondas[i - 1].partidos }, jugador)));
    }
    return out;
  }

  async function rivalesDe(jugador, lunes) {
    const out = [];
    const quinielas = await almacen.quinielasDe(jugador);
    const cerrada = semanaAhora().lunes !== lunes || semanaAhora().cerrada;
    for (const l0 of await almacen.ligasDe(jugador)) {
      const { liga: l, jornadas, copa } = await ponerAlDia(l0);
      if (l.estado !== 'jugando' || !l.inicio) continue;
      const k = semanasEntre(l.inicio, lunes);
      if (k < 0 || k >= l.total) continue;
      const miembros = await miembrosDe(l.id);
      const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingoDe(lunes));
      if (presentes.length < 2) continue;
      const { partidos } = emparejar(presentes.map((m) => m.jugador), k);
      const par = partidos.find((p) => p.includes(jugador));
      const calendario = await miCalendario(l, miembros, jornadas, jugador);
      // Cómo va en la clasificación (29 dic, cabecera de Mi equipo › Liga); la jornada en directo aún no cuenta
      const { tabla } = tablaTemporada(l, miembros, jornadas);
      const mia = tabla.find((x) => x.id === jugador);
      const puesto = mia ? { n: mia.posicion, de: tabla.length, pts: mia.pts, pj: mia.pj, gf: mia.gf, gc: mia.gc, dg: mia.dg } : null;
      // Quiniela del domingo (4 dic): tu pronóstico de tu partido o, si descansas (26 dic), del que elijas de tu liga; hasta el cierre
      const q = quinielas.find((x) => String(x.liga) === String(l.id) && x.semana === lunes);
      if (!par) {
        const otros = partidos.map(([local, visitante]) => {
          const vista = (id) => { const m = miembros.find((x) => x.jugador === id); return { nombre: m?.equipo || 'Equipo', escudo: m?.escudo || null }; };
          return { clave: refMiembro(l.id, local), local: vista(local), visitante: vista(visitante) };
        });
        const elegido = q?.local && partidos.some((p) => p[0] === q.local);
        out.push({ liga: l.nombre, ligaId: l.id, ligaEscudo: urlImagen(l.escudoImg), rival: null, descansa: true, sancionados: [], bajas: bajasLiga(jugador, lunes, { copa, juegaDomingo: false }), clima: climaPorId(climaDe(l.id, lunes)), puesto, calendario, jornada: k + 1,
          quiniela: { partidos: otros, pronostico: elegido ? { signo: q.signo, mios: q.mios, suyos: q.suyos, partido: refMiembro(l.id, q.local) } : null, cerrada } });
        continue;
      }
      const rival = par[0] === jugador ? par[1] : par[0];
      // Hora de tu partido (13 dic: los partidos de la jornada se juegan uno detrás de otro)
      const { inicio } = partidoEnJornada(lunes, await turnoEnLiga(l, lunes, partidos.indexOf(par), partidos.length, k));
      const hora = horaDe(inicio);
      // Expulsados en la última jornada de esta liga: se pierden la de este domingo
      const ultimaJornada = [...jornadas].filter((j) => j.semana < lunes).sort((x, y) => y.semana.localeCompare(x.semana))[0];
      const sancionados = [...sancionadosDe(ultimaJornada, jugador).values()];
      let ultima = null; let estrella = null;
      for (const j of [...jornadas].reverse()) {
        const p = (j.partidos || []).find((x) => x.local === rival || x.visitante === rival);
        if (!p?.tacticas) continue;
        ultima = p.local === rival ? p.tacticas.local : p.tacticas.visitante;
        // Su mejor jugador de campo en ese partido (6 dic, pista para el marcaje al hombre: su once no se sabe hasta el domingo)
        const suEquipo = p.local === rival ? p.equipos?.local : p.equipos?.visitante;
        const once = suEquipo?.jugadores || [];
        const mejor = once.filter((x) => x.pos !== 'POR' && !x.cantera).sort((a, b) => (b.media || 0) - (a.media || 0))[0];
        estrella = mejor ? { nombre: mejor.nombre, media: mejor.media, pos: mejor.pos } : null;
        break;
      }
      const formacionesRival = formacionesUsadas(jornadas, rival);
      const moral = moralEnLiga(l, jornadas, jugador, await charlasDe(l.id)).valor;
      const enCasa = par[0] === jugador;
      // Se juega en el estadio del local (fijo y conocido); el césped del rival no se ve hasta el partido
      const delLocal = await entrenadorDe(enCasa ? jugador : rival);
      const estadio = delLocal.estadio;
      const estadioNombre = delLocal.estadioNombre || `Estadio de ${enCasa ? (miembros.find((m) => m.jugador === jugador)?.equipo || 'tu club') : (miembros.find((m) => m.jugador === rival)?.equipo || 'tu rival')}`;
      // Árbitro designado (7 dic, a petición del usuario): el mismo que saldrá en la previa y en el partido (misma rueda
      // y mismos cruces). Si entra un equipo antes del domingo, los cruces cambian y puede cambiar. Con lo que ya ha
      // pitado en esta liga (partidos y tarjetas), que es público en la ficha de cada partido.
      const designado = arbitrosJornada(l.id, lunes, partidos)[`${par[0]}|${par[1]}`] || null;
      let arbitro = null;
      if (designado) {
        let pitados = 0; let amarillas = 0; let rojas = 0;
        for (const j of jornadas) for (const p of j.partidos || []) {
          if (p.condiciones?.arbitro?.nombre !== designado.nombre) continue;
          pitados += 1;
          for (const x of p.hechos || []) { if (x.tipo === 'amarilla') amarillas += 1; else if (x.tipo === 'roja') rojas += 1; }
        }
        arbitro = { nombre: designado.nombre, estilo: designado.estilo, pitados, amarillas, rojas };
      }
      out.push({ liga: l.nombre, ligaId: l.id, ligaEscudo: urlImagen(l.escudoImg), rival: miembros.find((m) => m.jugador === rival)?.equipo || 'Rival', enCasa, ultimaTactica: ultima, ultimaEstrella: estrella, formacionesRival, sancionados,
        bajas: bajasLiga(jugador, lunes, { ultimaJornada, copa, juegaDomingo: true }),
        moral: { valor: moral, estado: estadoMoral(moral) }, estadio, estadioNombre, clima: climaPorId(climaDe(l.id, lunes)), arbitro, puesto, calendario, jornada: k + 1, hora, inicio,
        escudos: { mio: miembros.find((m) => m.jugador === jugador)?.escudo || null, rival: miembros.find((m) => m.jugador === rival)?.escudo || null },
        quiniela: { pronostico: q && !q.local ? { signo: q.signo, mios: q.mios, suyos: q.suyos } : null, cerrada } });
    }
    return out;
  }

  /**
   * Calendario de la temporada en curso: todas las jornadas, jugadas o no. Las jugadas solo dicen su número
   * (el detalle va en `jornadas`); las que faltan llevan los cruces con nombre y escudo. Se reparten igual que
   * al jugarlas (`emparejar` con los equipos que ya estaban ese domingo); si entra alguien, se recolocan.
   */
  async function calendarioTemporada(liga, miembros, deEsta, jugador) {
    if (liga.estado !== 'jugando' || !liga.inicio) return [];
    const jugadas = new Set(deEsta.map((j) => j.numero));
    const datos = Object.fromEntries(miembros.map((m) => [m.jugador, { nombre: m.equipo, escudo: m.escudo || null }]));
    const out = [];
    for (let k = 0; k < liga.total; k += 1) {
      const w = sumarSemanas(liga.inicio, k);
      if (jugadas.has(k + 1)) { out.push({ numero: k + 1, semana: w, jugada: true }); continue; }
      const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingoDe(w));
      const { partidos, descansa } = emparejar(presentes.map((m) => m.jugador), k);
      const tw = (await turnosSemana(w)).get(String(liga.id));
      const turnosW = tw && tw.length === partidos.length ? tw : null;
      out.push({
        numero: k + 1, semana: w, jugada: false,
        partidos: partidos.map(([a, b], i) => {
          const t = partidoEnJornada(w, turnosW ? turnosW[i] : turnoPartido(i, partidos.length, k + 1));
          return { equipos: { local: datos[a], visitante: datos[b] }, mio: a === jugador ? 'local' : b === jugador ? 'visitante' : null, turno: t.turno, inicio: t.inicio,
            claves: { local: refMiembro(liga.id, a), visitante: refMiembro(liga.id, b) } }; // 13 dic: puesto bajo el nombre
        }).sort((x, y) => x.turno - y.turno),
        descansa: descansa ? datos[descansa]?.nombre || null : null,
      });
    }
    return out;
  }

  const atributosDe = (cromo) => {
    const a = cromo.atributos || {};
    return { ataque: a.ataque, creacion: a.creacion, defensa: a.defensa, porteria: a.porteria };
  };
  /** Jugadores de `calcularEquipo` en el formato de `encajeTactico`. */
  const paraEncaje = (equipo) => equipo.casillas.map((c) => ({ pos: c.pos, posNatural: c.fuera?.domina ? c.pos : c.cromo?.pos, forma: c.forma || 0, atributos: c.cromo ? atributosDe(c.cromo) : null, rol: c.rol, media: c.media }));
  /** Encaje de cada táctica con este equipo: { presion: { valor, motivo, familiaridad, extra }, … }. */
  const encajesDe = (equipo, habilidades, moral, familiaridad = null) => encajeTactico(paraEncaje(equipo), { quimica: equipo.quimica, moral, cantera: habilidades?.cantera || 0, familiaridad });
  /** Tácticas de cada semana (equipos guardados) con la de los amistosos que ya habían acabado en `corte` (o ahora). */
  async function historialDe(jugador, lunes, corte = null) {
    const historial = await almacen.tacticasUsadas(jugador);
    if (!hayAmistosos(lunes)) return historial;
    const filas = new Map(historial.map((x) => [x.semana, { ...x }]));
    for (const e of await almacen.ensayosAmistoso(jugador)) {
      if (e.semana > lunes || (e.semana === lunes && (corte || reloj()).getTime() < directoAmistosoDe(lunes).fin)) continue;
      filas.set(e.semana, { ...(filas.get(e.semana) || { semana: e.semana }), ensayo: e.tactica });
    }
    return [...filas.values()];
  }
  /** Familiaridad de cada táctica de un entrenador antes de la semana `lunes`. */
  const familiaridadDe = async (jugador, lunes, corte = null) => familiaridades(await historialDe(jugador, lunes, corte), lunes);

  /** Charlas guardadas de una liga: { jugador: { semana: { opcion, efecto, reaccion } } }. */
  async function charlasDe(ligaId) {
    const out = {};
    for (const c of await almacen.charlas(ligaId)) (out[c.jugador] ||= {})[c.semana] = { opcion: c.opcion, efecto: c.efecto, reaccion: c.reaccion };
    return out;
  }
  /** Moral de `jugador` en la temporada en curso de una liga con las jornadas terminadas (anteriores a `antesDe`, si se da). */
  function moralEnLiga(liga, jornadas, jugador, charlas, antesDe = null) {
    const deEsta = jornadas.filter((j) => temporadaDe(j) === (liga.temporada || 1) && (!antesDe || j.semana < antesDe))
      .sort((a, b) => a.semana.localeCompare(b.semana));
    const conjuras = rescatesTemporada(deEsta).filter((r) => r.jugador === jugador).map((r) => r.semana);
    return historialMoral(deEsta, jugador, charlas[jugador] || {}, conjuras);
  }
  const vistaMoral = (h) => {
    const ult = h.pasos[h.pasos.length - 1];
    return { valor: h.valor, estado: estadoMoral(h.valor), cambio: ult ? h.valor - ult.antes : 0, conjura: ult?.conjura || 0,
      ultimos: h.pasos.slice(-5).map((p) => ({ numero: p.numero, resultado: p.contexto.resultado, cambio: p.despues - p.antes })) };
  };
  /**
   * Charla tras el último partido de la temporada en curso: se puede dar hasta el domingo siguiente a las 19:00
   * (no tras la última jornada). Devuelve null si no toca; con `elegida` si ya se dio.
   */
  function charlaDe(liga, h) {
    const paso = h.pasos[h.pasos.length - 1];
    if (!paso || liga.estado !== 'jugando') return null;
    const hasta = limiteDe(sumarSemanas(paso.semana, 1)); // hasta las 19:00 del domingo siguiente
    const abierta = reloj() < hasta && paso.numero < (paso.total || liga.total);
    if (!abierta && !paso.charla) return null;
    const c = paso.contexto;
    const base = { numero: paso.numero, semana: paso.semana, resultado: c.resultado, gf: c.gf, gc: c.gc, rival: c.rival, hasta: hasta.toISOString(), moral: paso.tras };
    if (paso.charla) {
      return { ...base, elegida: { opcion: paso.charla.opcion, ...(titulosCharla[paso.charla.opcion] || {}), efecto: paso.charla.efecto, reaccion: paso.charla.reaccion || '' },
        despues: paso.despues };
    }
    return { ...base, elegida: null, opciones: opcionesCharla({ ...c, moral: paso.tras }) };
  }

  /** Equipo listo para simular: titulares (con id, sitio y su posición natural), suplentes y datos del míster. */
  function fichaPartido(m, equipo, entrenador) {
    const jugador = (c) => ({ id: c.cromo.jugador, nombre: c.cromo.nombre, pos: c.pos, posNatural: c.cromo.pos, ataque: c.cromo.atributos.ataque,
      media: c.media, forma: c.forma || 0, rareza: c.cromo.rareza, camiseta: c.cromo.camiseta, atributos: atributosDe(c.cromo), rol: c.rol, zona: c.zona, esp: espSimulacion(c.cromo.jugador), puestos: c.cromo.puestos });
    return {
      id: m.jugador, nombre: m.equipo, puntuacion: equipo.puntuacion, quimica: equipo.quimica, formacion: equipo.formacion,
      tactica: equipo.tactica, habilidades: entrenador.habilidades, escudo: m.escudo, lanzador: equipo.lanzador || null, marcaje: equipo.marcaje || null,
      jugadores: equipo.casillas.map((c) => (c.cromo ? jugador(c)
        : { nombre: CANTERANOS[c.indice % CANTERANOS.length], cantera: true, pos: c.pos, ataque: 45, media: c.media, rol: c.rol, zona: c.zona })),
      suplentes: (equipo.banquillo || []).filter((b) => b?.cromo).map((b) => ({ id: b.cromo.jugador, nombre: b.cromo.nombre, pos: b.pos, ataque: b.cromo.atributos.ataque,
        media: b.media, forma: b.forma || 0, rareza: b.cromo.rareza, camiseta: b.cromo.camiseta, atributos: atributosDe(b.cromo), esp: espSimulacion(b.cromo.jugador), puestos: b.cromo.puestos })),
      canteranosElegidos: (equipo.banquillo || []).filter((b) => b?.elegido).map((b) => b.pos), // para completarBanca
    };
  }
  /** Completa el banquillo con canteranos (28 dic). Siempre después de las sanciones: a un titular de baja lo sustituye antes un cromo. */
  function completarBanca(ficha) {
    ficha.suplentes = [...ficha.suplentes, ...canteranosBanca(ficha.suplentes, ficha.habilidades?.cantera, ficha.canteranosElegidos)
      .map(({ nombre, pos, media }) => ({ nombre, cantera: true, pos, ataque: 45, media }))];
    return ficha;
  }
  /** Futbolistas (id → nombre) expulsados al equipo de `jugador` en la jornada `j`. */
  function sancionadosDe(j, jugador) {
    const out = new Map();
    const p = (j?.partidos || []).find((x) => x.local === jugador || x.visitante === jugador);
    if (!p) return out;
    const lado = p.local === jugador ? 'local' : 'visitante';
    for (const h of p.hechos || []) if (h.tipo === 'roja' && h.equipo === lado && h.id) out.set(h.id, h.autor);
    return out;
  }
  /** Quita a los sancionados del once: entra el suplente de su posición (o el mejor) o, sin suplentes, un canterano. */
  function aplicarSanciones(ficha, sancionados, tipo = 'sancion') {
    const hechos = [];
    ficha.jugadores = ficha.jugadores.map((j, i) => {
      if (!j.id || !sancionados.has(j.id)) return j;
      const libres = ficha.suplentes.filter((s) => !sancionados.has(s.id) && (s.pos === 'POR') === (j.pos === 'POR'));
      const sup = libres.find((s) => s.pos === j.pos) || [...libres].sort((a, b) => b.media - a.media)[0];
      if (sup) {
        ficha.suplentes = ficha.suplentes.filter((s) => s !== sup);
        hechos.push({ minuto: 0, tipo, autor: j.nombre, id: j.id, entra: sup.nombre });
        // Fuera de su sitio, la misma media que tendría ahí en Mi equipo
        const media = sup.pos === j.pos ? sup.media
          : mediaConForma(mediaFuera({ atributos: sup.atributos, media: sup.atributos.media, pos: sup.pos, sitio: j.pos, rol: j.rol, tactica: ficha.tactica, especiales: sup.esp, puestos: sup.puestos }).media, sup.forma);
        return { ...sup, pos: j.pos, posNatural: sup.pos, media, rol: j.rol, zona: j.zona };
      }
      hechos.push({ minuto: 0, tipo, autor: j.nombre, id: j.id, entra: CANTERANOS[i % CANTERANOS.length] });
      return { nombre: CANTERANOS[i % CANTERANOS.length], cantera: true, pos: j.pos, ataque: 45, media: MEDIA_CANTERANO + 2 * (ficha.habilidades?.cantera || 0), rol: j.rol, zona: j.zona };
    });
    // Un suplente sancionado tampoco puede salir del banquillo
    ficha.suplentes = ficha.suplentes.filter((s) => !sancionados.has(s.id));
    // La fuerza del equipo cambia con el que entra (la media de los siete; la química se deja como estaba)
    if (hechos.length) ficha.puntuacion = Math.round(ficha.jugadores.reduce((t, j) => t + (j.media || 0), 0) / ficha.jugadores.length) + aporteQuimica(ficha.quimica) + puntuacionMaestria(ficha.habilidades);
    return hechos;
  }

  /**
   * Juega las jornadas ya cerradas de la temporada en curso (se calculan al consultarlas y se guardan).
   * Temporada: la empieza el creador; dura `total` jornadas (ida y vuelta) y al acabar queda el campeón.
   * Devuelve { liga, jornadas } con las jornadas de todas las temporadas.
   */
  async function ponerAlDia(ligaIn) {
    let liga = ligaIn;
    const jugadas = await almacen.jornadas(liga.id);
    if (liga.estado !== 'jugando' || !liga.inicio) return { liga, jornadas: jugadas.sort((a, b) => a.semana.localeCompare(b.semana)), copa: liga.temporada ? await almacen.copa?.(liga.id, liga.temporada) || null : null };
    // El catálogo solo hace falta si hay algo que simular (19 dic): en una función recién arrancada son cientos de KB
    let cat = null;
    const catalogoDe = async () => { cat = cat || await almacen.catalogo(); return cat; };
    const ahora = semanaAhora();
    const hechas = new Set(jugadas.map((j) => j.semana));
    const ultima = ahora.jugada ? ahora.lunes : semanaAnterior(ahora.lunes);
    const miembros = await miembrosDe(liga.id);
    let charlas = null;
    // Copa (6 dic): sorteo y rondas (los miércoles) antes de la jornada del domingo de su semana
    let copa = await almacen.copa?.(liga.id, liga.temporada) || null;
    const copaHasta = async (w) => {
      copa = copa || await sortearCopa(liga, miembros, jugadas, w);
      if (copa) copa = await rondasCopa(liga, copa, jugadas, miembros, catalogoDe, w);
    };
    for (let k = 0; k < liga.total; k += 1) {
      const w = sumarSemanas(liga.inicio, k);
      if (w > ultima) break;
      if (hechas.has(w)) continue;
      await copaHasta(w);
      const lesionCopa = lesionadosCopa(copa, w);
      const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingoDe(w));
      if (presentes.length < 2) continue;
      const { partidos, descansa } = emparejar(presentes.map((m) => m.jugador), k);
      const fichas = {};
      const anterior = jugadas.filter((j) => j.semana < w).sort((x, y) => y.semana.localeCompare(x.semana))[0] || null;
      charlas = charlas || await charlasDe(liga.id);
      for (const m of presentes) {
        // Solo cuentan los cromos que ya tenía a las 19:00 (los del domingo antes de esa hora, sí)
        const { equipo, entrenador, cesped, tras } = await equipoDe(m.jugador, w, await catalogoDe(), limiteDe(w), liga.id);
        const ficha = fichaPartido(m, equipo, entrenador);
        ficha.cansancio = cansancioEntrenamiento(equipo.entrenamiento); // entrenamiento intenso: se cansan antes
        ficha.estadio = entrenador.estadio; ficha.estadioNombre = entrenador.estadioNombre; ficha.cesped = cesped; // cuentan cuando juega en casa
        // Sancionados: expulsados en la jornada anterior de esta liga. No juegan: entra el suplente (o un canterano).
        ficha.sanciones = [...aplicarSanciones(ficha, sancionadosDe(anterior, m.jugador)),
          // Lesionados en la copa del miércoles (6 dic): se pierden la jornada de liga de ese domingo
          ...aplicarSanciones(ficha, lesionCopa.get(m.jugador) || new Map(), 'lesion_copa'),
          // y los del amistoso del viernes (24 dic), en la liga de la alineación con la que se jugó
          ...aplicarSanciones(ficha, lesionadosAqui(tras, liga.id), 'lesion_amistoso')];
        completarBanca(ficha);
        // Moral de esta liga (resultados y charlas de la temporada) y encaje de su táctica con el once que sale
        ficha.moral = moralEnLiga(liga, jugadas, m.jugador, charlas, w).valor;
        const encajes = encajeTactico(ficha.jugadores, { quimica: ficha.quimica, moral: ficha.moral, cantera: entrenador.habilidades.cantera || 0,
          familiaridad: await familiaridadDe(m.jugador, w, limiteDe(w)) });
        ficha.ensayada = tras?.ensayada || null; // partido preparado en el amistoso del viernes
        ficha.encaje = encajes[ficha.tactica]?.valor ?? 50; ficha.familiaridad = encajes[ficha.tactica]?.familiaridad ?? null; // Libreta táctica
        // Plan B (6 dic): con el encaje de su táctica (y su familiaridad); el rival no lo ve hasta que se pone
        if (equipo.planB) ficha.planB = { ...equipo.planB, encaje: encajes[equipo.planB.tactica]?.valor ?? 50, familiaridad: encajes[equipo.planB.tactica]?.familiaridad ?? null };
        fichas[m.jugador] = ficha;
      }
      const sinAtributos = (l) => l.map(({ atributos, esp, puestos, ...j }) => j); // eslint-disable-line no-unused-vars
      const vista = (f) => ({ nombre: f.nombre, formacion: f.formacion, puntuacion: f.puntuacion, tactica: f.tactica, escudo: f.escudo,
        encaje: f.encaje, moral: f.moral, jugadores: sinAtributos(f.jugadores), suplentes: sinAtributos(f.suplentes) });
      const resultados = [];
      const arbitros = arbitrosJornada(liga.id, w, partidos); // los mismos que anunció la previa
      for (const [a, b] of partidos) {
        // Estadio y césped del local; clima de la liga ese domingo; árbitro y público, los de la previa (6 dic)
        const pv = await previaDe(liga, miembros, jugadas, w, a, b, { numero: k + 1, total: liga.total, charlas, arbitro: arbitros[`${a}|${b}`] });
        const condiciones = { estadio: fichas[a].estadio, nombre: fichas[a].estadioNombre, cesped: fichas[a].cesped, clima: climaDe(liga.id, w),
          arbitro: pv.arbitro, espectadores: pv.espectadores.total, aforo: pv.espectadores.aforo };
        const p = simularPartido(fichas[a], fichas[b], `${liga.id}|${w}|${a}|${b}`, condiciones);
        const previos = [...fichas[a].sanciones.map((x) => ({ ...x, equipo: 'local' })), ...fichas[b].sanciones.map((x) => ({ ...x, equipo: 'visitante' }))];
        resultados.push({ ...p, hechos: [...previos, ...p.hechos], equipos: { local: vista(fichas[a]), visitante: vista(fichas[b]) } });
      }
      const turnos = await Promise.all(partidos.map((_, i) => turnoEnLiga(liga, w, i, partidos.length, k)));
      const datos = { semana: w, temporada: liga.temporada, numero: k + 1, total: liga.total, partidos: resultados, descansa, turnos };
      await almacen.guardarJornada(liga.id, w, datos);
      jugadas.push(datos);
    }
    if (liga.estado === 'jugando') await copaHasta(sumarSemanas(ahora.lunes, 1));
    // La jornada en directo (domingo de 20:00 a 20:05) aún no cuenta: ni clasificación, ni temporada, ni rivales.
    const ahoraDirecto = reloj();
    const enDirecto = jugadas.find((j) => !directoJornadaDe(j, ahoraDirecto).terminado) || null;
    const terminadas = jugadas.filter((j) => j !== enDirecto);
    // ¿Se acabó la temporada? Campeón al palmarés y la liga queda terminada hasta que el creador empiece otra.
    const deEsta = terminadas.filter((j) => temporadaDe(j) === liga.temporada);
    if (deEsta.length >= liga.total) {
      const nombres = Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo]));
      const ventajas = Object.fromEntries(miembros.filter((m) => m.ventaja).map((m) => [m.jugador, m.ventaja]));
      const tabla = clasificacion(miembros.map((m) => m.jugador), deEsta, nombres, ventajas);
      const tr = trofeosTemporada(tabla, deEsta);
      const sinId = (x) => (x ? { equipo: x.equipo, valor: x.valor } : null);
      const palmares = [...(liga.palmares || []).filter((x) => x.temporada !== liga.temporada),
        { ...(copa?.final ? { copa: copa.final } : {}), temporada: liga.temporada, campeon: tabla[0]?.equipo || null, puntos: tabla[0]?.pts || 0,
          ...(tr ? { trofeos: { goleador: sinId(tr.goleador), defensa: sinId(tr.defensa), racha: sinId(tr.racha) } } : {}) }];
      liga = { ...liga, estado: 'terminada', palmares };
      await almacen.actualizarLiga(liga.id, { estado: 'terminada', palmares });
    }
    return { liga, jornadas: terminadas.sort((a, b) => a.semana.localeCompare(b.semana)), directo: enDirecto, copa, miembros };
  }

  // ── Copa de la liga (6 dic, copa.js) ──
  /** Duración en minutos de una ronda jugada: 120 si algún partido fue a la prórroga. */
  const duracionRonda = (r) => ((r.partidos || []).some((p) => p.prorroga) ? 120 : 90);
  /** La copa como la puede ver el navegador ahora: sin los partidos de las rondas cuyo directo no ha terminado. */
  function copaVisible(copa) {
    const ahora = reloj();
    return { ...copa, rondas: copa.rondas.map((r) => (r.partidos && directoCopaDe(r.semana, ahora, duracionRonda(r)).terminado ? r : { ...r, partidos: null })) };
  }
  /** Clave opaca de un equipo en la copa: la de siempre o, si es un invitado, «i<n>». */
  const claveCopa = (liga, x) => (esInvitado(x) ? `i${x.slice(4)}` : refMiembro(liga.id, x));

  // ── Crónica escrita de cada partido (21 dic, api/_cronica.js) ──
  // Cada partido terminado lleva `cronicaRef` y la pantalla la pide con la acción `cronica`. Refs: l|liga|lunes|local,
  // p|liga|temporada|ronda|local (copa), a|lunes (informe del amistoso, privado), j|liga|lunes (La Gaceta, la jornada entera) y c|temporada|jornada|índice (modo carrera, del club de quien pregunta).
  /** Lo de una ref, ya terminado y solo si quien pregunta puede verlo: { clave, p, competicion, lineas } o { clave, jornada }; si no, null. */
  async function partidoDeCronica(jugador, ref) {
    const [tipo, ...x] = String(ref || '').slice(0, 80).split('|');
    const ahora = reloj();
    if (tipo === 'a') { // informe del segundo entrenador: el amistoso propio de esa semana, cuando ha acabado
      if (!/^\d{4}-\d\d-\d\d$/.test(x[0] || '') || !hayAmistosos(x[0]) || ahora.getTime() < directoAmistosoDe(x[0]).fin) return null;
      const a = await amistosoAlDia(jugador, x[0]);
      const lado = a?.datos && ladoDe(a.datos, jugador);
      return lado ? { clave: `a|${a.id}|${lado}`, p: a.datos, informe: hechosInforme(a.datos, lado), vista: { puntos: puntosInforme(a.datos, lado) } } : null;
    }
    if (tipo === 'c') {
      const cd = await almacen.carreraDe(jugador);
      const [temporada, numero, indice] = x.map(Number);
      if (!cd || ![temporada, numero, indice].every(Number.isInteger)) return null;
      const j = (await almacen.carreraJornadas(cd.club.id, temporada)).find((q) => q.numero === numero);
      const p = j?.partidos?.[indice];
      if (!p || j.pendiente || ahora.getTime() < inicioJornada(j.fecha, j.numero) + DIRECTO_CARRERA_MS) return null;
      const { club } = cd; const division = club.temporada === temporada ? divisionesClub(club).actual : null;
      const datos = { jornadas: (await almacen.carreraJornadas(club.id, temporada)).filter((q) => !q.partidos.some((y) => y.pendiente)), temporada, numero, total: JORNADAS_CARRERA,
        equipos: j.partidos.flatMap((q) => [q.local, q.visitante]), zona: division ? { suben: division > 1 ? ASCIENDEN : 0, bajan: division < DIVISION_INICIAL ? DESCIENDEN : 0 } : null };
      return { clave: `c|${club.id}|${temporada}|${numero}|${indice}`, p, competicion: `Liga${division ? `, categoría ${DIVISIONES[division]}` : ''}, jornada ${numero}`,
        lineas: contextoCronica(p, datos), vista: vistaContexto(p, datos) };
    }
    if (!['l', 'p', 'j'].includes(tipo)) return null;
    const liga = await almacen.liga(x[0]);
    const miembros = liga ? await almacen.miembros(liga.id) : [];
    if (!miembros.some((m) => m.jugador === jugador)) return null;
    const jornadas = await almacen.jornadas(liga.id);
    // El balance con el que entró cada uno solo vale para la temporada en juego
    const ventajas = (temporada) => (temporada === liga.temporada ? Object.fromEntries(miembros.filter((m) => m.ventaja).map((m) => [m.jugador, m.ventaja])) : {});
    const idsDe = (j) => [...j.partidos.flatMap((q) => [q.local, q.visitante]), ...(j.descansa ? [j.descansa] : [])];
    if (tipo === 'j') { // La Gaceta: la jornada entera, cuando ha acabado el último partido
      const j = jornadas.find((q) => q.semana === x[1]);
      if (!j || !directoJornadaDe(j, ahora).terminado) return null;
      const notas = j.partidos.flatMap((p) => ['local', 'visitante'].flatMap((l) => notasCompletas(p, l).map((n) => ({ ...n, jugador: p[l], equipo: p.equipos[l].nombre }))))
        .sort((a, b) => b.bruta - a.bruta).slice(0, 3);
      return { clave: `j|${liga.id}|${j.semana}`, p: null, jornada: hechosJornada(j, { liga: liga.nombre, jornadas, total: j.total || liga.total, ventajas: ventajas(temporadaDe(j)), notas }),
        vista: await portadaGaceta(jugador, liga, j, { jornadas, ventajas: ventajas(temporadaDe(j)), ahora, heroe: notas[0] }) };
    }
    if (tipo === 'l') {
      const j = jornadas.find((q) => q.semana === x[1]);
      const i = j ? j.partidos.findIndex((q) => refMiembro(liga.id, q.local) === x[2]) : -1;
      if (i < 0 || (!directoJornadaDe(j, ahora).terminado && tiempoPartido(j, i, ahora).estado !== 'final')) return null;
      const datos = { jornadas, temporada: temporadaDe(j), numero: j.numero, total: j.total || liga.total, equipos: idsDe(j), ventajas: ventajas(temporadaDe(j)) };
      return { clave: `l|${liga.id}|${j.semana}|${x[2]}`, p: j.partidos[i], competicion: `Liga ${liga.nombre}, jornada ${j.numero}`,
        lineas: contextoCronica(j.partidos[i], datos), vista: vistaContexto(j.partidos[i], datos) };
    }
    const temporada = Number(x[1]);
    const copa = Number.isInteger(temporada) ? await almacen.copa(liga.id, temporada) : null;
    const r = copa && copaVisible(copa).rondas.find((q) => q.numero === Number(x[2]));
    const p = r?.partidos?.find((q) => !q.sinJugar && claveCopa(liga, q.local) === x[3]);
    if (!p) return null;
    const antes = jornadas.filter((j) => temporadaDe(j) === temporada && j.semana < r.semana);
    const ultima = antes[antes.length - 1];
    const datos = { jornadas, temporada, numero: (ultima?.numero || 0) + 1, equipos: ultima ? idsDe(ultima) : [], ventajas: ventajas(temporada),
      copa: { ronda: r.nombre, final: r.numero === copa.rondas.length } };
    return { clave: `p|${liga.id}|${temporada}|${r.numero}|${x[3]}`, p, competicion: `Copa de ${liga.nombre}, ${r.nombre}`, lineas: contextoCronica(p, datos), vista: vistaContexto(p, datos) };
  }

  /** Lo que enseña la portada de La Gaceta además del texto: tabla, héroe (con su cara y la camiseta del equipo), palo y las jornadas vecinas. */
  async function portadaGaceta(jugador, liga, j, { jornadas, ventajas, ahora, heroe }) {
    const miembros = await miembrosDe(liga.id);
    const actual = Object.fromEntries(miembros.map((m) => [m.jugador, m]));
    const guardado = Object.fromEntries(jornadas.filter((q) => temporadaDe(q) === temporadaDe(j) && q.numero <= j.numero)
      .flatMap((q) => q.partidos.flatMap((p) => [[p.local, p.equipos.local], [p.visitante, p.equipos.visitante]])));
    const nombre = (id) => actual[id]?.equipo || guardado[id]?.nombre || 'Otro equipo';
    const escudo = (id) => actual[id]?.escudo || guardado[id]?.escudo || null;
    const nombres = Object.fromEntries([...Object.keys(guardado), ...(j.descansa ? [j.descansa] : [])].map((id) => [id, nombre(id)]));
    const { tabla, palo } = vistaJornada(j, { jornadas, nombres, ventajas });
    const hechas = jornadas.filter((q) => temporadaDe(q) === temporadaDe(j) && directoJornadaDe(q, ahora).terminado).sort((a, b) => a.numero - b.numero);
    const i = hechas.findIndex((q) => q.semana === j.semana);
    const f = heroe?.id ? (await almacen.catalogo()).futbolistas[heroe.id] : null;
    const suEscudo = heroe ? escudo(heroe.jugador) : null;
    return {
      liga: liga.nombre, numero: j.numero, total: j.total || liga.total, semana: j.semana, fecha: domingoDe(j.semana), 
      portada: fotoPortada(j, { tabla, palo, heroe: heroe && { ...heroe, equipo: nombre(heroe.jugador), portero: f?.posicion === 'POR' } }),
      anterior: hechas[i - 1]?.semana || null, siguiente: hechas[i + 1]?.semana || null,
      tabla: tabla.map(({ id, ...q }) => ({ ...q, escudo: escudo(id), soyYo: id === jugador })),
      palo: palo && { equipo: palo.equipo, marcador: palo.marcador, escudo: escudo(palo.id) },
      heroe: heroe ? { nombre: heroe.nombre, equipo: nombre(heroe.jugador), nota: heroe.nota, goles: heroe.goles,
        retrato: f ? avatarDe(f, suEscudo?.colores ? { colores: suEscudo.colores, patron: suEscudo.patron, url: suEscudo.url || null } : null).retrato : null } : null,
      resultados: j.partidos.map((p) => `${nombre(p.local)} ${p.golesLocal}-${p.golesVisitante} ${nombre(p.visitante)}`),
    };
  }

  /** Futbolistas (id → nombre) que se lesionaron en la ronda de copa de la semana `w`, por jugador. */
  function lesionadosCopa(copa, w) {
    const out = new Map();
    const r = copa?.rondas.find((x) => x.semana === w && x.partidos);
    for (const p of r?.partidos || []) {
      for (const lado of ['local', 'visitante']) {
        const jug = p[lado];
        for (const h of p.hechos || []) if (h.tipo === 'lesion' && h.equipo === lado && h.id) {
          if (!out.has(jug)) out.set(jug, new Map());
          out.get(jug).set(h.id, h.autor);
        }
      }
    }
    return out;
  }
  /** Sorteo de la copa el lunes que toca (si ya ha llegado, mirando hasta la semana `w`). Devuelve la copa o null. */
  async function sortearCopa(liga, miembros, jugadas, w) {
    if (!almacen.copa || liga.estado !== 'jugando') return null;
    const s = semanaAhora();
    const tentativo = planCopa(liga, miembros.length);
    if (!tentativo || s.lunes < tentativo.sorteo || w < tentativo.sorteo) return null;
    const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingoDe(tentativo.sorteo));
    const plan = planCopa(liga, presentes.length);
    if (!plan) return null;
    const ya = await almacen.copa(liga.id, liga.temporada);
    if (ya) return ya;
    // Clasificación del día del sorteo: las jornadas de esta temporada anteriores a ese lunes
    const deEsta = jugadas.filter((j) => temporadaDe(j) === liga.temporada && j.semana < plan.sorteo);
    const nombres = Object.fromEntries(presentes.map((m) => [m.jugador, m.equipo]));
    const ventajas = Object.fromEntries(presentes.filter((m) => m.ventaja).map((m) => [m.jugador, m.ventaja]));
    const tabla = clasificacion(presentes.map((m) => m.jugador), deEsta, nombres, ventajas);
    const hecho = sortear(`${liga.id}|${liga.temporada}`, tabla.map((x) => x.id), plan.tamano);
    const copa = { temporada: liga.temporada, tamano: plan.tamano, sorteo: plan.sorteo, ...hecho,
      rondas: plan.rondas.map((r) => ({ ...r, partidos: null })), campeon: null };
    await almacen.guardarCopa(liga.id, liga.temporada, copa);
    return copa;
  }
  /** Juega las rondas de copa ya cerradas (desde las 19:00 del miércoles) hasta la semana `hasta`. */
  async function rondasCopa(liga, copa, jugadas, miembros, catalogoDe, hasta) {
    const ahora = reloj();
    for (let i = 0; i < copa.rondas.length; i += 1) {
      const r = copa.rondas[i];
      if (r.partidos) continue;
      if (r.semana > hasta || ahora.getTime() < limiteCopaDe(r.semana).getTime()) break;
      if (i > 0 && !copa.rondas[i - 1].partidos) break;
      r.partidos = await jugarRondaCopa(liga, copa, i, jugadas, miembros, await catalogoDe());
      if (i === copa.rondas.length - 1) {
        copa.campeon = ganadorDe(r.partidos[0]);
        // Al palmarés de la liga (la pantalla solo lo enseña cuando ha terminado el directo de la final)
        const finalista = r.partidos[0][r.partidos[0].ganador === 'local' ? 'visitante' : 'local'];
        const nombre = (x) => (esInvitado(x) ? copa.invitados[x]?.nombre : miembros.find((m) => m.jugador === x)?.equipo) || 'Equipo';
        copa.final = { campeon: nombre(copa.campeon), finalista: nombre(finalista) };
      }
      await almacen.guardarCopa(liga.id, liga.temporada, copa);
    }
    return copa;
  }
  /** Simula la ronda `i`: fichas de los equipos de la liga (alineación de la semana con el corte del miércoles) e invitados. */
  async function jugarRondaCopa(liga, copa, i, jugadas, miembros, catalogo) {
    const r = copa.rondas[i];
    const w = r.semana;
    const cruces = crucesRonda(copa, i);
    const charlas = await charlasDe(liga.id);
    const anterior = i > 0 ? copa.rondas[i - 1].partidos || [] : [];
    // Las rojas de la copa se cumplen en la copa (la ronda siguiente)
    const sancionCopa = (x) => sancionadosDe({ partidos: anterior }, x);
    const fichas = {};
    const reales = cruces.flatMap((c) => [c.local, c.visitante]).filter((x) => x && !esInvitado(x));
    for (const x of reales) {
      const m = miembros.find((mm) => mm.jugador === x);
      if (!m) continue; // ya no está en la liga: pasa el rival
      const { equipo, entrenador, cesped } = await equipoDe(x, w, catalogo, limiteCopaDe(w), liga.id);
      const ficha = fichaPartido(m, equipo, entrenador);
      ficha.cansancio = cansancioEntrenamiento(equipo.entrenamiento);
      ficha.estadio = entrenador.estadio; ficha.estadioNombre = entrenador.estadioNombre; ficha.cesped = cesped;
      ficha.sanciones = aplicarSanciones(ficha, sancionCopa(x));
      completarBanca(ficha);
      ficha.moral = moralEnLiga(liga, jugadas, x, charlas, w).valor;
      const encajes = encajeTactico(ficha.jugadores, { quimica: ficha.quimica, moral: ficha.moral, cantera: entrenador.habilidades.cantera || 0,
        familiaridad: await familiaridadDe(x, w, limiteCopaDe(w)) });
      ficha.encaje = encajes[ficha.tactica]?.valor ?? 50; ficha.familiaridad = encajes[ficha.tactica]?.familiaridad ?? null; // Libreta táctica
      if (equipo.planB) ficha.planB = { ...equipo.planB, encaje: encajes[equipo.planB.tactica]?.valor ?? 50, familiaridad: encajes[equipo.planB.tactica]?.familiaridad ?? null };
      fichas[x] = ficha;
    }
    // Invitados de la media de los que juegan esta ronda
    const lista = Object.values(fichas);
    const medias = lista.flatMap((f) => f.jugadores.map((j) => j.media || MEDIA_CANTERANO));
    const media = medias.length ? medias.reduce((a, b) => a + b, 0) / medias.length : 70;
    const quimica = lista.length ? lista.reduce((a, f) => a + (f.quimica || 0), 0) / lista.length : 0;
    const sitios = rolesLimpios(FORMACION_INICIAL).map((zona, k) => ({ pos: FORMACIONES[FORMACION_INICIAL][k].pos, rol: zona.split(':')[0], zona }));
    for (const x of cruces.flatMap((c) => [c.local, c.visitante]).filter(esInvitado)) {
      const nombre = copa.invitados[x]?.nombre || 'Invitado';
      const f = fichaInvitado(x, nombre, { media, quimica, sitios, semilla: `${liga.id}|${copa.temporada}|${i}`, escudo: copa.invitados[x]?.escudo });
      f.estadio = 'normal'; f.estadioNombre = `Municipal de ${nombre.replace(/^(CD|UD|SD|CF|Real|Racing|Atlético|Deportivo|Unión|Sporting)\s+/, '')}`;
      f.sanciones = aplicarSanciones(f, sancionCopa(x));
      completarBanca(f);
      fichas[x] = f;
    }
    const invitados = Object.fromEntries(Object.entries(copa.invitados).map(([id, v]) => [id, { jugador: id, equipo: v.nombre, escudo: v.escudo || null }]));
    const sinAtributos = (l) => l.map(({ atributos, esp, puestos, ...j }) => j); // eslint-disable-line no-unused-vars
    const vista = (f) => ({ nombre: f.nombre, formacion: f.formacion, puntuacion: f.puntuacion, tactica: f.tactica, escudo: f.escudo,
      encaje: f.encaje, moral: f.moral, jugadores: sinAtributos(f.jugadores), suplentes: sinAtributos(f.suplentes), ...(f.invitado ? { invitado: true } : {}) });
    const arbitros = arbitrosJornada(`${liga.id}|copa`, w, cruces.map((c) => [c.local, c.visitante]));
    const out = [];
    for (const c of cruces) {
      const [a, b] = [c.local, c.visitante];
      if (!fichas[a] || !fichas[b]) {
        const nombre = (x) => fichas[x]?.nombre || 'Equipo retirado';
        out.push({ local: a, visitante: b, sinJugar: true, ganador: fichas[a] || !fichas[b] ? 'local' : 'visitante', golesLocal: 0, golesVisitante: 0, goles: [], hechos: [],
          equipos: { local: { nombre: nombre(a), escudo: fichas[a]?.escudo || null }, visitante: { nombre: nombre(b), escudo: fichas[b]?.escudo || null } } });
        continue;
      }
      const pv = await previaDe(liga, miembros, jugadas, w, a, b, { charlas, arbitro: arbitros[`${a}|${b}`],
        copa: { ronda: r.nombre, final: i === copa.rondas.length - 1, invitados } });
      const fa = fichas[a];
      const condiciones = { estadio: fa.estadio, nombre: fa.estadioNombre, cesped: fa.cesped, clima: climaDe(liga.id, w),
        arbitro: pv.arbitro, espectadores: pv.espectadores.total, aforo: pv.espectadores.aforo };
      const semilla = `${liga.id}|copa|${copa.temporada}|${i}|${a}|${b}`;
      const p = desempatar(simularPartido(fa, fichas[b], semilla, condiciones), fa, fichas[b], semilla);
      const previos = [...fa.sanciones.map((x) => ({ ...x, equipo: 'local' })), ...fichas[b].sanciones.map((x) => ({ ...x, equipo: 'visitante' }))];
      out.push({ ...p, hechos: [...previos, ...p.hechos], equipos: { local: vista(fa), visitante: vista(fichas[b]) } });
    }
    return out;
  }
  /**
   * Directo de una ronda de copa (miércoles): previa de 19:00 a 20:00, directo de 90' (120' si alguno va a la prórroga)
   * y repetición. Mismo contrato que `directo`, con `copa`, `rotulo` y `duracion`; los penaltis y el ganador solo al final.
   */
  async function directoCopa(jugador, liga0, miembros, { numero, conPrevia }) {
    const { liga, jornadas, copa } = await ponerAlDia(liga0);
    if (!copa) throw new ErrorServicio('La copa aún no se ha sorteado', 'sin_reto', 404);
    const ahora = reloj();
    let i = -1;
    if (numero) i = copa.rondas.findIndex((r) => r.numero === Number(numero) && r.partidos);
    else for (let k = 0; k < copa.rondas.length; k += 1) if (copa.rondas[k].partidos) i = k;
    if (i < 0) throw new ErrorServicio('Aún no se ha jugado ninguna ronda de la copa', 'sin_reto', 404);
    const r = copa.rondas[i];
    const duracion = duracionRonda(r);
    const d = directoCopaDe(r.semana, ahora, duracion);
    const final = i === copa.rondas.length - 1;
    const invitados = Object.fromEntries(Object.entries(copa.invitados).map(([k, v]) => [k, { jugador: k, equipo: v.nombre, escudo: v.escudo || null }]));
    const charlas = conPrevia || d.previa ? await charlasDe(liga.id) : null;
    const mio = (p) => (p.local === jugador ? 'local' : p.visitante === jugador ? 'visitante' : null);
    const previaDeP = (p) => previaDe(liga, miembros, jornadas, r.semana, p.local, p.visitante, { charlas, condiciones: p.condiciones,
      onces: { local: p.equipos?.local?.jugadores, visitante: p.equipos?.visitante?.jugadores },
      copa: { ronda: r.nombre, final, invitados, bajas: Object.fromEntries(['local', 'visitante'].map((l) => [p[l], (p.hechos || []).filter((h) => h.tipo === 'sancion' && h.equipo === l).map((h) => h.autor)])) } });
    const jugados = r.partidos.filter((p) => !p.sinJugar);
    // Para compartir (/p/<liga>/c<ronda>/…): la clave opaca de cada equipo; los invitados, «i<n>»
    const clave = (x) => claveCopa(liga, x);
    const clavesCopa = (p) => ({ local: clave(p.local), visitante: clave(p.visitante) });
    const base = { copa: true, rotulo: `Copa · ${r.nombre}`, liga: { id: liga.id, nombre: liga.nombre }, numero: r.numero, total: copa.rondas.length,
      semana: r.semana, duracion: d.terminado || numero || d.minuto >= 90 ? duracion : 90, inicio: d.inicio, fin: d.fin, descanso: descansoDe(r.semana), ahora: ahora.getTime(), descansa: null, charla: null };
    if (d.previa && !numero) {
      const sinTactica = ({ tactica, encaje, moral, puntuacion, ...e }) => ({ ...e, jugadores: e.jugadores.map(({ id, ...j }) => j), suplentes: (e.suplentes || []).map(({ id, ...j }) => j) }); // eslint-disable-line no-unused-vars
      const lista = [];
      for (const p of jugados) {
        lista.push({ mio: mio(p), claves: clavesCopa(p), previa: await previaDeP(p), condiciones: p.condiciones, golesLocal: 0, golesVisitante: 0, goles: [],
          hechos: (p.hechos || []).filter((h) => h.minuto === 0 && h.tipo === 'sancion').map(({ id, ...x }) => x), // eslint-disable-line no-unused-vars
          alineaciones: true, equipos: { local: sinTactica(p.equipos.local), visitante: sinTactica(p.equipos.visitante) } });
      }
      lista.sort((x, y) => (y.mio ? 1 : 0) - (x.mio ? 1 : 0));
      return { ...base, previa: true, enCurso: false, terminado: false, minuto: 0, partidos: lista };
    }
    if (ahora.getTime() < d.inicio) throw new ErrorServicio('Esta ronda aún no ha empezado', 'sin_reto', 404);
    const minuto = d.terminado ? duracion : d.minuto;
    const partidos = [];
    for (const p of jugados) {
      // Unos minutos por delante (ADELANTO_DIRECTO, 20 dic): el móvil los enseña al llegar su minuto
      const x = partidoHasta(p, jugador, Math.min(90, minuto + ADELANTO_DIRECTO), d.terminado);
      if (!d.terminado) {
        // En la prórroga, sus goles hasta el minuto; los penaltis y el ganador, al final
        const goles = (p.goles || []).filter((g) => g.minuto <= minuto + ADELANTO_DIRECTO);
        const gl = goles.filter((g) => g.equipo === 'local').length;
        Object.assign(x, { goles, golesLocal: gl, golesVisitante: goles.length - gl, penaltis: undefined, ganador: undefined,
          prorroga: minuto >= 90 && p.prorroga ? true : undefined, duracion: minuto >= 90 ? p.duracion : 90 });
      }
      partidos.push({ ...x, mio: mio(p), claves: clavesCopa(p), ...(d.terminado ? { cronicaRef: `p|${liga.id}|${liga.temporada}|${r.numero}|${clave(p.local)}` } : {}), ...(conPrevia ? { previa: await previaDeP(p) } : {}) });
    }
    return { ...base, enCurso: d.enCurso, terminado: d.terminado, minuto, partidos };
  }

  /**
   * Antes de cambiar la alineación tras el cierre del miércoles (19:00): juega la ronda de copa de esta semana con la
   * alineación de ese momento, para que lo que se toque para el domingo no cambie el partido de copa.
   */
  async function congelarCopa(jugador, s = semanaAhora()) {
    if (reloj().getTime() < limiteCopaDe(s.lunes).getTime()) return;
    for (const l of await almacen.ligasDe(jugador)) {
      if (l.estado !== 'jugando' || !l.inicio) continue;
      const plan = planCopa(l, 32); // todas las semanas posibles de copa (con 32 equipos, cinco rondas)
      if (plan?.rondas.some((r) => r.semana === s.lunes)) await ponerAlDia(l);
    }
  }

  // ── Amistosos del viernes (24 dic, amistosos.js) ──
  const LIGA_AMISTOSO = { id: 'amistoso', nombre: 'Amistoso', temporada: 1, estado: 'jugando' };
  const hayAmistosos = (lunes) => lunes >= AMISTOSOS_DESDE && !!almacen.amistososDe;
  /** El partido de `jugador` entre sus filas de la semana: el aceptado o, si no, el reto que ha enviado. */
  const miAmistoso = (filas, jugador) => filas.find((a) => a.estado === 'aceptado') || filas.find((a) => a.estado === 'pendiente' && a.de === jugador) || null;
  /** Míster de un amistoso con lo público de su club (sin decir en qué liga juega). */
  const clubAmistoso = async (jugador) => conClub({ jugador, equipo: 'Equipo' }, await almacen.entrenador(jugador));

  /**
   * Amistoso de `jugador` esa semana ({ id, de, para, estado, datos }) o null. Desde el cierre (viernes a las 19:00), un
   * reto sin contestar pasa a jugarse contra la IA y el partido se simula y se guarda con la alineación de ese momento.
   */
  async function amistosoAlDia(jugador, lunes) {
    if (!hayAmistosos(lunes)) return null;
    let a = miAmistoso(await almacen.amistososDe(jugador, lunes), jugador);
    if (!a || a.datos || reloj() < limiteAmistosoDe(lunes)) return a;
    if (a.estado === 'pendiente') {
      await almacen.amistosoContraIA(a.id);
      a = miAmistoso(await almacen.amistososDe(jugador, lunes), jugador);
      if (!a || a.datos) return a;
    }
    await almacen.guardarAmistoso(a.id, await jugarAmistoso(a, lunes));
    return miAmistoso(await almacen.amistososDe(jugador, lunes), jugador); // si otra petición lo ha jugado antes, manda el suyo
  }
  /** Lo último que se sabe de cada rival del domingo: su lado en su última jornada jugada (alineación y táctica, ya públicas). */
  async function ultimosRivales(jugador, lunes) {
    const out = [];
    for (const { liga, rival } of await crucesDomingo(jugador, lunes)) {
      const js = (await almacen.jornadas(liga.id)).filter((j) => j.semana < lunes).sort((x, y) => y.semana.localeCompare(x.semana));
      for (const j of js) {
        const p = (j.partidos || []).find((x) => x.local === rival || x.visitante === rival);
        const e = p?.equipos?.[p.local === rival ? 'local' : 'visitante'];
        if (!e?.jugadores?.length) continue;
        const m = await clubAmistoso(rival);
        out.push({ liga: String(liga.id), nombreLiga: liga.nombre, equipo: m.equipo === 'Equipo' ? e.nombre : m.equipo, escudo: m.escudo || e.escudo, tactica: tacticaDe(e.tactica).id, once: e });
        break;
      }
    }
    return out;
  }
  /**
   * El rival de la IA de un amistoso: { copia: once, nombre, escudo, tactica } (el último equipo de tu rival del domingo) o
   * { nombre, escudo, tactica, nivel }. Sin elegir (nadie contestó al reto), la copia o, si no hay, uno igualado y equilibrado.
   */
  async function rivalIA(a, lunes) {
    const r = rivalIALimpio(a.rival);
    if (!r?.tactica) {
      const xs = await ultimosRivales(a.de, lunes);
      const x = xs.find((q) => q.liga === r?.domingo) || xs[0];
      if (x) return { nombre: `${x.equipo} B`, escudo: x.escudo, tactica: x.tactica, copia: x.once };
    }
    const [inv] = invitadosDe(`amistoso|${lunes}|${a.de}`, 1);
    return { nombre: inv.nombre, escudo: inv.escudo, tactica: r?.tactica || 'equilibrada', nivel: nivelIA(r?.nivel).id };
  }
  /** Ficha de un equipo de la IA a medida: la media de tu once más la del nivel, tu química y la táctica pedida. */
  function fichaMedida(ia, f, semilla) {
    const sitios = rolesLimpios(FORMACION_INICIAL).map((zona, k) => ({ pos: FORMACIONES[FORMACION_INICIAL][k].pos, rol: zona.split(':')[0], zona }));
    const media = f.jugadores.reduce((t, j) => t + (j.media || MEDIA_CANTERANO), 0) / f.jugadores.length + nivelIA(ia.nivel).suma;
    const ficha = fichaInvitado('inv:1', ia.nombre, { media, quimica: f.quimica, sitios, semilla, escudo: ia.escudo, tope: 99 });
    ficha.tactica = ia.tactica;
    ficha.encaje = encajeTactico(ficha.jugadores, { quimica: ficha.quimica, moral: MORAL_INICIAL })[ia.tactica]?.valor ?? 50;
    return ficha;
  }
  /** Ficha que copia lo que se vio de un equipo en su último partido. Los atributos salen del catálogo, llevados a la media de ese día. */
  function fichaCopia(ia, catalogo) {
    const jugador = (j) => {
      const f = catalogo.futbolistas[j.id];
      if (!f) return { ...j, ataque: 45 };
      const base = atributosFutbolista(f); const extra = (j.media || MEDIA_CANTERANO) - (j.forma || 0) - mediaAtributos(base, f.posicion);
      const at = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v > 50 ? Math.max(1, Math.min(99, Math.round(v + extra))) : v]));
      return { ...j, ataque: at.ataque, atributos: at, esp: espSimulacion(j.id) };
    };
    const e = ia.copia;
    return completarBanca({ id: 'inv:1', nombre: ia.nombre, invitado: true, puntuacion: e.puntuacion, quimica: 0, formacion: e.formacion, tactica: ia.tactica, habilidades: {}, escudo: ia.escudo,
      lanzador: null, marcaje: null, jugadores: e.jugadores.map(jugador), suplentes: (e.suplentes || []).map(jugador), moral: MORAL_INICIAL, encaje: e.encaje ?? 50, sanciones: [] });
  }
  /** Liga con cuya alineación juega `jugador` el amistoso: la elegida o, si no, la del rival que copia la IA o la primera. */
  async function ligaAmistoso(jugador, lunes, a = null) {
    const ligas = await ligasSemana(jugador, lunes);
    const elegida = (await almacen.equipoGuardado(jugador, lunes))?.porLiga?.amistoso;
    const vale = (id) => id != null && ligas.some((l) => l.id === String(id));
    return vale(elegida) ? String(elegida) : a && a.de === jugador && !a.para && vale(a.rival?.domingo) ? String(a.rival.domingo) : ligas[0]?.id ?? null;
  }
  async function jugarAmistoso(a, w) {
    const catalogo = await almacen.catalogo();
    const fichaDe = async (x) => {
      const m = await clubAmistoso(x);
      const liga = await ligaAmistoso(x, w, a);
      const { equipo, entrenador, cesped } = await equipoDe(x, w, catalogo, limiteAmistosoDe(w), liga, tacticaValida(x === a.de ? a.tacticaDe : a.tacticaPara));
      const f = fichaPartido(m, equipo, entrenador);
      f.cansancio = cansancioEntrenamiento(equipo.entrenamiento);
      f.estadio = entrenador.estadio; f.estadioNombre = entrenador.estadioNombre; f.cesped = cesped;
      // Un lesionado en la copa del miércoles (la de la liga de esa alineación) tampoco juega el amistoso
      f.sanciones = [];
      for (const l of await almacen.ligasDe(x)) {
        if (l.estado !== 'jugando' || !esLiga(l, liga) || !semanaDeCopa(l, w)) continue;
        f.sanciones.push(...aplicarSanciones(f, lesionadosCopa(await almacen.copa?.(l.id, l.temporada), w).get(x) || new Map(), 'lesion_copa'));
      }
      completarBanca(f);
      f.moral = MORAL_INICIAL;
      const encajes = encajeTactico(f.jugadores, { quimica: f.quimica, moral: f.moral, cantera: entrenador.habilidades.cantera || 0, familiaridad: await familiaridadDe(x, w, limiteAmistosoDe(w)) });
      const con = (t) => ({ encaje: encajes[t]?.valor ?? 50, familiaridad: encajes[t]?.familiaridad ?? null });
      Object.assign(f, con(f.tactica));
      if (equipo.planB) f.planB = { ...equipo.planB, ...con(equipo.planB.tactica) };
      return { m, f, liga };
    };
    // El retado juega en casa; contra la IA, tú
    const local = await fichaDe(a.para || a.de);
    let visitante;
    if (a.para) visitante = await fichaDe(a.de);
    else {
      const ia = await rivalIA(a, w);
      visitante = { f: ia.copia ? fichaCopia(ia, catalogo) : fichaMedida(ia, local.f, `amistoso|${w}|${a.de}`), m: { jugador: 'inv:1', equipo: ia.nombre, escudo: ia.escudo } };
    }
    const semilla = `amistoso|${w}|${local.m.jugador}|${visitante.m.jugador}`;
    const pv = await previaDe(LIGA_AMISTOSO, [local.m, visitante.m], [], w, local.m.jugador, visitante.m.jugador, { charlas: {}, amistoso: true });
    const condiciones = { estadio: local.f.estadio, nombre: local.f.estadioNombre, cesped: local.f.cesped, clima: pv.condiciones.clima,
      arbitro: pv.arbitro, espectadores: pv.espectadores.total, aforo: pv.espectadores.aforo };
    const p = simularPartido(local.f, visitante.f, semilla, condiciones);
    const sinAtributos = (l) => l.map(({ atributos, esp, puestos, ...j }) => j); // eslint-disable-line no-unused-vars
    const vista = ({ f, m }) => ({ nombre: f.nombre, formacion: f.formacion, puntuacion: f.puntuacion, tactica: f.tactica, escudo: f.escudo, encaje: f.encaje, moral: f.moral,
      jugadores: sinAtributos(f.jugadores), suplentes: sinAtributos(f.suplentes), mister: m.mister || null, misterAvatar: m.misterAvatar || null, ...(f.invitado ? { invitado: true } : {}) });
    const ligas = { local: local.liga, visitante: visitante.liga ?? null }; // con la alineación de qué liga: sus lesionados solo se pierden esa
    const previos = [...local.f.sanciones.map((x) => ({ ...x, equipo: 'local' })), ...(visitante.f.sanciones || []).map((x) => ({ ...x, equipo: 'visitante' }))];
    return { ...p, ligas, hechos: [...previos, ...p.hechos], equipos: { local: vista(local), visitante: vista(visitante) } };
  }
  /**
   * Lo que deja el amistoso de esa semana en el equipo de `jugador` (efectosAmistoso) o null. Solo cuando su directo ya ha
   * terminado en el momento que se mira (`corte` o ahora): ni la copa del miércoles ni el propio amistoso lo notan.
   */
  async function trasAmistoso(jugador, lunes, corte = null) {
    if (!hayAmistosos(lunes) || (corte || reloj()).getTime() < directoAmistosoDe(lunes).fin) return null;
    const a = await amistosoAlDia(jugador, lunes);
    return a?.datos ? efectosAmistoso(a.datos, jugador) : null;
  }
  /** Lesionados del amistoso que se pierden la jornada de la liga `ligaId` (Map id → nombre). */
  const lesionadosAqui = (tras, ligaId) => (tras && (tras.liga == null || tras.liga === String(ligaId)) ? tras.lesionados : new Map());
  /** Rival de `jugador` en la jornada de esa semana, en cada una de sus ligas en juego: [{ liga, rival }]. */
  async function crucesDomingo(jugador, lunes) {
    const out = [];
    for (const l of await almacen.ligasDe(jugador)) {
      if (l.estado !== 'jugando' || !l.inicio) continue;
      const k = semanasEntre(l.inicio, lunes);
      if (k < 0 || k >= l.total) continue;
      const presentes = (await almacen.miembros(l.id)).filter((m) => String(m.unido).slice(0, 10) <= domingoDe(lunes));
      const par = emparejar(presentes.map((m) => m.jugador), k).partidos.find((p) => p.includes(jugador));
      if (par) out.push({ liga: l, rival: par[0] === jugador ? par[1] : par[0] });
    }
    return out;
  }
  /** Los rivales del domingo: con ellos no se puede jugar el amistoso. */
  const rivalesDomingo = async (jugador, lunes) => new Set((await crucesDomingo(jugador, lunes)).map((x) => x.rival));
  /** Místers a los que se puede retar: los que tienen club en cualquier liga en juego, los de tus ligas primero. */
  async function rivalesAmistoso(jugador, lunes) {
    const [ligas, mias, ocupados, domingo] = [await almacen.ligasJugando(), await almacen.ligasDe(jugador), new Set(await almacen.amistososOcupados(lunes)), await rivalesDomingo(jugador, lunes)];
    const propias = new Set(mias.map((l) => String(l.id)));
    const out = new Map();
    for (const l of [...ligas].sort((x, y) => Number(propias.has(String(y.id))) - Number(propias.has(String(x.id))))) {
      for (const m of await miembrosDe(l.id)) {
        if (m.jugador === jugador || !m.escudo || out.has(m.jugador)) continue;
        out.set(m.jugador, { id: m.jugador, ref: refMiembro('amistoso', m.jugador), equipo: m.equipo, mister: m.mister, escudo: m.escudo, liga: l.nombre, tuLiga: propias.has(String(l.id)),
          libre: !ocupados.has(m.jugador) && !domingo.has(m.jugador), motivo: domingo.has(m.jugador) ? 'domingo' : ocupados.has(m.jugador) ? 'ocupado' : null });
      }
    }
    return [...out.values()];
  }
  /** El amistoso de esta semana para Mi equipo: estado, rival, retos recibidos y, ya jugado, el resultado. Null si aún no hay amistosos. */
  async function vistaAmistoso(jugador, { conOpciones = false } = {}) {
    const { lunes } = semanaAhora();
    if (!hayAmistosos(lunes)) return null;
    const ahora = reloj();
    const abierto = ahora < limiteAmistosoDe(lunes);
    const a = await amistosoAlDia(jugador, lunes);
    const d = directoAmistosoDe(lunes, ahora);
    const base = { semana: lunes, abierto, limite: limiteAmistosoDe(lunes).toISOString(), inicio: d.inicio, recibidos: [], rival: null };
    if (abierto) {
      for (const x of (await almacen.amistososDe(jugador, lunes)).filter((f) => f.estado === 'pendiente' && f.para === jugador)) {
        const c = await clubAmistoso(x.de);
        base.recibidos.push({ id: x.id, equipo: c.equipo, escudo: c.escudo, mister: c.mister });
      }
      // Para jugar contra la IA: el último equipo de cada rival del domingo o uno a medida
      if (conOpciones) base.ia = { niveles: NIVELES_IA.map(({ id, nombre }) => ({ id, nombre })), domingo: (await ultimosRivales(jugador, lunes)).map(({ once, ...x }) => x) }; // eslint-disable-line no-unused-vars
    }
    if (!a) return { ...base, estado: abierto ? 'libre' : 'cerrado' };
    const enCasa = !a.para || a.para === jugador;
    const otro = a.para ? await clubAmistoso(enCasa ? a.de : a.para) : null;
    const miLado = a.datos && ladoDe(a.datos, jugador);
    const jugadoIA = !otro && miLado ? a.datos.equipos[miLado === 'local' ? 'visitante' : 'local'] : null; // ya jugado: el que salió
    const ia = otro ? null : jugadoIA || await rivalIA(a, lunes);
    const vista = { ...base, enCasa, tactica: tacticaValida(a.de === jugador ? a.tacticaDe : a.tacticaPara), rival: otro ? { equipo: otro.equipo, escudo: otro.escudo, mister: otro.mister } : { equipo: ia.nombre, escudo: ia.escudo, ia: true, tactica: ia.tactica, nivel: ia.nivel || null } };
    // Con 2 o más ligas, con la alineación de cuál se juega
    const ligas = await ligasSemana(jugador, lunes);
    if (ligas.length > 1) { const id = miLado ? a.datos.ligas?.[miLado] : await ligaAmistoso(jugador, lunes, a); vista.liga = ligas.find((l) => l.id === id) || null; }
    if (a.estado === 'pendiente') return { ...vista, estado: 'enviado' };
    if (abierto) return { ...vista, estado: 'confirmado' };
    if (!d.terminado) return { ...vista, estado: d.previa ? 'previa' : 'directo' };
    const p = a.datos; const local = ladoDe(p, jugador) === 'local'; const ef = efectosAmistoso(p, jugador);
    return { ...vista, estado: 'jugado', mios: local ? p.golesLocal : p.golesVisitante, suyos: local ? p.golesVisitante : p.golesLocal,
      jugada: ef.tactica, ensayada: ef.ensayada, familiaridad: FAMILIARIDAD.ensayo, informe: `a|${lunes}`, lesionados: [...ef.lesionados.values()], lesionadosIds: [...ef.lesionados.keys()] };
  }
  /** Comprueba plazo y club antes de tocar los retos. Devuelve el lunes de la semana. */
  async function plazoAmistoso(jugador) {
    const { lunes } = semanaAhora();
    if (!hayAmistosos(lunes)) throw new ErrorServicio('Los amistosos aún no han empezado', 'terminada', 409);
    if (reloj() >= limiteAmistosoDe(lunes)) throw new ErrorServicio(`Los amistosos se cierran el viernes a las ${HORA_LIMITE}`, 'terminada', 409);
    if (!tieneClub(await almacen.entrenador(jugador))) throw new ErrorServicio('Primero crea tu club', 'vacio');
    return lunes;
  }
  const comprobarReto = (codigo) => { if (ERRORES_AMISTOSO[codigo]) throw new ErrorServicio(ERRORES_AMISTOSO[codigo], 'terminada', 409); };

  /** Directo del amistoso (viernes): previa de 19:00 a 20:00, directo y repetición. Mismo contrato que `directoCopa`, con un solo partido. */
  async function directoAmistoso(jugador, { conPrevia }) {
    const { lunes } = semanaAhora();
    const ahora = reloj();
    if (hayAmistosos(lunes)) await congelarCopa(jugador);
    const a = await amistosoAlDia(jugador, lunes);
    if (!a?.datos) throw new ErrorServicio('Esta semana no tienes ningún amistoso que ver', 'sin_reto', 404);
    const p = a.datos;
    const d = directoAmistosoDe(lunes, ahora);
    const mio = ladoDe(p, jugador);
    const miembro = (l) => ({ jugador: p[l], equipo: p.equipos[l].nombre, escudo: p.equipos[l].escudo, mister: p.equipos[l].mister, misterAvatar: p.equipos[l].misterAvatar });
    const previa = conPrevia || d.previa ? await previaDe(LIGA_AMISTOSO, [miembro('local'), miembro('visitante')], [], lunes, p.local, p.visitante, { charlas: {}, amistoso: true,
      condiciones: p.condiciones, onces: { local: p.equipos.local.jugadores, visitante: p.equipos.visitante.jugadores } }) : null;
    const base = { amistoso: true, rotulo: 'Amistoso', liga: { id: LIGA_AMISTOSO.id, nombre: LIGA_AMISTOSO.nombre }, numero: 1, total: 1, semana: lunes, duracion: 90,
      inicio: d.inicio, fin: d.fin, descanso: descansoDe(lunes), ahora: ahora.getTime(), descansa: null, charla: null };
    if (d.previa) {
      const sinTactica = ({ tactica, encaje, moral, puntuacion, ...e }) => ({ ...e, jugadores: e.jugadores.map(({ id, ...j }) => j), suplentes: (e.suplentes || []).map(({ id, ...j }) => j) }); // eslint-disable-line no-unused-vars
      return { ...base, previa: true, enCurso: false, terminado: false, minuto: 0, partidos: [{ mio, previa, condiciones: previa.condiciones, golesLocal: 0, golesVisitante: 0, goles: [],
        hechos: (p.hechos || []).filter((x) => x.minuto === 0 && x.tipo === 'lesion_copa').map(({ id, ...x }) => x), // eslint-disable-line no-unused-vars
        alineaciones: true, equipos: { local: sinTactica(p.equipos.local), visitante: sinTactica(p.equipos.visitante) } }] };
    }
    const minuto = d.terminado ? 90 : d.minuto;
    const completo = d.terminado || minuto + ADELANTO_DIRECTO >= 90;
    return { ...base, enCurso: d.enCurso, terminado: d.terminado, minuto,
      partidos: [{ ...partidoHasta(p, jugador, minuto + ADELANTO_DIRECTO, completo), completo, inicio: d.inicio, fin: d.fin, ...(previa ? { previa } : {}) }] };
  }

  /** ¿Puede haber copa (sorteo o ronda) esta semana en esta liga? Sin leer nada de la base (filtro barato). */
  function semanaDeCopa(l, lunes) {
    if (l.estado !== 'jugando' || !l.inicio) return false;
    const plan = planCopa(l, 32);
    return !!plan?.rondas.some((r) => r.semana === lunes || sumarSemanas(r.semana, -1) === lunes);
  }
  /**
   * Lo que pasa hoy con la copa para los avisos: { estado: 'sorteo'|'previa'|'directo', ronda, numero, mio, rival, local }
   * o null. Nunca dice resultados (el ganador de la ronda anterior ya se vio: son semanas antes).
   */
  function copaAhora(copa, miembros, jugador) {
    if (!copa) return null;
    const s = semanaAhora(); const ahora = reloj();
    const nombre = (x) => (!x ? null : esInvitado(x) ? copa.invitados[x]?.nombre : miembros.find((m) => m.jugador === x)?.equipo || 'Equipo');
    const miCruce = (i) => {
      const c = crucesRonda(copa, i).find((x) => x.local === jugador || x.visitante === jugador);
      return c ? { mio: true, rival: nombre(c.local === jugador ? c.visitante : c.local), local: nombre(c.local) } : { mio: false, rival: null, local: null };
    };
    if (s.lunes === copa.sorteo) return { estado: 'sorteo', ronda: copa.rondas[0].nombre, numero: 1, fecha: copa.rondas[0].fecha, ...miCruce(0) };
    const i = copa.rondas.findIndex((r) => r.semana === s.lunes);
    if (i < 0 || (i > 0 && !copa.rondas[i - 1].partidos)) return null;
    const r = copa.rondas[i];
    const d = directoCopaDe(r.semana, ahora, r.partidos ? duracionRonda(r) : 90);
    const estado = d.previa ? 'previa' : d.enCurso ? 'directo' : null;
    return estado ? { estado, ronda: r.nombre, numero: r.numero, fecha: r.fecha, ...miCruce(i) } : null;
  }

  /**
   * Los próximos partidos del jugador en todas sus competiciones, del más cercano al más lejano, para el inicio (29 dic):
   * [{ tipo: 'liga'|'copa'|'amistoso'|'carrera', titulo, inicio, yo, rival: { nombre, escudo }, enCasa, cerrada, equipo }].
   * `equipo` = cómo está la alineación de esa liga: { guardada, huecos (canteranos), bajas, bajasAmistoso }, o null si es la de
   * otra semana. Jugada la jornada del domingo, la de la semana siguiente. Los que están en juego no salen: los cuenta `avisos`.
   */
  async function proximosPartidos(jugador) {
    const s = semanaAhora(); const ahora = reloj(); const out = [];
    const lunes = s.jugada ? sumarSemanas(s.lunes, 1) : s.lunes;
    const rivales = await rivalesDe(jugador, lunes);
    const am = await vistaAmistoso(jugador);
    const catalogo = rivales.length && !s.jugada ? await almacen.catalogo() : null;
    const alineacion = async (ligaId, bajas, lesionados = []) => {
      if (!catalogo) return null;
      const { equipo, guardado } = await equipoDe(jugador, lunes, catalogo, null, String(ligaId));
      const once = equipo.casillas.map((c) => c.cromo?.jugador || null);
      const fuera = new Set(bajas.map((b) => b.id));
      return { guardada: guardado && decisionesLiga(await almacen.equipoGuardado(jugador, lunes), String(ligaId)).alineacion.some(Boolean),
        huecos: once.filter((x) => !x).length, bajas: once.filter((x) => fuera.has(x)).length,
        bajasAmistoso: once.filter((x) => x && !fuera.has(x) && lesionados.includes(x)).length };
    };
    for (const r of rivales) {
      if (r.descansa) { out.push({ tipo: 'liga', titulo: r.liga, ligaId: r.ligaId, descansa: true, inicio: cierreDe(lunes).getTime() }); continue; }
      const delDomingo = (r.bajas || []).filter((b) => b.motivo !== 'sancion_copa');
      const lesionados = am?.estado === 'jugado' && (!am.liga || am.liga.id === String(r.ligaId)) ? am.lesionadosIds : [];
      out.push({ tipo: 'liga', titulo: r.liga, ligaId: r.ligaId, jornada: r.jornada, inicio: r.inicio, enCasa: r.enCasa, cerrada: s.cerrada && !s.jugada, semana: s.lunes,
        yo: { escudo: r.escudos.mio }, rival: { nombre: r.rival, escudo: r.escudos.rival }, equipo: await alineacion(r.ligaId, delDomingo, lesionados) });
    }
    // Copa: la ronda de esta semana (miércoles), si aún no ha empezado y el cruce ya se sabe
    const dc = directoCopaDe(s.lunes, ahora);
    if (ahora.getTime() < dc.inicio) {
      for (const l of await almacen.ligasDe(jugador)) {
        const copa = l.temporada && semanaDeCopa(l, s.lunes) ? await almacen.copa?.(l.id, l.temporada) : null;
        const i = copa ? copa.rondas.findIndex((x) => x.semana === s.lunes) : -1;
        if (i < 0 || (i > 0 && !copa.rondas[i - 1].partidos)) continue;
        const c = crucesRonda(copa, i).find((x) => x.local === jugador || x.visitante === jugador);
        if (!c) continue;
        const otro = c.local === jugador ? c.visitante : c.local;
        const miembros = await miembrosDe(l.id);
        const m = esInvitado(otro) ? null : miembros.find((x) => x.jugador === otro);
        const bajas = (rivales.find((r) => String(r.ligaId) === String(l.id))?.bajas || []).filter((b) => b.motivo === 'sancion_copa');
        out.push({ tipo: 'copa', titulo: `Copa de ${l.nombre}`, ligaId: l.id, ronda: copa.rondas[i].nombre, inicio: dc.inicio, enCasa: c.local === jugador, cerrada: dc.previa,
          yo: { escudo: miembros.find((x) => x.jugador === jugador)?.escudo || null },
          rival: { nombre: esInvitado(otro) ? copa.invitados[otro]?.nombre : m?.equipo || 'Rival', escudo: esInvitado(otro) ? copa.invitados[otro]?.escudo || null : m?.escudo || null },
          equipo: await alineacion(l.id, bajas) });
      }
    }
    if (am?.estado === 'confirmado' || am?.estado === 'previa') {
      out.push({ tipo: 'amistoso', titulo: 'Amistoso', inicio: am.inicio, enCasa: am.enCasa, cerrada: am.estado === 'previa', yo: { escudo: null },
        rival: { nombre: am.rival.equipo, escudo: am.rival.escudo || null }, equipo: null });
    }
    // Modo carrera: lo que falta por decidir va en `avisos.carrera`
    const cd = await almacen.carreraDe(jugador);
    if (cd) {
      const al = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
      const pr = al.club.estado === 'jugando' ? vistaLigaCarrera(al.club, cd.futbolistas, al, jugador)?.proxima : null;
      if (pr?.mio) {
        const enCasa = pr.mio.local === 'club'; const rival = enCasa ? pr.mio.visitante : pr.mio.local;
        const nombres = nombresCarrera(al.club); const escudos = escudosCarrera(al.club);
        out.push({ tipo: 'carrera', titulo: '11 contra 11', jornada: pr.numero, inicio: inicioJornada(pr.fecha, pr.numero), enCasa, cerrada: pr.cerrada,
          yo: { nombre: nombres.club, escudo: escudos.club }, rival: { nombre: nombres[rival], escudo: escudos[rival] }, equipo: null });
      }
    }
    // El nombre y el escudo del club, donde la competición no los trae
    const e = await almacen.entrenador(jugador);
    const club = tieneClub(e) ? conClub({ equipo: '' }, e) : null;
    for (const p of out) if (p.yo) p.yo = { nombre: p.yo.nombre || club?.equipo || 'Tu equipo', escudo: p.yo.escudo || club?.escudo || null };
    return out.sort((a, b) => Number(!!a.descansa) - Number(!!b.descansa) || a.inicio - b.inicio);
  }

  /** Vista de la copa para la pestaña Copa de la liga. Nada de una ronda hasta que termina su directo. */
  function vistaCopa(liga, copa0, miembros, jugador) {
    const nombre = `Copa de ${liga.nombre}`;
    const datos = Object.fromEntries(miembros.map((m) => [m.jugador, m]));
    if (!copa0) {
      const plan = liga.estado === 'jugando' ? planCopa(liga, miembros.length) : null;
      if (!plan) return { nombre, disponible: false, motivo: liga.estado === 'jugando' ? 'corta' : 'sin_temporada', minimo: MIN_JORNADAS_COPA };
      const inv = invitadosDe(`${liga.id}|${liga.temporada}`, Math.max(0, plan.tamano - miembros.length));
      return { nombre, disponible: true, sorteada: false, sorteo: plan.sorteo, tamano: plan.tamano, equipos: miembros.length,
        invitados: inv.length,
        participantes: [...miembros.map((m) => ({ nombre: m.equipo, escudo: m.escudo || null, soyYo: m.jugador === jugador })),
          ...inv.map((x) => ({ nombre: x.nombre, escudo: x.escudo, invitado: true }))],
        rondas: plan.rondas.map((r) => ({ numero: r.numero, nombre: r.nombre, semana: r.semana, fecha: r.fecha, estado: 'por_jugar', cruces: [] })) };
    }
    const ahora = reloj();
    const copa = copaVisible(copa0);
    const equipo = (x) => (!x ? null : esInvitado(x) ? { nombre: copa.invitados[x]?.nombre || 'Invitado', escudo: copa.invitados[x]?.escudo || null, invitado: true }
      : { nombre: datos[x]?.equipo || 'Equipo retirado', escudo: datos[x]?.escudo || null, clave: refMiembro(liga.id, x), soyYo: x === jugador });
    const rondas = copa.rondas.map((r, i) => {
      const real = copa0.rondas[i];
      const d = directoCopaDe(r.semana, ahora, duracionRonda(real));
      const estado = r.partidos ? 'jugada' : real.partidos ? (d.enCurso ? 'directo' : 'previa') : 'por_jugar';
      return {
        numero: r.numero, nombre: r.nombre, semana: r.semana, fecha: r.fecha, estado, inicio: d.inicio,
        cruces: crucesRonda(copa, i).map((c, k) => {
          const p = r.partidos?.[k];
          return {
            local: equipo(c.local), visitante: equipo(c.visitante), de: c.de,
            mio: c.local === jugador ? 'local' : c.visitante === jugador ? 'visitante' : null,
            ...(p ? {
              jugado: true, sinJugar: !!p.sinJugar, ganador: p.ganador,
              partido: p.sinJugar ? null : { ...p, cronicaRef: `p|${liga.id}|${liga.temporada}|${r.numero}|${claveCopa(liga, p.local)}`, mio: p.local === jugador ? 'local' : p.visitante === jugador ? 'visitante' : null, local: undefined, visitante: undefined },
            } : {}),
          };
        }),
      };
    });
    const final = copa.rondas[copa.rondas.length - 1];
    const campeon = final.partidos ? equipo(ganadorDe(final.partidos[0])) : null;
    // ¿Sigo vivo? (para el calendario)
    const caido = copa.rondas.some((r) => r.partidos?.some((p) => (p.local === jugador || p.visitante === jugador) && ganadorDe(p) !== jugador));
    // Participantes con su estado: sigue, eliminado (solo rondas cuyo directo ya acabó) o campeón
    const fuera = new Set(copa.rondas.flatMap((r) => (r.partidos || []).map((p) => (ganadorDe(p) === p.local ? p.visitante : p.local))));
    const participantes = copa.ranking.map((x) => ({ ...equipo(x), eliminado: fuera.has(x) || undefined, campeon: campeon && ganadorDe(final.partidos[0]) === x ? true : undefined }));
    return { nombre, disponible: true, sorteada: true, sorteo: copa.sorteo, tamano: copa.tamano, participantes, equipos: copa.ranking.filter((x) => !esInvitado(x)).length,
      invitados: Object.keys(copa.invitados).length, participo: copa.ranking.includes(jugador), eliminado: caido, rondas, campeon };
  }

  /**
   * Previa de un partido (5 dic): lo que se sabe antes del pitido, igual para todos. `antes` = jornadas terminadas;
   * solo cuentan las de esta temporada anteriores a la semana `w`. `onces` = { local, visitante } con los jugadores de
   * cada equipo (para el mejor de cada uno), si se tienen. Nunca mira el resultado del partido.
   */
  async function previaDe(liga, miembros, antes, w, a, b, { numero, total, charlas, onces = null, condiciones: hechas = null, arbitro: delaJornada = null, copa = null, amistoso = false, lesionados = null, lesionadosAmistoso = null, hora = null } = {}) {
    const datos = { ...Object.fromEntries(miembros.map((m) => [m.jugador, m])), ...(copa?.invitados || {}) };
    const deEsta = antes.filter((j) => temporadaDe(j) === (liga.temporada || 1) && j.semana < w).sort((x, y) => x.semana.localeCompare(y.semana));
    const nombres = Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo]));
    const ventajas = Object.fromEntries(miembros.filter((m) => m.ventaja).map((m) => [m.jugador, m.ventaja]));
    const tabla = clasificacion(miembros.map((m) => m.jugador), deEsta, nombres, ventajas);
    const fila = (x) => tabla.find((t) => t.id === x) || {};
    const rachaDe = (x) => deEsta.flatMap((j) => (j.partidos || []).filter((p) => p.local === x || p.visitante === x).map((p) => {
      const mios = p.local === x ? p.golesLocal : p.golesVisitante; const suyos = p.local === x ? p.golesVisitante : p.golesLocal;
      return mios > suyos ? 'G' : mios < suyos ? 'P' : 'E';
    })).slice(-5);
    const anterior = deEsta[deEsta.length - 1] || null;
    const estrella = (lista) => {
      // El mejor de campo (6 dic: sin el portero, el mismo al que va el marcaje al hombre)
      const j = (lista || []).filter((x) => !x.cantera && x.nombre !== 'Canterano' && x.pos !== 'POR').sort((p, q) => (q.media || 0) - (p.media || 0) || (q.ataque || 0) - (p.ataque || 0))[0];
      return j ? { nombre: j.nombre, media: j.media, pos: j.pos } : null;
    };
    const lado = (x, lista) => {
      const f = fila(x); const m = datos[x] || {};
      return {
        nombre: m.equipo || 'Equipo', escudo: m.escudo || null, mister: m.mister || null, misterAvatar: m.misterAvatar || null,
        puesto: f.posicion || null, pts: f.pts || 0, pj: f.pj || 0, ganados: f.g || 0, empatados: f.e || 0, perdidos: f.p || 0,
        racha: rachaDe(x), moral: Math.round(moralEnLiga(liga, antes, x, charlas, w).valor),
        bajas: copa ? copa.bajas?.[x] || [] : [...sancionadosDe(anterior, x).values()], estrella: estrella(lista),
        lesionados: copa ? [] : lesionados?.[x] || [], lesionadosAmistoso: lesionadosAmistoso?.[x] || [], invitado: esInvitado(x) || undefined,
      };
    };
    const local = lado(a, onces?.local); const visitante = lado(b, onces?.visitante);
    // La ida: el último partido de esta temporada entre los dos
    let ida = null;
    for (const j of copa ? [] : deEsta) for (const p of j.partidos || []) {
      if (!((p.local === a && p.visitante === b) || (p.local === b && p.visitante === a))) continue;
      const gA = p.local === a ? p.golesLocal : p.golesVisitante; const gB = p.local === a ? p.golesVisitante : p.golesLocal;
      ida = { ganador: gA > gB ? 'local' : gA < gB ? 'visitante' : null, marcador: gA > gB || gA === gB ? `${gA}-${gB}` : `${gB}-${gA}`,
        texto: `${nombres[p.local]} ${p.golesLocal}-${p.golesVisitante} ${nombres[p.visitante]}`, jornada: j.numero };
    }
    // Las del partido ya jugado o, antes, el estadio del local y el clima de la liga ese domingo (el césped no se ve)
    const ent = hechas || esInvitado(a) ? null : await almacen.entrenador(a);
    const condiciones = hechas ? { estadio: estadioDe(hechas.estadio).id, nombre: nombreEstadioLimpio(hechas.nombre) || null, clima: climaPorId(hechas.clima).id }
      : { estadio: estadioDe(ent?.estadio).id, nombre: ent?.estadioNombre ? nombreEstadioLimpio(ent.estadioNombre) || null : null, clima: climaDe(liga.id, w) };
    const estadio = condiciones.nombre || `Estadio de ${local.nombre}`;
    const semilla = copa ? `${liga.id}|copa|${w}|${a}|${b}` : `${liga.id}|${w}|${a}|${b}`;
    const calculado = espectadores({ estadio: condiciones.estadio, local, visitante, equipos: tabla.length, clima: condiciones.clima }, semilla);
    // Partido ya jugado con su público guardado (6 dic): ese
    const publico = hechas?.espectadores && hechas?.aforo ? { total: hechas.espectadores, aforo: hechas.aforo, lleno: hechas.espectadores >= hechas.aforo,
      ocupacion: Math.round((hechas.espectadores / hechas.aforo) * 100) } : calculado;
    const base = { numero, total, hora, equipos: tabla.length, estadio, clima: condiciones.clima, espectadores: publico, local, visitante, ida, ...(copa ? { copa: { ronda: copa.ronda, final: copa.final } } : {}), ...(amistoso ? { amistoso: true } : {}) };
    // 6 dic: el árbitro del partido, fijo por semilla (los partidos jugados antes de existir no tienen: ninguno)
    const arbitro = hechas ? hechas.arbitro || null : delaJornada || arbitroDe(semilla);
    base.arbitro = arbitro;
    const intro = introPartido(base, semilla);
    return { condiciones, estadio, espectadores: publico, arbitro, intro, claves: clavesPartido(base), local, visitante, ida, ...(hora ? { hora } : {}), ...(amistoso ? { amistoso: true } : {}) };
  }

  /**
   * Respuesta de la acción `directo` entre el cierre (19:00) y el pitido (20:00): los cruces de la jornada `k` con su
   * previa y las alineaciones que van a salir en todos los partidos (desde el 6 dic; sin táctica: se ve al empezar).
   */
  async function previaJornada(jugador, liga, miembros, jornadas, w, k) {
    const ahora = reloj();
    const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingoDe(w));
    const { partidos, descansa } = emparejar(presentes.map((m) => m.jugador), k);
    const charlas = await charlasDe(liga.id);
    const anterior = jornadas.filter((j) => temporadaDe(j) === (liga.temporada || 1) && j.semana < w).sort((x, y) => y.semana.localeCompare(x.semana))[0] || null;
    const catalogo = await almacen.catalogo();
    // Lesionados en la copa del miércoles: no juegan este domingo
    const lesCopa = lesionadosCopa(liga.temporada ? await almacen.copa?.(liga.id, liga.temporada) : null, w);
    const lesionados = Object.fromEntries([...lesCopa].map(([x, m]) => [x, [...m.values()]]));
    const lesionadosAmistoso = {};
    const sinDatos = (l) => l.map(({ atributos, ataque, forma, id, esp, puestos, ...j }) => j); // eslint-disable-line no-unused-vars
    const once = async (x) => {
      const m = presentes.find((p) => p.jugador === x);
      const { equipo, entrenador, tras } = await equipoDe(x, w, catalogo, limiteDe(w), liga.id);
      const tocados = lesionadosAqui(tras, liga.id);
      if (tocados.size) lesionadosAmistoso[x] = [...tocados.values()];
      const f = fichaPartido(m, equipo, entrenador);
      const sanciones = [...aplicarSanciones(f, sancionadosDe(anterior, x)), ...aplicarSanciones(f, lesCopa.get(x) || new Map(), 'lesion_copa'), ...aplicarSanciones(f, tocados, 'lesion_amistoso')];
      completarBanca(f);
      return { vista: { nombre: f.nombre, formacion: f.formacion, escudo: f.escudo, jugadores: sinDatos(f.jugadores), suplentes: sinDatos(f.suplentes) }, sanciones };
    };
    const lista = [];
    const arbitros = arbitrosJornada(liga.id, w, partidos);
    for (const [i, [a, b]] of partidos.entries()) {
      const mio = a === jugador ? 'local' : b === jugador ? 'visitante' : null;
      const hora = partidoEnJornada(w, await turnoEnLiga(liga, w, i, partidos.length, k), ahora); // partidos escalonados (13 dic), sin choques entre ligas (17 dic)
      // Las alineaciones de todos los partidos (6 dic, a petición del usuario: ya no se pueden tocar); la táctica, al empezar
      const [ol, ov] = [await once(a), await once(b)];
      const equipos = { local: ol.vista, visitante: ov.vista };
      const hechos = [...ol.sanciones.map((x) => ({ ...x, equipo: 'local' })), ...ov.sanciones.map((x) => ({ ...x, equipo: 'visitante' }))];
      const previa = await previaDe(liga, miembros, jornadas, w, a, b, { numero: k + 1, total: liga.total, charlas, arbitro: arbitros[`${a}|${b}`], lesionados, lesionadosAmistoso, hora: horaDe(hora.inicio),
        onces: equipos ? { local: equipos.local.jugadores, visitante: equipos.visitante.jugadores } : null });
      const datos = (x) => { const m = miembros.find((p) => p.jugador === x) || {}; return { nombre: m.equipo || 'Equipo', escudo: m.escudo || null }; };
      lista.push({ mio, turno: hora.turno, inicio: hora.inicio, fin: hora.fin, estado: 'espera', minuto: 0, claves: { local: refMiembro(liga.id, a), visitante: refMiembro(liga.id, b) }, previa, condiciones: previa.condiciones, golesLocal: 0, golesVisitante: 0, goles: [], hechos: hechos.map(({ id, ...x }) => x), // eslint-disable-line no-unused-vars
        alineaciones: !!equipos, equipos: equipos || { local: datos(a), visitante: datos(b) } });
    }
    lista.sort((x, y) => x.turno - y.turno); // por orden de juego (antes del 13 dic, el tuyo primero)
    const d = directoDe(w, ahora, partidos.length);
    const nombres = Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo]));
    return {
      previa: true, liga: { id: liga.id, nombre: liga.nombre }, numero: k + 1, total: liga.total, semana: w,
      inicio: d.inicio, fin: d.fin, descanso: descansoDe(w), ahora: ahora.getTime(), enCurso: false, terminado: false, minuto: 0,
      descansa: descansa ? nombres[descansa] || null : null, partidos: lista, charla: null,
    };
  }

  /**
   * Jugador de la semana: para cada semana desde JUGADOR_SEMANA_DESDE cuyo directo ya terminó y que aún no tiene fila,
   * la mejor nota del entrenador en sus partidos de ese domingo (`jugadorDeLaSemana` en notas.js). Se guarda aunque no
   * jugara (futbolista null) para no recalcular. Quien no tiene ligas no guarda nada. `previas` = [{ liga, jornadas }]
   * ya puestas al día (desde `ligas`), para no repetir el trabajo. Devuelve todas las filas.
   */
  async function jugadoresSemanaAlDia(jugador, previas = null) {
    const s = semanaAhora();
    const ultima = s.cerrada && directoDe(s.lunes, reloj(), MAX_PARTIDOS_JORNADA).terminado ? s.lunes : semanaAnterior(s.lunes);
    const filas = await almacen.jugadoresSemana(jugador);
    if (ultima < JUGADOR_SEMANA_DESDE) return filas;
    const hechas = new Set(filas.map((f) => f.semana));
    const faltan = [];
    for (let w = JUGADOR_SEMANA_DESDE; w <= ultima; w = sumarSemanas(w, 1)) if (!hechas.has(w)) faltan.push(w);
    if (!faltan.length) return filas;
    let ligas = previas;
    if (!ligas) {
      ligas = [];
      for (const l0 of await almacen.ligasDe(jugador)) {
        const { liga, jornadas } = await ponerAlDia(l0);
        ligas.push({ liga, jornadas });
      }
    }
    if (!ligas.length) return filas;
    for (const w of faltan) {
      const partidos = [];
      for (const { liga, jornadas } of ligas) {
        const p = (jornadas.find((j) => j.semana === w)?.partidos || []).find((x) => x.local === jugador || x.visitante === jugador);
        if (p) partidos.push({ liga, partido: p, lado: p.local === jugador ? 'local' : 'visitante' });
      }
      const mejor = jugadorDeLaSemana(partidos);
      await almacen.guardarJugadorSemana(jugador, w, mejor);
      filas.push({ semana: w, futbolista: mejor?.futbolista || null, datos: mejor || {}, sobreAbierto: false });
    }
    return filas.sort((a, b) => a.semana.localeCompare(b.semana));
  }
  /** Lo que ve el navegador: el último jugador de la semana, los sobres por abrir y el historial. */
  function vistaJugadorSemana(filas) {
    const con = filas.filter((f) => f.futbolista);
    const fila = (f) => ({ semana: f.semana, futbolista: f.futbolista, nombre: f.datos.nombre, nota: f.datos.nota == null ? null : Math.min(NOTA_MAX, f.datos.nota), motivo: f.datos.motivo || [],
      pos: f.datos.pos, rareza: f.datos.rareza, liga: f.datos.liga?.nombre || null, ligaId: f.datos.liga?.id || null, rival: f.datos.rival || null, marcador: f.datos.marcador || null,
      sobreAbierto: !!f.sobreAbierto });
    const ultimo = con[con.length - 1];
    return {
      ultimo: ultimo ? fila(ultimo) : null,
      pendientes: con.filter((f) => !f.sobreAbierto).map((f) => f.semana),
      historial: con.map(fila).reverse(),
      galones: galonesDe(con),
    };
  }
  const conGalones = (lista, galones) => lista.map((c) => (galones[c.jugador] ? { ...c, galones: galones[c.jugador] } : c));

  /**
   * Un partido visto hasta el minuto `minuto` del directo: goles, hechos y estadísticas hasta ese minuto; sin MVP
   * ni crónica hasta el final. Con `completo`, el partido entero (repetición). Sin los ids de los jugadores (usuarios).
   */
  /** Escudo actual de cada equipo en un partido ya guardado (20 dic: antes salía el que tenía el equipo al jugarlo, y el escudo
   *  subido después no llegaba a las jornadas anteriores). `escudos` = { jugador: escudo } de los miembros de hoy. */
  function conEscudosActuales(p, escudos) {
    if (!p?.equipos) return p;
    const lado = (l, j) => (p.equipos[l] ? { ...p.equipos[l], escudo: escudos[j] || p.equipos[l].escudo || null } : p.equipos[l]);
    return { ...p, equipos: { ...p.equipos, local: lado('local', p.local), visitante: lado('visitante', p.visitante) } };
  }

  function partidoHasta(p, jugador, minuto, completo) {
    const base = { ...p, mio: p.local === jugador ? 'local' : p.visitante === jugador ? 'visitante' : null, local: undefined, visitante: undefined };
    if (completo) return base;
    const goles = (p.goles || []).filter((g) => g.minuto <= minuto);
    const hechos = (p.hechos || []).filter((x) => x.minuto <= minuto);
    const de = (lado, tipos) => hechos.filter((x) => x.equipo === lado && tipos.includes(x.tipo)).length;
    const gl = goles.filter((g) => g.equipo === 'local').length; const gv = goles.length - gl;
    const aPuertaDe = (lado) => hechos.filter((x) => x.equipo === lado && (x.tipo === 'parada' || ((x.tipo === 'penalti' || x.tipo === 'falta_directa') && x.resultado === 'parada'))).length;
    const e = p.estadisticas;
    return {
      ...base, goles, hechos, golesLocal: gl, golesVisitante: gv, mvp: null, resumen: null,
      estadisticas: e ? {
        posesion: e.posesion,
        tiros: [gl + de('local', ['parada', 'palo', 'fuera', 'penalti', 'falta_directa', 'tiro_bloqueado']), gv + de('visitante', ['parada', 'palo', 'fuera', 'penalti', 'falta_directa', 'tiro_bloqueado'])],
        aPuerta: [gl + aPuertaDe('local'), gv + aPuertaDe('visitante')],
        ...(e.faltas ? { faltas: e.faltas.map((n) => Math.round((n * minuto) / 90)) } : {}),
        // Con los córners narrados (partidos de 11, desde el 12 dic) se cuentan los que ya han pasado
        ...(e.corners ? { corners: (p.hechos || []).some((x) => x.tipo === 'corner')
          ? ['local', 'visitante'].map((l) => de(l, ['corner']) + goles.filter((g) => g.equipo === l && g.jugada === 'corner').length)
          : e.corners.map((n) => Math.round((n * minuto) / 90)) } : {}),
        tarjetas: [de('local', ['amarilla', 'roja']), de('visitante', ['amarilla', 'roja'])],
      } : null,
    };
  }

  /** Hora y estado del partido `i` de la jornada guardada `j` (partidos escalonados, 13 dic). */
  function tiempoPartido(j, i, ahora = reloj()) {
    // Desde el 17 dic la jornada guarda sus turnos (sin choques entre ligas); las de antes, la rotación de siempre
    return partidoEnJornada(j.semana, Array.isArray(j.turnos) && j.turnos.length === (j.partidos?.length || 0) ? j.turnos[i] : turnoPartido(i, j.partidos?.length || 1, j.numero || 1), ahora);
  }
  /**
   * Un partido de la jornada tal como va (`t` de `tiempoPartido`): por empezar, sin nada del partido (ni la táctica ni
   * el césped, como en la previa); en juego, hasta su minuto; terminado, entero.
   */
  function partidoDeJornada(p, jugador, t) {
    const hora = { turno: t.turno, inicio: t.inicio, fin: t.fin, estado: t.estado, minuto: t.minuto };
    if (t.estado === 'final') return { ...partidoHasta(p, jugador, 90, true), ...hora, completo: true };
    // En juego (20 dic): unos minutos por delante (ADELANTO_DIRECTO), que el móvil enseña al llegar su minuto; así,
    // aunque se pregunte cada 8 s, cada gol sale en su minuto y con su celebración. Cerca del final, el partido entero
    // (`completo`), para que el pitido llegue con el marcador ya visto y no de golpe con el siguiente sondeo.
    if (t.estado === 'vivo') {
      const hasta = t.minuto + ADELANTO_DIRECTO;
      return hasta >= 90 ? { ...partidoHasta(p, jugador, 90, true), ...hora, completo: true }
        : { ...partidoHasta(p, jugador, hasta, false), ...hora, hasta };
    }
    const x = partidoHasta(p, jugador, -1, false);
    const sinTactica = (e) => (e ? { ...e, tactica: undefined, encaje: undefined, moral: undefined, puntuacion: undefined } : e);
    return { ...x, ...hora, tacticas: undefined, cambios: undefined, estadisticas: null,
      condiciones: x.condiciones ? { ...x.condiciones, cesped: undefined } : x.condiciones,
      equipos: { local: sinTactica(x.equipos?.local), visitante: sinTactica(x.equipos?.visitante) } };
  }

  /** Clasificación de la temporada en curso (o la última terminada), con el balance inicial de los que entraron tarde. */
  function tablaTemporada(liga, miembros, jornadas) {
    const nombres = Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo]));
    const deEsta = jornadas.filter((j) => temporadaDe(j) === (liga.temporada || 1));
    const ventajas = Object.fromEntries(miembros.filter((m) => m.ventaja).map((m) => [m.jugador, m.ventaja]));
    return { tabla: clasificacion(miembros.map((m) => m.jugador), deEsta, nombres, ventajas), deEsta, nombres, ventajas };
  }

  const acciones = {
    /** Métricas extra de la vitrina que salen de las jornadas de liga (no es una acción del navegador). */
    async metricasLogros(jugador) { return { maestrias: maestriaDe((await almacen.entrenador(jugador))?.habilidades) ? 1 : 0, ...(await metricasDeLiga(jugador)), ...(await metricasDeCarrera(jugador).catch(() => ({}))) }; },
    async album(jugador) {
      const portada = portadaAlbum(await almacen.catalogo(), await cromosAlbum(jugador));
      // Apartado especial: solo para quien acertó el reto del 28 (antes no se anuncia). Si falla, el álbum sale igual
      const e = await inocentesDe(jugador).catch(() => null);
      if (!e) return portada;
      const { tengo, total } = paginaInocentes(e.id);
      return { ...portada, inocentes: { tengo, total, porAbrir: e.porAbrir } };
    },
    async inocentes(jugador) {
      const e = await inocentesDe(jugador);
      if (!e) throw new ErrorServicio('Todavía no hay nada por aquí', 'sin_reto', 404);
      return { porAbrir: e.porAbrir, ...paginaInocentes(e.id) };
    },
    async abrirInocentes(jugador) {
      const e = await inocentesDe(jugador);
      if (!e) throw new ErrorServicio('Todavía no hay nada por aquí', 'sin_reto', 404);
      // Se vuelve a leer: si se pide dos veces a la vez, vale el primero que se guardó
      if (e.porAbrir) await almacen.guardarInocente(jugador, personajeAlAzar());
      return { carta: personaje(e.id || await almacen.inocente(jugador)) };
    },
    /** «Mis cromos»: el mejor cromo de cada futbolista conseguido, con fechas y copias. */
    async coleccion(jugador) {
      const g = galonesDe(await almacen.jugadoresSemana(jugador));
      return conGalones(coleccion(await almacen.catalogo(), await cromosAlbum(jugador)), g);
    },
    async paginaClub(jugador, { club }) {
      const p = paginaClub(await almacen.catalogo(), await cromosAlbum(jugador), String(club || ''));
      if (!p) throw new ErrorServicio('Ese club no está en el álbum', 'sin_reto', 404);
      return p;
    },
    async cromo(jugador, { futbolista }) {
      const d = detalleCromo(await almacen.catalogo(), await cromosAlbum(jugador), String(futbolista || ''));
      if (!d) throw new ErrorServicio('Todavía no tienes ese cromo', 'sin_reto', 404);
      const g = galonesDe(await almacen.jugadoresSemana(jugador))[d.jugador];
      return g ? { ...d, galones: g } : d;
    },
    async repetidos(jugador) {
      return repetidos(await almacen.catalogo(), await almacen.cromos(jugador));
    },

    async equipo(jugador) {
      const catalogo = await almacen.catalogo();
      const s = semanaAhora();
      if (hayAmistosos(s.lunes)) await congelarCopa(jugador, s); // las lesiones de copa cuentan en el amistoso
      const rivales = await rivalesDe(jugador, s.lunes);
      // Vestuario (4 dic, se mueve de la liga a Mi equipo): moral y charla de cada liga con la temporada en juego
      const vestuario = [];
      for (const l0 of await almacen.ligasDe(jugador)) {
        if (l0.estado !== 'jugando') continue;
        const { liga: l, jornadas: js } = await ponerAlDia(l0);
        if (l.estado !== 'jugando') continue;
        const hm = moralEnLiga(l, js, jugador, await charlasDe(l.id));
        // La quiniela de la última jornada jugada, si la hiciste (la semana que descansas, la del partido que elegiste)
        const ultima = [...js].sort((a, b) => b.semana.localeCompare(a.semana))[0];
        const qs = await almacen.quinielasDe(jugador);
        const q = ultima && qs.find((x) => String(x.liga) === String(l.id) && x.semana === ultima.semana);
        let quiniela = null;
        const goles = q && golesQuiniela(q, ultima, jugador);
        if (goles) {
          const [mios, suyos] = goles;
          const ajeno = q.local ? ultima.partidos.find((x) => x.local === q.local) : null;
          quiniela = { partido: ajeno ? [ajeno.equipos?.local?.nombre || 'Local', ajeno.equipos?.visitante?.nombre || 'Visitante'] : null, pronostico: { signo: q.signo, mios: q.mios, suyos: q.suyos }, resultado: `${mios}-${suyos}`, ...resultadoQuiniela(q, mios, suyos) };
        }
        vestuario.push({ liga: { id: l.id, nombre: l.nombre }, moral: vistaMoral(hm), charla: charlaDe(l, hm), quiniela });
      }
      const js = vistaJugadorSemana(await jugadoresSemanaAlDia(jugador));
      const ligas = await ligasSemana(jugador, s.lunes);
      const { equipo, equipos, cromosSemana, guardado, entrenador } = await vistasEquipo(jugador, s.lunes, catalogo, ligas, null, rivales);
      return {
        jugadorSemana: js.ultimo ? { ultimo: js.ultimo, pendientes: js.pendientes.length } : null,
        vestuario, amistoso: await vistaAmistoso(jugador, { conOpciones: true }),
        // Con 2 o más ligas, `equipos` trae el de cada una y `equipo` es el de la primera
        semana: s, equipo, equipos, ligasSemana: ligas, guardado, cromosSemana, mediaCanterano: MEDIA_CANTERANO + 2 * (entrenador.habilidades?.cantera || 0),
        noDisponibles: [], formaciones: Object.keys(FORMACIONES),
        entrenador: await entrenadorDe(jugador, null, { conLigas: true }), tacticas: TACTICAS, rivales,
        favoritas: await almacen.favoritas(jugador), maxFavoritas: MAX_FAVORITAS,
      };
    },
    /**
     * Alineaciones favoritas (20 dic: hasta MAX_FAVORITAS, antes una). Guarda el equipo de esta semana tal como está
     * (formación, once, banquillo, capitán, táctica y roles). Con `id`, sustituye esa; sin él, añade otra con el
     * nombre de la formación («2-3-1», y «2-3-1 (2)» si ya hay una). `liga`: la de la alineación que se guarda.
     * Devuelve { favoritas, id }.
     */
    async guardarFavorita(jugador, { id, liga } = {}) {
      const catalogo = await almacen.catalogo();
      const s = semanaAhora();
      const { equipo, alineacion } = await equipoDe(jugador, s.lunes, catalogo, null, ligaPedida(await ligasSemana(jugador, s.lunes), liga));
      const datos = {
        formacion: equipo.formacion, alineacion: alineacion.slice(0, 7).map((x) => x || null),
        suplentes: (equipo.banquillo || []).map(idSuplente), capitan: equipo.capitan || null, tactica: equipo.tactica,
        roles: equipo.roles, guardada: new Date().toISOString(),
      };
      const lista = await almacen.favoritas(jugador);
      const i = id ? lista.findIndex((f) => f.id === id) : -1;
      if (id && i < 0) throw new ErrorServicio('Esa favorita ya no existe', 'vacio', 404);
      let nueva;
      if (i >= 0) { nueva = { ...lista[i], ...datos }; lista[i] = nueva; }
      else {
        if (lista.length >= MAX_FAVORITAS) throw new ErrorServicio(`Puedes tener ${MAX_FAVORITAS} favoritas como mucho: sustituye o borra una`, 'limite', 409);
        nueva = { id: idFavorita(lista), nombre: nombreFavorita(lista, equipo.formacion), ...datos };
        lista.push(nueva);
      }
      await almacen.guardarFavoritas(jugador, lista);
      return { favoritas: lista, id: nueva.id };
    },
    /** Cambia el nombre de una favorita ({ id, nombre }) o la borra ({ id, borrar: true }). Devuelve { favoritas }. */
    async editarFavorita(jugador, { id, nombre, borrar } = {}) {
      const lista = await almacen.favoritas(jugador);
      const i = lista.findIndex((f) => f.id === id);
      if (i < 0) throw new ErrorServicio('Esa favorita ya no existe', 'vacio', 404);
      if (borrar) lista.splice(i, 1);
      else {
        const limpio = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NOMBRE_FAVORITA);
        if (!limpio) throw new ErrorServicio('Ponle un nombre', 'datos', 400);
        lista[i] = { ...lista[i], nombre: limpio };
      }
      await almacen.guardarFavoritas(jugador, lista);
      return { favoritas: lista };
    },
    /**
     * Vuelve a poner una alineación favorita ({ id }; sin él, la primera). Los que ya no están en la plantilla de la
     * semana (o pasan del máximo de veteranos) se cubren con la alineación automática. `liga`: dónde se pone. Devuelve
     * { equipo, faltan, favorita }.
     */
    async recuperarFavorita(jugador, { id, liga } = {}) {
      const lista = await almacen.favoritas(jugador);
      const fav = id ? lista.find((f) => f.id === id) : lista[0];
      if (!fav) throw new ErrorServicio(lista.length ? 'Esa favorita ya no existe' : 'Todavía no tienes una alineación favorita', 'vacio', 404);
      const r = await ponerOnce(jugador, liga, { formacion: fav.formacion, alineacion: fav.alineacion, tactica: fav.tactica, capitan: fav.capitan || null,
        suplentes: Array.isArray(fav.suplentes) ? fav.suplentes : null, ...(Array.isArray(fav.roles) ? { roles: fav.roles } : {}) });
      return { ...r, favorita: fav };
    },
    /** Pone en la liga `liga` la alineación de otra (`de`): once, banquillo, capitán, roles y lanzador; la táctica no cambia. */
    async copiarAlineacion(jugador, { de, liga }) {
      const ligas = await ligasSemana(jugador, semanaAhora().lunes);
      const { equipo, alineacion } = await equipoDe(jugador, semanaAhora().lunes, await almacen.catalogo(), null, ligaPedida(ligas, de));
      return ponerOnce(jugador, liga, { formacion: equipo.formacion, alineacion, capitan: equipo.capitan || null, roles: equipo.roles, lanzador: equipo.lanzador,
        suplentes: equipo.banquilloAuto ? null : (equipo.banquillo || []).map(idSuplente) });
    },
    async candidatos(jugador, { formacion, alineacion, indice, banquillo, suplentes, liga }) {
      const catalogo = await almacen.catalogo();
      const s = semanaAhora();
      const todos = await almacen.cromos(jugador);
      const ligaId = ligaPedida(await ligasSemana(jugador, s.lunes), liga);
      const plantilla = await plantillaDe(jugador, todos, s.lunes, ligaId);
      const guardado = await almacen.equipoGuardado(jugador, s.lunes);
      const dl = decisionesLiga(guardado, ligaId);
      if (banquillo !== undefined && banquillo !== null) {
        // Sitio del banquillo (0 a 3): los cromos de la semana que no son titulares, de cualquier posición
        const b = Number(banquillo);
        if (!(b >= 0 && b < MAX_SUPLENTES)) throw new ErrorServicio('Sitio no válido');
        const ent = await entrenadorDe(jugador, todos);
        return candidatosBanquillo(catalogo, plantilla.cromos, (Array.isArray(alineacion) ? alineacion : []).slice(0, 7),
          (Array.isArray(suplentes) ? suplentes : []).slice(0, MAX_SUPLENTES), b,
          { ...opcionesDe(jugador, s.lunes, ent.habilidades, dl.capitan, entrenamientoLimpio(guardado?.entrenamiento, tacticaDe(guardado?.tactica).id), await crecidoDe(jugador, s.lunes)), veteranos: plantilla.veteranos });
      }
      const i = Number(indice);
      if (!FORMACIONES[formacion] || !(i >= 0 && i < 7)) throw new ErrorServicio('Sitio no válido');
      const ent = await entrenadorDe(jugador, todos);
      return candidatos(catalogo, plantilla.cromos, formacion, Array.isArray(alineacion) ? alineacion.slice(0, 7) : [], i,
        { ...opcionesDe(jugador, s.lunes, ent.habilidades, dl.capitan, entrenamientoLimpio(guardado?.entrenamiento, tacticaDe(guardado?.tactica).id), await crecidoDe(jugador, s.lunes)), veteranos: plantilla.veteranos,
          roles: rolesLimpios(formacion, dl.formacion === formacion ? dl.roles : null), tactica: dl.tactica });
    },
    /**
     * Guarda la alineación y las decisiones de la semana. `liga`: para cuál son, si juega en 2 o más (ver decisionesLiga).
     * Lo que no llega se queda como estaba. `comun` (césped o entrenamiento): solo cambia lo que es igual en todas las ligas.
     */
    async guardarEquipo(jugador, { formacion, alineacion, tactica, capitan, suplentes, cesped, roles, entrenamiento, lanzador, planB, marcaje, liga, comun }) {
      const s = semanaAhora();
      if (s.cerrada) throw new ErrorServicio('El equipo de esta semana ya está cerrado', 'terminada', 409);
      if (!FORMACIONES[formacion]) throw new ErrorServicio('Formación no válida');
      await congelarCopa(jugador, s);
      await amistosoAlDia(jugador, s.lunes); // desde las 19:00 del viernes, el amistoso ya no cambia con el once
      const catalogo = await almacen.catalogo();
      const todos = await almacen.cromos(jugador);
      const ligas = await ligasSemana(jugador, s.lunes);
      const ligaId = ligaPedida(ligas, liga);
      const anterior = await almacen.equipoGuardado(jugador, s.lunes);
      // Lo que vale para todas las ligas. Entrenamiento: null = normal de la táctica puesta (se guarda null para que siga a la táctica)
      const pedidoEnt = entrenamiento === undefined ? anterior?.entrenamiento ?? null : entrenamiento;
      const fila = { ...(anterior || {}), cesped: cespedLimpio(cesped === undefined ? anterior?.cesped : cesped) };
      const propias = { ...(anterior?.porLiga?.ligas || {}) };
      let de = anterior?.porLiga?.de ?? null;
      if (!comun || ligas.length < 2) {
        const plantilla = await plantillaDe(jugador, todos, s.lunes, ligaId);
        const antes = decisionesLiga(anterior, ligaId);
        const validos = new Set(Object.keys(mejoresCromos(plantilla.cromos)));
        const lista = (Array.isArray(alineacion) ? alineacion : []).slice(0, 7).map((x) => (validos.has(x) ? x : null));
        while (lista.length < 7) lista.push(null);
        const once = limitarVeteranos(lista.map((x, i) => (x && lista.indexOf(x) === i ? x : null)), plantilla.veteranos);
        const t = TACTICAS.some((x) => x.id === tactica) ? tactica : antes.tactica;
        const titular = (x) => (x && once.includes(x) ? x : null);
        // Banquillo: el pedido (ids de la plantilla, no titulares, sin repetir) o, si no se manda, el que había (null = automático)
        const pedidos = suplentes === undefined ? antes.suplentes : suplentes;
        const banca = Array.isArray(pedidos)
          ? pedidos.slice(0, MAX_SUPLENTES).map((x, i, l) => (posCantera(x) || (x && validos.has(x) && !once.includes(x) && l.indexOf(x) === i) ? x : null))
          : null;
        // Sin rellenar con null hasta MAX_SUPLENTES: un banquillo de antes (2 o 3 sitios) completa el resto solo
        // (completarBanquillo); el navegador manda los cuatro sitios, con null en el que se deja vacío a propósito.
        // Roles de la pizarra: los pedidos o los de antes (si la formación cambia, se vuelve a los de por defecto)
        const papeles = rolesLimpios(formacion, roles !== undefined ? roles : antes.formacion === formacion ? antes.roles : null);
        const equipo = calcularEquipo(catalogo, plantilla.cromos, formacion, once, { veteranos: plantilla.veteranos, roles: papeles, tactica: t });
        const decisiones = { formacion, alineacion: once, suplentes: banca, capitan: titular(capitan === undefined ? antes.capitan : capitan), roles: papeles,
          lanzador: titular(lanzador === undefined ? antes.lanzador : lanzador), tactica: t, planB: planBLimpio(planB === undefined ? antes.planB : planB, t),
          marcaje: marcajeDe(equipo, marcaje === undefined ? antes.marcaje : marcaje) };
        // La primera liga que se toca en la semana es la general, a la que siguen las que aún no se han tocado
        const libre = !anterior?.alineacion?.length;
        if (ligas.length < 2 || !ligaId || libre || de === ligaId) {
          Object.assign(fila, decisiones);
          delete propias[ligaId];
          if (ligas.length < 2) de = null; else if (libre) de = ligaId;
        } else propias[ligaId] = decisiones;
      }
      const general = tacticaDe(fila.tactica).id;
      fila.entrenamiento = pedidoEnt ? entrenamientoLimpio(pedidoEnt, general) : null;
      const amistoso = anterior?.porLiga?.amistoso ?? null;
      const porLiga = { de, ligas: propias, ...(amistoso ? { amistoso } : {}) };
      const usadas = [...new Set(ligas.map((l) => decisionesLiga({ ...fila, porLiga }, l.id).tactica))];
      fila.porLiga = de || amistoso || Object.keys(propias).length ? { ...porLiga, usadas: usadas.length ? usadas : [general] } : null;
      await guardarFila(jugador, s.lunes, fila);
      const v = await vistasEquipo(jugador, s.lunes, catalogo, ligas, ligaId);
      return v.equipos ? { ...v.equipo, equipos: v.equipos } : v.equipo;
    },

    entrenador: (jugador) => vistaEntrenador(jugador),
    async guardarEntrenador(jugador, datos) {
      const p = perfilLimpio(datos);
      if (p.nombre.length < 2) throw new ErrorServicio('Ponle nombre al entrenador (mínimo 2 letras)', 'vacio');
      if (p.club.length < 2) throw new ErrorServicio('Ponle nombre a tu club (mínimo 2 letras)', 'vacio');
      const e = await almacen.entrenador(jugador);
      await almacen.guardarEntrenador(jugador, { ...p, habilidades: habilidadesGuardables(e?.habilidades), estadio: e?.estadio || null, estadioNombre: e?.estadioNombre || null });
      await almacen.renombrarEquipo(jugador, p.club); // el equipo de sus ligas pasa a llamarse como el club
      return vistaEntrenador(jugador);
    },
    /** Avatar del míster (5 dic): piezas del retrato elegidas por el jugador (logica/avatarEntrenador.js). */
    async guardarAvatar(jugador, { avatar }) {
      const e = await almacen.entrenador(jugador);
      if (!tieneClub(e)) throw new ErrorServicio('Primero crea tu club', 'vacio');
      const a = avatarEntrenadorLimpio(avatar);
      if (!a) throw new ErrorServicio('Avatar no válido');
      await almacen.guardarAvatar(jugador, a);
      return vistaEntrenador(jugador);
    },
    /** Escudo del club con imagen subida (data URL ya preparada en el navegador) o null para volver al dibujado. */
    async escudoClub(jugador, { imagen }) {
      const e = await almacen.entrenador(jugador);
      if (!tieneClub(e)) throw new ErrorServicio('Primero crea tu club', 'vacio');
      await almacen.guardarEscudoClub(jugador, imagen == null ? null : await guardarImagenValida(jugador, imagen));
      return vistaEntrenador(jugador);
    },
    /** Escudo de la liga (solo quien la creó). */
    async escudoLiga(jugador, { id, imagen }) {
      const liga = await almacen.liga(id);
      if (!liga) throw new ErrorServicio('No existe esa liga', 'sin_reto', 404);
      if (liga.creador !== jugador) throw new ErrorServicio('Solo quien creó la liga puede cambiar su escudo', 'limite', 403);
      const clave = imagen == null ? null : await guardarImagenValida(jugador, imagen);
      await almacen.guardarEscudoLiga(liga.id, clave);
      return { ok: true, escudo: urlImagen(clave) };
    },
    /**
     * Estadio del club: ancho, normal o estrecho. La primera vez se elige cuando quieras; después solo se cambia
     * cuando ninguna de tus ligas tiene la temporada en juego (no se cambian las medidas a mitad de temporada).
     */
    async guardarEstadio(jugador, { estadio, nombre }) {
      const e = await almacen.entrenador(jugador);
      if (!tieneClub(e)) throw new ErrorServicio('Primero crea tu club', 'vacio');
      // El nombre (4 dic) se cambia cuando quieras: no cambia nada del partido
      if (nombre !== undefined) {
        await almacen.guardarEntrenador(jugador, { ...perfilLimpio(e), habilidades: habilidadesGuardables(e.habilidades), estadio: e.estadio || null, estadioNombre: nombreEstadioLimpio(nombre) || null });
        if (estadio === undefined) return vistaEntrenador(jugador);
        e.estadioNombre = nombreEstadioLimpio(nombre) || null;
      }
      if (!ESTADIOS.some((x) => x.id === estadio)) throw new ErrorServicio('Estadio no válido');
      if (e.estadio && e.estadio !== estadio) {
        const enJuego = (await almacen.ligasDe(jugador)).filter((l) => l.estado === 'jugando');
        if (enJuego.length) throw new ErrorServicio(`No puedes cambiar el estadio con la temporada en juego (${enJuego.map((l) => l.nombre).join(', ')}). Podrás cuando termine.`, 'limite', 409);
      }
      await almacen.guardarEntrenador(jugador, { ...perfilLimpio(e), habilidades: habilidadesGuardables(e.habilidades), estadio, estadioNombre: e.estadioNombre || null });
      return vistaEntrenador(jugador);
    },
    async mejorarHabilidad(jugador, { habilidad }) {
      if (!IDS_HABILIDAD.includes(habilidad)) throw new ErrorServicio('Habilidad desconocida');
      const ent = await entrenadorDe(jugador, null, { conLigas: true });
      if (!ent.creado) throw new ErrorServicio('Primero crea tu club', 'vacio');
      if (ent.habilidades[habilidad] >= NIVEL_MAX) throw new ErrorServicio('Esa habilidad ya está al máximo', 'limite', 409);
      const coste = costeNivel(ent.habilidades[habilidad] + 1);
      if (ent.puntos.disponibles < coste) throw new ErrorServicio(`Te faltan puntos: el nivel ${ent.habilidades[habilidad] + 1} cuesta ${coste}`, 'limite', 409);
      const e = await almacen.entrenador(jugador);
      await almacen.guardarEntrenador(jugador, { ...perfilLimpio(e), habilidades: habilidadesGuardables(e?.habilidades, { [habilidad]: ent.habilidades[habilidad] + 1 }), estadio: e?.estadio || null, estadioNombre: e?.estadioNombre || null });
      return vistaEntrenador(jugador);
    },

    /** Redistribución gratis (22 dic, al salir tres habilidades nuevas): una vez por míster, devuelve los puntos gastados. */
    async redistribuirHabilidades(jugador) {
      const e = await almacen.entrenador(jugador);
      if (!tieneClub(e)) throw new ErrorServicio('Primero crea tu club', 'vacio');
      if (e.habilidades?.redistribuido) throw new ErrorServicio('Ya has usado tu redistribución gratis', 'limite', 409);
      const s = semanaAhora();
      if (s.hoy > REDISTRIBUIR_HASTA) throw new ErrorServicio('La redistribución gratis ya ha terminado', 'limite', 409);
      if (!costeHabilidades(habilidadesLimpias(e.habilidades))) throw new ErrorServicio('No has gastado ningún punto todavía', 'limite', 409);
      // Con las alineaciones cerradas, la jornada se juega con las habilidades de ese momento: mejor no dejarlas a cero
      if (s.cerrada) throw new ErrorServicio('Las alineaciones están cerradas. Podrás redistribuir tus puntos desde el lunes.', 'limite', 409);
      await almacen.guardarEntrenador(jugador, { ...perfilLimpio(e), habilidades: { ...habilidadesLimpias({}), redistribuido: true }, estadio: e.estadio || null, estadioNombre: e.estadioNombre || null });
      return vistaEntrenador(jugador);
    },

    // ── Mercado de fichajes (30 dic, reglas en fichajes.js) ──
    /** El mercado: lo que tienen los compañeros de liga y a él le falta, sus cromos, lo que buscan y las propuestas. */
    async fichajes(jugador) {
      const catalogo = await almacen.catalogo();
      const comp = await companerosDe(jugador);
      const ids = [...comp.keys()];
      const s = semanaAhora();
      const [conocidos, mios, props, ent, puestos, ofertas, protegidos, interes, buscos, ocultos, ...suyos] = await Promise.all([conocidosDe(jugador), almacen.cromos(jugador), propuestasAlDia(jugador), entrenadorDe(jugador),
        alineados(jugador, s.lunes), almacen.ofertas([jugador, ...ids]), almacen.protegidos([jugador, ...ids]), almacen.interes(jugador), almacen.buscos([jugador, ...ids]), almacen.ocultos([jugador, ...ids]),
        ...ids.map((id) => almacen.cromos(id))]);
      const existe = (id) => Object.hasOwn(catalogo.futbolistas, id);
      const tengo = new Set(mios.map((c) => c.jugador));
      const tienen = new Map(ids.map((id, i) => [id, new Set(suyos[i].map((c) => c.jugador))]));
      const clave = (j, f) => `${j}|${f}`;
      const ofrecidos = new Set(ofertas.map((o) => clave(o.jugador, o.futbolista)));
      const noSeCambian = new Set(protegidos.map((o) => clave(o.jugador, o.futbolista)));
      const quiero = new Set(interes.filter((x) => x.de === jugador).map((x) => clave(x.para, x.futbolista)));
      const pedidos = new Set(props.filter((p) => p.de === jugador && p.estado === 'pendiente').flatMap((p) => p.pide.map((f) => clave(p.para, f))));
      const equipoDe = (id) => { const c = comp.get(id); return { ref: refFichaje(id), equipo: c.equipo, escudo: c.escudo, liga: c.liga }; };
      const forma = await formaSemana(jugador, s.lunes, ent.habilidades);
      const nuevo = (id) => cromoVista(catalogo, comoFichado(id));
      // Mercado: un futbolista, una ficha con sus dueños (solo los que ya les ha visto jugar o que ofrecen)
      const fichas = new Map(); const clubes = {};
      ids.forEach((id, i) => {
        for (const f of tienen.get(id)) {
          if (!conocidos.get(id)?.has(f) || tengo.has(f) || !existe(f) || ocultos.get(jugador)?.has(f) || noSeCambian.has(clave(id, f)) || !copiaParaCambiar(suyos[i], f, s.hoy)) continue;
          if (!fichas.has(f)) {
            const suClubes = [...new Set((catalogo.futbolistas[f].trayectoria || []).map((t) => t.club))];
            for (const c of suClubes) clubes[c] ||= catalogo.clubes[c]?.nombre || c;
            fichas.set(f, { futbolista: f, cromo: nuevo(f), forma: forma(f), clubes: suClubes, duenos: [] });
          }
          fichas.get(f).duenos.push({ ref: refFichaje(id), ofrecido: ofrecidos.has(clave(id, f)), interesa: quiero.has(clave(id, f)), propuesta: pedidos.has(clave(id, f)) });
        }
      });
      // Mis cromos: el que daría de cada futbolista
      const cuantas = copias(mios);
      const misCromos = [...tengo].filter(existe).map((f) => {
        const copia = copiaParaCambiar(mios, f, s.hoy);
        return { futbolista: f, copias: cuantas[f] || 1, hoy: !copia, enEquipo: puestos.has(f), ofrecido: ofrecidos.has(clave(jugador, f)), protegido: noSeCambian.has(clave(jugador, f)), forma: forma(f), cromo: cromoVista(catalogo, copia || mios.find((c) => c.jugador === f)) };
      }).sort((a, b) => a.cromo.nombre.localeCompare(b.cromo.nombre));
      const libres = misCromos.filter((x) => !x.hoy && !x.protegido);
      // «Busco» de los demás, con los míos que encajan y les faltan
      const encaja = (b, c) => (!b.pos || b.pos === c.pos) && (!b.rareza || b.rareza === c.rareza) && (!b.pais || b.pais === c.nacionalidad?.pais);
      const buscan = buscos.filter((b) => b.jugador !== jugador).map((b) => ({ ...equipoDe(b.jugador), pos: b.pos, rareza: b.rareza, pais: b.pais,
        tengo: libres.filter((x) => encaja(b, x.cromo) && !tienen.get(b.jugador).has(x.futbolista) && !ocultos.get(b.jugador)?.has(x.futbolista)).map((x) => x.futbolista) }))
        .sort((a, b) => Number(!!b.tengo.length) - Number(!!a.tengo.length));
      const lesInteresa = interes.filter((x) => x.para === jugador && comp.has(x.de) && libres.some((y) => y.futbolista === x.futbolista) && !tienen.get(x.de).has(x.futbolista))
        .map((x) => ({ ...equipoDe(x.de), futbolista: x.futbolista }));
      const fila = (p) => {
        const c = comp.get(p.de === jugador ? p.para : p.de) || { equipo: 'Un equipo que ya no está en tus ligas', escudo: null };
        const vistas = (lista) => lista.filter(existe).map((f) => ({ ...nuevo(f), forma: forma(f) }));
        return { id: p.id, estado: p.estado, creada: p.creada, resuelta: p.resuelta || null, equipo: c.equipo, escudo: c.escudo, da: vistas(p.da), pide: vistas(p.pide),
          enEquipo: p.estado === 'pendiente' ? (p.de === jugador ? p.da : p.pide).filter((f) => puestos.has(f)) : [],
          caduca: p.estado === 'pendiente' ? new Date(new Date(p.creada).getTime() + CADUCA_HORAS * 3600 * 1000).toISOString() : null };
      };
      const recientes = (lista) => lista.filter((p) => p.estado === 'pendiente' || (p.resuelta && Date.now() - new Date(p.resuelta) < 14 * 86400000))
        .sort((a, b) => Number(b.estado === 'pendiente') - Number(a.estado === 'pendiente') || String(b.creada).localeCompare(String(a.creada)));
      const recibidas = recientes(props.filter((p) => p.para === jugador)).map(fila);
      return {
        sinLiga: !comp.size, cerrado: !!s.cerrada, hora: HORA_LIMITE, limite: { usados: recibidosSemana(props, jugador, s.lunes), max: MAX_RECIBIDOS_SEMANA, porLado: MAX_POR_LADO, busco: MAX_BUSCO },
        equipos: ids.map(equipoDe), clubes, mercado: [...fichas.values()].sort((a, b) => b.cromo.atributos.media - a.cromo.atributos.media || a.cromo.nombre.localeCompare(b.cromo.nombre)),
        misCromos, buscan, misBuscos: buscos.filter((b) => b.jugador === jugador).map(({ id, pos, rareza, pais }) => ({ id: String(id), pos, rareza, pais })), lesInteresa, claveInteres: claveInteres(interes.filter((x) => x.para === jugador)),
        recibidas, enviadas: recientes(props.filter((p) => p.de === jugador)).map(fila), pendientes: recibidas.filter((p) => p.estado === 'pendiente').length,
      };
    },
    /**
     * Cambios uno por uno que mejoran a los dos esta semana, primero los que ya interesan a ambos. Va aparte porque mira la
     * plantilla de cada compañero. Nunca con titulares ni con lo que cada uno no quiere cambiar.
     */
    async fichajesIdeas(jugador) {
      const catalogo = await almacen.catalogo();
      const comp = await companerosDe(jugador);
      const s = semanaAhora();
      const todos = [jugador, ...comp.keys()];
      const [conocidos, protegidos, ocultos, interes, props] = await Promise.all([conocidosDe(jugador), almacen.protegidos(todos), almacen.ocultos(todos), almacen.interes(jugador), almacen.propuestas(jugador)]);
      if (!comp.size || recibidosSemana(props, jugador, s.lunes) >= MAX_RECIBIDOS_SEMANA) return { ideas: [], agotados: {}, encajes: {}, titulares: [] };
      const fijos = new Set(protegidos.map((x) => `${x.jugador}|${x.futbolista}`));
      const VETERANO = 4; const AGOTADO = 55; // lo que cuesta gastar sitio de veterano y lo que vale quien ya no puede jugar
      const ver = async (j) => {
        const ligaId = j === jugador ? null : comp.get(j).ligaId;
        const [cromos, cedidos, ent, puestos] = await Promise.all([almacen.cromos(j), almacen.cedidos(j), entrenadorDe(j), alineados(j, s.lunes)]);
        // De los demás solo hace falta el automático de quien no ha guardado equipo; así se lee menos
        const onces = j === jugador || !puestos.size ? await oncesSemana(j, s.lunes, catalogo) : [];
        const titulares = new Set(onces.flatMap((x) => x.e.alineacion).filter(Boolean));
        const { veteranos } = await plantillaDe(j, cromos, s.lunes, ligaId);
        const agotados = new Set((veteranos.agotados || []).map((x) => x.id)); const tuvo = new Set(cedidos.map((x) => x.futbolista));
        const forma = await formaSemana(j, s.lunes, ent.habilidades);
        const mejores = mejoresCromos(cromos.filter((c) => catalogo.futbolistas[c.jugador]));
        const valor = (f) => {
          const c = mejores[f];
          if (agotados.has(f)) return AGOTADO;
          const base = mediaConForma(cromoVista(catalogo, c || comoFichado(f)).atributos.media, forma(f));
          return base - ((c ? veteranos.has(f) : tuvo.has(f)) ? VETERANO : 0);
        };
        return { j, mejores, agotados, tuvo, onces, titulares, valor, libres: Object.keys(mejores).filter((f) => !puestos.has(f) && !titulares.has(f) && !fijos.has(`${j}|${f}`) && copiaParaCambiar(cromos, f, s.hoy)) };
      };
      const yo = await ver(jugador);
      const otros = await Promise.all([...comp.keys()].map(ver));
      // Lo que ganaría su once con cada uno de los que ve en el mercado o le proponen (quien ya tuvo vuelve como veterano: sin cuenta)
      const aLaVista = otros.flatMap((o) => Object.keys(o.mejores).filter((f) => conocidos.get(o.j)?.has(f) && !fijos.has(`${o.j}|${f}`)));
      const ofrecidos = props.filter((p) => p.para === jugador && p.estado === 'pendiente').flatMap((p) => p.da);
      const encajes = encajesFichados(yo.onces, catalogo, [...new Set([...aLaVista, ...ofrecidos])]
        .filter((f) => Object.hasOwn(catalogo.futbolistas, f) && !yo.mejores[f] && !yo.tuvo.has(f) && !ocultos.get(jugador)?.has(f)));
      const agotados = {}; const lista = [];
      const color = (f) => rarezaJugador(catalogo.futbolistas[f]);
      for (const o of otros) {
        const ref = refFichaje(o.j);
        const pasan = (de, a) => de.libres.filter((f) => !a.mejores[f] && !ocultos.get(a.j)?.has(f)).map((f) => ({ id: f, color: color(f), mio: yo.valor(f), suyo: o.valor(f) }));
        const suyos = pasan(o, yo).filter((x) => conocidos.get(o.j)?.has(x.id)); const mios = pasan(yo, o);
        for (const x of suyos) if (o.agotados.has(x.id)) (agotados[x.id] ||= []).push(ref);
        const quiere = (de, para, f) => interes.some((x) => x.de === de && x.para === para && x.futbolista === f);
        const vistos = new Set(); let n = 0;
        const mutuos = mios.filter((m) => quiere(o.j, jugador, m.id)).flatMap((m) => suyos.filter((x) => quiere(jugador, o.j, x.id) && !cambioValido([m.color], [x.color])).map((x) => ({ da: m.id, pide: x.id, mutuo: true, gano: 99, gana: 99 })));
        for (const x of [...mutuos, ...cambiosBuenos(mios, suyos)]) {
          if (vistos.has(x.da) || vistos.has(x.pide)) continue;
          vistos.add(x.da).add(x.pide); lista.push({ ...x, ref }); n += 1;
          if (n >= 4) break;
        }
      }
      const usados = new Set(); const ideas = [];
      // Primero los que mejoran de verdad su once (los que interesan a los dos van siempre delante)
      const rango = (x) => (x.mutuo ? 2 : encajes[x.pide]?.mejora ? 1 : 0);
      for (const x of lista.sort((a, b) => rango(b) - rango(a) || Math.min(b.gano, b.gana) - Math.min(a.gano, a.gana))) {
        if (usados.has(x.da) || usados.has(x.pide)) continue;
        usados.add(x.da).add(x.pide); ideas.push({ ref: x.ref, da: x.da, pide: x.pide, mutuo: !!x.mutuo });
        if (ideas.length >= 5) break;
      }
      return { ideas, agotados, titulares: [...yo.titulares], encajes: Object.fromEntries(Object.entries(encajes).map(([f, { sube, ...x }]) => [f, x])) }; // eslint-disable-line no-unused-vars
    },
    /** Inicio (29 dic): próximos partidos, si está en alguna competición y el cromo del reto de hoy (solo existe con el reto terminado). */
    async inicio(jugador) {
      const hoy = semanaAhora().hoy;
      const [partidos, ligas, carrera, cromos] = await Promise.all([proximosPartidos(jugador), almacen.ligasDe(jugador), almacen.carreraDe(jugador), almacen.cromos(jugador)]);
      const c = cromos.filter((x) => (x.origen === 'reto' || !x.origen || x.origen === 'consuelo') && x.fecha === hoy).at(-1);
      // La tarjeta del resumen del año (1 ene): solo los primeros días y a quien ganó algún cromo ese año
      const resumen = hoy >= RESUMEN.abre && hoy <= RESUMEN.portada && cromos.some((x) => x.fecha <= RESUMEN.hasta) ? RESUMEN.anio : null;
      return { partidos, compite: !!(ligas.length || carrera), enLiga: ligas.length > 0, cromo: c ? cromoVista(await almacen.catalogo(), c) : null, ...(resumen ? { resumen } : {}) };
    },
    /**
     * Resumen del año (31 dic, resumenAnual.js): retos, cromos, partidos de liga y modo carrera de ese año. No se puede pedir
     * antes de que acabe. Las medallas las pide la pantalla con la vitrina, que concede las que faltan. Solo sale lo del
     * propio jugador: de los rivales, el nombre, el escudo y el marcador de partidos ya terminados.
     */
    async resumenAnual(jugador) {
      if (semanaAhora().hoy < RESUMEN.abre) throw new ErrorServicio('Tu resumen del año sale el 1 de enero', 'no_disponible', 403);
      const ahora = reloj();
      const [catalogo, todos, retos, puesto, ent, ligas] = await Promise.all([almacen.catalogo(), cromosAlbum(jugador),
        almacen.retosDeJugadores([jugador], RESUMEN.desde, RESUMEN.hasta), almacen.puestoAciertos(jugador, RESUMEN.desde, RESUMEN.hasta), entrenadorDe(jugador), almacen.ligasDe(jugador)]);
      const cromos = todos.filter((c) => (c.creado ? diaMadrid(c.creado) : c.fecha) <= RESUMEN.hasta);
      const mejores = coleccion(catalogo, cromos).sort((a, b) => b.atributos.media - a.atributos.media || a.nombre.localeCompare(b.nombre));
      const carta = (x) => (x && catalogo.futbolistas[x.id] ? mejores.find((c) => c.jugador === x.id) || cromoVista(catalogo, comoFichado(x.id, RESUMEN.hasta)) : null);

      const partidos = [];
      for (const l of ligas) {
        const suyos = (await almacen.jornadas(l.id)).filter((j) => sumaDias(j.semana, 6) <= RESUMEN.hasta && directoJornadaDe(j, ahora).terminado);
        for (const j of suyos) {
          const p = (j.partidos || []).find((x) => x.local === jugador || x.visitante === jugador);
          if (p) partidos.push({ semana: j.semana, liga: l, p, lado: p.local === jugador ? 'local' : 'visitante' });
        }
      }
      const liga = resumenPartidos(partidos.sort((a, b) => a.semana.localeCompare(b.semana)));
      if (liga) {
        for (const k of ['usado', 'goleador', 'asistente', 'mejorNota']) if (liga[k]) { const { id, bruta, ...x } = liga[k]; liga[k] = { ...x, cromo: carta(liga[k]) }; } // eslint-disable-line no-unused-vars
        for (const k of ['goleada', 'tropiezo']) {
          if (!liga[k]) continue;
          const { p, lado, liga: l, semana, mios, suyos } = liga[k];
          const escudos = Object.fromEntries((await miembrosDe(l.id)).map((m) => [m.jugador, m.escudo]));
          const e = conEscudosActuales(p, escudos).equipos;
          const equipo = (x) => ({ nombre: e[x].nombre, escudo: e[x].escudo });
          liga[k] = { yo: equipo(lado), rival: equipo(lado === 'local' ? 'visitante' : 'local'), mios, suyos, casa: lado === 'local', liga: l.nombre, fecha: sumaDias(semana, 6),
            goles: (p.goles || []).filter((g) => g.equipo === (k === 'goleada' ? lado : lado === 'local' ? 'visitante' : 'local')).map((g) => ({ minuto: g.minuto, autor: g.autor })) };
        }
        if (liga.tactica) liga.tactica = { ...liga.tactica, nombre: tacticaDe(liga.tactica.id).nombre };
      }
      return {
        anio: RESUMEN.anio, club: ent.creado ? { nombre: ent.club, colores: ent.colores, patron: ent.patron, siglas: ent.siglas, url: ent.escudoUrl } : null, mister: ent.nombre || null,
        retos: { ...resumenRetos(retos), puesto },
        cromos: { total: mejores.length, rarezas: Object.fromEntries(['bronce', 'plata', 'oro', 'leyenda'].map((x) => [x, mejores.filter((c) => c.rareza === x).length])), mejores: mejores.slice(0, 12) },
        liga, carrera: await carreraDelAnio(jugador),
      };
    },
    /** Lo que avisa en la barra y en el inicio: propuestas recibidas sin contestar. */
    async avisos(jugador) {
      const props = await propuestasAlDia(jugador);
      // «Me interesa» de otros en cromos suyos: cuántos y una huella (el aviso se va al verlos)
      const pedidos = (await almacen.interes(jugador)).filter((x) => x.para === jugador);
      const interes = pedidos.length ? { n: pedidos.length, clave: claveInteres(pedidos) } : null;
      // Ligas con la jornada en directo ahora (domingo de 20:00 a 20:05), para el aviso del inicio
      const s = semanaAhora();
      // (13 dic: con los partidos escalonados, la jornada de cada liga dura según su número de partidos)
      const enVivoAlgo = s.cerrada && directoDe(s.lunes, reloj(), MAX_PARTIDOS_JORNADA).enCurso;
      const directo = []; const previa = [];
      // De 19:00 a 20:00, la previa (5 dic)
      const enPrevia = s.cerrada && !s.jugada;
      if (enVivoAlgo || enPrevia) {
        for (const l of await almacen.ligasDe(jugador)) {
          if (!(l.estado === 'jugando' && l.inicio && l.inicio <= s.lunes && semanasEntre(l.inicio, s.lunes) < l.total)) continue;
          if (enPrevia) { previa.push({ id: l.id, nombre: l.nombre }); continue; }
          const n = Math.floor((await almacen.miembros(l.id)).length / 2);
          if (directoDe(s.lunes, reloj(), n).enCurso) directo.push({ id: l.id, nombre: l.nombre });
        }
      }
      // Copa (6 dic): el sorteo (esa semana) y la previa y el directo del miércoles
      const copa = [];
      for (const l of await almacen.ligasDe(jugador)) {
        if (!semanaDeCopa(l, s.lunes)) continue;
        let c = l.temporada ? await almacen.copa?.(l.id, l.temporada) : null;
        const miembros = await miembrosDe(l.id);
        // El sorteo se hace al consultar la liga: que no se escape el aviso (solo desde su lunes)
        if (!c && (planCopa(l, miembros.length)?.sorteo || '9') <= s.lunes) c = (await ponerAlDia(l)).copa;
        const a = copaAhora(c, miembros, jugador);
        if (a) copa.push({ id: l.id, nombre: l.nombre, ...a });
      }
      // Jugador de la semana con el sobre sin abrir (nunca durante el directo: aún no está decidido)
      const js = vistaJugadorSemana(await jugadoresSemanaAlDia(jugador));
      const jugadorSemana = js.pendientes.length && js.ultimo
        ? { nombre: js.ultimo.nombre, nota: js.ultimo.nota, pendientes: js.pendientes.length } : null;
      // Puntos de habilidad: por gastar (globo en «Mi equipo», tarjeta en el inicio) y lo que falta para el próximo
      const ent = await entrenadorDe(jugador, null, { conLigas: true });
      const entrenador = { creado: ent.creado, ganados: ent.puntos.ganados, disponibles: ent.puntos.disponibles, proximo: ent.puntos.proximo };
      // Sobres de premio (duelo de retos y quiniela exacta) sin abrir
      const porAbrir = (await premiosAlDia(jugador)).filter((p) => !p.sobreAbierto);
      const navidad = porAbrir.some((p) => p.datos?.navidad);
      const premios = porAbrir.length;
      const carrera = await avisoCarrera(jugador).catch(() => null);
      // Amistoso del viernes (24 dic): un reto recibido, la previa o el directo
      const am = await vistaAmistoso(jugador);
      const amistoso = am && (am.estado === 'previa' || am.estado === 'directo') ? { estado: am.estado, rival: am.rival.equipo }
        : am?.recibidos.length ? { estado: 'reto', rival: am.recibidos[0].equipo, retos: am.recibidos.length } : null;
      // Sin club (o con el club creado hoy) el reto es otro (28 dic): el inicio lo explica
      const retoLibre = almacen.retoLibre ? await almacen.retoLibre(jugador).catch(() => null) : null;
      return { retoLibre, carrera, amistoso, fichajes: props.filter((p) => p.para === jugador && p.estado === 'pendiente').length, interes, directo, previa, inicioJornada: enPrevia ? directoDe(s.lunes, reloj()).inicio : null, copa, jugadorSemana, entrenador, premios, navidad };
    },

    /** Amistoso del viernes: la vista de Mi equipo y los místers a los que se puede retar. */
    async amistoso(jugador) {
      const v = await vistaAmistoso(jugador);
      return v && { ...v, rivales: v.abierto ? (await rivalesAmistoso(jugador, v.semana)).map(({ id, ...m }) => m) : [] }; // eslint-disable-line no-unused-vars
    },
    /** Reta a un míster ({ ref }) o juega contra la IA ({ rival }, ver rivalIALimpio). `tactica`: la tuya, solo para ese partido. Sustituye al reto anterior. */
    async amistosoRetar(jugador, { ref = null, rival = null, tactica = null }) {
      const lunes = await plazoAmistoso(jugador);
      let para = null;
      if (ref) {
        const m = (await rivalesAmistoso(jugador, lunes)).find((x) => x.ref === ref);
        if (!m) throw new ErrorServicio('Ese míster ya no está disponible', 'sin_reto', 404);
        if (m.motivo === 'domingo') throw new ErrorServicio('Es tu rival del domingo: elige a otro', 'terminada', 409);
        para = m.id;
      }
      comprobarReto(await almacen.retarAmistoso(jugador, para, lunes, tacticaValida(tactica), para ? null : rivalIALimpio(rival)));
      return vistaAmistoso(jugador, { conOpciones: true });
    },
    async amistosoResponder(jugador, { id, acepta }) {
      const lunes = await plazoAmistoso(jugador);
      const reto = (await almacen.amistososDe(jugador, lunes)).find((x) => String(x.id) === String(id) && x.para === jugador);
      if (!reto) throw new ErrorServicio(ERRORES_AMISTOSO.no, 'terminada', 409);
      // Entre el reto y la respuesta, los cruces del domingo pueden haber cambiado
      if (acepta && (await rivalesDomingo(jugador, lunes)).has(reto.de)) throw new ErrorServicio('Ahora es tu rival del domingo: no podéis jugar un amistoso', 'terminada', 409);
      comprobarReto(await almacen.responderAmistoso(reto.id, jugador, !!acepta));
      return vistaAmistoso(jugador, { conOpciones: true });
    },
    /** Tu táctica solo para el amistoso (null = la de la semana). */
    async amistosoTactica(jugador, { tactica = null }) {
      comprobarReto(await almacen.tacticaAmistoso(jugador, await plazoAmistoso(jugador), tacticaValida(tactica)));
      return vistaAmistoso(jugador, { conOpciones: true });
    },
    /** Con la alineación de qué liga juegas el amistoso (con 2 o más). */
    async amistosoAlineacion(jugador, { liga }) {
      const lunes = await plazoAmistoso(jugador);
      const ligaId = ligaPedida(await ligasSemana(jugador, lunes), liga);
      const fila = await almacen.equipoGuardado(jugador, lunes);
      await guardarFila(jugador, lunes, { ...(fila || {}), porLiga: { ...(fila?.porLiga || { ligas: {} }), amistoso: ligaId } });
      return vistaAmistoso(jugador, { conOpciones: true });
    },
    async amistosoRetirar(jugador) {
      comprobarReto(await almacen.retirarAmistoso(jugador, await plazoAmistoso(jugador)));
      return vistaAmistoso(jugador, { conOpciones: true });
    },

    /**
     * Quiniela del domingo de una liga: { id, signo: G|E|P, mios?, suyos? }; hasta el cierre del domingo. Quien descansa
     * manda además `partido` (la clave de uno de los de su liga) y el signo y los goles son los del local.
     */
    async guardarQuiniela(jugador, { id, signo, mios, suyos, partido }) {
      const q = quinielaLimpia({ signo, mios: mios == null ? null : Number(mios), suyos: suyos == null ? null : Number(suyos) });
      if (!q) throw new ErrorServicio('Elige un resultado');
      const s = semanaAhora();
      if (s.cerrada) throw new ErrorServicio(`La quiniela se cerró a las ${HORA_LIMITE} del domingo`, 'terminada', 409);
      const rival = (await rivalesDe(jugador, s.lunes)).find((r) => String(r.ligaId) === String(id));
      if (!rival) throw new ErrorServicio('Esta semana no juegas en esa liga', 'sin_reto', 404);
      if (rival.descansa) {
        const elegido = rival.quiniela.partidos.find((p) => p.clave === partido);
        if (!elegido) throw new ErrorServicio('Elige un partido de la jornada');
        const local = (await almacen.miembros(rival.ligaId)).find((m) => refMiembro(rival.ligaId, m.jugador) === partido).jugador;
        await almacen.guardarQuiniela(rival.ligaId, jugador, s.lunes, { ...q, local });
        return { ...rival.quiniela, pronostico: { ...q, partido } };
      }
      await almacen.guardarQuiniela(rival.ligaId, jugador, s.lunes, q);
      return { pronostico: q, cerrada: false };
    },
    /** Premios (sobres del duelo de retos y de la quiniela exacta): pendientes y abiertos. */
    async premios(jugador) {
      const lista = await premiosAlDia(jugador);
      const vista = (p) => ({ tipo: p.tipo, clave: p.clave, sobreAbierto: !!p.sobreAbierto, liga: p.datos?.liga || null, semana: p.datos?.semana || null,
        puntos: p.datos?.puntos ?? null, marcador: p.datos?.marcador || null, empate: !!p.datos?.empate, numero: p.datos?.numero ?? null,
        motivo: p.datos?.motivo || null, rareza: p.datos?.rareza || null, navidad: !!p.datos?.navidad });
      const abiertos = lista.filter((p) => p.sobreAbierto).reverse().slice(0, 10);
      // 7 dic (diseño del usuario): el cromo que salió en cada sobre ya abierto
      let deCromo = () => null;
      if (abiertos.some((p) => p.sobreCromo)) {
        const [catalogo, cromos] = await Promise.all([almacen.catalogo(), almacen.cromos(jugador)]);
        const porId = new Map(cromos.map((c) => [String(c.id), c]));
        deCromo = (p) => { const c = porId.get(String(p.sobreCromo)); return c && catalogo.futbolistas[c.jugador] ? cromoVista(catalogo, c) : null; };
      }
      return { pendientes: lista.filter((p) => !p.sobreAbierto).map(vista),
        abiertos: abiertos.map((p) => ({ ...vista(p), cromo: deCromo(p), abierto: p.abiertoAt || null })) };
    },
    async abrirPremio(jugador, { tipo, clave }) {
      const lista = await premiosAlDia(jugador);
      const p = lista.find((x) => x.tipo === tipo && x.clave === clave && !x.sobreAbierto);
      if (!p) throw new ErrorServicio('Ese sobre ya está abierto', 'terminada', 409);
      const futbolista = await almacen.abrirPremio(jugador, tipo, clave);
      if (!futbolista) throw new ErrorServicio('No se ha podido abrir el sobre', 'servidor', 500);
      return { futbolista };
    },

    /** Jugador de la semana: el último, los sobres por abrir y el historial (galones). */
    async jugadorSemana(jugador) {
      const vista = vistaJugadorSemana(await jugadoresSemanaAlDia(jugador));
      // 7 dic (diseño del usuario): el partido del último, con los dos escudos y la jornada. Las filas guardadas no
      // lo traen, así que se busca en la jornada de esa semana de su liga (ya jugada: no destapa nada).
      const u = vista.ultimo;
      if (u?.ligaId) {
        try {
          const l0 = await almacen.liga(u.ligaId);
          if (l0) {
            const { jornadas } = await ponerAlDia(l0);
            const j = jornadas.find((x) => x.semana === u.semana);
            const p0 = (j?.partidos || []).find((x) => x.local === jugador || x.visitante === jugador);
            if (p0) {
              const p = conEscudosActuales(p0, Object.fromEntries((await miembrosDe(l0.id)).map((m) => [m.jugador, m.escudo])));
              const eq = (lado) => ({ nombre: p.equipos?.[lado]?.nombre || null, escudo: p.equipos?.[lado]?.escudo || null });
              u.partido = { jornada: j.numero || null, local: eq('local'), visitante: eq('visitante'),
                golesLocal: p.golesLocal, golesVisitante: p.golesVisitante, mio: p.local === jugador ? 'local' : 'visitante' };
            }
          }
        } catch { /* sin partido: la pantalla usa el texto de siempre */ }
      }
      if (u) delete u.ligaId;
      for (const x of vista.historial) delete x.ligaId;
      return vista;
    },
    /** Abre el sobre de regalo del jugador de la semana (el más antiguo sin abrir, o el de `semana`). */
    async abrirSobreSemana(jugador, { semana } = {}) {
      const js = vistaJugadorSemana(await jugadoresSemanaAlDia(jugador));
      const w = semana && js.pendientes.includes(String(semana)) ? String(semana) : js.pendientes[0];
      if (!w) throw new ErrorServicio('No tienes ningún sobre por abrir', 'limite', 409);
      const futbolista = await almacen.abrirSobreSemana(jugador, w);
      if (!futbolista) throw new ErrorServicio('No se ha podido abrir el sobre', 'servidor', 500);
      return { futbolista, semana: w, quedan: js.pendientes.length - 1 };
    },

    /**
     * Jornada en directo (o la repetición de una jugada). Mientras dura el directo solo llega lo que ha pasado hasta
     * el minuto en curso; terminada, el partido entero. numero = jornada de la temporada (sin él: la del directo o la última).
     */
    async directo(jugador, { id, numero, previa: conPrevia = false, copa: esCopa = false, amistoso = false }) {
      if (amistoso) return directoAmistoso(jugador, { conPrevia });
      const liga0 = await almacen.liga(id);
      const miembros = liga0 ? await miembrosDe(liga0.id) : [];
      if (!liga0 || !miembros.some((m) => m.jugador === jugador)) throw new ErrorServicio('No perteneces a esa liga', 'sin_reto', 404);
      if (esCopa) return directoCopa(jugador, liga0, miembros, { numero, conPrevia });
      const { liga, jornadas, directo } = await ponerAlDia(liga0);
      // De las 19:00 a las 20:00 del domingo: la previa de la jornada (aún sin simular)
      const sa = semanaAhora();
      if (!numero && !directo && sa.cerrada && !sa.jugada && liga.estado === 'jugando' && liga.inicio && liga.inicio <= sa.lunes) {
        const k = semanasEntre(liga.inicio, sa.lunes);
        if (k < liga.total) return previaJornada(jugador, liga, miembros, jornadas, sa.lunes, k);
      }
      const todas = [...jornadas, ...(directo ? [directo] : [])];
      const ultimaTemporada = Math.max(0, ...todas.map(temporadaDe));
      const j = numero ? todas.find((x) => x.numero === Number(numero) && temporadaDe(x) === ultimaTemporada)
        : directo || jornadas[jornadas.length - 1];
      if (!j) throw new ErrorServicio('Aún no se ha jugado ninguna jornada', 'sin_reto', 404);
      const ahora = reloj();
      const d = directoJornadaDe(j, ahora);
      const nombres = Object.fromEntries(miembros.map((m) => [m.jugador, m.equipo]));
      const escudosHoy = Object.fromEntries(miembros.map((m) => [m.jugador, m.escudo]));
      const minuto = d.terminado ? 90 : d.minuto;
      // Partidos escalonados (13 dic): cada uno con su hora, su estado y su minuto; los que aún no han empezado no
      // enseñan nada del partido (ni la táctica) y los terminados, ya enteros, aunque la jornada siga.
      const tiempos = j.partidos.map((p, i) => tiempoPartido(j, i, ahora));
      const charlasP = conPrevia ? await charlasDe(liga.id) : null;
      // Al pitido final, la charla de ese partido (si es el último tuyo y aún se puede dar o ya la diste)
      let charla = null;
      if (d.terminado && j !== directo && liga.estado === 'jugando') {
        const c = charlaDe(liga, moralEnLiga(liga, jornadas, jugador, await charlasDe(liga.id)));
        if (c && c.semana === j.semana) charla = c;
      }
      return {
        charla,
        liga: { id: liga.id, nombre: liga.nombre }, numero: j.numero, total: j.total || liga.total, semana: j.semana,
        inicio: d.inicio, fin: d.fin, descanso: descansoDe(j.semana), ahora: ahora.getTime(), enCurso: d.enCurso, terminado: d.terminado, minuto,
        descansa: j.descansa ? nombres[j.descansa] || null : null,
        partidos: (await Promise.all(j.partidos.map(async (p, i) => ({
          ...partidoDeJornada(conEscudosActuales(p, escudosHoy), jugador, d.terminado ? { ...tiempos[i], estado: 'final', minuto: 90 } : tiempos[i]),
          claves: { local: refMiembro(liga.id, p.local), visitante: refMiembro(liga.id, p.visitante) }, // para compartirlo (/p/…)
          ...(d.terminado || tiempos[i].estado === 'final' ? { cronicaRef: `l|${liga.id}|${j.semana}|${refMiembro(liga.id, p.local)}` } : {}),
          // La previa (estadio, público, crónica previa, místers) solo al entrar, no en cada sondeo
          ...(conPrevia ? { previa: await previaDe(liga, miembros, jornadas, j.semana, p.local, p.visitante,
            { numero: j.numero, total: j.total || liga.total, charlas: charlasP, condiciones: p.condiciones,
              onces: { local: p.equipos?.local?.jugadores, visitante: p.equipos?.visitante?.jugadores }, hora: horaDe(tiempos[i].inicio) }) } : {}),
        })))).sort((x, y) => x.turno - y.turno),
      };
    },
    /**
     * La jornada de hoy en todas las ligas del jugador, para seguirlas en una sola página (28 dic): [] fuera del domingo
     * desde las 19:00. Cada una con el formato de `directo` y solo lo que pinta esa página (sin alineaciones ni previas).
     */
    async directos(jugador) {
      const s = semanaAhora();
      if (!s.cerrada) return { ligas: [], cuantas: 0 };
      const enJuego = (await almacen.ligasDe(jugador)).filter((l) => l.inicio && l.inicio <= s.lunes && semanasEntre(l.inicio, s.lunes) < l.total);
      const equipo = (e) => ({ nombre: e?.nombre, escudo: e?.escudo || null });
      // Si una liga falla, las demás se siguen viendo
      const r = await Promise.allSettled(enJuego.map(async (l) => {
        const d = await acciones.directo(jugador, { id: l.id });
        if (d.semana !== s.lunes) return null;
        return {
          liga: { ...d.liga, escudo: urlImagen(l.escudoImg) }, numero: d.numero, total: d.total, semana: d.semana, previa: !!d.previa, terminado: d.terminado,
          inicio: d.inicio, fin: d.fin, descanso: d.descanso, ahora: d.ahora, descansa: d.descansa,
          partidos: d.partidos.map((p) => ({ mio: p.mio, turno: p.turno, inicio: p.inicio, fin: p.fin, estado: p.estado, completo: p.completo,
            goles: p.goles || [], hechos: p.hechos || [], golesLocal: p.golesLocal, golesVisitante: p.golesVisitante, claves: p.claves,
            equipos: { local: equipo(p.equipos?.local), visitante: equipo(p.equipos?.visitante) } })),
        };
      }));
      if (r.length && r.every((x) => x.status === 'rejected')) throw r[0].reason;
      return { ligas: r.map((x) => x.value).filter(Boolean), cuantas: enJuego.length }; // `cuantas`: también las que han fallado
    },
    /** Charla tras el partido: una por partido, hasta el domingo siguiente a las 19:00. Devuelve { charla, moral }. */
    async charla(jugador, { id, opcion }) {
      const liga0 = await almacen.liga(id);
      const miembros = liga0 ? await miembrosDe(liga0.id) : [];
      if (!liga0 || !miembros.some((m) => m.jugador === jugador)) throw new ErrorServicio('No perteneces a esa liga', 'sin_reto', 404);
      const { liga, jornadas } = await ponerAlDia(liga0);
      const charlas = await charlasDe(liga.id);
      const h = moralEnLiga(liga, jornadas, jugador, charlas);
      const c = charlaDe(liga, h);
      if (!c) throw new ErrorServicio('Ahora no hay ninguna charla pendiente', 'terminada', 409);
      if (c.elegida) throw new ErrorServicio('Ya hablaste con el vestuario después de ese partido', 'terminada', 409);
      if (!c.opciones.some((o) => o.id === opcion)) throw new ErrorServicio('Esa charla no está entre las opciones');
      const paso = h.pasos[h.pasos.length - 1];
      const ent = await entrenadorDe(jugador);
      const r = resolverCharla(opcion, { ...paso.contexto, moral: paso.tras }, ent.habilidades.vestuario || 0, `${liga.id}|${paso.semana}|${jugador}`);
      const guardada = await almacen.guardarCharla(liga.id, jugador, paso.semana, { opcion, efecto: r.efecto, reaccion: r.reaccion });
      if (!guardada) throw new ErrorServicio('Ya hablaste con el vestuario después de ese partido', 'terminada', 409);
      const h2 = moralEnLiga(liga, jornadas, jugador, await charlasDe(liga.id));
      return { charla: charlaDe(liga, h2), moral: vistaMoral(h2) };
    },
    /** Estado de un cromo suyo en el mercado: 'ofrecido', 'protegido' («no se cambia») o 'normal'. */
    async ofrecerCromo(jugador, { futbolista, estado }) {
      const id = String(futbolista || '');
      if (!['ofrecido', 'protegido', 'normal'].includes(estado)) throw new ErrorServicio('Actualiza la página para usar el mercado nuevo');
      if (estado !== 'normal' && !(await almacen.cromos(jugador)).some((c) => c.jugador === id)) throw new ErrorServicio('Ya no tienes ese cromo', 'limite', 409);
      await almacen.proteger(jugador, id, estado === 'protegido');
      if (estado === 'ofrecido') await almacen.ponerOferta(jugador, id); else await almacen.quitarOferta(jugador, id);
      return { ok: true, estado };
    },
    /** «Me interesa» en un cromo concreto de un compañero. */
    async interesCromo(jugador, { a, futbolista, si }) {
      const c = await companero(jugador, a); const id = String(futbolista || '');
      if (si === false) { await almacen.ponerInteres(jugador, c.id, id, false); return { ok: true, interesa: false }; }
      const [conocidos, suyos, mios, ocultos, protegidos, interes] = await Promise.all([conocidosDe(jugador), almacen.cromos(c.id), almacen.cromos(jugador), almacen.ocultos([jugador]), almacen.protegidos([c.id]), almacen.interes(jugador)]);
      if (!conocidos.get(c.id)?.has(id) || !copiaParaCambiar(suyos, id, semanaAhora().hoy) || mios.some((x) => x.jugador === id) || ocultos.get(jugador)?.has(id) || protegidos.some((x) => x.futbolista === id)) throw new ErrorServicio(NO_DISPONIBLE, 'limite', 409);
      if (interes.filter((x) => x.de === jugador).length >= MAX_INTERES) throw new ErrorServicio(`Ya tienes ${MAX_INTERES} cromos marcados: quita alguno`, 'limite', 409);
      await almacen.ponerInteres(jugador, c.id, id, true);
      return { ok: true, interesa: true };
    },
    /** «Busco», por tipo y nunca por nombre: { pos?, rareza?, pais? } lo añade y { quitar: id } lo quita. */
    async buscoCromo(jugador, { pos, rareza, pais, quitar }) {
      if (quitar) { await almacen.quitarBusco(jugador, quitar); return { ok: true }; }
      const catalogo = await almacen.catalogo();
      const x = { pos: ['POR', 'DEF', 'MC', 'DEL'].includes(pos) ? pos : null, rareza: ['bronce', 'plata', 'oro', 'leyenda'].includes(rareza) ? rareza : null,
        pais: pais && Object.values(catalogo.futbolistas).some((f) => f.nacionalidad?.pais === pais) ? String(pais) : null };
      if (!x.pos && !x.rareza && !x.pais) throw new ErrorServicio('Elige al menos una posición, un color o una selección');
      const mios = await almacen.buscos([jugador]);
      if (mios.some((b) => b.pos === x.pos && b.rareza === x.rareza && b.pais === x.pais)) throw new ErrorServicio('Ya lo estás buscando', 'limite', 409);
      if (mios.length >= MAX_BUSCO) throw new ErrorServicio(`Como mucho, ${MAX_BUSCO} búsquedas a la vez: quita una`, 'limite', 409);
      await almacen.ponerBusco(jugador, x);
      return { ok: true };
    },
    /** Los míos que podría recibir ese equipo (le faltan y no son de un reto suyo por jugar). */
    async opcionesFichaje(jugador, { a }) {
      const c = await companero(jugador, a);
      const [mios, suyos, ocultos, props] = await Promise.all([almacen.cromos(jugador), almacen.cromos(c.id), almacen.ocultos([c.id]), almacen.propuestas(c.id)]);
      const s = semanaAhora();
      const tiene = new Set(suyos.map((x) => x.jugador));
      return { mios: [...new Set(mios.map((x) => x.jugador))].filter((f) => !tiene.has(f) && !ocultos.get(c.id)?.has(f) && copiaParaCambiar(mios, f, s.hoy)),
        leCaben: Math.max(0, MAX_RECIBIDOS_SEMANA - recibidosSemana(props, c.id, s.lunes)) };
    },
    async proponerFichaje(jugador, { a, pide, da }) {
      if (!a || !Array.isArray(pide) || !Array.isArray(da)) throw new ErrorServicio('Actualiza la página para usar el mercado nuevo');
      const c = await companero(jugador, a);
      const pideIds = pide.slice(0, 9).map(String); const daIds = da.slice(0, 9).map(String);
      await comprobarCambio(jugador, c.id, pideIds, daIds);
      const pendientes = (await propuestasAlDia(jugador)).filter((p) => p.de === jugador && p.estado === 'pendiente');
      const igual = (x, y) => x.length === y.length && x.every((id) => y.includes(id));
      if (pendientes.some((p) => p.para === c.id && igual(p.pide, pideIds) && igual(p.da, daIds))) throw new ErrorServicio('Ya le has propuesto ese cambio', 'limite', 409);
      if (pendientes.length >= MAX_PENDIENTES) throw new ErrorServicio(`Tienes ${MAX_PENDIENTES} propuestas esperando respuesta: espera a que te contesten`, 'limite', 409);
      const id = await almacen.crearPropuesta({ de: jugador, para: c.id, liga: c.ligaId, pide: pideIds, da: daIds });
      const nombres = (l) => l.map(async (f) => (await almacen.catalogo()).futbolistas[f]?.nombre);
      return { ok: true, id, equipo: c.equipo, pide: await Promise.all(nombres(pideIds)), da: await Promise.all(nombres(daIds)) };
    },
    async responderFichaje(jugador, { propuesta, acepta }) {
      const p0 = await almacen.propuesta(propuesta);
      if (!p0 || p0.para !== jugador) throw new ErrorServicio('No tienes esa propuesta', 'sin_reto', 404);
      if (p0.estado !== 'pendiente') throw new ErrorServicio('Esa propuesta ya no está pendiente', 'terminada', 409);
      if (caducada(p0)) { await almacen.marcarPropuesta(p0.id, 'caducada'); throw new ErrorServicio('Esa propuesta ha caducado', 'terminada', 409); }
      if (!acepta) { await almacen.marcarPropuesta(p0.id, 'rechazada'); return { ok: true, estado: 'rechazada' }; }
      const s = semanaAhora();
      if (s.cerrada) throw new ErrorServicio(`Desde las ${HORA_LIMITE} del domingo hasta el lunes no se cierran fichajes: se está jugando la jornada`, 'limite', 409);
      if (!(await companerosDe(jugador)).has(p0.de)) { await almacen.marcarPropuesta(p0.id, 'cancelada'); throw new ErrorServicio('Ese equipo ya no está en tus ligas', 'limite', 409); }
      let copiasCambio;
      try { copiasCambio = await comprobarCambio(p0.de, jugador, p0.pide, p0.da, { aceptando: true }); } catch (e) {
        if (e?.tipo === 'terminada' && /ya no tiene/.test(e.message)) await almacen.marcarPropuesta(p0.id, 'cancelada');
        throw e;
      }
      await alDiaAntesDeCambiar(p0.de, s); await alDiaAntesDeCambiar(jugador, s);
      await almacen.cerrarFichaje(p0.id, { ...copiasCambio, max: MAX_RECIBIDOS_SEMANA });
      return { ok: true, estado: 'aceptada' };
    },
    async cancelarFichaje(jugador, { propuesta }) {
      const p0 = await almacen.propuesta(propuesta);
      if (!p0 || p0.de !== jugador) throw new ErrorServicio('No tienes esa propuesta', 'sin_reto', 404);
      if (p0.estado !== 'pendiente') throw new ErrorServicio('Esa propuesta ya no está pendiente', 'terminada', 409);
      await almacen.marcarPropuesta(p0.id, 'cancelada');
      return { ok: true, estado: 'cancelada' };
    },

    // ── Reciclaje de repetidos (5 dic): 1, 2 o 3 sobrantes por un cromo nuevo ──
    async reciclaje(jugador) {
      const catalogo = await almacen.catalogo();
      const s = semanaAhora();
      const usados = await reciclajesSemana(jugador, s.lunes);
      const lista = reciclables(await almacen.cromos(jugador)).filter((x) => catalogo.futbolistas[x.cromo.jugador])
        .map((x) => ({ id: String(x.cromo.id), tipo: x.tipo, ultimo: x.ultimo, cromo: cromoVista(catalogo, x.cromo) }))
        .sort((a, b) => Number(a.tipo === 'consuelo') - Number(b.tipo === 'consuelo') || a.cromo.nombre.localeCompare(b.cromo.nombre));
      return { limite: { usados, max: MAX_RECICLAJES_SEMANA }, cerrado: !!s.cerrada, hora: HORA_LIMITE, maxEntrega: MAX_ENTREGA, premios: PREMIO_RECICLAJE, reciclables: lista };
    },
    async reciclar(jugador, { cromos: ids }) {
      const elegidos = [...new Set((Array.isArray(ids) ? ids : []).map(String))];
      if (!elegidos.length || elegidos.length > MAX_ENTREGA) throw new ErrorServicio(`Elige de 1 a ${MAX_ENTREGA} cromos`);
      const s = semanaAhora();
      if (s.cerrada) throw new ErrorServicio(`Desde las ${HORA_LIMITE} del domingo hasta el lunes no se puede reciclar: se está jugando la jornada`, 'terminada', 409);
      if (await reciclajesSemana(jugador, s.lunes) >= MAX_RECICLAJES_SEMANA) throw new ErrorServicio(`Ya has reciclado ${MAX_RECICLAJES_SEMANA} veces esta semana`, 'limite', 409);
      const catalogo = await almacen.catalogo();
      const validos = new Map(reciclables(await almacen.cromos(jugador)).map((x) => [String(x.cromo.id), x.cromo]));
      const entregados = elegidos.map((id) => validos.get(id));
      if (entregados.some((c) => !c)) throw new ErrorServicio('Alguno de esos cromos ya no se puede reciclar', 'terminada', 409);
      const rareza = rarezaReciclaje(entregados.map((c) => rarezaJugador(catalogo.futbolistas[c.jugador])));
      const futbolista = await almacen.reciclar(jugador, elegidos, rareza);
      if (!futbolista) throw new ErrorServicio('No se ha podido reciclar', 'servidor', 500);
      return { futbolista, rareza };
    },

    async ligas(jugador) {
      const out = [];
      const previas = [];
      for (const l0 of await almacen.ligasDe(jugador)) {
        const { liga: l, jornadas, directo, copa } = await ponerAlDia(l0);
        previas.push({ liga: l, jornadas });
        const miembros = await miembrosDe(l.id);
        const copaHoy = copaAhora(copa, miembros, jugador);
        const { tabla, deEsta } = tablaTemporada(l, miembros, jornadas);
        const yo = tabla.find((x) => x.id === jugador);
        out.push({
          id: l.id, nombre: l.nombre, codigo: l.codigo, escudo: urlImagen(l.escudoImg), equipos: miembros.length, posicion: l.estado === 'inscripcion' ? null : yo?.posicion || null,
          puntos: yo?.pts || 0, estado: l.estado, temporada: l.temporada, jornada: deEsta.length, total: l.total,
          // Para no destripar el resultado: semana de la última jornada jugada y si hay una en directo ahora
          ultimaSemana: deEsta[deEsta.length - 1]?.semana || null, enDirecto: !!directo,
          // Cuándo empieza la próxima jornada (nada si la temporada no está en juego o ya se jugó la última)
          proxima: l.estado === 'jugando' && l.inicio && deEsta.length < l.total ? cierreDe(sumarSemanas(l.inicio, deEsta.length)).getTime() : null,
          copa: copaHoy ? { estado: copaHoy.estado, ronda: copaHoy.ronda, mio: copaHoy.mio, local: copaHoy.local } : null,
          enPrevia: !directo && (() => { const sp = semanaAhora(); return sp.cerrada && !sp.jugada && l.estado === 'jugando' && !!l.inicio && l.inicio <= sp.lunes && semanasEntre(l.inicio, sp.lunes) < l.total; })(),
        });
      }
      await jugadoresSemanaAlDia(jugador, previas); // deja guardado el jugador de la semana (para el aviso del inicio)
      return out;
    },
    // ── Modo carrera (7 dic, rama `carrera`; lógica pura en carrera.js) ──
    // Cada participante es un futbolista de un club de amigos (hasta 16). Gana puntos con los retos desde que entra
    // (como el duelo) y los gasta en mejorar sus atributos. Un club por persona; manda el creador (capitán).
    async carrera(jugador) { return vistaCarrera(jugador); },
    /** Lo justo del club de la carrera para su tarjeta de Mis ligas (28 dic); `null` sin club. */
    async carreraResumen(jugador) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) return null;
      const al = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
      const c = al.club;
      const liga = vistaLigaCarrera(c, cd.futbolistas, al, jugador);
      const yo = liga?.clasificacion.find((x) => x.soyYo);
      return {
        nombre: c.nombre, estado: c.estado, temporada: c.temporada, division: DIVISIONES[divisionesClub(c).actual], jugadores: cd.futbolistas.length,
        escudo: { siglas: siglasDe(c.nombre), colores: c.colores, patron: c.patron || 'liso', nombre: c.nombre, url: urlImagen(c.escudoImg) },
        jornada: liga?.jugadas || 0, total: liga?.total || null, posicion: yo?.posicion || null, puntos: yo?.pts || 0,
        enDirecto: !!liga?.enJuego, proxima: c.estado === 'jugando' ? liga?.proxima?.hora || null : null,
      };
    },
    async crearCarrera(jugador, { club = {}, futbolista = {} } = {}) {
      if (await almacen.carreraDe(jugador)) throw new ErrorServicio('Ya juegas en un club de la carrera', 'limite', 409);
      const nombre = nombreClubLimpio(club.nombre);
      if (nombre.length < 3) throw new ErrorServicio('Ponle un nombre al club (mínimo 3 letras)', 'vacio');
      const { colores, patron } = perfilLimpio({ nombre: 'x', club: nombre, colores: club.colores, patron: club.patron });
      const f = futbolistaLimpio(futbolista);
      if (f.nombre.length < 2) throw new ErrorServicio('Ponle un nombre a tu futbolista', 'vacio');
      const avatar = avatarEntrenadorLimpio(futbolista.avatar);
      for (let i = 0; i < 5; i += 1) {
        const codigo = codigoLiga();
        if (!(await almacen.carreraPorCodigo(codigo))) {
          const reparto = f.reparto || repartoAuto(f.posicion); // sin repartir, el reparto según su posición
          await almacen.crearCarrera(jugador, { codigo, nombre, colores, patron }, { ...f, avatar, reparto, mejoras: reparto });
          return vistaCarrera(jugador);
        }
      }
      throw new ErrorServicio('No se ha podido crear el club, inténtalo otra vez');
    },
    async unirseCarrera(jugador, { codigo, futbolista = {} } = {}) {
      if (await almacen.carreraDe(jugador)) throw new ErrorServicio('Ya juegas en un club de la carrera', 'limite', 409);
      const c = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      const club = await almacen.carreraPorCodigo(c);
      if (!club) throw new ErrorServicio('No hay ningún club con ese código', 'sin_reto', 404);
      const { futbolistas } = await almacen.carreraClub(club.id);
      if (futbolistas.length >= MAX_PLANTILLA) throw new ErrorServicio(`Ese club ya está completo (${MAX_PLANTILLA} jugadores)`, 'limite', 409);
      const f = futbolistaLimpio(futbolista);
      if (f.nombre.length < 2) throw new ErrorServicio('Ponle un nombre a tu futbolista', 'vacio');
      const reparto = f.reparto || repartoAuto(f.posicion);
      await almacen.unirseCarrera(club.id, jugador, { ...f, avatar: avatarEntrenadorLimpio(futbolista.avatar), reparto, mejoras: reparto });
      return vistaCarrera(jugador);
    },
    /** Club por código, para la invitación: solo nombre, escudo y plazas (antes de unirse). */
    async carreraInvitacion(jugador, { codigo }) {
      const c = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      const club = await almacen.carreraPorCodigo(c);
      if (!club) throw new ErrorServicio('No hay ningún club con ese código', 'sin_reto', 404);
      const { futbolistas } = await almacen.carreraClub(club.id);
      const ocupadas = Object.fromEntries(POSICIONES.map((p) => [p, futbolistas.filter((f) => f.posicion === p).length]));
      return { nombre: club.nombre, codigo: club.codigo, plazas: futbolistas.length, max: MAX_PLANTILLA, ocupadas,
        escudo: { siglas: siglasDe(club.nombre), colores: club.colores, patron: club.patron || 'liso', nombre: club.nombre, url: urlImagen(club.escudoImg) } };
    },
    async guardarFutbolistaCarrera(jugador, datos = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      const yo = cd.futbolistas.find((x) => x.jugador === jugador);
      const f = futbolistaLimpio({ nombre: datos.nombre ?? yo.nombre, posicion: datos.posicion ?? yo.posicion, secundaria: 'secundaria' in datos ? datos.secundaria : yo.secundaria, pie: datos.pie ?? yo.pie, pais: datos.pais ?? yo.pais });
      // El país, como la posición, solo entre temporadas (si no, se cambiaría a uno más fácil justo antes del parón)
      if ((yo.pais || null) && f.pais !== yo.pais && cd.club.estado === 'jugando') throw new ErrorServicio('El país solo se puede cambiar entre temporadas', 'limite', 409);
      if (f.nombre.length < 2) throw new ErrorServicio('Ponle un nombre a tu futbolista', 'vacio');
      // La posición solo se cambia entre temporadas (decidido con el usuario); lo mejorado se conserva
      if ((f.posicion !== yo.posicion || (f.secundaria || null) !== (yo.secundaria || null)) && cd.club.estado === 'jugando') throw new ErrorServicio('La posición solo se puede cambiar entre temporadas', 'limite', 409);
      const avatar = 'avatar' in datos ? avatarEntrenadorLimpio(datos.avatar) : yo.avatar;
      // El reparto inicial (8 dic) se puede rehacer hasta que arranca la primera liga: se quita el de antes y se pone el nuevo
      let extra = {};
      if (cd.club.estado === 'inscripcion' && ('reparto' in datos || f.posicion !== yo.posicion)) {
        const nuevo = ('reparto' in datos ? repartoValido(f.posicion, datos.reparto) : null)
          || (f.posicion === yo.posicion && yo.reparto && repartoValido(f.posicion, yo.reparto)) || repartoAuto(f.posicion);
        if ('reparto' in datos && !repartoValido(f.posicion, datos.reparto)) throw new ErrorServicio('Ese reparto no vale: revisa los puntos', 'vacio');
        const mejoras = { ...(yo.mejoras || {}) };
        for (const [a, n] of Object.entries(yo.reparto || {})) mejoras[a] = Math.max(0, (mejoras[a] || 0) - n);
        for (const [a, n] of Object.entries(nuevo)) mejoras[a] = (mejoras[a] || 0) + n;
        extra = { reparto: nuevo, mejoras };
      } else if ('reparto' in datos && JSON.stringify(repartoValido(f.posicion, datos.reparto)) !== JSON.stringify(yo.reparto || null)) {
        throw new ErrorServicio('El reparto inicial solo se puede cambiar antes de arrancar la primera liga', 'limite', 409);
      }
      await almacen.guardarFutbolistaCarrera(jugador, { ...f, avatar, ...extra });
      return vistaCarrera(jugador);
    },
    /** Elegir las habilidades especiales (7 dic): huecos libres cuando quiera; cambiar las elegidas, solo entre temporadas. */
    async habilidadesCarrera(jugador, { especiales } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      const yo = cd.futbolistas.find((x) => x.jugador === jugador);
      const ref = refMiembro(`c${cd.club.id}`, jugador);
      const a = atributosCarrera(yo.posicion, yo.mejoras); const fichas = fichasDe(trofeosDe(cd.club.palmares, ref));
      const v = validarElegidas(yo.posicion, a, especiales, fichas);
      if (v.error) throw new ErrorServicio(v.error, 'vacio');
      if (cd.club.estado === 'jugando' && Array.isArray(yo.especiales)) {
        const antes = habilidadesDe(yo.posicion, a, yo.especiales, fichas).activas.map((x) => x.efecto);
        if (antes.some((e) => !v.lista.includes(e))) throw new ErrorServicio('Las habilidades elegidas solo se cambian entre temporadas; ahora solo puedes llenar huecos libres', 'limite', 409);
      }
      await almacen.guardarHabilidadesCarrera(jugador, v.lista);
      return vistaCarrera(jugador);
    },
    async mejorarCarrera(jugador, { atributo, cuantos = 1 } = {}) {
      if (!ATRIBUTOS.includes(atributo)) throw new ErrorServicio('Atributo no válido', 'vacio');
      const n = Math.min(10, Math.max(1, Math.floor(Number(cuantos) || 1)));
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      const yo = cd.futbolistas.find((x) => x.jugador === jugador);
      const actual = atributosCarrera(yo.posicion, yo.mejoras)[atributo];
      if (actual >= MAX_ATRIBUTO) throw new ErrorServicio('Ese atributo ya está al máximo', 'limite', 409);
      const sube = Math.min(n, MAX_ATRIBUTO - actual);
      const coste = gastoMejora(yo.posicion, yo.mejoras, atributo, sube);
      const hoy = diaMadrid(reloj().toISOString());
      const ganados = puntosCarrera(await almacen.retosDeJugadores([jugador], desdeCarrera(yo), hoy)).total;
      const gastados = Number(yo.gastados) || 0;
      if (ganados - gastados < coste) throw new ErrorServicio(`Te faltan ${coste - (ganados - gastados)} puntos`, 'limite', 409);
      const mejoras = { ...(yo.mejoras || {}), [atributo]: ((yo.mejoras || {})[atributo] || 0) + sube };
      const ok = await almacen.mejorarCarrera(jugador, mejoras, gastados, gastados + coste);
      if (!ok) throw new ErrorServicio('Se ha cruzado con otro cambio: inténtalo otra vez', 'servidor', 409);
      return vistaCarrera(jugador);
    },

    /** El capitán empieza la temporada: 9 rivales nuevos y la primera jornada el próximo día de partido (uno por semana). */
    async empezarCarrera(jugador) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      const { club } = cd;
      if (club.capitan !== jugador) throw new ErrorServicio('Solo el capitán puede empezar la temporada', 'limite', 403);
      if (club.estado === 'jugando') throw new ErrorServicio('La temporada ya está en juego', 'limite', 409);
      const temporada = club.estado === 'terminada' ? (club.temporada || 1) + 1 : (club.temporada || 1);
      const inicio = primeraFecha(reloj());
      // La categoría sale del palmarés (la siguiente de la última temporada); los rivales, de esa categoría
      const division = club.estado === 'terminada' ? divisionesClub(club).proxima : divisionesClub(club).actual;
      const rivales = generarRivales(`${club.id}|${temporada}`, division === DIVISION_INICIAL ? undefined : division);
      await almacen.actualizarCarreraClub(club.id, { estado: 'jugando', temporada, inicio, rivales, plan: club.plan || { formacion: '4-4-2', tactica: 'equilibrada', puestos: [], roles: [] } });
      return vistaCarrera(jugador);
    },
    /** Amistoso de pretemporada (7 dic, a petición del usuario): el capitán prueba la alineación contra un rival del
     * nivel que elija, al momento. No cuenta para nada (ni tarjetas ni lesiones); los momentos los decide el estilo. */
    async amistosoCarrera(jugador, { nivel = 'medio' } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      const { futbolistas } = cd;
      const club = await cerrarAmistoso(cd.club, futbolistas);
      if (club.capitan !== jugador) throw new ErrorServicio('Los amistosos los organiza el capitán', 'limite', 403);
      if (club.estado === 'jugando') throw new ErrorServicio('Los amistosos son de pretemporada: con la liga en juego, no', 'limite', 409);
      if (amistosoVivo(club)) throw new ErrorServicio('Ya hay un amistoso convocado: jugadlo antes de organizar otro', 'limite', 409);
      const hoy = diaMadrid(reloj().toISOString());
      const lista = club.amistosos || [];
      if (lista.filter((a) => diaMadrid(a.fecha) === hoy).length >= MAX_AMISTOSOS_DIA) throw new ErrorServicio(`Como mucho ${MAX_AMISTOSOS_DIA} amistosos al día`, 'limite', 429);
      const niv = NIVELES_AMISTOSO.includes(nivel) ? nivel : 'medio';
      const n = (lista[0]?.n || 0) + 1;
      const sem = `carrera|${club.id}|amistoso|${n}`;
      const rival = { ...generarRivales(sem)[n % (EQUIPOS_LIGA_C - 1)], nivel: niv, id: 'amistoso' };
      const humanos = humanosCarrera(club, futbolistas);
      const fc = fichaClub(club, humanos, club.plan, 0, { numero: 1, semilla: sem });
      const fr = fichaRival(rival, 0, 1, sem);
      const pend = { local: 'club', visitante: 'amistoso', fichas: { local: fc, visitante: fr }, semilla: sem,
        condiciones: { clima: climaDe(`c${club.id}`, hoy) }, momentos: momentosJornada(sem, 1, humanos) };
      // Empieza a los 2 minutos (redondeado al minuto siguiente) para que dé tiempo a entrar a todos
      const inicio = Math.ceil((reloj().getTime() + ESPERA_AMISTOSO_MS) / 60000) * 60000;
      const amistosos = [{ n, fecha: reloj().toISOString(), inicio, nivel: niv, rival: { nombre: rival.nombre, escudo: escudoCarrera(rival) }, pend }, ...lista].slice(0, 6);
      await almacen.actualizarCarreraClub(club.id, { amistosos });
      return { ...(await vistaCarrera(jugador)), jugado: n };
    },
    // ── Gestión del club (7 dic, a petición del usuario) ──
    /** Salir del club. El capitán solo puede salir si es el último (el club se borra) o tras pasar la capitanía. */
    async salirCarrera(jugador) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('No juegas en ningún club de la carrera', 'sin_reto', 404);
      const { club, futbolistas } = cd;
      if (club.capitan === jugador) {
        if (futbolistas.length > 1) throw new ErrorServicio('Antes de irte, pasa la capitanía a otro jugador', 'limite', 409);
        await almacen.borrarCarreraClub(club.id);
      } else await almacen.salirCarrera(jugador);
      return vistaCarrera(jugador);
    },
    /** El capitán echa a un jugador del club (por su ref). */
    async echarCarrera(jugador, { ref } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('No juegas en ningún club de la carrera', 'sin_reto', 404);
      if (cd.club.capitan !== jugador) throw new ErrorServicio('Solo el capitán puede quitar a alguien del club', 'limite', 403);
      const x = humanosCarrera(cd.club, cd.futbolistas).find((h) => h.ref === ref);
      if (!x) throw new ErrorServicio('Ese jugador ya no está en el club', 'sin_reto', 404);
      if (x.jugador === jugador) throw new ErrorServicio('No puedes quitarte a ti mismo: usa «Salir del club»', 'limite', 409);
      await almacen.salirCarrera(x.jugador);
      return vistaCarrera(jugador);
    },
    /** El capitán pasa la capitanía a otro jugador del club. */
    async capitanCarrera(jugador, { ref } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('No juegas en ningún club de la carrera', 'sin_reto', 404);
      if (cd.club.capitan !== jugador) throw new ErrorServicio('Solo el capitán puede pasar la capitanía', 'limite', 403);
      const x = humanosCarrera(cd.club, cd.futbolistas).find((h) => h.ref === ref);
      if (!x || x.jugador === jugador) throw new ErrorServicio('Elige a otro jugador del club', 'vacio');
      await almacen.actualizarCarreraClub(cd.club.id, { capitan: x.jugador });
      return vistaCarrera(jugador);
    },
    /** Escudo del club (imagen subida, como el de la liga de cromos); solo el capitán. null = quitarlo. */
    // ── Avisos al móvil (13 dic, a petición del usuario: «avisar antes de los partidos») ──
    async pushSuscribir(jugador, { suscripcion, tipos } = {}) {
      const e = suscripcion?.endpoint; const k = suscripcion?.keys || {};
      const valido = (t, max) => typeof t === 'string' && t.length > 0 && t.length <= max;
      if (!valido(e, 1000) || !/^https:\/\//.test(e) || !valido(k.p256dh, 200) || !valido(k.auth, 100)) throw new ErrorServicio('Suscripción no válida', 'vacio', 400);
      const t = tiposAvisoLimpios(tipos);
      await almacen.guardarPush(jugador, { endpoint: e, p256dh: k.p256dh, auth: k.auth, tipos: t });
      return { ok: true, tipos: t ?? (await almacen.tiposPush(e, jugador)) ?? null };
    },
    /** Qué avisos quiere este navegador (Ajustes): { registrada, tipos } con tipos = lista (todos si no eligió). */
    async pushEstado(jugador, { endpoint } = {}) {
      if (typeof endpoint !== 'string' || !endpoint) return { registrada: false, tipos: [] };
      const t = await almacen.tiposPush(endpoint, jugador);
      return t === undefined ? { registrada: false, tipos: [] } : { registrada: true, tipos: t ?? IDS_AVISO };
    },
    async pushTipos(jugador, { endpoint, tipos } = {}) {
      const t = tiposAvisoLimpios(tipos);
      if (typeof endpoint !== 'string' || !endpoint || !t) throw new ErrorServicio('Datos no válidos', 'vacio', 400);
      if (!(await almacen.guardarTiposPush(endpoint, jugador, t))) throw new ErrorServicio('Este navegador no tiene los avisos activados', 'sin_reto', 404);
      return { ok: true, tipos: t };
    },
    async pushBaja(jugador, { endpoint } = {}) {
      if (typeof endpoint === 'string' && endpoint) await almacen.borrarPush(endpoint, jugador);
      return { ok: true };
    },
    /**
     * Avisos que tocan ahora (los llama la tarea programada cada 10 minutos; `api/cron/avisos.js` los manda y no
     * repite ninguno gracias a su `clave`). Ventanas en hora de Madrid, anchas por si el reloj se retrasa:
     * - modo carrera, el día de partido: 19:45-20:50 «Hoy juega… a las 21:00» (con los momentos que te faltan o tu
     *   baja) y 20:50-21:15 «¡Empieza el directo!»;
     * - liga de cromos, el domingo de jornada: 17:45-18:55 «Las alineaciones se cierran a las 19:00», 19:45-20:05
     *   «La jornada empieza a las 20:00» (con la hora de tu partido) y, desde 3 minutos antes de que empiece tu partido
     *   hasta que acaba, «¡Empieza tu partido!» con el enlace a su página (13 dic: partidos escalonados).
     * → [{ jugador, tipo (de TIPOS_AVISO), clave, titulo, cuerpo, url }]
     */
    async avisosPush() {
      const ahora = reloj();
      const hoy = diaMadrid(ahora.toISOString());
      const [hh, mm] = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ahora).split(':').map(Number);
      const min = hh * 60 + mm;
      const entre = (a, b) => min >= a && min < b;
      const out = [];
      // Modo carrera
      const previa = entre(19 * 60 + 45, 20 * 60 + 50); const directo = entre(20 * 60 + 50, 21 * 60 + 15);
      if ((previa || directo) && almacen.carrerasJugando) {
        for (const id of await almacen.carrerasJugando()) {
          const cd = await almacen.carreraClub(id);
          if (!cd?.club?.inicio) continue;
          const numero = fechasTemporada(cd.club.inicio, JORNADAS_CARRERA).indexOf(hoy) + 1;
          if (!numero) continue;
          const club = cd.club.nombre;
          let al = null;
          for (const f of cd.futbolistas) {
            if (directo) {
              out.push({ jugador: f.jugador, tipo: 'carrera-directo', clave: `carrera-directo|${hoy}|${f.jugador}`, titulo: `¡Empieza el directo de ${club}!`,
                cuerpo: `Jornada ${numero}: entra para decidir tus momentos clave en vivo.`, url: '/#/carrera/directo' });
              continue;
            }
            let cuerpo = 'A las 21:00, partido en directo. ¡No te lo pierdas!';
            try {
              al = al || await ponerAlDiaCarrera(cd.club, cd.futbolistas);
              const dec = await decisionesCarrera(al.club, cd.futbolistas, al, f.jugador);
              const faltan = (dec?.momentos || []).filter((m) => !m.opcion && !m.cerrado).length;
              if (dec) cuerpo = dec.baja ? 'Esta vez no juegas, pero puedes seguirlo en directo a las 21:00.'
                : faltan ? `Te ${faltan === 1 ? 'queda 1 momento clave' : `quedan ${faltan} momentos clave`} por decidir antes de las 21:00.`
                  : 'Tus momentos clave están decididos. A las 21:00, directo.';
            } catch { /* el aviso sale igual, con el texto general */ }
            out.push({ jugador: f.jugador, tipo: 'carrera-previa', clave: `carrera-previa|${hoy}|${f.jugador}`, titulo: `Hoy juega ${club} a las 21:00`, cuerpo, url: '/#/carrera/partido' });
          }
        }
      }
      // Liga de cromos (domingo). Desde el 13 dic los partidos van uno detrás de otro (13 dic): el aviso de la jornada
      // sale un poco antes de las 20:00 y, además, cada míster recibe otro cuando empieza su partido, con su enlace.
      const domingo = new Date(`${hoy}T12:00:00Z`).getUTCDay() === 0;
      const cierre = entre(17 * 60 + 45, 18 * 60 + 55); const jornada = entre(19 * 60 + 45, 20 * 60 + 5);
      const partidosLiga = entre(19 * 60 + 45, 21 * 60 + 5);
      if (domingo && (cierre || partidosLiga) && almacen.ligasJugando) {
        const lunes = lunesDe(hoy); const vistos = new Set();
        for (const l of await almacen.ligasJugando()) {
          if (!l.inicio || !l.total) continue;
          const k = semanasEntre(l.inicio, lunes);
          if (k < 0 || k >= l.total) continue;
          if (cierre) {
            for (const m of await almacen.miembros(l.id)) {
              if (vistos.has(m.jugador)) continue;
              vistos.add(m.jugador);
              out.push({ jugador: m.jugador, tipo: 'liga-cierre', clave: `liga-cierre|${hoy}|${m.jugador}`, titulo: 'Las alineaciones se cierran a las 19:00', cuerpo: 'Revisa tu once, la táctica y la quiniela para la jornada de esta noche.', url: '/#/equipo' });
            }
            continue;
          }
          // Los mismos cruces y el mismo orden que la previa y el directo
          const miembros = await miembrosDe(l.id);
          const presentes = miembros.filter((m) => String(m.unido).slice(0, 10) <= domingoDe(lunes));
          const { partidos } = emparejar(presentes.map((m) => m.jugador), k);
          const nombre = (x) => presentes.find((m) => m.jugador === x)?.equipo || 'Equipo';
          for (const [i, [a, b]] of partidos.entries()) {
            const t = partidoEnJornada(lunes, await turnoEnLiga(l, lunes, i, partidos.length, k), ahora);
            const hora = horaDe(t.inicio);
            const url = `/#/directo/${l.id}/vivo/${encodeURIComponent(nombre(a))}`;
            for (const x of [a, b]) {
              if (jornada && !vistos.has(x)) {
                vistos.add(x);
                out.push({ jugador: x, tipo: 'liga-directo', clave: `liga-directo|${hoy}|${x}`, titulo: 'La jornada empieza a las 20:00',
                  cuerpo: partidos.length > 1 && lunes >= ESCALONADO_DESDE
                    ? `${l.nombre}: un partido detrás de otro, para verlos todos. El tuyo, ${nombre(a)} - ${nombre(b)}, a las ${hora}.`
                    : `${l.nombre}: ${nombre(a)} - ${nombre(b)} en directo a las ${hora}.`, url: `/#/directo/${l.id}` });
              }
              // Empieza tu partido: desde 3 minutos antes hasta que termina (por si el reloj llega tarde)
              if (lunes >= ESCALONADO_DESDE && ahora.getTime() >= t.inicio - 3 * 60000 && ahora.getTime() < t.fin) {
                const yaEmpezo = ahora.getTime() >= t.inicio;
                out.push({ jugador: x, tipo: 'liga-partido', clave: `liga-partido|${hoy}|${l.id}|${x}`,
                  titulo: yaEmpezo ? '¡Empieza tu partido!' : `Tu partido empieza a las ${hora}`,
                  cuerpo: `${nombre(a)} - ${nombre(b)} · ${l.nombre}. Entra a verlo en directo.`, url });
              }
            }
          }
        }
      }
      return out;
    },

    async escudoCarrera(jugador, { imagen } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('No juegas en ningún club de la carrera', 'sin_reto', 404);
      if (cd.club.capitan !== jugador) throw new ErrorServicio('Solo el capitán puede cambiar el escudo', 'limite', 403);
      const clave = imagen == null ? null : await guardarImagenValida(jugador, imagen);
      await almacen.actualizarCarreraClub(cd.club.id, { escudoImg: clave });
      return vistaCarrera(jugador);
    },

    /** Pizarra del capitán: formación, táctica, quién juega en cada sitio (refs; null = automático) y roles. */
    async planCarrera(jugador, { formacion, tactica, puestos, roles, lanzador, planB } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      const { club, futbolistas } = cd;
      if (club.capitan !== jugador) throw new ErrorServicio('Solo el capitán decide la alineación', 'limite', 403);
      const al = await ponerAlDiaCarrera(club, futbolistas);
      const liga = vistaLigaCarrera(al.club, futbolistas, al, jugador);
      if (liga?.proxima?.cerrada || liga?.enJuego) throw new ErrorServicio('La alineación está cerrada hasta que acabe el partido', 'limite', 409);
      const antes = club.plan || {};
      const f = formacion11(formacion || antes.formacion);
      const sitios = FORMACIONES_11[f];
      const refs = new Set(humanosCarrera(club, futbolistas).map((x) => x.ref));
      const cambiaFormacion = f !== antes.formacion;
      const p0 = Array.isArray(puestos) ? puestos : (cambiaFormacion ? [] : antes.puestos || []);
      const vistos = new Set();
      const limpios = sitios.map((_, i) => { const r = p0[i]; if (!r || !refs.has(r) || vistos.has(r)) return null; vistos.add(r); return r; });
      const r0 = Array.isArray(roles) ? roles : (cambiaFormacion ? [] : antes.roles || []);
      const rolesL = sitios.map((st, i) => rolValido(st.d, r0[i]));
      const tac = TACTICAS_CARRERA.some((t) => t.id === tactica) ? tactica : (antes.tactica || 'equilibrada');
      const lanz = lanzador === undefined ? (antes.lanzador || null) : (lanzador && refs.has(lanzador) ? lanzador : null);
      const pb0 = planB === undefined ? (antes.planB || null) : planBLimpio(planB, tac);
      const pb = pb0 && TACTICAS_CARRERA.some((t) => t.id === pb0.tactica) ? pb0 : null;
      await almacen.actualizarCarreraClub(club.id, { plan: { formacion: f, tactica: tac, puestos: limpios, roles: rolesL, lanzador: lanz, planB: pb } });
      return vistaCarrera(jugador);
    },
    /** Momento clave: la opción elegida (antes del partido o en el directo, hasta su minuto). */
    async decidirCarrera(jugador, { numero, momento, opcion } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      if (Number(numero) < 0) {
        const club = await cerrarAmistoso(cd.club, cd.futbolistas);
        const a = amistosoVivo(club);
        if (!a || a.n !== -Number(numero)) throw new ErrorServicio('Ese amistoso ya ha terminado', 'limite', 409);
        const dec = await decisionesAmistoso(club, cd.futbolistas, a, jugador);
        const m = dec.momentos.find((x) => x.id === momento);
        if (!m) throw new ErrorServicio('Ese momento no es tuyo', 'limite', 409);
        if (m.cerrado) throw new ErrorServicio('Se acabó el tiempo: decidió tu estilo', 'limite', 409);
        if (!opcionValida(m.tipo, opcion)) throw new ErrorServicio('Opción no válida', 'vacio');
        const fila = (await almacen.carreraDecisiones(club.id, 0, a.n)).find((d) => d.jugador === jugador)?.datos || {};
        await almacen.guardarCarreraDecision(club.id, 0, a.n, jugador, { ...fila, momentos: { ...(fila.momentos || {}), [momento]: opcion } });
        return vistaCarrera(jugador);
      }
      const al = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
      const dec = await decisionesCarrera(al.club, cd.futbolistas, al, jugador);
      const m = dec?.momentos.find((x) => x.id === momento);
      if (!dec || dec.numero !== Number(numero) || !m) throw new ErrorServicio('Ese momento ya no está en juego', 'limite', 409);
      if (m.cerrado) throw new ErrorServicio('Se acabó el tiempo: decidió tu estilo', 'limite', 409);
      if (!opcionValida(m.tipo, opcion)) throw new ErrorServicio('Opción no válida', 'vacio');
      const fila = (await almacen.carreraDecisiones(cd.club.id, cd.club.temporada, dec.numero)).find((d) => d.jugador === jugador)?.datos || {};
      await almacen.guardarCarreraDecision(cd.club.id, cd.club.temporada, dec.numero, jugador, { ...fila, momentos: { ...(fila.momentos || {}), [momento]: opcion } });
      return vistaCarrera(jugador);
    },
    /** Estilo de juego, energía del partido y entrenamiento (se cierran una hora antes del partido hasta que acaba). */
    async preferenciasCarrera(jugador, { estilo, energia, entrenamiento, entreno } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      const al = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
      const dec = await decisionesCarrera(al.club, cd.futbolistas, al, jugador);
      if (dec?.preferenciasCerradas) throw new ErrorServicio('Cerrado hasta que acabe el partido', 'limite', 409);
      const yo = cd.futbolistas.find((x) => x.jugador === jugador);
      await almacen.guardarPreferenciasCarrera(jugador, {
        estilo: (estilo?.tipo && conEstilo(yo.estilo, yo.posicion, String(estilo.tipo), String(estilo.opcion))) || yo.estilo || null,
        energia: ENERGIAS.some((e) => e.id === energia) ? energia : yo.energia || 'normal',
        entrenamiento: ENTRENAMIENTOS.some((e) => e.id === entrenamiento) ? entrenamiento : yo.entrenamiento || 'normal',
        entreno: entreno === undefined ? yo.entreno || null
          : entreno && ATRIBUTOS.includes(entreno.atributo) && INTENSIDADES_ENTRENO.some((i) => i.id === entreno.intensidad) ? { atributo: entreno.atributo, intensidad: entreno.intensidad } : null,
      });
      return vistaCarrera(jugador);
    },
    /** Orden del capitán para el descanso (tramo 3) o el 75' (tramo 5): táctica y/o un cambio (por nombre). */
    async ordenCarrera(jugador, { numero, tramo, tactica = null, cambio = null } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      if (cd.club.capitan !== jugador) throw new ErrorServicio('Las órdenes las da el capitán', 'limite', 403);
      const ordenDe = () => {
        const orden = {};
        if (tactica && TACTICAS_CARRERA.some((t) => t.id === tactica)) orden.tactica = tactica;
        if (cambio?.sale && cambio?.entra) orden.cambio = { sale: String(cambio.sale).slice(0, 40), entra: String(cambio.entra).slice(0, 40) };
        return orden;
      };
      if (Number(numero) < 0) {
        const club = await cerrarAmistoso(cd.club, cd.futbolistas);
        const a = amistosoVivo(club);
        if (!a || a.n !== -Number(numero)) throw new ErrorServicio('Ese amistoso ya ha terminado', 'limite', 409);
        const o = (await decisionesAmistoso(club, cd.futbolistas, a, jugador)).ordenes.find((x) => x.tramo === Number(tramo));
        if (!o) throw new ErrorServicio('No hay partido para esa orden', 'limite', 409);
        if (o.cerrado) throw new ErrorServicio('Llegas tarde: ese momento del partido ya pasó', 'limite', 409);
        const fila = (await almacen.carreraDecisiones(club.id, 0, a.n)).find((d) => d.jugador === jugador)?.datos || {};
        const ordenes = { ...(fila.ordenes || {}) }; const orden = ordenDe();
        if (Object.keys(orden).length) ordenes[o.tramo] = orden; else delete ordenes[o.tramo];
        await almacen.guardarCarreraDecision(club.id, 0, a.n, jugador, { ...fila, ordenes });
        return vistaCarrera(jugador);
      }
      const al = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
      const dec = await decisionesCarrera(al.club, cd.futbolistas, al, jugador);
      const o = dec?.ordenes?.find((x) => x.tramo === Number(tramo));
      if (!dec || dec.numero !== Number(numero) || !o) throw new ErrorServicio('No hay partido para esa orden', 'limite', 409);
      if (o.cerrado) throw new ErrorServicio('Llegas tarde: ese momento del partido ya pasó', 'limite', 409);
      const orden = {};
      if (tactica && TACTICAS_CARRERA.some((t) => t.id === tactica)) orden.tactica = tactica;
      if (cambio?.sale && cambio?.entra) orden.cambio = { sale: String(cambio.sale).slice(0, 40), entra: String(cambio.entra).slice(0, 40) };
      const fila = (await almacen.carreraDecisiones(cd.club.id, cd.club.temporada, dec.numero)).find((d) => d.jugador === jugador)?.datos || {};
      const ordenes = { ...(fila.ordenes || {}) };
      if (Object.keys(orden).length) ordenes[o.tramo] = orden; else delete ordenes[o.tramo];
      await almacen.guardarCarreraDecision(cd.club.id, cd.club.temporada, dec.numero, jugador, { ...fila, ordenes });
      return vistaCarrera(jugador);
    },
    /** El partido del club en directo: lo que va pasando hasta el minuto, sin nada de después. */
    async carreraDirecto(jugador, { oculta = false } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      cd.club = await cerrarAmistoso(cd.club, cd.futbolistas);
      const al = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
      const j = al.enJuego;
      const pend = j?.partidos.find((x) => x.pendiente);
      const am = amistosoVivo(al.club);
      // Quién está mirando el directo (13 dic): cada sondeo apunta la hora; conectado = visto hace menos de CONECTADO_S.
      // Con la app en segundo plano (`oculta`, 24 dic) el partido llega igual, para el narrador, pero no cuenta
      const conectados = async () => {
        if (!almacen.carreraVisto) return [];
        const vistos = await almacen.carreraVisto(cd.club.id, jugador, oculta !== true).catch(() => []); // nunca tumba el directo
        return cd.futbolistas.filter((f) => (oculta !== true && f.jugador === jugador) || vistos.some((v) => v.jugador === f.jugador && v.hace != null && v.hace < CONECTADO_S))
          .map((f) => refMiembro(`c${cd.club.id}`, f.jugador));
      };
      // Cuenta atrás de la liga (17 dic, a petición del usuario): desde PREVIA_DIRECTO_MS antes de las 21:00 el directo ya
      // existe con `antes`, los dos equipos y una previa (puestos, clima y la situación para la intro del narrador);
      // nada del partido, que no se simula hasta las 21:00
      if (!j && al.club.estado === 'jugando') {
        const l = vistaLigaCarrera(al.club, cd.futbolistas, al, jugador);
        const pr = l?.proxima; const m = pr?.mio; const ahora = reloj().getTime();
        if (pr && m && ahora >= pr.hora - PREVIA_DIRECTO_MS && ahora < pr.hora) {
          const fila = (id) => l.clasificacion.find((x) => x.id === id);
          const eq = (id) => ({ ...l.equipos[id], puesto: fila(id)?.pj ? fila(id).posicion : null, puntos: fila(id)?.pts || 0 });
          const fl = fila(m.local); const fv = fila(m.visitante); const n = l.clasificacion.length;
          const situacion = pr.numero === 1 ? 'estreno' : pr.numero === JORNADAS_CARRERA ? 'final'
            : [fl, fv].every((x) => x?.posicion <= 3) ? 'cumbre'
              : [fl?.posicion, fv?.posicion].sort((a, b) => a - b).join() === `1,${n}` ? 'liderColista'
                : [fl, fv].every((x) => x?.posicion > n - 3) ? 'fondo'
                  : Math.abs((fl?.pts || 0) - (fv?.pts || 0)) <= 1 ? 'igualados' : 'normal';
          return {
            directo: { numero: pr.numero, fecha: pr.fecha, antes: true, inicio: pr.hora, duracion: DIRECTO_CARRERA_MS, minuto: 0, ahora,
              lado: m.local === 'club' ? 'local' : 'visitante', campo: [], banquillo: [], cambiosQuedan: 0,
              partido: { local: m.local, visitante: m.visitante, equipos: { local: eq(m.local), visitante: eq(m.visitante) }, golesLocal: 0, golesVisitante: 0, goles: [], hechos: [],
                condiciones: { clima: climaDe(`c${al.club.id}`, pr.fecha) } },
              previa: { jornada: pr.numero, total: JORNADAS_CARRERA, division: l.division.nombre, intro: { situacion }, condiciones: { clima: climaDe(`c${al.club.id}`, pr.fecha) } } },
            decisiones: await decisionesCarrera(al.club, cd.futbolistas, al, jugador),
            soyCapitan: cd.club.capitan === jugador,
            conectados: await conectados(),
          };
        }
      }
      if ((!j || !pend) && am) {
        const minuto = minutoDirecto(am.inicio, reloj().getTime(), DIRECTO_CARRERA_MS);
        const con = await conectados();
        if (await decidirExtras(am.pend, `amistoso|${am.n}`, am.n, con, minuto)) {
          await almacen.actualizarCarreraClub(cd.club.id, { amistosos: al.club.amistosos });
        }
        const dec = await almacen.carreraDecisiones(cd.club.id, 0, am.n);
        return {
          directo: { numero: -am.n, amistoso: am.n, antes: minuto == null, ...vistaDirectoC(am.pend, dec, cd.futbolistas, al.club, am.inicio, minuto ?? 0) },
          decisiones: await decisionesAmistoso(al.club, cd.futbolistas, am, jugador),
          soyCapitan: cd.club.capitan === jugador,
          conectados: con,
        };
      }
      if (!j || !pend) {
        const ua = (al.club.amistosos || [])[0];
        const reciente = ua?.partido && ua.inicio && reloj().getTime() - (ua.inicio + DIRECTO_CARRERA_MS) < 30 * 60000;
        return { directo: null, ultimo: al.jornadas.length ? al.jornadas[al.jornadas.length - 1].numero : null,
          amistosoTerminado: reciente ? { n: ua.n, rival: ua.rival, golesLocal: ua.partido.golesLocal, golesVisitante: ua.partido.golesVisitante } : null };
      }
      const inicio = inicioJornada(j.fecha, j.numero);
      const minuto = minutoDirecto(inicio, reloj().getTime(), DIRECTO_CARRERA_MS) ?? 0;
      const con = await conectados();
      if (await decidirExtras(pend, semillaCarrera(al.club), j.numero, con, minuto)) {
        await almacen.actualizarCarreraJornada(cd.club.id, cd.club.temporada, j.numero, j);
      }
      const dec = await almacen.carreraDecisiones(cd.club.id, cd.club.temporada, j.numero);
      return {
        directo: { numero: j.numero, fecha: j.fecha, ...vistaDirectoC(pend, dec, cd.futbolistas, al.club, inicio, minuto) },
        decisiones: await decisionesCarrera(al.club, cd.futbolistas, al, jugador),
        soyCapitan: cd.club.capitan === jugador,
        conectados: con,
      };
    },
    /** Un partido entero de la liga de la carrera (ya terminado) para la ficha. */
    async carreraPartido(jugador, { numero, indice = null, amistoso = null } = {}) {
      const cd = await almacen.carreraDe(jugador);
      if (!cd) throw new ErrorServicio('Aún no juegas en ningún club de la carrera', 'sin_reto', 404);
      if (amistoso != null) {
        const a = (cd.club.amistosos || []).find((x) => x.n === Number(amistoso));
        if (!a) throw new ErrorServicio('No hay ese amistoso', 'sin_reto', 404);
        if (!a.partido) throw new ErrorServicio('El amistoso aún se está jugando', 'sin_reto', 409);
        return { ...a.partido, amistoso: a.n, fecha: diaMadrid(a.fecha) };
      }
      const al = await ponerAlDiaCarrera(cd.club, cd.futbolistas);
      const j = al.jornadas.find((x) => x.numero === Number(numero));
      if (!j) throw new ErrorServicio('Ese partido aún no se ha jugado', 'sin_reto', 404);
      const p = indice == null ? j.partidos.find((x) => x.local === 'club' || x.visitante === 'club') : j.partidos[Number(indice)];
      if (!p) throw new ErrorServicio('No hay ese partido', 'sin_reto', 404);
      return { ...p, jornada: j.numero, fecha: j.fecha, cronicaRef: `c|${cd.club.temporada}|${j.numero}|${j.partidos.indexOf(p)}` };
    },
    /**
     * Retrato de los futbolistas de un partido por su nombre: { caras: { nombre: retrato sin camiseta de equipo } }. Solo
     * lee el catálogo (en memoria). Un nombre que no es del juego recibe uno por defecto, así no se sabe cuáles lo son.
     */
    async caras(jugador, { nombres } = {}) {
      const pedidos = [...new Set((Array.isArray(nombres) ? nombres : []).filter((n) => typeof n === 'string' && n && n.length <= 60))].slice(0, 60);
      if (!pedidos.length) return { caras: {} };
      const { futbolistas } = await almacen.catalogo();
      const porNombre = new Map(Object.values(futbolistas).map((f) => [f.nombre, f]));
      return { caras: Object.fromEntries(pedidos.map((n) => [n, avatarDe(porNombre.get(n) || { nombre: n }, null).retrato])) };
    },

    /**
     * Crónica escrita de un partido terminado: { titular, texto }. La primera vez que alguien la pide se escribe y se
     * guarda; mientras la escribe otra petición, { pendiente: true }. {} = no hay (la pantalla deja la de siempre).
     */
    async cronica(jugador, { ref, soloLeer = false } = {}) {
      // Titulares ya escritos de una jornada (t|liga|lunes), para la lista de partidos: { titulares: { clave del local: titular } }
      const [tipo, ligaId, lunes] = String(ref || '').slice(0, 80).split('|');
      if (tipo === 't') {
        if (!almacen.titularesCronica) return { titulares: {} };
        if (!/^\d{4}-\d\d-\d\d$/.test(lunes || '')) throw new ErrorServicio('No existe esa jornada', 'sin_reto', 404);
        const liga = await almacen.liga(ligaId);
        if (!liga || !(await almacen.miembros(liga.id)).some((m) => m.jugador === jugador)) throw new ErrorServicio('No perteneces a esa liga', 'sin_reto', 404);
        const pre = `l|${liga.id}|${lunes}|`;
        return { titulares: Object.fromEntries((await almacen.titularesCronica(pre)).map((t) => [t.clave.slice(pre.length), t.titular])) };
      }
      const x = await partidoDeCronica(jugador, ref);
      if (!x) throw new ErrorServicio('Ese partido no tiene crónica todavía', 'sin_reto', 404);
      if (!almacen.leerCronica) return { vista: x.vista }; // en la demo no hay modelo
      const ya = await almacen.leerCronica(x.clave);
      if (ya?.texto) return { titular: ya.titular, texto: ya.texto, vista: x.vista };
      // Con `soloLeer`, lo que haya sin escribir nada: la pantalla se pinta al momento y pide el texto aparte
      if (soloLeer) return { vista: x.vista, porEscribir: !ya?.agotada };
      const turno = await almacen.reservarCronica(x.clave);
      if (!turno) return turno === null || ya?.agotada ? {} : { pendiente: true };
      const c = await almacen.escribirCronica(x.p, x);
      if (!c) return {};
      await almacen.guardarCronica(x.clave, c);
      return { titular: c.titular, texto: c.texto };
    },

    async crearLiga(jugador, { nombre, equipo }) {
      const n = limpio(nombre, 30); const e = (await clubDe(jugador)) || limpio(equipo);
      if (n.length < 3) throw new ErrorServicio('Ponle un nombre a la liga (mínimo 3 letras)', 'vacio');
      if (e.length < 2) throw new ErrorServicio('Ponle un nombre a tu equipo', 'vacio');
      for (let i = 0; i < 5; i += 1) {
        const codigo = codigoLiga();
        if (!(await almacen.ligaPorCodigo(codigo))) { const l = await almacen.crearLiga(jugador, n, codigo, e); await clubDesdeEquipo(jugador, e); return l; }
      }
      throw new ErrorServicio('No se ha podido crear la liga, inténtalo otra vez');
    },
    async unirseLiga(jugador, { codigo, equipo, otro = false }) {
      const c = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      const e = (await clubDe(jugador)) || limpio(equipo);
      if (e.length < 2) throw new ErrorServicio('Ponle un nombre a tu equipo', 'vacio');
      const liga0 = await almacen.ligaPorCodigo(c);
      if (!liga0) throw new ErrorServicio('No hay ninguna liga con ese código', 'sin_reto', 404);
      const miembros = await miembrosDe(liga0.id);
      if (miembros.some((m) => m.jugador === jugador)) return { ...liga0, ya: true };
      // Quien pierde su cuenta (otro navegador, modo privado) vuelve a entrar como jugador nuevo con el mismo nombre
      // (22 dic, Richmond en Regadera: 4 equipos vacíos). Se para aquí hasta que confirme que ese equipo no es suyo.
      const igual = !otro && miembros.find((m) => claveEquipo(m.equipo) === claveEquipo(e));
      if (igual) throw new ErrorServicio(`Ya hay un equipo «${igual.equipo}» en «${liga0.nombre}». Si es el tuyo, no entres otra vez: empezarías de cero. Recupera tu cuenta en Ajustes › «Ya tengo cuenta».`, 'equipo_repetido', 409);
      if (miembros.length >= 20) throw new ErrorServicio('Esa liga ya está llena (20 equipos)', 'limite', 409);
      // Del cierre del domingo (19:00) al final del directo no se puede entrar en una liga en juego (6 dic): cambiaría
      // los cruces de la previa que ya se están viendo.
      const sem = semanaAhora();
      if (liga0.estado === 'jugando' && sem.cerrada && !directoDe(sem.lunes, reloj(), Math.floor(miembros.length / 2)).terminado) {
        throw new ErrorServicio('La jornada está a punto de empezar o se está jugando: únete cuando termine el directo', 'limite', 409);
      }
      // Con la temporada empezada se entra con el balance del último (puntos, partidos, goles…).
      let ventaja = null; let sinJugar = false;
      const { liga, jornadas } = await ponerAlDia(liga0);
      if (liga.estado === 'jugando') {
        const { tabla, deEsta } = tablaTemporada(liga, miembros, jornadas);
        const ult = tabla[tabla.length - 1];
        if (deEsta.length && ult) ventaja = { pts: ult.pts, pj: ult.pj, g: ult.g, e: ult.e, p: ult.p, gf: ult.gf, gc: ult.gc, temporada: liga.temporada, jornada: deEsta.length };
        sinJugar = !deEsta.length;
      }
      await almacen.unirse(liga.id, jugador, e, ventaja);
      await clubDesdeEquipo(jugador, e);
      // Si aún no se ha jugado ninguna jornada (6 dic, Villalobos: entró un equipo el domingo de la primera), la
      // temporada se recalcula con los equipos de ahora para que haya ida y vuelta completa.
      if (sinJugar) await almacen.actualizarLiga(liga.id, { total: jornadasDeTemporada(miembros.length + 1) });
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
    async liga(jugador, { id, soloDirecto = false }) {
      const liga0 = await almacen.liga(id);
      const miembros = liga0 ? await miembrosDe(liga0.id) : [];
      if (!liga0 || !miembros.some((m) => m.jugador === jugador)) throw new ErrorServicio('No perteneces a esa liga', 'sin_reto', 404);
      const { liga, jornadas, directo, copa } = await ponerAlDia(liga0);
      const escudos = Object.fromEntries(miembros.map((m) => [m.jugador, m.escudo]));
      const dDirecto = directo ? directoJornadaDe(directo, reloj()) : null;
      // Jornada en directo ahora mismo. Marcador hasta el minuto actual (6 dic: «que salga el resultado en vivo» en
      // Jornadas); nunca más allá: el final solo llega al acabar, igual que en la acción `directo`.
      const vistaDirecto = directo ? {
        numero: directo.numero, semana: directo.semana, inicio: dDirecto.inicio, fin: dDirecto.fin, ahora: reloj().getTime(), minuto: dDirecto.minuto,
        // Partidos escalonados (13 dic): cada uno con su hora y su estado (espera | vivo | final)
        partidos: directo.partidos.map((p, i) => {
          const t = tiempoPartido(directo, i);
          const hasta = t.estado === 'final' ? 90 : t.estado === 'vivo' ? t.minuto : -1;
          const goles = (p.goles || []).filter((g) => g.minuto <= hasta);
          const gl = goles.filter((g) => g.equipo === 'local').length;
          return { equipos: { local: { nombre: p.equipos.local.nombre, escudo: escudos[p.local] || p.equipos.local.escudo },
            visitante: { nombre: p.equipos.visitante.nombre, escudo: escudos[p.visitante] || p.equipos.visitante.escudo } },
          mio: p.local === jugador ? 'local' : p.visitante === jugador ? 'visitante' : null, golesLocal: gl, golesVisitante: goles.length - gl,
          turno: t.turno, inicio: t.inicio, fin: t.fin, estado: t.estado, minuto: t.minuto, claves: { local: refMiembro(liga.id, p.local), visitante: refMiembro(liga.id, p.visitante) } };
        }).sort((x, y) => x.turno - y.turno),
      } : null;
      // Sondeo de los marcadores (24 dic): sin clasificación, duelo, calendario ni sobres, que no cambian hasta el final
      if (soloDirecto && vistaDirecto) return { soloDirecto: true, directo: vistaDirecto };
      const { tabla, deEsta, nombres, ventajas } = tablaTemporada(liga, miembros, jornadas);
      const misters = Object.fromEntries(miembros.map((m) => [m.jugador, m.mister]));
      const avatares = Object.fromEntries(miembros.map((m) => [m.jugador, m.misterAvatar ? { avatar: m.misterAvatar } : null]));
      const estadios = Object.fromEntries(miembros.map((m) => [m.jugador, m.estadio || null]));
      const anonimo = (j) => ({
        semana: j.semana, numero: j.numero, total: j.total || liga.total, temporada: temporadaDe(j),
        descansa: j.descansa ? nombres[j.descansa] || null : null,
        descansaClave: j.descansa ? refMiembro(liga.id, j.descansa) : null,
        // `claves`: referencia opaca de cada equipo (6 dic, ficha pública del equipo al tocarlo en la clasificación)
        partidos: j.partidos.map((p0, i) => { const p = conEscudosActuales(p0, escudos); return ({ ...p, mio: p.local === jugador ? 'local' : p.visitante === jugador ? 'visitante' : null,
          claves: { local: refMiembro(liga.id, p.local), visitante: refMiembro(liga.id, p.visitante) }, local: undefined, visitante: undefined,
          cronicaRef: `l|${liga.id}|${j.semana}|${refMiembro(liga.id, p.local)}`,
          turno: tiempoPartido(j, i).turno, inicio: tiempoPartido(j, i).inicio }); }).sort((x, y) => x.turno - y.turno),
      });
      const s = semanaAhora();
      const proxima = liga.estado === 'jugando' && liga.inicio ? sumarSemanas(liga.inicio, deEsta.length) : null;
      const hMoral = liga.estado === 'jugando' ? moralEnLiga(liga, jornadas, jugador, await charlasDe(liga.id)) : null;
      return {
        id: liga.id, nombre: liga.nombre, codigo: liga.codigo, escudo: urlImagen(liga.escudoImg), equipos: miembros.length, miEquipo: nombres[jugador],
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
          ...x, soyYo: x.id === jugador, entroTarde: !!ventajas[x.id], id: undefined, clave: refMiembro(liga.id, x.id), estadio: estadios[x.id] || null, escudo: escudos[x.id] || null, mister: misters[x.id] || null, misterAvatar: avatares[x.id] || null,
          ...(liga.creador === jugador && x.id !== jugador ? { ref: refMiembro(liga.id, x.id) } : {}),
        })),
        jornadas: await (async () => {
          // Sobres que dejó cada jornada (6 dic, a petición del usuario: «quién se ha llevado sobre y por qué»):
          // marcador exacto en la quiniela, sobre de rescate y el duelo de retos de esa semana (ya cerrada). El del
          // jugador de la semana lo abre cada míster que jugó: la pantalla lo dice sin nombres.
          const sobres = new Map(deEsta.map((j) => [j.semana, []]));
          const apunta = (w, jug, tipo, texto) => { if (sobres.has(w) && nombres[jug]) sobres.get(w).push({ equipo: nombres[jug], escudo: escudos[jug] || null, clave: refMiembro(liga.id, jug), soyYo: jug === jugador, tipo, texto }); };
          const terminadas = deEsta.filter((j) => directoJornadaDe(j, reloj()).terminado);
          for (const q of almacen.quinielasLiga ? await almacen.quinielasLiga(liga.id) : []) {
            const goles = golesQuiniela(q, terminadas.find((j) => j.semana === q.semana), q.jugador);
            if (!goles) continue;
            const [mios, suyos] = goles;
            if (resultadoQuiniela(q, mios, suyos).exacto) apunta(q.semana, q.jugador, 'quiniela', `Acertó el marcador exacto en la quiniela (${mios}-${suyos})`);
          }
          for (const r of rescatesTemporada(terminadas)) apunta(r.semana, r.jugador, 'rescate', 'Sobre de rescate: dos jornadas seguidas último');
          const cerradas = terminadas.map((j) => j.semana).filter((w) => w >= DUELO_DESDE && w < s.lunes);
          if (cerradas.length) {
            const partidas = await almacen.retosDeJugadores(miembros.map((m) => m.jugador), cerradas[0], sumaDias(cerradas[cerradas.length - 1], 6));
            for (const w of cerradas) {
              const ganadores = ganadoresDuelo(tablaDuelo(miembros, partidas.filter((x) => x.fecha >= w && x.fecha <= sumaDias(w, 6))));
              for (const g of ganadores) apunta(w, g.jugador, 'duelo', `Ganó el duelo de retos de la semana${ganadores.length > 1 ? ' (empatado arriba)' : ''} con ${g.puntos} puntos`);
            }
          }
          return deEsta.map((j) => ({ ...anonimo(j), sobres: sobres.get(j.semana) || [], dueloAbierto: j.semana >= s.lunes }));
        })(),
        semana: s,
        // Duelo de retos (4 dic): clasificación de esta semana y ganador(es) de la anterior
        duelo: await (async () => {
          const s2 = semanaAhora();
          const anon = (t) => t.map((f, i) => ({ puesto: i + 1, equipo: f.equipo, puntos: f.puntos, jugados: f.jugados, aciertos: f.aciertos, soyYo: f.jugador === jugador, escudo: escudos[f.jugador] || null }));
          const actual = await dueloDe(liga.id, miembros, s2.lunes);
          const ant = semanaAnterior(s2.lunes);
          const anterior = ant >= DUELO_DESDE ? await dueloDe(liga.id, miembros, ant) : null;
          return { semana: s2.lunes, fin: sumaDias(s2.lunes, 7), tabla: anon(actual),
            anterior: anterior ? { semana: ant, ganadores: ganadoresDuelo(anterior).map((f) => ({ equipo: f.equipo, puntos: f.puntos, soyYo: f.jugador === jugador })) } : null };
        })(),
        // Vestuario: moral de tu equipo en esta liga y la charla tras el último partido (si toca)
        moral: hMoral ? vistaMoral(hMoral) : null,
        charla: hMoral ? charlaDe(liga, hMoral) : null,
        copa: vistaCopa(liga, copa, miembros, jugador),
        calendario: (await calendarioTemporada(liga, miembros, deEsta, jugador)).map((c) => (directo && c.numero === directo.numero ? { ...c, directo: true } : c)),
        // De 19:00 a 20:00: la jornada de hoy en previa (alineaciones cerradas, aún sin jugar)
        previa: !directo && s.cerrada && !s.jugada && liga.estado === 'jugando' && liga.inicio && liga.inicio <= s.lunes && semanasEntre(liga.inicio, s.lunes) < liga.total
          ? { numero: semanasEntre(liga.inicio, s.lunes) + 1, inicio: directoDe(s.lunes, reloj()).inicio, ahora: reloj().getTime() } : null,
        directo: vistaDirecto,
      };
    },
  };
  return acciones;
}
