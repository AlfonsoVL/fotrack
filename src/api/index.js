// Interfaz común del juego. Elige adaptador:
// - ?mock=1 (o ?simular=…) fuerza la demostración;
// - con VITE_API=1, el servidor (/api en Vercel + Neon); si falla la sesión, NUNCA cae en la demo
//   (los datos de ejemplo se confundirían con los del jugador): muestra el error con «Reintentar»;
// - sin configurar, la demostración.
// Todas las funciones devuelven el estado listo para pintar (ver CLAUDE.md, «API del juego»).

import * as mock from './mock.js';
import * as servidor from './servidor.js';
import { crearBuscador } from './buscar.js';

export { NIVELES, MAX_INTENTOS } from './constantes.js';

let adaptador = null;
let buscador = null;
let motivo = '';

function forzarMock() {
  try {
    const p = new URLSearchParams(window.location.search);
    return p.get('mock') === '1' || p.has('simular');
  } catch {
    return false;
  }
}

export async function conectar() {
  if (adaptador) return { nombre: adaptador.nombre, motivo };
  if (forzarMock() && mock.nombre === 'mock') {
    adaptador = mock;
    motivo = 'forzado';
  } else if (!servidor.configurado) {
    adaptador = mock;
    motivo = 'sin_configurar';
  } else {
    try {
      await servidor.iniciar();
      adaptador = servidor;
    } catch (e) {
      const sinRed = e?.tipo === 'red' || e instanceof TypeError
        || (typeof navigator !== 'undefined' && navigator.onLine === false);
      console.warn('[futrack] No se pudo abrir la sesión:', e?.message);
      return { nombre: null, motivo: sinRed ? 'sin_red' : 'sin_sesion', error: e };
    }
  }
  buscador = crearBuscador(adaptador.buscarFuente);
  return { nombre: adaptador.nombre, motivo };
}

function a() {
  if (!adaptador) throw new Error('Llama antes a conectar()');
  return adaptador;
}

export const esDemo = () => a().nombre === 'mock';
export const empezarReto = (nivel, fecha) => a().empezarReto(nivel, fecha);
/** intento = { id, texto }: id del autocompletado o texto escrito a mano. */
export const responder = (retoId, intento) => a().responder(retoId, intento);
export const misEstadisticas = () => a().misEstadisticas();
export const estadosDeHoy = () => a().estadosDeHoy();
export const misLogros = () => a().misLogros();
export const misCromos = () => a().misCromos();
export const reiniciarDemo = () => a().reiniciarDemo();
export const buscarJugadores = (q) => buscador.buscar(q);
export const segundosBusquedaEnPausa = () => buscador.segundosEnPausa();

