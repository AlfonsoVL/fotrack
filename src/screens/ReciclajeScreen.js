// Reciclaje de cromos (5 dic, `#/reciclaje`): eliges 1, 2 o 3 sobrantes (copias repetidas y cromos de consolación) y
// sale un cromo nuevo con la apertura del sobre de siempre. Reglas en logica/reciclaje.js; acciones `reciclaje` y `reciclar`.
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Cromo } from '../components/Cromo.js';
import { NuevoCromo } from '../components/NuevoCromo.js';
import { precargarSobre } from '../components/AbrirSobre.js';
import { abrirHoja } from '../components/Hoja.js';
import { Toast } from '../components/Toast.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { textoPremio } from '../logica/reciclaje.js';

/** Botón «?» de la barra (14 dic, diseño del usuario): las reglas del reciclaje en una hoja. */
const BotonAyuda = (d) => h('button', { class: 'topbar__info', type: 'button', 'aria-label': '¿Cómo funciona el reciclaje?', title: '¿Cómo funciona el reciclaje?',
  onclick: () => abrirHoja({ titulo: '¿Cómo funciona el reciclaje?', contenido: () => h('ul', { class: 'fichajes-ayuda' },
    h('li', {}, `Entregas de 1 a ${d.maxEntrega} cromos sobrantes y te llevas uno nuevo.`),
    h('li', {}, `1×1: ${d.premios[1].toLowerCase()}. 2×1: ${d.premios[2].toLowerCase()}. 3×1: ${d.premios[3].toLowerCase()}.`),
    h('li', {}, 'Sobrantes son las copias repetidas (te quedas siempre el mejor) y los cromos de consolación, que sí salen del álbum.'),
    h('li', {}, `Como mucho ${d.limite.max} reciclajes por semana, y no desde las ${d.hora} del domingo hasta el lunes.`),
    h('li', {}, 'Siempre sale un futbolista que no tienes. Lleva el sello «Reciclado» (no suma media) y en el equipo cuenta como cromo de esta semana.')) }) },
  icon('circle-help', { size: 22 }));

