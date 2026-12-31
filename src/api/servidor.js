// Adaptador del SERVIDOR (Vercel Functions en /api + Neon). Mismo contrato que mock.js.
// El navegador nunca habla con la base de datos: todo pasa por /api, que solo devuelve lo que ya
// se puede ver (regla anti-spoiler). Se activa con VITE_API=1.
// Pendiente: las funciones de /api y la sesión anónima con Neon Auth (ver CLAUDE.md, «Por hacer»).

import { ErrorJuego, errorDeRed, tipoPorMensaje } from './errores.js';
import { fuenteServidor } from './buscar.js';

export const nombre = 'servidor';
export const configurado = (() => {
  try { return import.meta.env?.VITE_API === '1'; } catch { return false; }
})();

// Acciones que solo leen. Cualquier otra puede cambiar lo que devuelve `avisos` (puntos, sobres, propuestas…), así que
// antes y después de ella se avisa a quien guarde respuestas (`alEscribir`; lo usa index.js con los avisos).
const LECTURAS = new Set(['sesion', 'hoy', 'estadisticas', 'cromos', 'logros', 'album', 'coleccion', 'pagina', 'cromo', 'repetidos',
  'equipo', 'candidatos', 'ligas', 'liga', 'entrenador', 'fichajes', 'fichajes_ideas', 'opciones_fichaje', 'avisos', 'inicio', 'directo', 'directos', 'amistoso', 'cronica', 'caras', 'resumen_anual', 'premios', 'jugador_semana', 'reciclaje', 'inocentes',
  'carrera', 'carrera_resumen', 'carrera_directo', 'carrera_partido', 'carrera_invitacion', 'push_clave', 'push_estado', 'apoyo']);
let trasEscribir = () => {};
export const alEscribir = (f) => { trasEscribir = f; };

async function llamar(accion, datos = {}) {
  if (!LECTURAS.has(accion)) {
    trasEscribir();
    try { return await pedir(accion, datos); } finally { trasEscribir(); }
  }
  return pedir(accion, datos);
}

