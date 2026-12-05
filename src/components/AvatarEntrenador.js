// Avatar del entrenador (5 dic): retrato redondo del míster (`RetratoMister`) y editor en hoja inferior
// (`abrirEditorAvatar`) con cuatro pestañas: Cara (tono de piel y cara), Pelo (peinado y color), Barba y Ropa
// (prenda, sus tres colores y el escudo del club en el pecho). Piezas: las del retrato de los cromos
// (components/Retrato.js); opciones y limpieza en logica/avatarEntrenador.js.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { Retrato } from './Retrato.js';
import { abrirHoja } from './Hoja.js';
import { Toast } from './Toast.js';
import { PIELES, COLORES_PELO } from '../logica/avatar.js';
import {
  PIEL_ENTRENADOR, CARAS_ENTRENADOR, PEINADOS_ENTRENADOR, NOMBRE_PEINADO, COLORES_PELO_ENTRENADOR, NOMBRE_COLOR_PELO,
  BARBAS_ENTRENADOR, NOMBRE_BARBA, ROPA_ENTRENADOR, NOMBRE_ROPA, COLORES_ROPA,
  avatarPorDefecto, avatarAlAzar, avatarEntrenadorLimpio, retratoEntrenador,
} from '../logica/avatarEntrenador.js';

/** Retrato redondo del míster. tamano: 'sm' (28 px), 'md' (48 px), 'lg' (96 px), 'xl' (160 px). */
export function RetratoMister(avatar, { escudo = null, tamano = 'md', etiqueta = 'Avatar del entrenador' } = {}) {
  const r = retratoEntrenador(avatar, escudo);
  if (!r) return null;
  return h('span', { class: ['mister', `mister--${tamano}`], role: 'img', 'aria-label': etiqueta }, Retrato(r));
}

const PESTANAS = [['cara', 'Cara', 'smile'], ['pelo', 'Pelo', 'scissors'], ['barba', 'Barba', 'user'], ['ropa', 'Ropa', 'shirt']];

