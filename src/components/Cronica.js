// Crónicas (21 dic, acción `cronica`): el recorte de periódico de un partido con lo que se jugaban, cómo llegaban y el
// cara a cara (diseño del usuario del 21 dic, tablero «La Gaceta»). Primero se pide lo que ya hay (`soloLeer`: contexto y,
// si está escrita, el texto); si falta, se pide que se escriba (unos 12 s) y mientras se ve la crónica de siempre
// (`p.resumen`), que también se queda si no sale o en la demo.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { abrirHoja } from './Hoja.js';
import { Toast } from './Toast.js';
import { escudoDe } from './Partido.js';
import { compartir } from '../lib/share.js';

const LEIDAS = new Map(); // ref → promesa de { vista, titular?, texto?, porEscribir? } (una vez por visita: el directo se repinta a menudo)
const ESCRITAS = new Map(); // ref → promesa de { titular, texto } o null
const LISTAS = new Map(); // ref → { titular, texto, vista }, para pintarla sin parpadeo
const ESPERAS = [8000, 10000, 15000]; // si la está escribiendo otra petición, se vuelve a preguntar

const apunta = (ref, c) => { LISTAS.set(ref, { ...LISTAS.get(ref), ...c }); return c; };
/** Lo que ya hay de una ref, sin escribir nada. */
export function leerCronica(ref) {
  if (!LEIDAS.has(ref)) LEIDAS.set(ref, api.cronica(ref, { soloLeer: true }).then((c) => apunta(ref, c)).catch(() => { LEIDAS.delete(ref); return {}; }));
  return LEIDAS.get(ref);
}
async function escribir(ref) {
  const ya = await leerCronica(ref);
  if (ya.texto) return ya;
  if (!ya.porEscribir) return null;
  for (let i = 0; ; i += 1) {
    const c = await api.cronica(ref);
    if (c?.texto) return apunta(ref, c);
    if (!c?.pendiente || i >= ESPERAS.length) return null;
    await new Promise((r) => { setTimeout(r, ESPERAS[i]); });
  }
}
/** El texto de una ref: { titular, texto } o null si no sale. */
export function textoDe(ref) {
  if (!ESCRITAS.has(ref)) ESCRITAS.set(ref, escribir(ref).catch(() => null));
  return ESCRITAS.get(ref);
}

const dibujo = (nombre, tam) => h('img', { src: `/iconos/${nombre}.webp`, alt: '', width: tam, height: tam, draggable: 'false' });
export const Escribiendo = (texto) => h('p', { class: 'recorte__escribiendo', role: 'status' }, dibujo('maquina-escribir', 40), texto);

/** Párrafos de una crónica, sin que un marcador se parta al final de la línea. */
export const parrafosDe = (lineas) => lineas.map((t) => h('p', {}, t.replace(/(\d)-(\d)/g, '$1\u2060-\u2060$2')));

/** Frase para destacar: la última corta del texto (sin marcadores, que ya están arriba). */
function cita(texto) {
  const frases = texto.replace(/\n/g, ' ').match(/[^.!?]+[.!?]+/g) || [];
  return frases.map((x) => x.trim()).filter((x) => x.length >= 40 && x.length <= 110 && !/\d-\d/.test(x)).pop()?.replace(/\.$/, '') || null;
}

