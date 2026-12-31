// Final de la partida, como en los diseños 8 (victoria) y 9 (derrota).
// Victoria (31 dic, tablero del usuario, tools/prompt_reto_acertado.txt): portada de estadio con el futbolista, «Tus premios»,
// lo que se comparte con su botón, la trayectoria como un camino, el dato curioso y los accesos.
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
import { puntosReto } from '../logica/duelo.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { Cromo } from './Cromo.js';
import { IconoNivel } from './Sello.js';
import { Retrato } from './Retrato.js';
import { Countdown } from './Countdown.js';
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

export function Resultado(estado, { onInicio, onRuta = null, premios = null }) {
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
  return Acertado(estado, { onInicio, onRuta, premios });
}

// ── Reto acertado ──
/** Columnas del camino: que la última fila no se quede con un club suelto si se puede evitar. */
export const columnasCamino = (n) => (n <= 4 ? n : [5, 6, 9].includes(n) ? 3 : 4);

/** La trayectoria como un camino: filas de ida y vuelta unidas por una línea, con los clubes numerados del primero al último. */
function Camino(trayectoria) {
  const cols = columnasCamino(trayectoria.length);
  return h('ol', { class: 'camino', style: { '--cols': cols } }, trayectoria.map((t, i) => {
    const fila = Math.floor(i / cols); const vuelta = fila % 2 === 1;
    const col = vuelta ? cols - (i % cols) : (i % cols) + 1;
    const ultimo = i === trayectoria.length - 1;
    const tramo = ultimo ? null : i % cols === cols - 1 ? (vuelta ? 'baja-izq' : 'baja-der') : vuelta ? 'izq' : 'der';
    return h('li', { class: ['camino__club', tramo && `camino__club--${tramo}`], style: { 'grid-row': fila + 1, 'grid-column': col } },
      h('span', { class: 'camino__escudo' }, Escudo(t.escudo, { tamano: 'md' }), h('b', { 'aria-hidden': 'true' }, String(i + 1))),
      h('strong', { style: { '--largo': Math.max(8, ...t.club.split(/[\s-]+/).map((x) => x.length)) } }, t.club), h('small', {}, anios(t)),
      t.cedido ? h('span', { class: 'chip chip--cedido chip--mini' }, 'Cedido') : null);
  }));
}

/** «Tus premios»: el cromo, los sobres (Fácil no da), los puntos del duelo (solo si está en alguna liga) y la racha. */
function Premios(estado, { cromo, enLiga }, onRuta) {
  const sobres = estado.final.sobres?.length ?? (estado.final.sobre ? 1 : 0);
  const puntos = puntosReto({ estado: 'ganado', intentos: estado.intentos.length, nivel: estado.reto.nivel });
  const premio = (dibujo, fuerte, resto) => h('li', {}, Ilustrado(null, 44, { dibujo }), h('span', {}, h('b', {}, fuerte), ` ${resto}`));
  return h('section', { class: 'premios-reto', 'aria-label': 'Tus premios' },
    h('h3', { class: 'premios-reto__titulo' }, h('span', {}, 'Tus premios')),
    h('div', { class: 'premios-reto__cromo' }, cromo ? Cromo(cromo, { tamano: 'mini', onClick: onRuta ? () => onRuta('album') : null }) : IconoNivel(estado.reto.nivel, { tamano: 64 })),
    h('ul', { class: 'premios-reto__lista' },
      sobres ? premio('sobre', sobres === 1 ? '1 sobre' : `${sobres} sobres`, 'de regalo') : null,
      enLiga ? premio('copa', `+${puntos} ${puntos === 1 ? 'punto' : 'puntos'}`, 'en el duelo') : null,
      estado.racha > 0 ? premio('racha', estado.racha === 1 ? '1 día' : `${estado.racha} días`, 'de racha') : null));
}

/** Lo que se manda al compartir (las casillas y el candado), con su botón. */
function Compartir(estado) {
  const n = estado.intentos.length;
  const limpio = juegoLimpio(estado.reto?.id);
  return h('section', { class: 'comparte' },
    h('div', { class: 'comparte__datos' },
      h('div', {},
        h('h3', {}, `${NOMBRE_NIVEL[estado.reto.nivel]} · Intento ${n} de ${estado.max}`),
        h('span', { class: 'casillas', 'aria-hidden': 'true' }, Array.from({ length: estado.max }, (_, i) => {
          const x = estado.intentos[i];
          return h('i', { class: x ? (x.acierto ? 'is-acierto' : 'is-fallo') : null }, x ? icon(x.acierto ? 'check' : 'x', { size: 16 }) : null);
        }))),
      limpio ? h('p', { class: 'comparte__candado' }, icon('lock', { size: 20 }), 'Sin salir de la app') : null),
    limpio === false ? JuegoLimpio(estado) : null,
    BotonCompartir(estado));
}

function Acertado(estado, { onInicio, onRuta, premios }) {
  const { jugador, dato } = estado.final;
  // El tamaño del nombre depende de su palabra más larga, para que no pise el retrato
  const largo = Math.max(7, ...jugador.nombre.split(/\s+/).map((x) => x.length));
  const caja = h('div', { class: 'premios-reto__caja' }, Premios(estado, {}, onRuta));
  premios?.then((p) => p && caja.replaceChildren(Premios(estado, p, onRuta)));
  return h('section', { class: 'resultado resultado--ganado', 'aria-live': 'polite' },
    Confeti(),
    h('header', { class: 'portada-reto' },
      h('img', { class: 'portada-reto__foto', src: '/iconos/estadio-hero.webp', alt: '', decoding: 'async' }),
      h('div', { class: 'portada-reto__retrato', 'aria-hidden': 'true' }, jugador.avatar?.retrato ? Retrato(jugador.avatar.retrato) : Silueta({ tamano: 'lg', avatar: jugador.avatar })),
      h('div', { class: 'portada-reto__texto' },
        h('h2', {}, '¡Correcto!'),
        h('p', { class: 'portada-reto__nombre', style: { '--largo': largo } }, jugador.nombre),
        h('p', { class: 'portada-reto__datos' }, h('span', { class: 'portada-reto__bandera' }, jugador.nacionalidad.bandera),
          h('span', {}, h('b', {}, jugador.posicion),
            jugador.seleccion?.partidos ? h('small', {}, `${jugador.seleccion.partidos} ${jugador.seleccion.partidos === 1 ? 'partido' : 'partidos'} con ${jugador.seleccion.pais}`) : h('small', {}, jugador.nacionalidad.pais))))),
    caja,
    Compartir(estado),
    h('section', { class: 'camino-caja' }, h('h3', { class: 'resultado__rotulo' }, 'Trayectoria'), Camino(jugador.trayectoria)),
    dato ? h('aside', { class: 'dato-reto' }, Ilustrado('lightbulb', 44), h('div', {}, h('h3', { class: 'resultado__rotulo' }, 'Dato curioso'), h('p', {}, dato))) : null,
    // Aquí entra la tarjeta de los puntos del míster cuando llegan los avisos (RetoScreen)
    h('div', { class: 'resultado__accesos' },
      onRuta ? h('button', { type: 'button', onclick: () => onRuta('album') }, Ilustrado(null, 38, { dibujo: 'album' }), 'Ver mi álbum') : null,
      h('button', { type: 'button', onclick: onInicio }, Ilustrado(null, 38, { dibujo: 'estadio' }), 'Volver al inicio')),
    Countdown());
}