// Álbum de cromos
export const album = () => a().album();
export const coleccion = () => a().coleccion();
export const paginaClub = (club) => a().paginaClub({ club });
export const cromo = (futbolista) => a().cromo({ futbolista });
export const repetidos = () => a().repetidos();
/** Santos Inocentes: { porAbrir, cartas, tengo, total }. */
export const inocentes = () => a().inocentes();
/** Abre el sobre de broma (acertando el reto del 28 dic): { cartas }. */
export const abrirInocentes = () => a().abrirInocentes();
// Equipo de la semana
export const equipo = () => a().equipo();
export const candidatos = (formacion, alineacion, indice, extra = {}) => a().candidatos({ formacion, alineacion, indice, ...extra });
export const guardarEquipo = (formacion, alineacion, extra = {}) => a().guardarEquipo({ formacion, alineacion, ...extra });
export const entrenador = () => a().entrenador();
export const guardarEntrenador = (datos) => a().guardarEntrenador(datos);
export const mejorarHabilidad = (habilidad) => a().mejorarHabilidad({ habilidad });
export const redistribuirHabilidades = () => a().redistribuirHabilidades();
// Ligas de amigos
export const ligas = () => a().ligas();
export const crearLiga = (nombre, equipo) => a().crearLiga({ nombre, equipo });
export const unirseLiga = (codigo, equipo, otro = false) => a().unirseLiga({ codigo, equipo, otro });
/** `soloDirecto`: con la jornada en juego, solo los marcadores ({ soloDirecto, directo }); si ya ha acabado, la liga entera. */
export const liga = (id, { soloDirecto = false } = {}) => a().liga({ id, ...(soloDirecto ? { soloDirecto } : {}) });
export const empezarTemporada = (id) => a().empezarTemporada({ id });
export const quitarEquipo = (id, ref) => a().quitarEquipo({ id, ref });
// Modo carrera (7 dic, rama `carrera`)
export const carrera = () => a().carrera();
/** Tu club de la carrera en una línea, para Mis ligas (`null` sin club). */
export const carreraResumen = () => a().carreraResumen();
export const crearCarrera = (club, futbolista) => a().crearCarrera({ club, futbolista });
export const unirseCarrera = (codigo, futbolista) => a().unirseCarrera({ codigo, futbolista });
export const carreraInvitacion = (codigo) => a().carreraInvitacion({ codigo });
export const guardarFutbolistaCarrera = (datos) => a().guardarFutbolistaCarrera(datos);
export const mejorarCarrera = (atributo, cuantos = 1) => a().mejorarCarrera({ atributo, cuantos });
export const empezarCarrera = () => a().empezarCarrera();
export const planCarrera = (plan) => a().planCarrera(plan);
export const carreraPartido = (numero, indice = null) => a().carreraPartido({ numero, indice });
export const decidirCarrera = (numero, momento, opcion) => a().decidirCarrera({ numero, momento, opcion });
export const preferenciasCarrera = (p) => a().preferenciasCarrera(p);
export const ordenCarrera = (o) => a().ordenCarrera(o);
/** `oculta`: la app está en segundo plano; el partido sigue llegando, pero no cuenta como conectado. */
export const carreraDirecto = ({ oculta = false } = {}) => a().carreraDirecto(oculta ? { oculta } : {});
export const amistosoCarrera = (nivel) => a().amistosoCarrera({ nivel });
export const carreraAmistoso = (n) => a().carreraPartido({ amistoso: n });
export const salirCarrera = () => a().salirCarrera();
export const habilidadesCarrera = (especiales) => a().habilidadesCarrera({ especiales });
export const echarCarrera = (ref) => a().echarCarrera({ ref });
export const capitanCarrera = (ref) => a().capitanCarrera({ ref });
export const escudoCarrera = (imagen) => a().escudoCarrera({ imagen });
// Avisos al móvil (13 dic): en la demo no hay clave y no se ofrecen
export const pushClave = () => a().pushClave();
export const pushSuscribir = (suscripcion, tipos) => a().pushSuscribir({ suscripcion, tipos });
export const pushBaja = (endpoint) => a().pushBaja({ endpoint });
export const pushEstado = (endpoint) => a().pushEstado({ endpoint });
export const pushTipos = (endpoint, tipos) => a().pushTipos({ endpoint, tipos });
export const fichajes = () => a().fichajes();
// Avisos (19 dic): los piden el enrutador en cada cambio de pantalla y, además, el inicio y Mis ligas. En el servidor es de
// las acciones más caras, así que la respuesta vale VIDA_AVISOS para todos: quien la pide dentro de ese tiempo recibe la
// misma (o la petición que ya está en marcha). `forzar` (evento `futrack:avisos`: algo ha cambiado) y cualquier escritura
// en el servidor (`olvidarAvisos`, desde servidor.js) la descartan. En la demo no se guarda nada.
const VIDA_AVISOS = 20000;
let avisosPromesa = null;
let avisosHora = 0;
export const olvidarAvisos = () => { avisosPromesa = null; };
servidor.alEscribir(olvidarAvisos);
export function avisos({ forzar = false } = {}) {
  if (a().nombre === 'mock') return a().avisos();
  if (!forzar && avisosPromesa && Date.now() - avisosHora < VIDA_AVISOS) return avisosPromesa;
  const p = a().avisos();
  avisosPromesa = p;
  avisosHora = Date.now();
  p.catch(() => { if (avisosPromesa === p) avisosPromesa = null; });
  return p;
}
export const traspasoCrear = () => a().traspasoCrear();
export const traspasoCanjear = (codigo) => a().traspasoCanjear(codigo);
export const directo = (id, numero = null, { previa = false, copa = false, amistoso = false } = {}) => a().directo({ ...(amistoso ? { amistoso: true } : {}), id, ...(numero ? { numero } : {}), ...(previa ? { previa: true } : {}), ...(copa ? { copa: true } : {}) });
/** Amistoso del viernes: { estado, rival, recibidos, rivales… }; las demás devuelven la vista sin `rivales`. */
export const amistoso = () => a().amistoso();
/** `ref` (un míster) o `rival` (el de la IA: { domingo } o { tactica, nivel }); `tactica`, la tuya solo para el viernes. */
export const amistosoRetar = (d = {}) => a().amistosoRetar(d);
export const amistosoTactica = (tactica) => a().amistosoTactica({ tactica });
/** Con la alineación de qué liga se juega el amistoso (con 2 o más ligas). */
export const amistosoAlineacion = (liga) => a().amistosoAlineacion({ liga });
/** Pone en `liga` la alineación de la liga `de`: { equipo, faltan }. */
export const copiarAlineacion = (de, liga) => a().copiarAlineacion({ de, liga });
export const amistosoResponder = (id, acepta) => a().amistosoResponder({ id, acepta });
export const amistosoRetirar = () => a().amistosoRetirar();

