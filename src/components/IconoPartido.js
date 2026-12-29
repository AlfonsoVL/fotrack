// Iconos ilustrados del partido (6 dic, hoja del usuario con tools/prompts_iconos_partido.json; pasados con
// tools/preparar_iconos_partido.py a public/iconos/): silbato, red, tarjetas, marcaje, lesion y pizarra; y «cerrado»
// (pizarra con candado, 6 dic, para Equipo cerrado / Alineaciones cerradas en Mi equipo).
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export const ICONOS_PARTIDO = ['silbato', 'red', 'tarjetas', 'marcaje', 'lesion', 'pizarra'];
/** <img> decorativo de un icono del partido. */
export const IconoPartido = (nombre, { clase = '', alt = '', perezoso = true } = {}) =>
  h('img', { class: ['icono-partido', clase], src: `/iconos/${nombre}.webp`, alt, 'aria-hidden': alt ? null : 'true', loading: perezoso ? 'lazy' : 'eager', decoding: 'async', draggable: 'false' });
/** Descarga ya los iconos del rótulo del directo (para que el primero no salga vacío). */
export function precargarIconosRotulo() { for (const n of ['silbato', 'red']) { const i = new Image(); i.src = `/iconos/${n}.webp`; } }

// Iconos ilustrados del 7 dic (hojas «retos», «vacias» y «tacticas» de tools/preparar_iconos_partido.py). `Ilustrado`
// cambia un icono de Lucide por su dibujo si lo hay (y si no, deja el de Lucide); `IconoTactica`, el de cada táctica.
const DIBUJO = {
  flame: '/iconos/racha.webp', ticket: '/iconos/quiniela.webp', trophy: '/iconos/copa.webp',
  'calendar-days': '/iconos/calendario.webp', 'calendar-check': '/iconos/calendario.webp', star: '/sellos/estrella.webp',
  package: '/iconos/sobre.webp', recycle: '/iconos/reciclaje.webp', 'book-open': '/iconos/album.webp',
  users: '/iconos/ligas.webp', award: '/sellos/galon.webp', goal: '/sellos/balon.webp', 'circle-check': '/sellos/estrella.webp',
  // 13 dic: los que quedaban con el de línea en tarjetas y cabeceras (hojas «club» y «avisos» y dibujos que ya había)
  flask: '/iconos/quimica.webp', newspaper: '/iconos/cronica.webp', shirt: '/iconos/camiseta.webp', crown: '/iconos/corona.webp',
  megaphone: '/iconos/megafono.webp', radio: '/iconos/directo.webp', sparkle: '/iconos/destello.webp', sparkles: '/iconos/destello.webp',
  timer: '/iconos/cronometro.webp', bell: '/iconos/campana.webp', 'triangle-alert': '/iconos/aviso.webp', 'circle-x': '/iconos/fallo.webp',
  shield: '/iconos/escudo.webp', lightbulb: '/iconos/pista.webp', handshake: '/iconos/fichajes.webp', repeat: '/iconos/fichajes.webp',
  'layers-cromos': '/iconos/album.webp', zap: '/iconos/pizarra.webp',
  // 14 dic (Álbum, Logros, Reciclaje y Novedades con el diseño del usuario)
  clock: '/iconos/cronometro.webp', 'clipboard-list': '/iconos/pizarra.webp', 'circle-help': '/iconos/ayuda.webp',
};
export function Ilustrado(lucide, tam = 20, { clase = '', dibujo = null } = {}) {
  const src = dibujo ? `/iconos/${dibujo}.webp` : DIBUJO[lucide];
  if (!src) return icon(lucide, { size: tam, className: clase });
  return h('img', { class: ['icono-ilustrado', clase], src, alt: '', 'aria-hidden': 'true', decoding: 'async', draggable: 'false', width: tam, height: tam, style: `width:${tam}px;height:${tam}px` });
}
const TAC = { presion: 'tac-presion', posesion: 'tac-posesion', autobus: 'tac-autobus', contra: 'tac-contraataque', equilibrada: 'tac-equilibrada', directo: 'tac-directo' };
export const IconoTactica = (t, tam = 16) => (TAC[t?.id] ? Ilustrado(null, tam, { dibujo: TAC[t.id], clase: 'icono-tactica' }) : icon(t?.icono || 'circle', { size: tam, className: 'icono-tactica' }));
