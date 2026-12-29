// Estadio, clima, público y árbitro de un partido en cuatro fichas con su dibujo (24 dic, diseño del usuario), en la
// previa y en la ficha del partido. Al tocar una sale debajo qué efecto tiene.
import { h } from '../lib/dom.js';
import { IconoPartido } from './IconoPartido.js';
import { climaPorId, condicionesLimpias, estiloArbitro, nombreEstadioDe } from '../logica/condiciones.js';

export const miles = (n) => String(n || 0).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const CLIMAS = ['lluvia', 'calor', 'frio', 'viento'];

/** condiciones del partido; `local`: nombre del equipo de casa; `estadio`, `espectadores` y `arbitro`: los de la previa. */
export function CondicionesPartido(condiciones, { local, estadio = null, espectadores = null, arbitro = condiciones?.arbitro } = {}) {
  if (!condiciones) return null;
  const c = condicionesLimpias(condiciones);
  const clima = climaPorId(c.clima);
  const cesped = [c.cesped.altura, c.cesped.riego].filter((x) => x !== 'normal');
  const total = espectadores?.total ?? condiciones.espectadores;
  const aforo = espectadores?.aforo ?? condiciones.aforo;
  const ocupacion = espectadores?.ocupacion ?? (aforo ? Math.round((total / aforo) * 100) : null);
  const estilo = arbitro ? estiloArbitro(arbitro.estilo) : null;
  const fichas = [
    { img: 'estadio', titulo: estadio || nombreEstadioDe(condiciones, local), sub: c.estadio === 'normal' ? null : `Campo ${c.estadio}`,
      nota: `Campo ${c.estadio}${cesped.length ? `, con el césped ${cesped.join(' y ')}` : ''}.` },
    { img: `clima-${CLIMAS.includes(clima.id) ? clima.id : 'despejado'}`, titulo: clima.nombre, nota: clima.texto },
    total ? { img: 'grada', titulo: miles(total), sub: ocupacion >= 100 ? '¡Lleno!' : 'Espectadores',
      nota: ocupacion == null ? null : `${ocupacion} % del aforo (${miles(aforo)}): ${ocupacion >= 80 ? 'la grada empuja al local' : ocupacion <= 25 ? 'poco ambiente' : 'buen ambiente'}.` } : null,
    estilo ? { img: 'tarjetas', titulo: 'Árbitro', sub: estilo.nombre, nota: `${arbitro.nombre}. ${estilo.texto}` } : null,
  ].filter(Boolean);
  const nota = h('p', { class: 'condiciones__nota', role: 'status', hidden: true });
  const lista = h('ul', { class: 'condiciones__fichas' }, fichas.map((f) => h('li', {}, h('button', { class: 'condiciones__ficha', type: 'button', 'aria-expanded': 'false', onclick: (e) => {
    const b = e.currentTarget; const abierta = b.getAttribute('aria-expanded') === 'true';
    lista.querySelectorAll('button').forEach((x) => x.setAttribute('aria-expanded', 'false'));
    b.setAttribute('aria-expanded', String(!abierta));
    nota.hidden = abierta || !f.nota;
    nota.textContent = f.nota || '';
  } }, IconoPartido(f.img, { clase: 'condiciones__img', perezoso: false }), h('strong', {}, f.titulo), f.sub ? h('small', {}, f.sub) : null))));
  return h('section', { class: 'condiciones', 'aria-label': 'Estadio, clima, público y árbitro' }, lista, nota);
}