/** Inicio: { partidos (próximos, del más cercano al más lejano), compite, cromo (el del reto de hoy) }. */
export const inicio = () => a().inicio();
/** La jornada de hoy en todas tus ligas (domingo desde las 19:00): { ligas: [...] }. */
export const directos = () => a().directos();
/** Crónica escrita de un partido terminado (`p.cronicaRef`) o portada de una jornada (j|liga|lunes): { titular, texto, vista } |
 * { pendiente } | {}; con `soloLeer`, lo que ya haya ({ vista, porEscribir }). Con t|liga|lunes, { titulares } ya escritos. */
export const cronica = (ref, { soloLeer = false } = {}) => a().cronica({ ref, soloLeer });
/** Resumen del año (desde el 1 de enero): { anio, club, mister, retos, cromos, liga, carrera }. */
export const resumenAnual = () => a().resumenAnual();
/** Retratos de futbolistas por su nombre (como mucho 60): { caras: { nombre: retrato } }. */
export const caras = (nombres) => a().caras({ nombres });
export const charla = (id, opcion) => a().charla({ id, opcion });
export const guardarFavorita = (id = null, liga = null) => a().guardarFavorita({ ...(id ? { id } : {}), liga });
export const recuperarFavorita = (id = null, liga = null) => a().recuperarFavorita({ ...(id ? { id } : {}), liga });
export const renombrarFavorita = (id, nombre) => a().editarFavorita({ id, nombre });
export const borrarFavorita = (id) => a().editarFavorita({ id, borrar: true });
export const guardarEstadio = (estadio) => a().guardarEstadio({ estadio });
export const nombrarEstadio = (nombre) => a().guardarEstadio({ nombre });
/** Jugador de la semana: { ultimo, pendientes: [semanas], historial, galones }. */
export const jugadorSemana = () => a().jugadorSemana();
/** Abre el sobre de regalo del jugador de la semana: { futbolista, semana, quedan }. */
export const abrirSobreSemana = (semana) => a().abrirSobreSemana({ semana });
/** Quiniela del domingo de una liga: signo G|E|P y, si quieres, el marcador (tus goles y los del rival; si descansas, los del `partido` elegido). */
export const guardarQuiniela = (id, signo, mios = null, suyos = null, partido = null) => a().guardarQuiniela({ id, signo, mios, suyos, ...(partido ? { partido } : {}) });
/** Sobres de premio (duelo de retos y quiniela): { pendientes, abiertos }. */
export const premios = () => a().premios();
/** Gasto del mes y donaciones de Ko-fi. Vale 5 minutos: el inicio se pinta muchas veces y el dato cambia cada hora. */
let apoyoGuardado = null;
export function apoyo() {
  if (apoyoGuardado && Date.now() - apoyoGuardado.hora < 5 * 60 * 1000) return apoyoGuardado.promesa;
  const promesa = a().apoyo();
  apoyoGuardado = { promesa, hora: Date.now() };
  promesa.catch(() => { apoyoGuardado = null; });
  return promesa;
}
export const abrirPremio = (tipo, clave) => a().abrirPremio({ tipo, clave });
/** `estado`: 'ofrecido' | 'protegido' (no se cambia) | 'normal'. */
export const ofrecerCromo = (futbolista, estado) => a().ofrecerCromo({ futbolista, estado });
/** Cambio con el equipo `equipo` (su `ref`): `pide` y `da`, listas de futbolistas. */
export const proponerFichaje = (equipo, pide, da) => a().proponerFichaje({ a: equipo, pide, da });
export const fichajesIdeas = () => a().fichajesIdeas();
export const opcionesFichaje = (equipo) => a().opcionesFichaje({ a: equipo });
export const interesCromo = (equipo, futbolista, si = true) => a().interesCromo({ a: equipo, futbolista, si });
/** `d`: { pos?, rareza?, pais? } para buscar o { quitar: id }. */
export const buscoCromo = (d) => a().buscoCromo(d);
export const responderFichaje = (propuesta, acepta) => a().responderFichaje({ propuesta, acepta });
export const cancelarFichaje = (propuesta) => a().cancelarFichaje({ propuesta });
/** Reciclaje de repetidos: { limite, cerrado, premios, reciclables: [{ id, tipo, ultimo, cromo }] }. */
export const reciclaje = () => a().reciclaje();
/** Recicla 1-3 cromos (ids de `reciclables`): { futbolista, rareza }. */
export const reciclar = (cromos) => a().reciclar({ cromos });
/** Escudo con imagen (data URL ya preparada con lib/imagen.js) o null para quitarla. */
export const escudoClub = (imagen) => a().escudoClub({ imagen });
export const escudoLiga = (id, imagen) => a().escudoLiga({ id, imagen });
/** Avatar del míster ({ piel, cara, pelo, colorPelo, barba, ropa, colores, escudo }): devuelve el entrenador. */
export const guardarAvatar = (avatar) => a().guardarAvatar({ avatar });
