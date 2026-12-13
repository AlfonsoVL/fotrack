// Tipos de aviso al móvil (13 dic, a petición del usuario: «en Ajustes, todos los tipos de notificaciones para activar
// por separado»). Lógica pura, la usan el servidor (qué aviso es de qué tipo y a quién mandarlo) y Ajustes (los
// interruptores). Cada suscripción (un navegador) guarda los suyos en push_suscripciones.tipos; null = todos.
export const TIPOS_AVISO = [
  { id: 'carrera-previa', grupo: 'Modo carrera', titulo: 'Hoy hay partido', texto: 'Hacia las 20:00 del jueves, con los momentos clave que te faltan.' },
  { id: 'carrera-directo', grupo: 'Modo carrera', titulo: 'Empieza el directo', texto: 'A las 21:00, cuando arranca el partido de tu club.' },
  { id: 'liga-cierre', grupo: 'Liga de cromos', titulo: 'Cierre de alineaciones', texto: 'El domingo hacia las 18:00, antes de que se cierren a las 19:00.' },
  { id: 'liga-directo', grupo: 'Liga de cromos', titulo: 'Empieza la jornada', texto: 'El domingo poco antes de las 20:00, con la hora de tu partido.' },
  { id: 'liga-partido', grupo: 'Liga de cromos', titulo: 'Empieza tu partido', texto: 'Cuando le toca a tu equipo, con el enlace a tu partido en directo.' },
];
export const IDS_AVISO = TIPOS_AVISO.map((t) => t.id);

/** Lista válida y sin repetidos (en el orden de TIPOS_AVISO); null si no es una lista. */
export function tiposAvisoLimpios(tipos) {
  if (!Array.isArray(tipos)) return null;
  return IDS_AVISO.filter((id) => tipos.includes(id));
}
/** ¿Esa suscripción quiere ese tipo? (null = todos, de antes de poder elegir). */
export const quiereAviso = (tipos, tipo) => tipos == null || tipos.includes(tipo);
