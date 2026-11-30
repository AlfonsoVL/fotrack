// Errores del juego con un "tipo" que la interfaz sabe pintar.
// tipo: 'sin_reto' | 'limite' | 'red' | 'sesion' | 'terminada' | 'servidor' | 'origen'

export class ErrorJuego extends Error {
  constructor(mensaje, { tipo = 'servidor', estado = 0, codigo = '' } = {}) {
    super(mensaje);
    this.name = 'ErrorJuego';
    this.tipo = tipo;
    this.estado = estado;
    this.codigo = codigo;
  }
}

/** Clasifica un mensaje de PostgREST / del mock. */
export function tipoPorMensaje(mensaje, estado = 0, codigo = '') {
  const m = String(mensaje || '').toLowerCase();
  if (estado === 429) return 'limite';
  if (m.includes('no hay reto')) return 'sin_reto';
  if (m.includes('ya ha terminado')) return 'terminada';
  if (m.includes('sesión') || estado === 401 || codigo === '28000') return 'sesion';
  if (estado === 403) return 'origen';
  return 'servidor';
}

export function errorDeRed(causa) {
  const sinConexion = typeof navigator !== 'undefined' && navigator.onLine === false;
  const e = new ErrorJuego(
    sinConexion ? 'Sin conexión' : 'No hemos podido conectar con el servidor',
    { tipo: 'red' },
  );
  e.cause = causa;
  e.sinConexion = sinConexion;
  return e;
}
