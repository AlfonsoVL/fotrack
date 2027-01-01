// Detalle de un cromo (diseño «Cromo»): cromo grande, atributos, trayectoria resumida,
// en qué otras páginas del álbum aparece y cuándo se consiguió.
import { Puestos } from './Puestos.js';
import { Ilustrado } from './IconoPartido.js';
import { PlacaEspecial } from './PlacaEspecial.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { Cromo, Atributos } from './Cromo.js';
import { Escudo } from './Escudo.js';
import { abrirHoja } from './Hoja.js';
import { fechaLarga, NOMBRE_NIVEL } from '../lib/format.js';
import { NIVEL_EXTRA, TOPE_FACIL, mediaConForma } from '../logica/atributos.js';
import { Marca } from './Sello.js';
import { LeyendaPlegada } from './LeyendaIconos.js';

/** `semana` ({ base, forma }): si se abre desde Mi equipo, explica por qué ahí sale con otra media (el cromo no lleva la forma). */
export async function abrirCromo(futbolista, semana = null) {
  let d;
  try { d = await api.cromo(futbolista); } catch { return; }
  abrirHoja({
    titulo: 'Cromo',
    clase: 'hoja--cromo',
    contenido: h('div', { class: 'cromo-detalle' },
      Cromo(d, { tamano: 'grande' }),
      semana ? h('p', { class: 'texto-suave cromo-detalle__semana' }, `Media del cromo: ${d.atributos.media}. `,
        semana.base !== d.atributos.media ? `Esta semana cuenta otra copia, de media ${semana.base}. ` : null,
        semana.forma ? `Esta semana tiene ${semana.forma > 0 ? '+' : '−'}${Math.abs(semana.forma)} de forma: en su sitio juega con ${mediaConForma(semana.base, semana.forma)}.` : 'Esta semana su forma ni suma ni resta.') : null,
      d.puestos?.length ? h('section', { class: 'cromo-detalle__bloque cromo-detalle__puestos' },
        h('h3', {}, 'También juega de'), Puestos(d.puestos, { grande: true }),
        h('p', { class: 'texto-suave' }, 'En esos puestos solo pierde 3 de media y no resta química.')) : null,
      Atributos(d.atributos),
      h('section', { class: 'cromo-detalle__bloque' },
        h('h3', {}, 'Trayectoria (resumen)'),
        h('ol', { class: 'trayectoria-mini' }, d.trayectoria.map((t, i) => h('li', {},
          i ? icon('arrow-right', { size: 16, className: 'trayectoria-mini__flecha' }) : null,
          Escudo(t.escudo, { tamano: 'sm' }))))),
      d.paginas.length > 1 ? h('section', { class: 'cromo-detalle__bloque' },
        h('h3', {}, 'También en estas páginas'),
        h('p', {}, d.paginas.map((p) => p.nombre).join(' · '))) : null,
      d.especiales?.length ? h('section', { class: 'cromo-detalle__bloque especiales' },
        h('h3', {}, icon('sparkles', { size: 18 }), d.especiales.length > 1 ? 'Habilidades especiales' : 'Habilidad especial'),
        h('ul', {}, d.especiales.map((e) => h('li', { class: ['especial', e.principal && 'is-principal'] },
          PlacaEspecial(e, { tamano: e.principal ? 'lg' : 'md', clase: 'especial__placa' }),
          h('div', {},
            h('strong', {}, e.nombre, h('small', {}, e.principal ? 'Su firma' : 'Secundaria · a la mitad')),
            e.dato ? h('p', { class: 'especial__dato' }, e.dato) : null,
            h('p', { class: 'especial__efecto' }, h('b', {}, `${e.efectoNombre}: `), e.texto)))))) : null,
      d.galones ? h('section', { class: 'cromo-detalle__bloque cromo-detalle__galones' },
        Marca('galon', { clase: 'galon--grande' }),
        h('p', {}, h('strong', {}, d.galones === 1 ? 'Jugador de la semana' : `Jugador de la semana ×${d.galones}`), h('br'),
          d.galones === 1 ? 'Fue el mejor de tu equipo un domingo.' : `Fue el mejor de tu equipo ${d.galones} domingos.`)) : null,
      h('section', { class: 'cromo-detalle__bloque cromo-detalle__conseguido' },
        Ilustrado('calendar-days', 22),
        h('p', {}, `${d.cedido ? 'Cambiado' : 'Conseguido'} el ${fechaLarga(d.conseguido.fecha)}`, d.conseguido.intentos ? h('br') : null,
          d.conseguido.intentos ? `Acertado en ${d.conseguido.intentos} ${d.conseguido.intentos === 1 ? 'intento' : 'intentos'}` : null,
          !d.cedido && d.copias > 1 ? h('br') : null, d.copias > 1 ? `Lo tienes ${d.copias} veces` : null,
          d.nivel ? h('br') : null, d.nivel === 'consuelo' ? `Cromo de consolación por fallar un reto: ${NIVEL_EXTRA.consuelo} de media`
            : d.nivel === 'reciclaje' ? 'Cromo reciclado de tus repetidos: sin extra de media'
            : d.nivel === 'fichaje' ? (d.cedido ? 'Lo cambiaste en el mercado: sigue pegado en tu álbum, pero ya no lo puedes alinear' : 'Llegó en el mercado de fichajes: sin extra de media')
            : d.nivel === 'sobre' ? 'Salió de un sobre: sin extra de media'
            : d.sinExtra ? `Reto ${NOMBRE_NIVEL[d.nivel]}, sin su +${NIVEL_EXTRA[d.nivel]}: se salió de la app durante el reto`
            : d.topado ? `Sello del reto Fácil: como mucho ${TOPE_FACIL} de media, contando las estrellas`
            : d.nivel ? `Sello del reto ${NOMBRE_NIVEL[d.nivel]}: ${NIVEL_EXTRA[d.nivel] ? `+${NIVEL_EXTRA[d.nivel]} de media` : 'sin extra'}` : null)),
      LeyendaPlegada()),
  });
}
