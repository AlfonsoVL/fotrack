// Estados de carga y error.
import { Ilustrado } from './IconoPartido.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function LoadingState(texto = 'Calentando…') {
  return h('div', { class: 'estado estado--carga', role: 'status' },
    h('span', { class: 'estado__balon', 'aria-hidden': 'true' }, Ilustrado('goal', 44)),
    h('p', {}, texto));
}

const TEXTOS = {
  red: ['Sin conexión', 'Parece que el partido se ha cortado. Comprueba tu conexión y vuelve a intentarlo.', 'wifi-off'],
  sesion: ['No hemos podido entrar', 'No se ha podido abrir tu sesión de juego.', 'triangle-alert'],
  sin_reto: ['Hoy no hay reto', 'Todavía no hay reto para este día. Vuelve mañana.', 'calendar-days'],
  limite: ['Demasiadas peticiones', 'Espera unos segundos y vuelve a intentarlo.', 'hourglass'],
  servidor: ['Algo ha fallado', 'El servidor no responde como esperábamos.', 'triangle-alert'],
};

export function ErrorState({ error, onReintentar, onInicio } = {}) {
  const [titulo, texto, ico] = TEXTOS[error?.tipo] || TEXTOS.servidor;
  return h('div', { class: 'estado estado--error', role: 'alert' },
    h('span', { class: 'estado__icono' }, icon(ico, { size: 36 })),
    h('h2', {}, titulo), h('p', {}, texto),
    h('div', { class: 'estado__acciones' },
      onReintentar ? h('button', { class: 'btn btn--primario', type: 'button', onclick: onReintentar }, icon('refresh-cw', { size: 18 }), 'Reintentar') : null,
      onInicio ? h('button', { class: 'btn btn--secundario', type: 'button', onclick: onInicio }, icon('home', { size: 18 }), 'Volver al inicio') : null));
}