/** Recorte de periódico con la crónica de `p` (null si no hay ninguna). */
export function RecorteCronica(p) {
  if (!p.resumen && !p.cronicaRef) return null;
  const caja = h('section', { class: 'recorte', 'aria-label': 'Crónica del partido' });
  const pintar = ({ titular, texto, vista } = {}, escribiendo = false) => {
    const destacada = titular && texto ? cita(texto) : null;
    caja.replaceChildren(...[
      vista?.antetitulo ? h('p', { class: 'recorte__antetitulo' }, vista.antetitulo) : null,
      h('h3', { class: 'recorte__titular' }, titular || 'La crónica'),
      h('div', { class: 'recorte__texto' }, parrafosDe((texto || p.resumen || '').split('\n'))),
      destacada ? h('blockquote', { class: 'recorte__cita' }, destacada) : null,
      escribiendo ? Escribiendo('El cronista está escribiendo la suya…') : null,
    ].filter(Boolean));
  };
  const ref = p.cronicaRef;
  const ya = LISTAS.get(ref);
  pintar(ya, false);
  if (ref && !ya?.texto) {
    leerCronica(ref).then((c) => { if (!c.texto) pintar(c, !!c.porEscribir); });
    textoDe(ref).then((c) => pintar(c ? LISTAS.get(ref) : { vista: LISTAS.get(ref)?.vista }));
  }
  return caja;
}

const FORMA = { G: 'Ganó', E: 'Empató', P: 'Perdió' };
const veces = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** «Cómo llegaban» y «Cara a cara», debajo del recorte. Se rellena al llegar los datos. */
export function ContextoPartido(p) {
  const caja = h('div', { class: 'contexto-partido' });
  if (!p.cronicaRef) return caja;
  const pintar = (v) => {
    if (!v) return;
    const lado = (l) => { const x = v.llegaban[l]; const e = p.equipos[l];
      return h('div', { class: 'contexto-partido__lado' }, escudoDe(e, 'sm'),
        x ? h('p', {}, h('span', { class: 'puesto-liga' }, `${x.puesto}.º`), h('strong', {}, `${x.pts} ${x.pts === 1 ? 'pt' : 'pts'}`)) : h('p', { class: 'texto-suave' }, 'Invitado'),
        x?.ultimos.length ? h('ul', { class: 'contexto-partido__forma', 'aria-label': `Últimos partidos de ${e.nombre}` },
          x.ultimos.map((r) => h('li', { class: `is-${r}`, title: FORMA[r] }, r))) : null); };
    const c = v.cara; const n = c.local + c.visitante + c.empates;
    caja.replaceChildren(...[
      v.llegaban && (v.llegaban.local || v.llegaban.visitante) ? h('section', {}, h('h3', {}, 'Cómo llegaban'), h('div', { class: 'contexto-partido__lados' }, lado('local'), lado('visitante'))) : null,
      h('section', {}, h('h3', {}, 'Cara a cara'),
        n ? h('div', { class: 'contexto-partido__cara' }, escudoDe(p.equipos.local, 'sm'),
          h('p', {}, [veces(c.local, 'victoria', 'victorias'), veces(c.empates, 'empate', 'empates'), veces(c.visitante, 'victoria', 'victorias')].map((t) => h('span', {}, t))),
          escudoDe(p.equipos.visitante, 'sm')) : h('p', { class: 'texto-suave' }, 'Nunca se habían enfrentado.'),
        c.ultimo ? h('p', { class: 'contexto-partido__ultimo' }, `Último resultado: ${c.ultimo}`) : null),
    ].filter(Boolean));
  };
  const ya = LISTAS.get(p.cronicaRef)?.vista;
  if (ya) pintar(ya); else leerCronica(p.cronicaRef).then((c) => pintar(c.vista));
  return caja;
}

/** Enlace del partido (/p/…, con su imagen al pegarlo) a partir de su ref; en el modo carrera, la app. */
function enlaceDe(p, jornada) {
  const [tipo, liga, , ronda] = String(p.cronicaRef).split('|');
  const { origin } = window.location;
  const n = tipo === 'l' ? jornada : tipo === 'p' ? `c${ronda}` : null;
  return n && p.claves ? `${origin}/p/${encodeURIComponent(liga)}/${n}/${p.claves.local}/${p.claves.visitante}` : origin;
}
function BotonCompartir(p, jornada) {
  const b = h('button', { class: 'btn btn--primario btn--cronica', type: 'button', hidden: true, onclick: async () => {
    const c = LISTAS.get(p.cronicaRef);
    const r = await compartir(`📰 ${c.titular}\n\n${c.texto}\n\n${p.equipos.local.nombre} ${p.golesLocal}-${p.golesVisitante} ${p.equipos.visitante.nombre}\n${enlaceDe(p, jornada)}`);
    if (r === 'copiado') Toast('Crónica copiada.');
  } }, icon('share-2', { size: 20 }), 'Compartir crónica');
  if (p.cronicaRef) textoDe(p.cronicaRef).then((c) => { b.hidden = !c; });
  return b;
}

