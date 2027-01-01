// «¿Cómo funcionan los retos?» (7 dic, a petición del usuario): hoja con lo que ves en cada nivel, quién sale, qué
// cromo te llevas y qué sobres. Sin nombres de futbolistas: cualquiera podría ser un reto futuro. Los números salen de las mismas constantes que el juego (si cambian, cambia esto solo).
import { h } from '../lib/dom.js';
import { abrirHoja } from './Hoja.js';
import { IconoNivel, Marca } from './Sello.js';
import { IconoPartido } from './IconoPartido.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { NIVEL_EXTRA, CALIDAD_EXTRA, TOPE_FACIL } from '../logica/atributos.js';
import { SOBRES_POR_NIVEL, SOBRE_POR_NIVEL, SOBRES_LEYENDA_POR_INTENTO } from '../logica/equipo.js';

const NIVELES = ['facil', 'normal', 'dificil', 'leyenda'];
const RAREZA = { bronce: 'bronce', plata: 'plata', oro: 'oro', leyenda: 'leyenda' };

const INFO = {
  facil: {
    ves: 'El escudo, el nombre de cada club y los años.',
    quien: 'Futbolistas muy conocidos en España, sean cracks o no.',
  },
  normal: {
    ves: 'El escudo y los años, sin el nombre del club.',
    quien: 'Futbolistas conocidos, en activo o retirados.',
  },
  dificil: {
    ves: 'Solo los escudos (con la etiqueta «Cedido» en las cesiones).',
    quien: 'También cracks, pero con trayectorias que cuesta reconocer solo por los escudos.',
  },
  leyenda: {
    ves: 'Los escudos salen de uno en uno: cada fallo destapa el siguiente club. Las pistas de texto llegan desde el 4.º fallo, o antes si ya no quedan escudos.',
    quien: 'Leyendas del fútbol, casi todas ya retiradas: su cromo siempre es de color leyenda.',
  },
};

const reparto = (tabla) => Object.entries(tabla).map(([r, p]) => `${RAREZA[r]}\u00a0${p}\u00a0%`).join(' · ');

function sobresTexto(n) {
  if (n === 'leyenda') {
    const [a, , c, , e] = SOBRES_LEYENDA_POR_INTENTO;
    return c === e ? `${a} sobres si aciertas en el 1.º o 2.º intento y ${c} del 3.º al 6.º.` : `${a} sobres si aciertas en el 1.º o 2.º intento, ${c} en el 3.º o 4.º y ${e ? e : 'ninguno'} en el 5.º o 6.º.`;
  }
  const k = SOBRES_POR_NIVEL[n];
  return k ? `${k} sobre de regalo.` : 'Sin sobre: solo el cromo del futbolista.';
}

function FichaNivel(n) {
  const i = INFO[n];
  return h('section', { class: ['como-retos__nivel', `nivel-${n}`] },
    h('h4', {}, IconoNivel(n, { tamano: 26 }), NOMBRE_NIVEL[n]),
    h('dl', {},
      h('div', {}, h('dt', {}, 'Qué ves'), h('dd', {}, i.ves)),
      h('div', {}, h('dt', {}, 'Quién sale'), h('dd', {}, i.quien)),
      h('div', {}, h('dt', {}, 'Cromo'), h('dd', {}, NIVEL_EXTRA[n] ? `El del futbolista, con el sello ${NOMBRE_NIVEL[n]} (+${NIVEL_EXTRA[n]} de media).` : `El del futbolista, con el sello Fácil (+0) y como mucho ${TOPE_FACIL} de media, contando las estrellas.`)),
      h('div', {}, h('dt', {}, IconoPartido('sobre', { clase: 'como-retos__dt-img' }), 'Sobres'), h('dd', {}, sobresTexto(n),
        SOBRES_POR_NIVEL[n] ? h('small', {}, `Cada sobre: ${reparto(SOBRE_POR_NIVEL[n])}.`) : null))));
}

export function abrirComoFuncionaRetos() {
  abrirHoja({
    titulo: '¿Cómo funcionan los retos?',
    contenido: () => h('div', { class: 'como-retos' },
      h('ul', { class: 'como-retos__general' },
        h('li', {}, IconoPartido('calendario', { clase: 'como-retos__img' }), h('span', {}, h('strong', {}, 'Un reto al día. '), 'Cada nivel tiene su futbolista, el mismo para todos, pero solo puedes jugar uno: al empezarlo, los demás se cierran hasta mañana. Si eres nuevo, tus 7 primeros días son retos libres, con otros futbolistas; después tendrás el de todos.')),
        h('li', {}, IconoPartido('trayectoria', { clase: 'como-retos__img' }), h('span', {}, h('strong', {}, 'Adivina por su trayectoria. '), 'Los escudos van del primer club (arriba) al último. Tienes 6 intentos y eliges el nombre de la lista.')),
        h('li', {}, IconoPartido('pista', { clase: 'como-retos__img' }), h('span', {}, h('strong', {}, 'Pistas. '), 'Cada fallo abre una: posición, nacionalidad, década de nacimiento, selección y partidos, e iniciales.')),
        h('li', {}, Marca('estrella', { clase: 'como-retos__img' }), h('span', {}, h('strong', {}, 'Estrellas. '), `Cuanto antes aciertes, mejor cromo: a la primera 3★ (+${CALIDAD_EXTRA[3]}), en 2-3 intentos 2★ (+${CALIDAD_EXTRA[2]}), en 4-6, 1★.`)),
        h('li', {}, Marca('rareza-oro', { clase: 'como-retos__img' }), h('span', {}, h('strong', {}, 'El color es el futbolista. '), 'Bronce, plata, oro o leyenda depende de lo bueno que fue, no del nivel: un crack es oro en cualquier nivel. El nivel da el sello, que suma media al cromo que aciertas, y los sobres. Los cromos de los sobres abiertos desde el 28 de diciembre no llevan ese extra.')),
        h('li', {}, IconoPartido('candado', { clase: 'como-retos__img' }), h('span', {}, h('strong', {}, 'Sin salir de Futrack. '), `Si durante el reto sales de la app más de 15 segundos, el cromo que aciertes pierde el extra de su nivel (+${NIVEL_EXTRA.normal}, +${NIVEL_EXTRA.dificil} o +${NIVEL_EXTRA.leyenda}). Las estrellas y los sobres no cambian. También cuenta bloquear el móvil o cerrar la app a medias.`)),
        h('li', {}, Marca('nivel-consuelo', { clase: 'como-retos__img' }), h('span', {}, h('strong', {}, 'Si fallas, '), 'te llevas un cromo de consolación (un bronce para tu equipo).'))),
      h('h3', { class: 'como-retos__titulo' }, 'Cada nivel'),
      ...NIVELES.map(FichaNivel),
      h('p', { class: 'texto-suave como-retos__nota' }, 'Cuanto más difícil, más vale el cromo y más sobres: jugar siempre Fácil no es lo que más conviene.')),
  });
}
