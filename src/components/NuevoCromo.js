// «¡Nuevo cromo!» tras acertar un reto: aparece el cromo y las páginas donde se pega. El sobre de regalo
// se abre antes con su animación (components/AbrirSobre.js) y el resto aparece al quedar el cromo de frente.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Cromo } from './Cromo.js';
import { AbrirSobre, precargarSobre } from './AbrirSobre.js';
import { Escudo } from './Escudo.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { NIVEL_EXTRA, TOPE_FACIL } from '../logica/atributos.js';

const CALIDAD = {
  3: '¡A la primera! Cromo de 3 estrellas (+3 de media)',
  2: 'Cromo de 2 estrellas (+1 de media)',
  1: 'Cromo de 1 estrella: acierta antes para mejorar la calidad',
};

// Qué trae el sobre de cada nivel (SOBRES_POR_NIVEL y SOBRE_POR_NIVEL en equipo.js)
const TEXTO_SOBRE = {
  normal: 'Sobre del nivel Normal: un cromo al azar',
  dificil: 'Sobre del nivel Difícil: de plata para arriba',
  leyenda: 'Sobre del nivel Leyenda: de plata para arriba',
};

export function NuevoCromo(d, { onSeguir, sobre = false, haySobre = false, numeroSobre = 0, totalSobres = 0, nivelReto = null, consuelo = false, titulo = null, texto = null, papel = null }) {
  // En Leyenda hay dos sobres: el botón del primero abre el segundo
  const textoSobre = sobre ? 'Abrir el otro sobre' : totalSobres > 1 ? `Abrir ${totalSobres} sobres de regalo` : 'Abrir sobre de regalo';
  // El siguiente paso puede tardar (pedir el cromo del sobre y sus imágenes): el botón lo dice con una rueda
  const boton = h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
    if (boton.classList.contains('is-cargando')) return;
    boton.classList.add('is-cargando'); boton.setAttribute('aria-busy', 'true');
    boton.replaceChildren(h('span', { class: 'btn__rueda', 'aria-hidden': 'true' }), haySobre ? 'Preparando el sobre…' : 'Un momento…');
    try { await onSeguir?.(); } finally {
      if (boton.isConnected) { boton.classList.remove('is-cargando'); boton.removeAttribute('aria-busy'); boton.replaceChildren(haySobre ? textoSobre : consuelo ? 'Ver el resultado' : '¡Genial!'); }
    }
  } }, haySobre ? textoSobre : consuelo ? 'Ver el resultado' : '¡Genial!');
  if (haySobre) precargarSobre();  // mientras se mira el cromo ganado, el sobre ya se va descargando
  const resto = [
    h('p', { class: 'nuevo-cromo__texto' }, 'Se ha pegado en', h('br'), h('strong', {}, `${d.paginas.length} ${d.paginas.length === 1 ? 'página' : 'páginas'}`)),
    h('ul', { class: 'nuevo-cromo__paginas' }, d.paginas.map((p) => h('li', {}, Escudo(p.escudo, { tamano: 'sm' }), p.nombre))),
    d.copias > 1 ? h('p', { class: 'nuevo-cromo__repetido' }, icon('repeat', { size: 16 }), 'Ya lo tenías: va a tus repetidos') : null,
    boton,
  ].filter(Boolean);
  let abierto = !sobre;
  const apertura = sobre ? AbrirSobre(d, {
    papel,
    onAbierto: () => {
      abierto = true;
      resto.forEach((r) => { r.hidden = false; r.classList.add('anim-fade'); });
      boton.focus({ preventScroll: true });
    },
  }) : null;
  if (sobre) resto.forEach((r) => { r.hidden = true; });
  const el = h('section', { class: ['nuevo-cromo', sobre && 'nuevo-cromo--sobre'] },
    h('h2', { class: 'nuevo-cromo__titulo' }, titulo || (consuelo ? 'Cromo de consolación' : sobre ? (totalSobres > 1 ? `¡Sobre ${numeroSobre} de ${totalSobres}!` : '¡Sobre de regalo!') : '¡Nuevo cromo!')),
    h('p', { class: 'nuevo-cromo__calidad' }, texto || (consuelo
      ? [icon('heart', { size: 18 }), ` Esta vez no ha podido ser, pero no te vas de vacío: un bronce para tu equipo (sello de consolación, ${NIVEL_EXTRA.consuelo} de media). Mejor que un canterano.`]
      : sobre
      ? [icon('package', { size: 18 }), ` ${TEXTO_SOBRE[nivelReto || d.nivel] || 'Un cromo al azar, distinto para cada entrenador'}`]
      : [CALIDAD[d.calidad] || '', d.topado ? h('span', { class: 'nuevo-cromo__sello' }, ` · En Fácil, como mucho ${TOPE_FACIL}`) : d.sinExtra ? h('span', { class: 'nuevo-cromo__sello' }, ` · Sin el +${NIVEL_EXTRA[d.nivel]} de ${NOMBRE_NIVEL[d.nivel]}: saliste de la app`) : d.nivel && NIVEL_EXTRA[d.nivel] ? h('span', { class: 'nuevo-cromo__sello' }, ` · Reto ${NOMBRE_NIVEL[d.nivel]}: +${NIVEL_EXTRA[d.nivel]} de media`) : null])),
    apertura || h('div', { class: 'nuevo-cromo__carta', 'aria-live': 'polite' }, h('span', { class: 'nuevo-cromo__rayos', 'aria-hidden': 'true' }), Cromo(d, { tamano: 'grande' })),
    ...resto);
  el.enfocar = () => (abierto ? boton.focus() : apertura.enfocar());
  return el;
}
