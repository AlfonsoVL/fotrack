// Sustituye a mock.js en las compilaciones con servidor (VITE_API=1, ver vite.config.js):
// así los datos de la demo (con las soluciones) nunca viajan en el bundle de producción.
export const nombre = 'sin-demo';
const no = () => { throw new Error('Demo no disponible'); };
export const empezarReto = no;
export const responder = no;
export const misEstadisticas = no;
export const estadosDeHoy = no;
export const misLogros = no;
export const misCromos = no;
export const buscarFuente = no;
export function reiniciarDemo() { /* sin demo */ }
export const album = no;
export const coleccion = no;
export const paginaClub = no;
export const cromo = no;
export const repetidos = no;
export const equipo = no;
export const candidatos = no;
export const guardarEquipo = no;
export const ligas = no;
export const crearLiga = no;
export const unirseLiga = no;
export const liga = no;
export const entrenador = no;
export const guardarEntrenador = no;
export const mejorarHabilidad = no;
export const empezarTemporada = no;
export const quitarEquipo = no;
export const fichajes = no;
export const avisos = no;
export const directo = no;
export const charla = no;
export const ofrecerCromo = no;
export const proponerFichaje = no;
export const responderFichaje = no;
export const cancelarFichaje = no;