/** Crónica completa de un partido: recorte, cómo llegaban, cara a cara y compartir. */
export const CronicaCompleta = (p, { jornada = null } = {}) => [RecorteCronica(p), ContextoPartido(p), BotonCompartir(p, jornada)];

/** Hoja con la crónica (al tocar el titular en la lista de partidos). */
export function abrirCronica(p, { jornada = null } = {}) {
  const etiqueta = h('p', { class: 'cronica-marcador__etiqueta', hidden: true });
  leerCronica(p.cronicaRef).then((c) => { if (c.vista?.etiqueta) { etiqueta.textContent = c.vista.etiqueta; etiqueta.hidden = false; } });
  const equipo = (l) => h('div', {}, escudoDe(p.equipos[l], 'md'), h('strong', {}, p.equipos[l].nombre));
  abrirHoja({ titulo: 'Crónica', clase: 'hoja--cronica', contenido: h('div', { class: 'cronica-completa' },
    h('section', { class: 'cronica-marcador' }, equipo('local'),
      h('span', { class: 'cronica-marcador__goles', 'aria-label': `${p.golesLocal} a ${p.golesVisitante}` }, `${p.golesLocal} - ${p.golesVisitante}`), equipo('visitante'), etiqueta),
    CronicaCompleta(p, { jornada })) });
}

// ── Titulares en la lista de partidos ──
const TITULARES = new Map(); // «liga|lunes» → promesa de { clave del local: titular }

/** Envuelve la fila de un partido jugado con su titular debajo; tocarlo abre la crónica. */
export function ConTitular(fila, p, { jornada }) {
  if (!p.cronicaRef) return fila;
  const texto = h('span', {}, LISTAS.get(p.cronicaRef)?.titular || 'Lee la crónica');
  return h('div', { class: ['partido-noticia', p.mio && 'is-mio'], dataset: { ref: p.cronicaRef } }, fila,
    h('button', { class: 'partido-noticia__titular', type: 'button', onclick: () => abrirCronica(p, { jornada }) }, dibujo('periodico', 34), texto, icon('chevron-right', { size: 18 })));
}
/** Rellena los titulares de una jornada: los ya escritos de una vez y los que falten, de dos en dos. */
export async function rellenarTitulares(raiz, ligaId, semana) {
  const clave = `${ligaId}|${semana}`;
  if (!TITULARES.has(clave)) TITULARES.set(clave, api.cronica(`t|${clave}`).then((x) => x.titulares || {}).catch(() => { TITULARES.delete(clave); return {}; }));
  const hechos = await TITULARES.get(clave);
  const pon = (el, t) => { el.querySelector('.partido-noticia__titular span').textContent = t; };
  const faltan = [];
  for (const el of raiz.querySelectorAll('.partido-noticia')) {
    const { ref } = el.dataset; const t = hechos[ref.split('|')[3]] || LISTAS.get(ref)?.titular;
    if (t) pon(el, t); else faltan.push(el);
  }
  if (api.esDemo()) return;
  const siguiente = async () => {
    for (let el = faltan.shift(); el; el = faltan.shift()) {
      if (!el.isConnected) return;
      const c = await textoDe(el.dataset.ref);
      if (c) pon(el, c.titular);
    }
  };
  await Promise.all([siguiente(), siguiente()]);
}
