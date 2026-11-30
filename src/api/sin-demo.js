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