export function ReciclajeScreen({ contenedor, onVolver }) {
  let d = null;
  const elegidos = new Set();

  const pie = h('div', { class: 'reciclaje__pie' });
  const elegidosLista = () => d.reciclables.filter((r) => elegidos.has(r.id));

  function pintarPie() {
    const lista = elegidosLista();
    const agotado = d.limite.usados >= d.limite.max;
    const texto = lista.length ? `${lista.length}×1 → ${textoPremio(lista.map((r) => r.cromo.rareza))}` : `Elige de 1 a ${d.maxEntrega} cromos`;
    pie.replaceChildren(
      h('p', { class: 'reciclaje__resumen', 'aria-live': 'polite' }, icon('recycle', { size: 18 }), texto),
      h('button', { class: 'btn btn--primario', type: 'button', disabled: !lista.length || agotado || d.cerrado, onclick: confirmar },
        icon('recycle', { size: 20 }), agotado ? 'Ya has reciclado esta semana' : 'Reciclar'));
  }

  function confirmar() {
    const lista = elegidosLista();
    const pierde = lista.filter((r) => r.ultimo);
    abrirHoja({
      titulo: 'Reciclar cromos',
      contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
        h('p', {}, `Entregas ${lista.map((r) => r.cromo.nombre).join(', ')} y te llevas: `, h('strong', {}, `${textoPremio(lista.map((r) => r.cromo.rareza)).toLowerCase()}.`)),
        pierde.length ? h('p', { class: 'reciclaje__aviso' }, icon('triangle-alert', { size: 16 }),
          `${pierde.map((r) => r.cromo.nombre).join(' y ')} ${pierde.length === 1 ? 'sale' : 'salen'} de tu álbum: no tienes otro cromo suyo.`) : null,
        h('p', { class: 'texto-suave' }, 'Será un jugador que aún no tienes. Lleva el sello «Reciclado» (sin extra de media) y en el equipo cuenta como cromo de esta semana.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
          const b = ev.currentTarget; b.disabled = true;
          b.replaceChildren(h('span', { class: 'btn__rueda', 'aria-hidden': 'true' }), 'Preparando el sobre…');
          try {
            const r = await api.reciclar(lista.map((x) => x.id));
            const cromo = await api.cromo(r.futbolista);
            await precargarSobre(cromo.rareza, 4000);
            cerrar();
            const el = NuevoCromo(cromo, { sobre: true, titulo: '¡Cromo reciclado!', texto: [icon('recycle', { size: 18 }), ` ${lista.length}×1: ${textoPremio(lista.map((x) => x.cromo.rareza)).toLowerCase()}`],
              onSeguir: () => ReciclajeScreen({ contenedor, onVolver }) });
            render(contenedor, h('div', { class: 'pantalla pantalla--cromo' }, el));
            window.scrollTo({ top: 0 });
            el.enfocar?.();
          } catch (e) {
            cerrar(); Toast(e?.message || 'No se ha podido reciclar', { tipo: 'error' }); elegidos.clear(); cargar();
          }
        } }, icon('recycle', { size: 20 }), 'Reciclar'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Mejor no')),
    });
  }

  function Fila(r) {
    const input = h('input', { type: 'checkbox', value: r.id, checked: elegidos.has(r.id), onchange: () => {
      if (input.checked && elegidos.size >= d.maxEntrega) { input.checked = false; Toast(`Como mucho ${d.maxEntrega} cromos por reciclaje`); return; }
      if (input.checked) elegidos.add(r.id); else elegidos.delete(r.id);
      pintarPie();
    } });
    const detalle = r.tipo === 'consuelo'
      ? (r.ultimo ? 'Consolación · sale del álbum' : 'Consolación · te queda otro')
      : 'Repetido · te queda el mejor';
    return h('label', { class: ['candidato', 'reciclable', r.ultimo && 'is-ultimo'] },
      input,
      Cromo(r.cromo, { tamano: 'mini' }),
      h('span', { class: 'candidato__datos' }, h('strong', {}, r.cromo.nombre),
        h('span', {}, `${r.cromo.pos} · Media ${r.cromo.atributos.media} · ${r.cromo.rareza}`),
        h('span', { class: 'reciclable__tipo' }, detalle)),
      h('span', { class: 'candidato__marca candidato__marca--check', 'aria-hidden': 'true' }));
  }

  function pintar() {
    const tabla = h('ul', { class: 'reciclaje__tabla' }, [1, 2, 3].map((n) => h('li', { class: n === 3 && 'is-oro' },
      h('strong', {}, `${n}×1`), Ilustrado('layers-cromos', 34), h('span', {}, d.premios[n]))));
    const cuerpo = !d.reciclables.length
      ? h('section', { class: 'fichajes-vacio' }, Ilustrado('recycle', 80, { clase: 'vacio__img' }),
        h('p', {}, 'Ahora no tienes nada que reciclar.'),
        h('p', { class: 'texto-suave' }, 'Aquí salen tus cromos repetidos (te quedas siempre el mejor) y los de consolación por fallar un reto.'))
      : h('div', { class: 'candidatos', role: 'group', 'aria-label': 'Cromos que puedes reciclar' }, d.reciclables.map(Fila));
    pintarPie();
    render(contenedor, h('div', { class: 'pantalla pantalla--reciclaje' },
      TopBar({ titulo: 'Reciclaje', onVolver, derecha: BotonAyuda(d) }),
      h('section', { class: 'reciclaje-hero' }, Ilustrado('recycle', 60, { clase: 'reciclaje-hero__img' }),
        h('div', {}, h('p', { class: 'reciclaje-hero__titulo' }, `${d.limite.usados} de ${d.limite.max} reciclajes esta semana`),
          h('p', { class: 'reciclaje-hero__nota' }, 'Cambia sobrantes por un jugador que aún no tienes.'))),
      d.cerrado ? h('p', { class: 'reciclaje__aviso' }, icon('clock', { size: 16 }), `Desde las ${d.hora} del domingo hasta el lunes no se puede reciclar: se juega la jornada.`) : null,
      tabla,
      d.reciclables.length ? h('h2', { class: 'seccion-titulo' }, Ilustrado('layers-cromos', 26, { clase: 'seccion-titulo__img' }), 'Tus sobrantes') : null,
      cuerpo,
      d.reciclables.length ? pie : null));
  }

  async function cargar() {
    if (!d) render(contenedor, LoadingState('Abriendo el reciclaje…'));
    try {
      d = await api.reciclaje();
      for (const id of [...elegidos]) if (!d.reciclables.some((r) => r.id === id)) elegidos.delete(id);
      pintar();
    } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  cargar();
}
