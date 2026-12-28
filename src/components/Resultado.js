// Final de la partida, como en los diseños 8 (victoria) y 9 (derrota).
// Victoria: cinta verde «¡Correcto!», «Era <nombre>», ficha con foto (silueta), bandera y posición,
// trayectoria completa, dato curioso y «Compartir resultado».
// Derrota: cinta roja «¡Reto fallado!», «El jugador era:», nombre, foto redonda, país · posición,
// trayectoria principal y «Volver al inicio».
import { Ilustrado } from './IconoPartido.js';
import { h, prefiereMenosMovimiento } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Escudo } from './Escudo.js';
import { Silueta } from './Silueta.js';
import { anios } from '../lib/format.js';
import { textoCompartir, compartir } from '../lib/share.js';
import { juegoLimpio, salidasDe, perdioExtra } from '../lib/juegoLimpio.js';
import { NIVEL_EXTRA } from '../logica/atributos.js';
import { Toast } from './Toast.js';

function Confeti() {
  if (prefiereMenosMovimiento()) return null;
  const colores = ['var(--c-acento)', 'var(--nivel-normal)', 'var(--nivel-leyenda)', 'var(--nivel-dificil)', 'var(--c-error)', '#ffffff'];
  return h('div', { class: 'confeti', 'aria-hidden': 'true' },
    Array.from({ length: 40 }, (_, i) => h('span', { style: {
      '--x': `${(i * 37) % 100}%`, '--d': `${(i % 8) * 80}ms`, '--r': `${(i * 53) % 360}deg`, '--c': colores[i % colores.length],
    } })));
}

// Rótulo del resultado al estilo marcador de estadio: placa oscura con borde de neón, icono en un círculo y
// texto en cursiva con brillo; un destello la cruza al aparecer. Verde al acertar, rojo al fallar.
function Veredicto(texto, icono) {
  return h('h2', { class: 'resultado__cinta' },
    h('span', { class: 'resultado__icono', 'aria-hidden': 'true' }, icon(icono, { size: 26 })),
    h('span', { class: 'resultado__texto' }, texto));
}

function ListaTrayectoria(trayectoria) {
  return h('ul', { class: 'ficha__trayectoria' }, trayectoria.map((t) => h('li', {},
    Escudo(t.escudo, { tamano: 'sm' }),
    h('span', { class: 'ficha__club' }, t.club, t.cedido ? h('span', { class: 'chip chip--cedido chip--mini' }, 'Cedido') : null),
    h('span', { class: 'ficha__anios' }, anios(t)))));
}

/** Juego limpio (4 dic): candado si el reto se jugó entero aquí sin salir de la app más de 15 s. */
function JuegoLimpio(estado) {
  const limpio = juegoLimpio(estado.reto?.id);
  if (limpio == null) return null;
  const n = salidasDe(estado.reto.id);
  const extra = estado.estado === 'ganado' && perdioExtra(estado.reto.id) ? NIVEL_EXTRA[estado.reto.nivel] : 0;
  return limpio
    ? h('p', { class: 'juego-limpio is-limpio' }, icon('lock', { size: 16 }), h('span', {}, h('strong', {}, 'Sin salir de la app'), ' · sale en el resultado que compartes'))
    : h('p', { class: 'juego-limpio' }, icon('unlock', { size: 16 }), h('span', {}, n === 1 ? 'Saliste de la app una vez durante el reto' : `Saliste de la app ${n} veces durante el reto`, extra ? ` · sin candado y sin el +${extra} en el cromo` : ' · sin candado'));
}

function BotonCompartir(estado, clase = 'btn--primario') {
  return h('button', {
    class: ['btn', clase], type: 'button',
    onclick: async () => {
      const r = await compartir(textoCompartir(estado));
      if (r === 'copiado') Toast('Resultado copiado. ¡Pégalo donde quieras!');
      else if (r === 'error') Toast('No se ha podido compartir.', { tipo: 'error' });
    },
  }, icon('share-2', { size: 20 }), 'Compartir resultado');
}

export function Resultado(estado, { onInicio, onRuta = null }) {
  const { jugador, dato } = estado.final;
  if (estado.estado !== 'ganado') {
    return h('section', { class: 'resultado resultado--perdido', 'aria-live': 'polite' },
      Veredicto('¡Reto fallado!', 'x'),
      h('p', { class: 'resultado__sub' }, 'El jugador era:'),
      h('p', { class: 'resultado__nombre' }, jugador.nombre),
      h('div', { class: 'resultado__foto' }, Silueta({ tamano: 'redonda', avatar: jugador.avatar })),
      h('p', { class: 'resultado__datos' }, `${jugador.nacionalidad.bandera} ${jugador.nacionalidad.pais}`, h('span', { 'aria-hidden': 'true' }, ' • '), jugador.posicion),
      h('article', { class: 'ficha' },
        h('h3', { class: 'ficha__subtitulo' }, 'Trayectoria principal:'),
        ListaTrayectoria(jugador.trayectoria)),
      JuegoLimpio(estado),
      h('div', { class: 'resultado__acciones' },
        h('button', { class: 'btn btn--primario', type: 'button', onclick: onInicio }, 'Volver al inicio'),
        BotonCompartir(estado, 'btn--secundario')));
  }
  return h('section', { class: 'resultado resultado--ganado', 'aria-live': 'polite' },
    Confeti(),
    Veredicto('¡Correcto!', 'check'),
    h('p', { class: 'resultado__era' }, `Era ${jugador.nombre}`),
    h('article', { class: 'ficha' },
      h('div', { class: 'ficha__cabecera' },
        Silueta({ tamano: 'lg', avatar: jugador.avatar }),
        h('div', { class: 'ficha__datos' },
          h('p', { class: 'ficha__linea' }, h('span', { class: 'ficha__bandera' }, jugador.nacionalidad.bandera), jugador.nacionalidad.pais),
          h('p', { class: 'ficha__linea' }, jugador.posicion),
          jugador.seleccion?.partidos ? h('p', { class: 'ficha__linea ficha__linea--tenue' }, `${jugador.seleccion.partidos} partidos con ${jugador.seleccion.pais}`) : null)),
      h('h3', { class: 'ficha__subtitulo' }, 'Trayectoria completa'),
      ListaTrayectoria(jugador.trayectoria)),
    dato ? h('aside', { class: 'dato' },
      Ilustrado('lightbulb', 24, { clase: 'dato__icono' }),
      h('div', {}, h('strong', { class: 'dato__titulo' }, 'Dato curioso:'), h('p', {}, dato))) : null,
    JuegoLimpio(estado),
    h('div', { class: 'resultado__acciones' },
      BotonCompartir(estado),
      onRuta ? h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => onRuta('album') }, icon('layers-cromos', { size: 20 }), 'Ver mi álbum') : null,
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: onInicio }, icon('home', { size: 20 }), 'Volver al inicio')));
}
