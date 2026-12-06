// Iconos ilustrados del partido (6 dic, hoja del usuario con tools/prompts_iconos_partido.json; pasados con
// tools/preparar_iconos_partido.py a public/iconos/): silbato, red, tarjetas, marcaje, lesion y pizarra; y «cerrado»
// (pizarra con candado, 6 dic, para Equipo cerrado / Alineaciones cerradas en Mi equipo).
import { h } from '../lib/dom.js';

export const ICONOS_PARTIDO = ['silbato', 'red', 'tarjetas', 'marcaje', 'lesion', 'pizarra'];
/** <img> decorativo de un icono del partido. */
export const IconoPartido = (nombre, { clase = '', alt = '', perezoso = true } = {}) =>
  h('img', { class: ['icono-partido', clase], src: `/iconos/${nombre}.webp`, alt, 'aria-hidden': alt ? null : 'true', loading: perezoso ? 'lazy' : 'eager', decoding: 'async', draggable: 'false' });
/** Descarga ya los iconos del rótulo del directo (para que el primero no salga vacío). */
export function precargarIconosRotulo() { for (const n of ['silbato', 'red']) { const i = new Image(); i.src = `/iconos/${n}.webp`; } }