async function pedir(accion, datos = {}) {
  let r;
  try {
    r = await fetch(`/api/juego/${accion}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(datos),
    });
  } catch (e) {
    throw errorDeRed(e);
  }
  let cuerpo = null;
  try { cuerpo = await r.json(); } catch { /* sin cuerpo */ }
  if (!r.ok) {
    const mensaje = cuerpo?.error || `Error ${r.status}`;
    throw new ErrorJuego(mensaje, { tipo: cuerpo?.tipo || tipoPorMensaje(mensaje, r.status), estado: r.status });
  }
  return cuerpo;
}

export async function iniciar() {
  await llamar('sesion');
}
export const traspasoCrear = () => llamar('traspaso_crear');
export const traspasoCanjear = (codigo) => llamar('traspaso_canjear', { codigo });
export const empezarReto = (nivel, fecha) => llamar('empezar', { nivel, fecha });
export const responder = (retoId, intento) => llamar('responder', { retoId, ...intento });
export const misEstadisticas = () => llamar('estadisticas');
export const estadosDeHoy = () => llamar('hoy');
export const misLogros = () => llamar('logros');
export const misCromos = () => llamar('cromos');
export const buscarFuente = fuenteServidor;
export function reiniciarDemo() { /* solo en la demo */ }

// Álbum, equipo de la semana y ligas
export const album = () => llamar('album');
export const coleccion = () => llamar('coleccion');
export const paginaClub = (d) => llamar('pagina', d);
export const cromo = (d) => llamar('cromo', d);
export const repetidos = () => llamar('repetidos');
export const inocentes = () => llamar('inocentes');
export const abrirInocentes = () => llamar('abrir_inocentes');
export const equipo = () => llamar('equipo');
export const candidatos = (d) => llamar('candidatos', d);
export const guardarEquipo = (d) => llamar('guardar_equipo', d);
export const ligas = () => llamar('ligas');
export const crearLiga = (d) => llamar('crear_liga', d);
export const unirseLiga = (d) => llamar('unirse_liga', d);
export const liga = (d) => llamar('liga', d);
export const empezarTemporada = (d) => llamar('empezar_temporada', d);
export const quitarEquipo = (d) => llamar('quitar_equipo', d);
export const carrera = () => llamar('carrera');
export const carreraResumen = () => llamar('carrera_resumen');
export const crearCarrera = (d) => llamar('carrera_crear', d);
export const unirseCarrera = (d) => llamar('carrera_unirse', d);
export const carreraInvitacion = (d) => llamar('carrera_invitacion', d);
export const guardarFutbolistaCarrera = (d) => llamar('carrera_futbolista', d);
export const mejorarCarrera = (d) => llamar('carrera_mejorar', d);
export const empezarCarrera = () => llamar('carrera_empezar', {});
export const planCarrera = (d) => llamar('carrera_plan', d);
export const carreraPartido = (d) => llamar('carrera_partido', d);
export const decidirCarrera = (d) => llamar('carrera_decidir', d);
export const preferenciasCarrera = (d) => llamar('carrera_preferencias', d);
export const ordenCarrera = (d) => llamar('carrera_orden', d);
export const carreraDirecto = (d) => llamar('carrera_directo', d);
export const amistosoCarrera = (d) => llamar('carrera_amistoso', d);
export const salirCarrera = () => llamar('carrera_salir', {});
export const habilidadesCarrera = (d) => llamar('carrera_habilidades', d);
export const echarCarrera = (d) => llamar('carrera_echar', d);
export const capitanCarrera = (d) => llamar('carrera_capitan', d);
export const escudoCarrera = (d) => llamar('carrera_escudo', d);
export const pushClave = () => llamar('push_clave');
export const pushSuscribir = (d) => llamar('push_suscribir', d);
export const pushBaja = (d) => llamar('push_baja', d);
export const pushEstado = (d) => llamar('push_estado', d);
export const pushTipos = (d) => llamar('push_tipos', d);
export const fichajes = () => llamar('fichajes');
export const avisos = () => llamar('avisos');
export const directo = (d) => llamar('directo', d);
export const amistoso = () => llamar('amistoso');
export const amistosoRetar = (d) => llamar('amistoso_retar', d);
export const amistosoResponder = (d) => llamar('amistoso_responder', d);
export const amistosoRetirar = () => llamar('amistoso_retirar');
export const amistosoTactica = (d) => llamar('amistoso_tactica', d);
export const amistosoAlineacion = (d) => llamar('amistoso_alineacion', d);
export const copiarAlineacion = (d) => llamar('copiar_alineacion', d);
export const inicio = () => llamar('inicio');
export const directos = () => llamar('directos');
export const cronica = (d) => llamar('cronica', d);
export const resumenAnual = () => llamar('resumen_anual');
export const caras = (d) => llamar('caras', d);
export const charla = (d) => llamar('charla', d);
export const guardarFavorita = (d) => llamar('guardar_favorita', d);
export const recuperarFavorita = (d) => llamar('recuperar_favorita', d);
export const editarFavorita = (d) => llamar('editar_favorita', d);
export const guardarEstadio = (d) => llamar('guardar_estadio', d);
export const jugadorSemana = () => llamar('jugador_semana');
export const abrirSobreSemana = (d) => llamar('abrir_sobre_semana', d);
export const guardarQuiniela = (d) => llamar('guardar_quiniela', d);
export const premios = () => llamar('premios');
export const apoyo = () => llamar('apoyo');
export const abrirPremio = (d) => llamar('abrir_premio', d);
export const ofrecerCromo = (d) => llamar('ofrecer_cromo', d);
export const proponerFichaje = (d) => llamar('proponer_fichaje', d);
export const responderFichaje = (d) => llamar('responder_fichaje', d);
export const cancelarFichaje = (d) => llamar('cancelar_fichaje', d);
export const fichajesIdeas = () => llamar('fichajes_ideas');
export const opcionesFichaje = (d) => llamar('opciones_fichaje', d);
export const interesCromo = (d) => llamar('interes_cromo', d);
export const buscoCromo = (d) => llamar('busco_cromo', d);
export const reciclaje = () => llamar('reciclaje');
export const reciclar = (d) => llamar('reciclar', d);
export const escudoClub = (d) => llamar('escudo_club', d);
export const escudoLiga = (d) => llamar('escudo_liga', d);
export const guardarAvatar = (d) => llamar('guardar_avatar', d);
export const entrenador = () => llamar('entrenador');
export const guardarEntrenador = (d) => llamar('guardar_entrenador', d);
export const mejorarHabilidad = (d) => llamar('mejorar_habilidad', d);
export const redistribuirHabilidades = () => llamar('redistribuir_habilidades');
