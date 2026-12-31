// Avatar del entrenador (5 dic): retrato redondo del míster (`RetratoMister`) y editor en hoja inferior
// (`abrirEditorAvatar`) con cuatro pestañas: Cara (tono de piel y cara), Pelo (peinado y color), Barba (con su propio color) y Ropa
// (prenda, sus tres colores y el escudo del club en el pecho). Piezas: las del retrato de los cromos
// (components/Retrato.js); opciones y limpieza en logica/avatarEntrenador.js.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { Retrato } from './Retrato.js';
import { Escudo } from './Escudo.js';
import { siglasDe } from '../logica/manager.js';
import { PIEZAS } from '../data/piezas-jugador.js';
import { abrirHoja } from './Hoja.js';
import { Toast } from './Toast.js';
import { PIELES, COLORES_PELO } from '../logica/avatar.js';
import {
  PIEL_ENTRENADOR, CARAS_ENTRENADOR, PEINADOS_ENTRENADOR, NOMBRE_PEINADO, COLORES_PELO_ENTRENADOR, NOMBRE_COLOR_PELO,
  BARBAS_ENTRENADOR, NOMBRE_BARBA, ACCESORIOS, NOMBRE_ACCESORIO, NOMBRE_GRUPO_ACCESORIO, GRUPO_ACCESORIO, alternarAccesorio, ROPA_ENTRENADOR, NOMBRE_ROPA, COLORES_ROPA, ZONAS_ROPA, inicialesDe,
  avatarPorDefecto, avatarAlAzar, avatarEntrenadorLimpio, retratoEntrenador,
} from '../logica/avatarEntrenador.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
const claro = (hex) => { const v = parseInt(String(hex).replace('#', ''), 16); return (0.299 * (v >> 16 & 255) + 0.587 * (v >> 8 & 255) + 0.114 * (v & 255)) > 150; };

/** Escudo del club del entrenador ({ siglas, colores, patron, nombre, url }) a partir de lo que trae `entrenador`. */
export const escudoDeEntrenador = (e) => (e?.club ? { siglas: siglasDe(e.club), colores: e.colores || ['#d6202a', '#ffffff'], patron: e.patron || 'liso', nombre: e.club, url: e.escudoUrl || null } : null);

// Pecho: el escudo del club (la imagen subida o el dibujado) y, encima, las iniciales del míster. Va en el hueco del
// escudo de cada prenda (PIEZAS.camisetas[x].escudo, en % del retrato), un poco más grande para taparlo del todo.
function sitioPecho(ropa) {
  const hueco = PIEZAS.camisetas[ropa]?.escudo || { x: 66.5, y: 83, ancho: 7.5 };
  const lado = hueco.ancho * 1.2;
  return { x: hueco.x - lado / 2, y: hueco.y - lado / 2, lado, texto: hueco.y - lado / 2 - 1.1 };
}
function Pecho(x, escudo, iniciales) {
  const PECHO = sitioPecho(x.ropa);
  const capa = svg('svg', { class: 'retrato__pecho', viewBox: '0 0 100 100', 'aria-hidden': 'true' });
  if (escudo && x.escudo) {
    if (escudo.url) {
      capa.append(svg('image', { href: escudo.url, x: PECHO.x, y: PECHO.y, width: PECHO.lado, height: PECHO.lado, preserveAspectRatio: 'xMidYMid meet' }));
    } else {
      const dibujo = Escudo(escudo, { tamano: 'sm' });
      dibujo.removeAttribute('class');
      Object.entries({ x: PECHO.x, y: PECHO.y, width: PECHO.lado, height: PECHO.lado * 66 / 64 }).forEach(([k, v]) => dibujo.setAttribute(k, v));
      capa.append(dibujo);
    }
  }
  if (iniciales) {
    const t = svg('text', { x: PECHO.x + PECHO.lado / 2, y: PECHO.texto, 'text-anchor': 'middle', 'font-family': 'Barlow Condensed, Arial Narrow, sans-serif',
      'font-weight': 800, 'font-size': 3.9, 'letter-spacing': 0.3, fill: claro(x.colores[0]) ? '#1b2230' : '#f4f1e8' });
    t.textContent = iniciales;
    capa.append(t);
  }
  return capa;
}

/**
 * Retrato redondo del míster. tamano: 'sm' (28 px, sin pecho), 'md' (48 px), 'lg' (96 px), 'xl' (160 px).
 * escudo = { siglas, colores, patron, url } del club; nombre = el del míster (para sus iniciales por defecto).
 */
