// Botón de ajustes (engranaje) con una hoja: tema claro/oscuro, voz del narrador (13 dic), notificaciones (un interruptor por tipo, 13 dic),
// instalar, traspaso de cuenta y, en la demo, reiniciar. `abrirAjustes({ seccion: 'avisos' | 'canjear' })` la abre desde otra pantalla.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { leer, guardar } from '../lib/storage.js';
import * as api from '../api/index.js';
import { yaInstalada, esIos, puedeInstalar, instalar } from '../lib/instalar.js';
import { SeccionAvisos } from './AvisosPush.js';
import { narradorActivo, ponerNarrador, narrar } from '../lib/narrador.js';
import { audio } from '../lib/sonidos.js';

let abridor = null; // el de la última hoja creada (la del inicio)

export function aplicarTemaGuardado() {
  const t = leer('tema');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
}

export function Ajustes({ onReiniciarDemo = null } = {}) {
  const claro = () => document.documentElement.dataset.theme === 'light';
  let vista = 'principal'; // principal | codigo | canjear
  let codigo = null; let mensaje = null; let temporizador = null; let avisos = null;
  const dialogo = h('dialog', { class: 'ajustes', 'aria-labelledby': 'ajustes-titulo' });
  const volver = () => { clearInterval(temporizador); vista = 'principal'; codigo = null; mensaje = null; pintar(); };
  const verCodigo = async () => {
    vista = 'codigo'; codigo = null; mensaje = null; pintar();
    try {
      const r = await api.traspasoCrear();
      codigo = r.codigo;
      const fin = Date.now() + r.expira_en * 1000;
      temporizador = setInterval(() => { if (Date.now() >= fin) { clearInterval(temporizador); codigo = null; mensaje = 'El código ha caducado.'; } pintar(); }, 1000);
    } catch { mensaje = 'No se ha podido crear el código. Inténtalo otra vez.'; }
    pintar();
  };
  const canjear = async (texto) => {
    mensaje = 'Comprobando…'; pintar();
    try { await api.traspasoCanjear(texto); window.location.hash = '#/'; window.location.reload(); }
    catch (e) { mensaje = e?.tipo === 'limite' ? 'Demasiados intentos. Espera unos minutos.' : 'Código no válido o caducado.'; pintar(); }
  };
  const pintar = () => {
    if (vista !== 'principal') return pintarTraspaso();
    // replaceChildren no se salta los null (los escribiría como texto «null»): se filtran antes
    dialogo.replaceChildren(...[
      h('h2', { id: 'ajustes-titulo', class: 'ajustes__titulo' }, 'Ajustes'),
      h('div', { class: 'ajustes__fila' },
        h('span', {}, icon(claro() ? 'sun' : 'moon', { size: 20 }), 'Tema'),
        h('div', { class: 'ajustes__opciones', role: 'group', 'aria-label': 'Tema' },
          ...[['dark', 'Oscuro'], ['light', 'Claro']].map(([v, t]) => h('button', {
            type: 'button', class: ['tab', (claro() ? 'light' : 'dark') === v && 'is-activa'], 'aria-pressed': (claro() ? 'light' : 'dark') === v ? 'true' : 'false',
            onclick: () => { document.documentElement.dataset.theme = v; guardar('tema', v); pintar(); },
          }, t)))),
      h('label', { class: 'ajustes__fila' },
        h('span', {}, icon('megaphone', { size: 20 }), 'Voz del narrador'),
        h('span', { class: 'interruptor' },
          h('input', { type: 'checkbox', role: 'switch', checked: narradorActivo(), 'aria-label': 'Voz del narrador en los partidos en directo',
            onchange: (e) => { ponerNarrador(e.target.checked); if (e.target.checked) { audio(); narrar('inicio'); } } }),
          h('span', {}))),
      avisos,
      yaInstalada() ? null : h('div', { class: 'ajustes__instalar' },
        puedeInstalar()
          ? h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: async () => { await instalar(); pintar(); } }, icon('download', { size: 18 }), 'Instalar la app')
          : h('p', { class: 'texto-suave' }, icon('download', { size: 16 }), esIos()
            ? ' Para instalarla: toca Compartir en Safari y elige «Añadir a pantalla de inicio». Luego, en la app, usa «Ya tengo cuenta» para traer tu cuenta.'
            : ' Para instalarla: abre el menú del navegador y elige «Instalar app» o «Añadir a pantalla de inicio».')),
      api.esDemo() ? null : h('div', { class: 'ajustes__instalar' },
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: verCodigo }, icon('share-2', { size: 18 }), 'Llevar mi cuenta a otro dispositivo'),
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => { vista = 'canjear'; mensaje = null; pintar(); } }, icon('download', { size: 18 }), 'Ya tengo cuenta (tengo un código)')),
      onReiniciarDemo ? h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: onReiniciarDemo }, icon('refresh-cw', { size: 18 }), 'Reiniciar la demo') : null,
      h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => dialogo.close() }, 'Cerrar'),
    ].filter(Boolean));
  };
  const pintarTraspaso = () => {
    const entrada = h('input', { class: 'ajustes__codigo-entrada', type: 'text', inputmode: 'text', autocapitalize: 'characters', autocomplete: 'off', maxlength: 9, placeholder: 'XXXX-XXXX', 'aria-label': 'Código de traspaso' });
    dialogo.replaceChildren(...[
      h('h2', { id: 'ajustes-titulo', class: 'ajustes__titulo' }, vista === 'codigo' ? 'Llevar mi cuenta' : 'Ya tengo cuenta'),
      vista === 'codigo'
        ? h('p', { class: 'texto-suave' }, 'Abre Futrack en el otro dispositivo (por ejemplo, la app instalada), entra en Ajustes › «Ya tengo cuenta» y escribe este código. Vale 10 minutos y una sola vez.')
        : h('p', { class: 'texto-suave' }, 'Escribe el código que te da Futrack en el otro dispositivo (Ajustes › «Llevar mi cuenta»). Lo que haya ahora en esta app se sustituirá por esa cuenta.'),
      vista === 'canjear' ? h('p', { class: 'texto-suave' }, 'Hazlo en el navegador o la app donde vayas a jugar siempre, no en una ventana privada. Si ya no puedes abrir tu cuenta en ningún sitio, no crees otro equipo: avisa a quien te invitó a la liga.') : null,
      vista === 'codigo' ? h('p', { class: 'ajustes__codigo', 'aria-live': 'polite' }, codigo || '····-····') : entrada,
      mensaje ? h('p', { class: 'texto-suave', role: 'status' }, mensaje) : null,
      vista === 'canjear' ? h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => canjear(entrada.value) }, 'Recuperar mi cuenta') : null,
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: volver }, 'Volver'),
    ].filter(Boolean));
  };
  dialogo.addEventListener('close', () => { clearInterval(temporizador); vista = 'principal'; codigo = null; mensaje = null; });
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  const abrir = ({ seccion } = {}) => {
    vista = seccion === 'canjear' ? 'canjear' : 'principal'; avisos = SeccionAvisos(); pintar(); document.body.append(dialogo);
    if (!dialogo.open) dialogo.showModal();
    if (seccion === 'avisos') setTimeout(() => avisos.scrollIntoView({ block: 'start', behavior: 'smooth' }), 300);
  };
  abridor = abrir;
  const boton = h('button', { class: 'icono-btn icono-btn--plano', type: 'button', 'aria-label': 'Ajustes', onclick: () => abrir() }, icon('settings', { size: 26 }));
  return boton;
}

/** Abre Ajustes desde cualquier pantalla (si aún no se ha pintado el inicio, crea una hoja sin «Reiniciar la demo»). */
export function abrirAjustes(opciones = {}) {
  if (!abridor) Ajustes();
  abridor(opciones);
}
