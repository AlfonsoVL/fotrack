// Avatar genérico para la ficha del resultado: el del futbolista si llega (final.jugador.avatar),
// o un canterano neutro. Sin fotos reales.
import { h } from '../lib/dom.js';
import { Avatar } from './Avatar.js';
import { AVATAR_CANTERANO } from '../logica/avatar.js';

export function Silueta({ tamano = 'md', avatar = null } = {}) {
  return h('div', { class: ['silueta', `silueta--${tamano}`], 'aria-hidden': 'true' }, Avatar(avatar || AVATAR_CANTERANO));
}
