// Pantalla de fallo (diseño 7): X roja con destellos, «¡Ups!», la pista nueva y «Continuar».
import { Ilustrado } from './IconoPartido.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { valorPista } from './Pistas.js';

export function Fallo({ pista, clubNuevo, aviso = '', onContinuar }) {
  const boton = h('button', { class: 'btn btn--primario', type: 'button', onclick: onContinuar }, 'Continuar');
  const el = h('section', { class: 'fallo', role: 'alert' },
    h('div', { class: 'fallo__x', 'aria-hidden': 'true' }, Ilustrado('circle-x', 84)),
    h('h2', { class: 'fallo__titulo' }, '¡Ups!'),
    h('p', { class: 'fallo__texto' }, 'No era ese jugador…'),
    pista || clubNuevo ? h('div', { class: 'fallo__pista' },
      h('p', { class: 'fallo__pista-titulo' }, Ilustrado('lightbulb', 22), clubNuevo && !pista ? 'Nuevo club destapado' : 'Nueva pista desbloqueada:'),
      pista ? h('p', { class: 'fallo__pista-valor' }, `${pista.etiqueta}: `, h('strong', {}, valorPista(pista))) : null,
      clubNuevo && pista ? h('p', { class: 'fallo__pista-extra' }, 'Y se destapa otro club de su trayectoria.') : null) : null,
    aviso ? h('p', { class: 'fallo__aviso' }, aviso) : null,
    boton);
  el.enfocar = () => boton.focus();
  return el;
}
