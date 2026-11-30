// Final de la partida: acierto o fallo, ficha completa del jugador, dato curioso, cromo y compartir.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Escudo } from './Escudo.js';
import { Silueta } from './Silueta.js';
import { Countdown } from './Countdown.js';
import { anios, NOMBRE_NIVEL } from '../lib/format.js';
import { textoCompartir, compartir } from '../lib/share.js';
import { Toast } from './Toast.js';
import { prefiereMenosMovimiento } from '../lib/dom.js';

const RAREZA = { bronce: 'Bronce', plata: 'Plata', oro: 'Oro', leyenda: 'Leyenda' };

function Confeti() {
  if (prefiereMenosMovimiento()) return null;
  const colores = ['var(--c-acento)', 'var(--nivel-normal)', 'var(--nivel-leyenda)', 'var(--nivel-dificil)', 'var(--c-error)', '#ffffff'];
  return h('div', { class: 'confeti', 'aria-hidden': 'true' },
    Array.from({ length: 36 }, (_, i) => h('span', { style: {
      '--x': `${(i * 37) % 100}%`, '--d': `${(i % 7) * 90}ms`, '--r': `${(i * 53) % 360}deg`, '--c': colores[i % colores.length],
    } })));
}

export function Resultado(estado, { onInicio }) {
  const { jugador, dato, cromo } = estado.final;
  const ganado = estado.estado === 'ganado';
  const botonCompartir = h('button', {
    class: 'btn btn--primario', type: 'button',
    onclick: async () => {
      const r = await compartir(textoCompartir(estado));
      if (r === 'copiado') Toast('Resultado copiado. ¡Pégalo donde quieras!');
      else if (r === 'error') Toast('No se ha podido compartir.', { tipo: 'error' });
    },
  }, icon('share-2', { size: 20 }), 'Compartir resultado');

  return h('section', { class: ['resultado', ganado ? 'resultado--ganado' : 'resultado--perdido'], 'aria-live': 'polite' },
    ganado ? Confeti() : null,
    h('h2', { class: 'resultado__cinta' }, ganado ? '¡Correcto!' : '¡Reto fallado!'),
    h('p', { class: 'resultado__sub' }, ganado ? `Acertado en ${estado.intentos.length} de ${estado.max}` : 'El jugador era:'),
    h('article', { class: 'ficha' },
      h('div', { class: 'ficha__cabecera' },
        Silueta({ tamano: 'lg' }),
        h('div', { class: 'ficha__datos' },
          h('h3', { class: 'ficha__nombre' }, jugador.nombre),
          h('p', { class: 'ficha__linea' }, `${jugador.nacionalidad.bandera} ${jugador.nacionalidad.pais}`),
          h('p', { class: 'ficha__linea' }, jugador.posicion),
          h('p', { class: 'ficha__linea ficha__linea--tenue' }, `${jugador.seleccion.partidos} partidos con ${jugador.seleccion.pais}`))),
      h('h4', { class: 'ficha__subtitulo' }, 'Trayectoria completa'),
      h('ul', { class: 'ficha__trayectoria' }, jugador.trayectoria.map((t) => h('li', {},
        Escudo(t.escudo, { tamano: 'sm' }),
        h('span', { class: 'ficha__club' }, t.club, t.cedido ? h('span', { class: 'chip chip--cedido chip--mini' }, 'Cedido') : null),
        h('span', { class: 'ficha__anios' }, anios(t)))))),
    dato ? h('aside', { class: 'dato' },
      icon('lightbulb', { size: 22, className: 'dato__icono' }),
      h('div', {}, h('strong', { class: 'dato__titulo' }, 'Dato curioso'), h('p', {}, dato))) : null,
    cromo ? h('div', { class: ['cromo-ganado', `rareza-${cromo.rareza}`] },
      icon('sparkle', { size: 20 }),
      h('span', {}, `Nuevo cromo ${RAREZA[cromo.rareza]}${cromo.aLaPrimera ? ' · a la primera' : ''}`),
      h('span', { class: 'cromo-ganado__pie' }, 'Se guardará en tu álbum')) : null,
    h('div', { class: 'resultado__acciones' },
      botonCompartir,
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: onInicio }, icon('home', { size: 20 }), 'Volver al inicio')),
    Countdown({ etiqueta: `Próximo ${NOMBRE_NIVEL[estado.reto.nivel]} en` }));
}
