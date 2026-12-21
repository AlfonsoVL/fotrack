// La Gaceta (21 dic, diseño del usuario): la portada de una jornada terminada de la liga, escrita una vez para todos
// (acción `cronica`, ref j|liga|lunes). Titular, foto del héroe con la camiseta de su equipo, el texto, cómo queda la
// tabla, y las tarjetas del héroe y del palo de la jornada. Rutas: #/liga/<id>/gaceta/<lunes>.
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { TopBar } from '../components/TopBar.js';
import { Ilustrado } from '../components/IconoPartido.js';
import { LoadingState } from '../components/Estados.js';
import { Retrato } from '../components/Retrato.js';
import { Toast } from '../components/Toast.js';
import { abrirHoja } from '../components/Hoja.js';
import { leerCronica, textoDe, parrafosDe, Escribiendo } from '../components/Cronica.js';
import { compartir } from '../lib/share.js';

const fechaLarga = (f) => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^./, (x) => x.toUpperCase()).replace(',', '');
const num = (n) => String(n).replace('.', ',');
const balon = () => h('img', { src: '/sellos/balon.webp', alt: '', width: 22, height: 22 });
const apellido = (n) => n.split(' ').slice(-1)[0];

export function GacetaScreen({ contenedor, ligaId, semana, onVolver }) {
  let lunes = semana;
  const ref = () => `j|${ligaId}|${lunes}`;

  const ayuda = () => abrirHoja({ titulo: '¿Qué es La Gaceta?', contenido: h('div', { class: 'gaceta-ayuda' },
    h('p', {}, 'Es la portada de cada jornada: sale cuando acaba el último partido del domingo y es la misma para toda la liga.'),
    h('p', {}, 'El héroe es el futbolista con mejor nota de la jornada. El palo se lo lleva la derrota más abultada; si hay empate, la del equipo que iba más arriba.'),
    h('p', {}, 'La escribe una inteligencia artificial con los datos reales de los partidos, así que puede soltar alguna exageración.')) });

  function ir(a) {
    lunes = a;
    window.history.replaceState(null, '', `#/liga/${encodeURIComponent(ligaId)}/gaceta/${a}`);
    cargar();
  }

  function pintar(v, c, escribiendo) {
    const titular = c?.titular || (v.heroe ? `${apellido(v.heroe.nombre)} firma la jornada ${v.numero}` : `Así fue la jornada ${v.numero}`);
    const parrafos = c?.texto ? c.texto.split('\n') : v.resultados;
    const logro = v.heroe ? (v.heroe.goles > 1 ? `${v.heroe.goles} goles` : `nota ${num(v.heroe.nota)}`) : null;
    const flecha = (m) => (m ? icon(m > 0 ? 'arrow-up' : 'arrow-down', { size: 16, className: m > 0 ? 'is-sube' : 'is-baja' }) : null);
    const cabeza = v.tabla.slice(0, 3); const cola = v.tabla.length > 3 ? v.tabla[v.tabla.length - 1] : null;
    const fila = (x) => h('li', { class: x.soyYo && 'is-yo' }, h('b', {}, `${x.puesto}.º`), h('span', {}, x.equipo), flecha(x.mueve));
    render(contenedor, h('div', { class: 'pantalla pantalla--gaceta' },
      TopBar({ titulo: 'La Gaceta', onVolver, derecha: h('button', { class: 'topbar__info', type: 'button', 'aria-label': '¿Qué es La Gaceta?', onclick: ayuda }, icon('help-circle', { size: 22 })) }),
      h('div', { class: 'jornada__selector gaceta__selector' },
        h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Jornada anterior', disabled: !v.anterior, onclick: () => ir(v.anterior) }, icon('chevron-left', { size: 22 })),
        h('span', {}, `Jornada ${v.numero}`),
        h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Jornada siguiente', disabled: !v.siguiente, onclick: () => ir(v.siguiente) }, icon('chevron-right', { size: 22 }))),
      h('article', { class: 'recorte gaceta' },
        h('header', { class: 'gaceta__cabecera' }, h('strong', {}, balon(), 'La Gaceta', h('small', {}, ' de la '), 'Liga', balon()), h('p', {}, `${v.liga} · Jornada ${v.numero} · ${fechaLarga(v.fecha)}`)),
        h('h2', { class: 'recorte__titular gaceta__titular' }, titular),
        v.heroe?.retrato ? h('figure', { class: ['gaceta__foto', v.clima === 'lluvia' && 'is-lluvia'] }, Retrato(v.heroe.retrato),
          h('figcaption', {}, `${v.heroe.nombre}, de ${v.heroe.equipo}`)) : null,
        h('div', { class: 'gaceta__cuerpo' },
          h('aside', { class: 'gaceta__tabla' }, h('h3', {}, 'La tabla, hoy'), h('ol', {}, cabeza.map(fila), cola ? fila(cola) : null)),
          h('div', { class: ['recorte__texto', !c?.texto && 'is-resultados'] }, parrafosDe(parrafos))),
        escribiendo ? Escribiendo('La redacción está cerrando la portada…') : null),
      h('div', { class: 'gaceta__tarjetas' },
        v.heroe ? h('section', { class: 'gaceta-tarjeta gaceta-tarjeta--heroe' }, h('h3', {}, 'Héroe de la jornada'),
          v.heroe.retrato ? Retrato(v.heroe.retrato) : null, h('p', {}, `${apellido(v.heroe.nombre)} · ${logro}`)) : null,
        v.palo ? h('section', { class: 'gaceta-tarjeta gaceta-tarjeta--palo' }, h('h3', {}, 'El palo de la jornada'),
          h('img', { src: '/iconos/cubo-agua.webp', alt: '', draggable: 'false' }), h('p', {}, `${v.palo.equipo} · ${v.palo.marcador}`)) : null),
      c?.texto ? h('button', { class: 'btn btn--primario btn--cronica', type: 'button', onclick: async () => {
        const r = await compartir(`🗞️ La Gaceta de ${v.liga} · Jornada ${v.numero}\n\n${c.titular}\n\n${c.texto}\n\n${window.location.origin}/#/liga/${encodeURIComponent(ligaId)}/gaceta/${v.semana}`);
        if (r === 'copiado') Toast('La Gaceta, copiada.');
      } }, icon('share-2', { size: 20 }), 'Compartir La Gaceta') : null));
  }

  async function cargar() {
    const esta = ref();
    render(contenedor, LoadingState());
    const c = await leerCronica(esta);
    if (esta !== ref() || !contenedor.isConnected) return;
    if (!c.vista) {
      render(contenedor, h('div', { class: 'pantalla pantalla--gaceta' }, TopBar({ titulo: 'La Gaceta', onVolver }),
        h('section', { class: 'sin-jornadas' }, Ilustrado('newspaper', 40), h('p', {}, 'No hemos podido traer la portada. Sale cuando acaba el último partido de la jornada.'),
          h('button', { class: 'btn btn--secundario', type: 'button', onclick: cargar }, 'Reintentar'))));
      return;
    }
    const sigue = () => esta === ref() && !!contenedor.querySelector('.pantalla--gaceta');
    pintar(c.vista, c, !c.texto && !!c.porEscribir);
    if (c.texto) return;
    const t = await textoDe(esta);
    if (sigue()) pintar(c.vista, t, false);
  }
  cargar();
}