export function RetratoMister(avatar, { escudo = null, nombre = '', tamano = 'md', etiqueta = 'Avatar del entrenador' } = {}) {
  const x = avatarEntrenadorLimpio(avatar);
  if (!x) return null;
  const r = Retrato(retratoEntrenador(x, escudo));
  if (tamano !== 'sm') r.append(Pecho(x, escudo, x.iniciales == null ? inicialesDe(nombre) : x.iniciales));
  return h('span', { class: ['mister', `mister--${tamano}`], role: 'img', 'aria-label': etiqueta }, r);
}

const PESTANAS = [['cara', 'Cara', 'smile'], ['pelo', 'Pelo', 'scissors'], ['barba', 'Barba', 'user'], ['extras', 'Extras', 'glasses'], ['ropa', 'Ropa', 'shirt']];

/** Editor del avatar. dc = entrenador (api.entrenador()); onGuardado(entrenador actualizado). */
/**
 * Editor del avatar. Desde el 7 dic sirve también para el futbolista de la carrera: `opciones` = { titulo, textoBoton,
 * aviso (Toast al guardar), guardar(a) (por defecto, el míster), ropas (prendas que se ofrecen), inicial }.
 */
export function abrirEditorAvatar(dc, onGuardado, opciones = {}) {
  const ROPAS = opciones.ropas || ROPA_ENTRENADOR;
  const inicial = avatarEntrenadorLimpio(dc.avatar || opciones.inicial || avatarPorDefecto(`${dc.nombre}|${dc.club}`, dc.colores));
  let a = { ...inicial, colores: [...inicial.colores] };
  let pestana = 'cara';
  const escudo = escudoDeEntrenador(dc);
  const inicialesPorDefecto = inicialesDe(dc.nombre);

  abrirHoja({
    titulo: opciones.titulo || (dc.avatar ? 'Tu míster' : 'Crea a tu míster'),
    clase: 'hoja--mister',
    contenido: ({ cerrar, dialogo }) => {
      const vista = h('div', { class: 'editor-mister__vista' });
      const panel = h('div', { class: 'editor-mister__panel' });
      const tabs = h('div', { class: 'tabs tabs--5 editor-mister__tabs', role: 'tablist' });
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
      }, h('span', { class: 'editor-mister__recorte' }, foco === 'ropa' ? RetratoMister({ ...a, ...parcial }, { escudo, nombre: dc.nombre, tamano: 'lg' }) : Retrato(retratoEntrenador({ ...a, ...parcial }, escudo))), h('small', {}, etiqueta));
      const muestra = (color, activa, etiqueta, onclick) => h('button', {
        type: 'button', class: ['muestra', activa && 'is-activa'], style: { '--c': color }, 'aria-pressed': activa ? 'true' : 'false', 'aria-label': etiqueta, title: etiqueta, onclick,
      });
      const grupo = (titulo, ...hijos) => h('div', { class: 'editor-mister__grupo' }, h('h3', {}, titulo), ...hijos);
      const fila = (clase, items) => h('div', { class: ['editor-mister__fila', clase] }, items);
      const colores = (i, titulo) => grupo(titulo, fila('muestras', COLORES_ROPA.map((c) => muestra(c, a.colores[i] === c, c, () => {
        const cs = [...a.colores]; cs[i] = c; cambiar({ colores: cs });
      }))));

      const colorPelo = (clave) => fila('muestras', COLORES_PELO_ENTRENADOR.map((c) => muestra(COLORES_PELO[c][0], a[clave] === c, NOMBRE_COLOR_PELO[c], () => cambiar({ [clave]: c }))));

      function Panel() {
        if (pestana === 'cara') {
          return [
            grupo('Tono de piel', fila('muestras', PIEL_ENTRENADOR.map((p) => muestra(PIELES[p][0], a.piel === p, `Tono ${p + 1}`, () => cambiar({ piel: p }))))),
            grupo('Cara', fila('minis', CARAS_ENTRENADOR.map((c, i) => mini({ cara: c }, { foco: 'cara', activa: a.cara === c, etiqueta: `Cara ${i + 1}` })))),
          ];
        }
        if (pestana === 'pelo') {
          return [
            grupo('Color', colorPelo('colorPelo')),
            grupo('Peinado', fila('minis', PEINADOS_ENTRENADOR.map((p) => mini({ pelo: p }, { foco: 'pelo', activa: a.pelo === p, etiqueta: NOMBRE_PEINADO[p] })))),
          ];
        }
        if (pestana === 'barba') {
          return [
            grupo('Color', colorPelo('colorBarba')),
            a.colorBarba !== a.colorPelo ? h('button', { class: 'btn btn--secundario btn--compacto editor-mister__club', type: 'button',
              onclick: () => cambiar({ colorBarba: a.colorPelo }) }, icon('scissors', { size: 16 }), 'Igual que el pelo') : null,
            grupo('Barba', fila('minis', BARBAS_ENTRENADOR.map((b) => mini({ barba: b }, { foco: 'barba', activa: a.barba === b, etiqueta: NOMBRE_BARBA[b] })))),
          ];
        }
        if (pestana === 'extras') {
          const lleva = (x) => (a.accesorios || []).includes(x);
          const sin = (g) => (a.accesorios || []).filter((x) => GRUPO_ACCESORIO[x] !== g);
          const grupoAcc = (g, titulo, foco, nada) => grupo(titulo, fila('minis', [
            mini({ accesorios: sin(g) }, { foco, activa: !(a.accesorios || []).some((x) => GRUPO_ACCESORIO[x] === g), etiqueta: nada }),
            ...ACCESORIOS[g].map((x) => mini({ accesorios: alternarAccesorio(sin(g), x) }, { foco, activa: lleva(x), etiqueta: NOMBRE_ACCESORIO[x] })),
          ]));
          const FOCO = { gafas: 'gafas', cabeza: 'pelo', oreja: 'oreja', cara: 'gafas', cuello: 'cuello', complemento: 'oreja' };
          const NADA = { gafas: 'Sin gafas', oreja: 'Sin pendientes' };
          return [
            ...Object.keys(ACCESORIOS).map((g) => grupoAcc(g, NOMBRE_GRUPO_ACCESORIO[g], FOCO[g], NADA[g] || 'Nada')),
            h('p', { class: 'texto-suave editor-mister__nota' }, 'Lo que va en la cabeza (cinta, gorras, gorro, boina, sombrero, bandana) lleva los colores de tu club. Puedes llevar una cosa de cada grupo.'),
          ];
        }
        return [
          grupo('Prenda', fila('minis', ROPAS.map((r) => mini({ ropa: r }, { foco: 'ropa', activa: a.ropa === r, etiqueta: NOMBRE_ROPA[r] })))),
          dc.colores?.length ? h('button', { class: 'btn btn--secundario btn--compacto editor-mister__club', type: 'button',
            onclick: () => cambiar({ colores: [dc.colores[0], dc.colores[1], dc.colores[1]] }) }, icon('shield', { size: 16 }), 'Con los colores de mi club') : null,
          ...(ZONAS_ROPA[a.ropa] || ZONAS_ROPA.defecto).map((t, i) => colores(i, t)),
          grupo('En el pecho',
            h('label', { class: 'editor-mister__escudo' },
              h('input', { type: 'checkbox', checked: a.escudo, onchange: (e) => cambiar({ escudo: e.target.checked }) }),
              'Escudo del club'),
            h('label', { class: 'form__campo editor-mister__iniciales' }, h('span', {}, 'Iniciales encima del escudo (hasta 3; vacío = sin iniciales)'),
              h('input', { class: 'campo-texto', maxlength: 3, autocapitalize: 'characters', autocomplete: 'off',
                value: a.iniciales == null ? inicialesPorDefecto : a.iniciales,
                onchange: (e) => cambiar({ iniciales: e.target.value.toUpperCase().replace(/[^A-ZÑÁÉÍÓÚÜÇ]/g, '').slice(0, 3) }) }))),
        ];
      }

      function pintar() {
        vista.replaceChildren(RetratoMister(a, { escudo, nombre: dc.nombre, tamano: 'xl' }));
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
          h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => { const z = avatarAlAzar(); cambiar(ROPAS.includes(z.ropa) ? z : { ...z, ropa: ROPAS[Math.floor(Math.random() * ROPAS.length)] }); } }, icon('dice', { size: 16 }), 'Sorpréndeme')),
        tabs,
        panel,
        aviso,
        h('div', { class: 'elegir__acciones' },
          h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
            const b = ev.currentTarget; b.disabled = true; aviso.textContent = '';
            try { const r = await (opciones.guardar ? opciones.guardar(a) : api.guardarAvatar(a)); cerrar(); Toast(opciones.aviso || '¡Así es tu míster!'); onGuardado?.(r, a); } catch (e) { aviso.textContent = e?.message || 'No se ha podido guardar.'; b.disabled = false; }
          } }, icon('check', { size: 18 }), opciones.textoBoton || 'Guardar mi míster')));
    },
  });
}
