// POST /api/juego/<accion>: sesion · empezar · responder · estadisticas · hoy · logros · cromos
// y album · coleccion · pagina · cromo · repetidos · equipo · candidatos · guardar_equipo · ligas · crear_liga · unirse_liga · liga
// · entrenador · guardar_entrenador · mejorar_habilidad · redistribuir_habilidades · empezar_temporada · quitar_equipo
// · fichajes · avisos · inicio · ofrecer_cromo · amistoso · amistoso_retar · amistoso_responder · amistoso_retirar · amistoso_tactica · proponer_fichaje · responder_fichaje · cancelar_fichaje · fichajes_ideas · opciones_fichaje · interes_cromo · busco_cromo · reciclaje · reciclar · inocentes · abrir_inocentes · escudo_club · escudo_liga · guardar_avatar
import { randomInt } from 'node:crypto';
import { llamar, jugador, nuevaSesion, mismoOrigen, enviar, error, leerCuerpo } from '../_comun.js';
import { servicio, conAvatar, almacen } from '../_futrack.js';
import { clavesVapid } from '../_push.js';
import { estadoApoyo } from '../_apoyo.js';

// Acciones del álbum, el equipo y las ligas (lógica común en src/logica/servicio.js)
const SERVICIO = {
  album: 'album', coleccion: 'coleccion', pagina: 'paginaClub', cromo: 'cromo', repetidos: 'repetidos', inocentes: 'inocentes', abrir_inocentes: 'abrirInocentes',
  equipo: 'equipo', candidatos: 'candidatos', guardar_equipo: 'guardarEquipo',
  ligas: 'ligas', crear_liga: 'crearLiga', unirse_liga: 'unirseLiga', liga: 'liga',
  entrenador: 'entrenador', guardar_entrenador: 'guardarEntrenador', mejorar_habilidad: 'mejorarHabilidad', redistribuir_habilidades: 'redistribuirHabilidades', empezar_temporada: 'empezarTemporada',
  quitar_equipo: 'quitarEquipo', resumen_anual: 'resumenAnual', directo: 'directo', directos: 'directos', amistoso: 'amistoso', amistoso_retar: 'amistosoRetar', amistoso_responder: 'amistosoResponder', amistoso_retirar: 'amistosoRetirar', amistoso_tactica: 'amistosoTactica', amistoso_alineacion: 'amistosoAlineacion', copiar_alineacion: 'copiarAlineacion', cronica: 'cronica', caras: 'caras', charla: 'charla', guardar_favorita: 'guardarFavorita', recuperar_favorita: 'recuperarFavorita', editar_favorita: 'editarFavorita', guardar_estadio: 'guardarEstadio', jugador_semana: 'jugadorSemana', abrir_sobre_semana: 'abrirSobreSemana', guardar_quiniela: 'guardarQuiniela', premios: 'premios', abrir_premio: 'abrirPremio',
  fichajes: 'fichajes', avisos: 'avisos', inicio: 'inicio', ofrecer_cromo: 'ofrecerCromo', proponer_fichaje: 'proponerFichaje',
  fichajes_ideas: 'fichajesIdeas', opciones_fichaje: 'opcionesFichaje', interes_cromo: 'interesCromo', busco_cromo: 'buscoCromo',
  responder_fichaje: 'responderFichaje', cancelar_fichaje: 'cancelarFichaje', reciclaje: 'reciclaje', reciclar: 'reciclar', escudo_club: 'escudoClub', escudo_liga: 'escudoLiga', guardar_avatar: 'guardarAvatar',
  carrera: 'carrera', carrera_resumen: 'carreraResumen', carrera_crear: 'crearCarrera', carrera_unirse: 'unirseCarrera', carrera_invitacion: 'carreraInvitacion',
  carrera_futbolista: 'guardarFutbolistaCarrera', carrera_mejorar: 'mejorarCarrera', carrera_empezar: 'empezarCarrera', carrera_plan: 'planCarrera', carrera_partido: 'carreraPartido', carrera_decidir: 'decidirCarrera', carrera_preferencias: 'preferenciasCarrera', carrera_orden: 'ordenCarrera', carrera_directo: 'carreraDirecto', carrera_amistoso: 'amistosoCarrera', carrera_salir: 'salirCarrera', carrera_habilidades: 'habilidadesCarrera', carrera_echar: 'echarCarrera', carrera_capitan: 'capitanCarrera', carrera_escudo: 'escudoCarrera',
  push_suscribir: 'pushSuscribir', push_baja: 'pushBaja', push_estado: 'pushEstado', push_tipos: 'pushTipos',
};

// Sin 0/O/1/I/L para que se pueda dictar y teclear sin confusiones
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const limpiarCodigo = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

const NIVELES = ['facil', 'normal', 'dificil', 'leyenda'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return enviar(res, 405, { error: 'Método no permitido', tipo: 'servidor' });
  if (!mismoOrigen(req)) return enviar(res, 403, { error: 'Origen no permitido', tipo: 'origen' });
  const accion = String(req.query?.accion || '');
  try {
    const b = await leerCuerpo(req);
    // Canjear un código de traspaso: va antes de «jugador()» para no crear un jugador vacío que se quedaría huérfano
    if (accion === 'traspaso_canjear') {
      const codigo = limpiarCodigo(b.codigo);
      if (codigo.length !== 8) return enviar(res, 400, { error: 'Código no válido', tipo: 'codigo' });
      const token = nuevaSesion(res);
      const vale = await llamar('traspaso_canjear', [codigo, token]);
      if (!vale) { res.removeHeader('Set-Cookie'); return enviar(res, 400, { error: 'Código no válido o caducado', tipo: 'codigo' }); }
      return enviar(res, 200, { ok: true });
    }
    const id = await jugador(req, res);
    switch (accion) {
      case 'traspaso_crear': {
        const codigo = Array.from({ length: 8 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
        const r = await llamar('traspaso_crear', [id, codigo]);
        return enviar(res, 200, { codigo: `${codigo.slice(0, 4)}-${codigo.slice(4)}`, expira_en: r?.expira_en || 600 });
      }
      case 'sesion': return enviar(res, 200, { ok: true });
      case 'empezar': {
        if (!NIVELES.includes(b.nivel)) return enviar(res, 400, { error: 'Nivel desconocido', tipo: 'sin_reto' });
        return enviar(res, 200, await conAvatar(await llamar('empezar_reto', [id, b.nivel])));
      }
      case 'responder': {
        const reto = Number.parseInt(b.retoId, 10);
        const texto = String(b.texto || '').slice(0, 60);
        if (!Number.isFinite(reto)) return enviar(res, 400, { error: 'Reto no válido', tipo: 'sin_reto' });
        return enviar(res, 200, await conAvatar(await llamar('responder', [id, reto, texto, b.salio === true])));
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
      // Avisos al móvil (13 dic): la clave pública VAPID para suscribirse (pública por definición)
      case 'push_clave': return enviar(res, 200, { clave: (await clavesVapid(() => almacen.clavePushPrivada()))?.publica || null });
      // Gasto en Neon del mes y donaciones de Ko-fi (22 dic): igual para todos
      case 'apoyo': return enviar(res, 200, await estadoApoyo());
      default:
        if (SERVICIO[accion]) return enviar(res, 200, await servicio[SERVICIO[accion]](id, b));
        return enviar(res, 404, { error: 'Acción desconocida', tipo: 'servidor' });
    }
  } catch (e) {
    return error(res, e);
  }
}