/** Editor del avatar. dc = entrenador (api.entrenador()); onGuardado(entrenador actualizado). */
export function abrirEditorAvatar(dc, onGuardado) {
  const inicial = avatarEntrenadorLimpio(dc.avatar) || avatarPorDefecto(`${dc.nombre}|${dc.club}`, dc.colores);
  let a = { ...inicial, colores: [...inicial.colores] };
  let pestana = 'cara';
  const escudo = dc.escudoUrl || null;

  abrirHoja({
    titulo: dc.avatar ? 'Tu míster' : 'Crea a tu míster',
    clase: 'hoja--mister',
    contenido: ({ cerrar, dialogo }) => {
      const vista = h('div', { class: 'editor-mister__vista' });
      const panel = h('div', { class: 'editor-mister__panel' });
      const tabs = h('div', { class: 'tabs tabs--4 editor-mister__tabs', role: 'tablist' });
      const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });

      const cuerpo = () => document.querySelector('.hoja--mister .hoja__cuerpo');
      function cambiar(parcial) {
        a = { ...a, ...parcial };
        const scroll = cuerpo()?.scrollTop || 0;
        pintar();
        const c = cuerpo(); if (c) c.scrollTop = scroll;
      }

      // Miniatura: el retrato con un cambio, recortado a lo que importa (cara, pelo, barba o pecho)
      const mini = (parcial, { foco = 'cara', activa, etiqueta }) => h('button', {
        type: 'button', class: ['editor-mister__mini', `foco-${foco}`, activa && 'is-activa'], 'aria-pressed': activa ? 'true' : 'false', 'aria-label': etiqueta, title: etiqueta,
        onclick: () => cambiar(parcial),
      }, h('span', { class: 'editor-mister__recorte' }, Retrato(retratoEntrenador({ ...a, ...parcial }, escudo))), h('small', {}, etiqueta));
      const muestra = (color, activa, etiqueta, onclick) => h('button', {
        type: 'button', class: ['muestra', activa && 'is-activa'], style: { '--c': color }, 'aria-pressed': activa ? 'true' : 'false', 'aria-label': etiqueta, title: etiqueta, onclick,
      });
      const grupo = (titulo, ...hijos) => h('div', { class: 'editor-mister__grupo' }, h('h3', {}, titulo), ...hijos);
      const fila = (clase, items) => h('div', { class: ['editor-mister__fila', clase] }, items);
      const colores = (i, titulo) => grupo(titulo, fila('muestras', COLORES_ROPA.map((c) => muestra(c, a.colores[i] === c, c, () => {
        const cs = [...a.colores]; cs[i] = c; cambiar({ colores: cs });
      }))));

      function Panel() {
        if (pestana === 'cara') {
          return [
            grupo('Tono de piel', fila('muestras', PIEL_ENTRENADOR.map((p) => muestra(PIELES[p][0], a.piel === p, `Tono ${p + 1}`, () => cambiar({ piel: p }))))),
            grupo('Cara', fila('minis', CARAS_ENTRENADOR.map((c, i) => mini({ cara: c }, { foco: 'cara', activa: a.cara === c, etiqueta: `Cara ${i + 1}` })))),
          ];
        }
        if (pestana === 'pelo') {
          return [
            grupo('Color', fila('muestras', COLORES_PELO_ENTRENADOR.map((c) => muestra(COLORES_PELO[c][0], a.colorPelo === c, NOMBRE_COLOR_PELO[c], () => cambiar({ colorPelo: c }))))),
            grupo('Peinado', fila('minis', PEINADOS_ENTRENADOR.map((p) => mini({ pelo: p }, { foco: 'pelo', activa: a.pelo === p, etiqueta: NOMBRE_PEINADO[p] })))),
          ];
        }
        if (pestana === 'barba') {
          return [
            grupo('Barba', fila('minis', BARBAS_ENTRENADOR.map((b) => mini({ barba: b }, { foco: 'barba', activa: a.barba === b, etiqueta: NOMBRE_BARBA[b] })))),
            h('p', { class: 'texto-suave editor-mister__nota' }, 'La barba y el bigote llevan el color del pelo.'),
          ];
        }
        return [
          grupo('Prenda', fila('minis', ROPA_ENTRENADOR.map((r) => mini({ ropa: r }, { foco: 'ropa', activa: a.ropa === r, etiqueta: NOMBRE_ROPA[r] })))),
          dc.colores?.length ? h('button', { class: 'btn btn--secundario btn--compacto editor-mister__club', type: 'button',
            onclick: () => cambiar({ colores: [dc.colores[0], dc.colores[1], dc.colores[1]] }) }, icon('shield', { size: 16 }), 'Con los colores de mi club') : null,
          colores(0, 'Color principal'),
          colores(1, 'Color secundario'),
          colores(2, 'Detalles (cuello y ribetes)'),
          h('label', { class: 'editor-mister__escudo' },
            h('input', { type: 'checkbox', checked: a.escudo, onchange: (e) => cambiar({ escudo: e.target.checked }) }),
            'Escudo del club en el pecho'),
        ];
      }

      function pintar() {
        vista.replaceChildren(RetratoMister(a, { escudo, tamano: 'xl' }));
        tabs.replaceChildren(...PESTANAS.map(([id, texto, ic]) => h('button', {
          type: 'button', role: 'tab', class: ['tab', pestana === id && 'is-activa'], 'aria-selected': pestana === id ? 'true' : 'false',
          onclick: () => { pestana = id; pintar(); },
        }, icon(ic, { size: 16 }), texto)));
        panel.replaceChildren(...[Panel()].flat(2).filter(Boolean));
      }
      pintar();

      return h('div', { class: 'editor-mister' },
        h('div', { class: 'editor-mister__cabeza' },
          vista,
          h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => cambiar(avatarAlAzar()) }, icon('dice', { size: 16 }), 'Sorpréndeme')),
        tabs,
        panel,
        aviso,
        h('div', { class: 'elegir__acciones' },
          h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
            const b = ev.currentTarget; b.disabled = true; aviso.textContent = '';
            try { const r = await api.guardarAvatar(a); cerrar(); Toast('¡Así es tu míster!'); onGuardado?.(r); } catch (e) { aviso.textContent = e?.message || 'No se ha podido guardar.'; b.disabled = false; }
          } }, icon('check', { size: 18 }), 'Guardar mi míster')));
    },
  });
}
