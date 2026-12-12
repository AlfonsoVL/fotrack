// Puntos de habilidad a la vista (4 dic, petición del usuario: pasaban desapercibidos).
// Con puntos por gastar: tarjeta dorada «Tienes n puntos · Mejora a tu entrenador». Sin ellos: lo que falta para el
// próximo («Te faltan 2 aciertos para mejorar a tu entrenador») con su barra. Se usa en el inicio, en Mi equipo y
// al acertar un reto. `p` = { disponibles, proximo: { faltan, hechos, total, texto }, creado }.
import { Ilustrado } from './IconoPartido.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function TarjetaPuntos(p, { onClick, compacta = false } = {}) {
  if (!p) return null;
  if (p.disponibles > 0) {
    return h('button', { class: ['tarjeta-puntos', 'is-disponibles', compacta && 'is-compacta'], type: 'button', onclick: onClick },
      h('span', { class: 'tarjeta-puntos__icono', 'aria-hidden': 'true' }, Ilustrado('sparkle', 22)),
      h('span', { class: 'tarjeta-puntos__texto' },
        h('strong', {}, p.disponibles === 1 ? 'Tienes 1 punto de habilidad' : `Tienes ${p.disponibles} puntos de habilidad`),
        h('small', {}, p.creado === false ? 'Crea tu club para gastarlos' : 'Mejora a tu entrenador')),
      icon('chevron-right', { size: 20 }));
  }
  const x = p.proximo;
  if (!x) return null;
  return h('button', { class: ['tarjeta-puntos', compacta && 'is-compacta'], type: 'button', onclick: onClick },
    h('span', { class: 'tarjeta-puntos__icono', 'aria-hidden': 'true' }, icon(x.via === 'racha' ? 'flame' : 'target', { size: 20 })),
    h('span', { class: 'tarjeta-puntos__texto' },
      h('strong', {}, x.texto),
      h('span', { class: 'barra-progreso', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(x.total), 'aria-valuenow': String(x.hechos) },
        h('span', { style: { width: `${(x.hechos / x.total) * 100}%` } })),
      compacta ? null : h('small', {}, `${x.hechos} de ${x.total} · también ganas 1 con cada domingo que ganes en liga`)),
    icon('chevron-right', { size: 20 }));
}
