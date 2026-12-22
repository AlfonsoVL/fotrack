// Santos Inocentes (`#/album/inocentes`): los sobres del 28 de diciembre y la página especial del álbum. Pasado el día, la
// página se queda en el álbum de quien abrió algún sobre.
import { h, render, prefiereMenosMovimiento } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { AbrirSobre, precargar, precargarSobre } from '../components/AbrirSobre.js';
import { CartaInocente, Monigote, imagenInocente } from '../components/CartaInocente.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { abrirHoja } from '../components/Hoja.js';
import { Toast } from '../components/Toast.js';

const SOBRE = {
  entrada: { titulo: 'Sobre de bienvenida', texto: 'Por entrar hoy en Futrack' },
  reto: { titulo: 'Sobre del reto', texto: 'Por jugar el reto de hoy, aciertes o no' },
};

export function InocentesScreen({ contenedor, onVolver, onRuta }) {
  const ver = (c) => abrirHoja({ titulo: 'Santos Inocentes', clase: 'hoja--cromo', contenido: h('div', { class: 'inocente-detalle' }, CartaInocente(c)) });

  async function abrir(sobre, boton) {
    if (boton.classList.contains('is-cargando')) return;
    boton.classList.add('is-cargando');
    let cartas;
    try {
      ({ cartas } = await api.abrirInocentes(sobre));
      await Promise.all([precargarSobre('leyenda', 4000), precargar(cartas.map(imagenInocente), 4000)]);
    } catch (e) {
      Toast(e.message || 'No se ha podido abrir el sobre', { tipo: 'error' });
      cargar();
      return;
    }
    if (contenedor.isConnected) apertura(sobre, cartas);
  }

  // El primero sale con la animación del sobre; los demás esperan boca abajo y se giran al tocarlos
  function apertura(sobre, cartas) {
    const [primera, ...otras] = cartas;
    const seguir = h('button', { class: 'btn btn--primario', type: 'button', hidden: true, onclick: cargar }, 'Pegarlos en el álbum');
    let porGirar = otras.length;
    const girar = (b, c) => {
      if (b.classList.contains('is-girada')) { ver(c); return; }
      b.classList.add('is-girada');
      b.setAttribute('aria-label', `${c.nombre}: ver el cromo`);
      porGirar -= 1;
      if (!porGirar) { todas.hidden = true; seguir.hidden = false; }
    };
    const botones = otras.map((c, i) => {
      const b = h('button', { class: 'inocente-giro', type: 'button', 'aria-label': `Cromo ${i + 2}: darle la vuelta`, onclick: () => girar(b, c) },
        h('span', { class: 'inocente-giro__dentro' },
          h('span', { class: 'inocente-giro__cara inocente-giro__dorso' }, Monigote()),
          h('span', { class: 'inocente-giro__cara inocente-giro__frente' }, CartaInocente(c, { mini: true }))));
      return b;
    });
    const todas = h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => botones.forEach((b, i) => {
      if (!b.classList.contains('is-girada')) setTimeout(() => { if (!b.classList.contains('is-girada')) girar(b, otras[i]); }, prefiereMenosMovimiento() ? 0 : i * 110);
    }) }, 'Girarlos todos');
    const resto = h('section', { class: 'inocentes-resto', hidden: true },
      h('h2', {}, `¡Y ${otras.length} más!`), h('p', { class: 'texto-suave' }, 'Toca cada cromo para darle la vuelta.'),
      h('div', { class: 'inocentes-rejilla' }, botones), todas, seguir);
    const el = AbrirSobre({ nombre: primera.nombre, rareza: 'leyenda' }, {
      frente: CartaInocente(primera), adorno: () => Monigote('abrir-sobre__monigote'), etiqueta: 'Abrir el sobre de los Santos Inocentes',
      mensaje: `Te ha tocado ${primera.nombre}, ${primera.apodo}`,
      onAbierto: () => { resto.hidden = false; resto.classList.add('anim-fade'); },
    });
    render(contenedor, h('div', { class: 'pantalla pantalla--cromo pantalla--inocentes' },
      h('section', { class: 'nuevo-cromo nuevo-cromo--sobre' }, h('h2', { class: 'nuevo-cromo__titulo' }, SOBRE[sobre].titulo), el), resto));
    window.scrollTo({ top: 0 });
    el.enfocar?.();
  }

  function FilaSobre(s) {
    const t = SOBRE[s.id];
    return h('li', { class: ['inocentes-sobre', s.abierto && 'is-abierto'] },
      h('span', { class: 'inocentes-sobre__img', 'aria-hidden': 'true' }, h('img', { src: '/cromos/sobre.webp', alt: '' }), Monigote()),
      h('span', { class: 'inocentes-sobre__texto' }, h('strong', {}, t.titulo), h('small', {}, t.texto)),
      s.abierto ? h('span', { class: 'inocentes-sobre__hecho' }, icon('check', { size: 18 }), 'Abierto')
        : s.disponible ? h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: (e) => abrir(s.id, e.currentTarget) }, 'Abrir')
          : h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => onRuta('reto') }, 'Jugar'));
  }

  async function cargar() {
    render(contenedor, LoadingState('Preparando la inocentada…'));
    let d;
    try { d = await api.inocentes(); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); return; }
    render(contenedor, h('div', { class: 'pantalla pantalla--inocentes' },
      TopBar({ titulo: 'Santos Inocentes', onVolver }),
      h('section', { class: 'inocentes-hero' }, Monigote(),
        h('div', {}, h('p', { class: 'inocentes-hero__titulo' }, 'La plantilla más divertida del año'),
          h('p', {}, h('strong', {}, `${d.tengo} de ${d.total}`), ' cromos'),
          h('small', {}, d.activo ? 'Solo hoy, 28 de diciembre. Son de broma: no se alinean ni cuentan en tus ligas.' : 'Recuerdo del 28 de diciembre. Son de broma: no se alinean ni cuentan en tus ligas.'))),
      d.activo ? h('ul', { class: 'inocentes-sobres' }, d.sobres.map(FilaSobre)) : null,
      h('ul', { class: 'inocentes-rejilla' }, d.cartas.map((c) => h('li', {}, c.id
        ? CartaInocente(c, { mini: true, onClick: () => ver(c) })
        : h('div', { class: 'inocente-hueco', 'aria-label': `Cromo ${c.numero}, sin conseguir` }, h('span', {}, `#${c.numero}`), h('b', { 'aria-hidden': 'true' }, '?')))))));
    window.scrollTo({ top: 0 });
  }
  cargar();
}
