// Avatar de la ficha del resultado: el retrato ilustrado del futbolista si llega (final.jugador.avatar.retrato),
// si no su avatar SVG, o un canterano neutro. Sin fotos reales.
import { h } from '../lib/dom.js';
import { Avatar } from './Avatar.js';
import { Retrato } from './Retrato.js';
import { AVATAR_CANTERANO } from '../logica/avatar.js';

export function Silueta({ tamano = 'md', avatar = null } = {}) {
  const dibujo = avatar?.retrato ? Retrato(avatar.retrato, { clase: 'silueta__retrato' }) : Avatar(avatar || AVATAR_CANTERANO);
  return h('div', { class: ['silueta', `silueta--${tamano}`, avatar?.retrato && 'silueta--retrato'], 'aria-hidden': 'true' }, dibujo);
}
