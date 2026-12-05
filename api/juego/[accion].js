// POST /api/juego/<accion>: sesion · empezar · responder · estadisticas · hoy · logros · cromos
// y album · coleccion · pagina · cromo · repetidos · equipo · candidatos · guardar_equipo · ligas · crear_liga · unirse_liga · liga
// · entrenador · guardar_entrenador · mejorar_habilidad · empezar_temporada · quitar_equipo
// · fichajes · avisos · ofrecer_cromo · proponer_fichaje · responder_fichaje · cancelar_fichaje · reciclaje · reciclar · escudo_club · escudo_liga · guardar_avatar
import { llamar, jugador, mismoOrigen, enviar, error, leerCuerpo } from '../_comun.js';
import { servicio, conAvatar } from '../_futrack.js';

// Acciones del álbum, el equipo y las ligas (lógica común en src/logica/servicio.js)
const SERVICIO = {
  album: 'album', coleccion: 'coleccion', pagina: 'paginaClub', cromo: 'cromo', repetidos: 'repetidos',
  equipo: 'equipo', candidatos: 'candidatos', guardar_equipo: 'guardarEquipo',
  ligas: 'ligas', crear_liga: 'crearLiga', unirse_liga: 'unirseLiga', liga: 'liga',
  entrenador: 'entrenador', guardar_entrenador: 'guardarEntrenador', mejorar_habilidad: 'mejorarHabilidad', empezar_temporada: 'empezarTemporada',
  quitar_equipo: 'quitarEquipo', directo: 'directo', charla: 'charla', guardar_favorita: 'guardarFavorita', recuperar_favorita: 'recuperarFavorita', guardar_estadio: 'guardarEstadio', jugador_semana: 'jugadorSemana', abrir_sobre_semana: 'abrirSobreSemana', guardar_quiniela: 'guardarQuiniela', premios: 'premios', abrir_premio: 'abrirPremio',
  fichajes: 'fichajes', avisos: 'avisos', ofrecer_cromo: 'ofrecerCromo', proponer_fichaje: 'proponerFichaje',
  responder_fichaje: 'responderFichaje', cancelar_fichaje: 'cancelarFichaje', reciclaje: 'reciclaje', reciclar: 'reciclar', escudo_club: 'escudoClub', escudo_liga: 'escudoLiga', guardar_avatar: 'guardarAvatar',
};

const NIVELES = ['facil', 'normal', 'dificil', 'leyenda'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return enviar(res, 405, { error: 'Método no permitido', tipo: 'servidor' });
  if (!mismoOrigen(req)) return enviar(res, 403, { error: 'Origen no permitido', tipo: 'origen' });
  const accion = String(req.query?.accion || '');
  try {
    const id = await jugador(req, res);
    const b = await leerCuerpo(req);
    switch (accion) {
      case 'sesion': return enviar(res, 200, { ok: true });
      case 'empezar': {
        if (!NIVELES.includes(b.nivel)) return enviar(res, 400, { error: 'Nivel desconocido', tipo: 'sin_reto' });
        return enviar(res, 200, await conAvatar(await llamar('empezar_reto', [id, b.nivel])));
      }
      case 'responder': {
        const reto = Number.parseInt(b.retoId, 10);
        const texto = String(b.texto || '').slice(0, 60);
        if (!Number.isFinite(reto)) return enviar(res, 400, { error: 'Reto no válido', tipo: 'sin_reto' });
        return enviar(res, 200, await conAvatar(await llamar('responder', [id, reto, texto])));
      }
      case 'estadisticas': return enviar(res, 200, await llamar('mis_estadisticas', [id]));
      case 'hoy': return enviar(res, 200, await llamar('estados_hoy', [id]));
      case 'logros': {
        // La vitrina concede al abrirse lo que no depende de un reto (álbum, club, ligas); las páginas
        // completas del álbum necesitan el catálogo y las de partidos de liga, las jornadas (5 dic), así que se cuentan
        // aquí y entran como métricas extra (solo las de la lista blanca de futrack._metricas).
        const album = await servicio.album(id, {}).catch(() => null);
        const liga = await servicio.metricasLogros(id).catch(() => ({}));
        const extra = { paginas_completas: (album?.clubes || []).filter((c) => c.completo).length, ...liga };
        return enviar(res, 200, await llamar('logros_vitrina', [id, JSON.stringify(extra)]));
      }
      case 'cromos': return enviar(res, 200, await llamar('mis_cromos', [id]));
      default:
        if (SERVICIO[accion]) return enviar(res, 200, await servicio[SERVICIO[accion]](id, b));
        return enviar(res, 404, { error: 'Acción desconocida', tipo: 'servidor' });
    }
  } catch (e) {
    return error(res, e);
  }
}
