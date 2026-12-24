// «Ayuda a mantener Futrack» (22 dic, a petición del usuario): lo gastado en Neon este mes menos lo donado en Ko-fi.
// La tarjeta del inicio se rellena sola cuando llega el dato y no sale si el servidor no lo tiene configurado.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { abrirHoja } from './Hoja.js';
import { recibidoDe } from '../logica/apoyo.js';

const euros = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
const nombreMes = (mes, mas = 0) => {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + mas, 15)).toLocaleDateString('es-ES', { month: 'long', timeZone: 'UTC' });
};
const barra = (d) => h('span', { class: 'barra-progreso', role: 'progressbar', 'aria-label': 'Gasto cubierto con donaciones', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(d.cubierto) },
  h('span', { style: { width: `${d.cubierto}%` } }));

function abrirApoyo(d) {
  const mes = nombreMes(d.mes);
  const fila = (texto, valor, clase) => h('div', { class: ['apoyo__fila', clase] }, h('dt', {}, texto), h('dd', {}, valor));
  abrirHoja({
    titulo: 'Ayuda a mantener Futrack',
    clase: 'hoja--apoyo',
    contenido: () => h('div', { class: 'apoyo' },
      h('p', {}, 'Futrack es gratis y sin anuncios. Tener la base de datos encendida y escribir las crónicas cuesta dinero cada mes. Si te apetece, puedes echar una mano.'),
      h('div', { class: ['apoyo__contador', !d.falta && 'is-cubierto'] },
        h('small', {}, d.falta ? `Para cubrir ${mes} faltan` : `¡${mes} está cubierto!`),
        h('strong', {}, d.falta ? euros(d.falta) : d.sobra ? `+${euros(d.sobra)}` : euros(0)),
        barra(d),
        d.sobra ? h('small', {}, `Lo que sobre pasa a ${nombreMes(d.mes, 1)}`) : null),
      h('dl', { class: 'apoyo__cuentas' },
        fila('Base de datos', euros(d.base)),
        fila('Crónicas con IA', euros(d.cronicas)),
        fila(`Gastado en ${mes}`, euros(d.gastado), 'is-total'),
        d.sobrante ? fila('Sobró de meses anteriores', `−${euros(d.sobrante)}`, 'is-donado') : null,
        fila(d.donaciones ? `Donado en ${mes} (${d.donaciones})` : `Donado en ${mes}`, d.donado ? `−${euros(d.donado)}` : euros(0), 'is-donado'),
        d.comisiones ? fila('Comisiones del pago', `+${euros(d.comisiones)}`) : null),
      h('a', { class: 'btn btn--primario', href: `https://ko-fi.com/${encodeURIComponent(d.pagina)}`, target: '_blank', rel: 'noopener' }, icon('coffee', { size: 22 }), 'Donar en Ko-fi'),
      h('p', { class: 'apoyo__nota' }, `De cada donación descontamos la comisión aproximada del pago, que pesa más en las pequeñas: de 1\u00a0€ llegan ${euros(recibidoDe(1))} y de 5\u00a0€, ${euros(recibidoDe(5))}.`),
      h('p', { class: 'apoyo__nota' }, 'Gasto aproximado, calculado con el uso de Neon y actualizado cada hora. Donar no da ninguna ventaja en el juego.')),
  });
}

export function TarjetaApoyo() {
  const caja = h('div', { class: 'apoyo-caja' });
  api.apoyo().then((d) => {
    if (!d?.activo) return;
    const mes = nombreMes(d.mes);
    caja.replaceChildren(h('button', { class: 'tarjeta-puntos tarjeta-apoyo', type: 'button', onclick: () => abrirApoyo(d) },
      h('span', { class: 'tarjeta-puntos__icono', 'aria-hidden': 'true' }, icon('coffee', { size: 20 })),
      h('span', { class: 'tarjeta-puntos__texto' },
        h('strong', {}, 'Ayuda a mantener Futrack'),
        barra(d),
        h('small', {}, d.falta ? `Faltan ${euros(d.falta)} de los ${euros(d.gastado)} de ${mes}` : `Los gastos de ${mes} ya están cubiertos. ¡Gracias!`)),
      icon('chevron-right', { size: 20 })));
  }).catch(() => { /* es un extra: sin dato, el inicio sigue igual */ });
  return caja;
}
