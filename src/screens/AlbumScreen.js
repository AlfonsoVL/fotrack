// Álbum de cromos (diseños: portada, página de un club, repetidos y estado vacío).
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Escudo } from '../components/Escudo.js';
import { Cromo } from '../components/Cromo.js';
import { abrirCromo } from '../components/CromoDetalle.js';
import { abrirLeyendaIconos } from '../components/LeyendaIconos.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';
import { ESCUDO_INOCENTES } from '../components/CartaInocente.js';
import { normalizar } from '../lib/format.js';
import { leer, guardar } from '../lib/storage.js';

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

export function Progreso(valor, total, { grande = false } = {}) {
  const p = pct(valor, total);
  return h('div', { class: ['progreso', grande && 'progreso--grande'], role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': p, 'aria-label': `${valor} de ${total}` },
    h('span', { class: 'progreso__barra' }, h('span', { style: { '--v': p / 100 } })),
    grande ? h('span', { class: 'progreso__pct' }, `${p}%`) : null);
}

function Vacio(onRuta) {
  return h('section', { class: 'album-vacio' },
    h('div', { class: 'album-vacio__libro', 'aria-hidden': 'true' }, Ilustrado('book-open', 120, { clase: 'vacio__img' })),
    h('h2', {}, 'Tu álbum está por empezar'),
    h('p', {}, 'Acierta tu primer reto diario y consigue tu primer cromo. ¡Completa las páginas de tus clubs favoritos!'),
    h('button', { class: 'btn btn--primario', type: 'button', onclick: () => onRuta('reto') }, 'Jugar el reto del día'));
}

/** Los cromos de los Santos Inocentes, como un club más de «Por clubes» (29 dic, a petición del usuario). Solo si el
 *  servidor lo manda (quien tiene el suyo); no cuenta en las cifras del resumen ni en las medallas de páginas. */
const clubInocentes = (d) => ({ id: 'inocentes', ...ESCUDO_INOCENTES, pais: null, total: d.total, conseguidos: d.tengo, completo: d.tengo === d.total, reciente: -1 });
const clubesConInocentes = (datos) => (datos.inocentes
  ? [...datos.clubes, clubInocentes(datos.inocentes)].sort((a, b) => (b.conseguidos / b.total) - (a.conseguidos / a.total) || a.nombre.localeCompare(b.nombre))
  : datos.clubes);

const RAREZAS = [['', 'Rareza'], ['leyenda', 'Leyenda'], ['oro', 'Oro'], ['plata', 'Plata'], ['bronce', 'Bronce']];
const ORDEN_RAREZA = { bronce: 1, plata: 2, oro: 3, leyenda: 4 };
const POSICIONES = [['', 'Posición'], ['POR', 'Porteros'], ['DEF', 'Defensas'], ['MC', 'Centrocampistas'], ['DEL', 'Delanteros']];

/** «1 dic» a partir de 'YYYY-MM-DD'. */
function diaCorto(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d, 12))).replace('.', '');
}

/** Botón «?» de la barra superior (14 dic, diseño del usuario): abre la leyenda de iconos. */
const BotonLeyenda = () => h('button', { class: 'topbar__info', type: 'button', 'aria-label': '¿Qué significa cada icono?', title: '¿Qué significa cada icono?', onclick: abrirLeyendaIconos },
  icon('circle-help', { size: 22 }));

const selector = (etiqueta, valor, opciones, onCambio) => h('label', { class: 'selector' },
  h('span', { class: 'visually-hidden' }, etiqueta),
  h('select', { onchange: (e) => onCambio(e.target.value) }, opciones.map(([v, t]) => h('option', { value: v, selected: v === valor }, t))),
  icon('chevron-down', { size: 18 }));

function Buscador(placeholder, valor, onCambio) {
  const input = h('input', {
    type: 'search', class: 'album-buscador__caja', placeholder, value: valor, autocomplete: 'off', enterkeyhint: 'search', 'aria-label': placeholder,
    oninput: (e) => { onCambio(e.target.value); limpiar.hidden = !e.target.value; },
  });
  const limpiar = h('button', { class: 'album-buscador__limpiar', type: 'button', 'aria-label': 'Borrar búsqueda', hidden: !valor,
    onclick: () => { input.value = ''; limpiar.hidden = true; onCambio(''); input.focus(); } }, icon('x', { size: 16 }));
  return h('div', { class: 'album-buscador' }, icon('search', { size: 18 }), input, limpiar);
}

// Portada del álbum con dos vistas: «Mis cromos» (todos los conseguidos; la primera) y «Por clubes» (páginas).
// Cada una con buscador, filtros y orden; la lista se repinta sola para no perder el foco del buscador.
export function AlbumScreen({ contenedor, onInicio, onRuta }) {
  let datos = null;
  let cromos = null;
  let vista = leer('album.vista', 'cromos') === 'clubes' ? 'clubes' : 'cromos';
  const f = { texto: '', pais: '', estado: '', orden: 'progreso', textoC: '', rareza: '', pos: '', ordenC: 'recientes', efecto: '' };
  const resultados = h('div', { class: 'album-resultados', 'aria-live': 'polite' });

  function listaClubes() {
    const q = normalizar(f.texto);
    let clubes = clubesConInocentes(datos).filter((c) => (!f.pais || c.pais === f.pais)
      && (!q || normalizar(c.nombre).includes(q))
      && (!f.estado || (f.estado === 'completos' ? c.completo : f.estado === 'empezados' ? c.conseguidos > 0 : c.conseguidos === 0)));
    if (f.orden === 'alfabetico') clubes = [...clubes].sort((a, b) => a.nombre.localeCompare(b.nombre));
    else if (f.orden === 'recientes') clubes = [...clubes].sort((a, b) => (b.reciente ?? -1) - (a.reciente ?? -1) || a.nombre.localeCompare(b.nombre));
    if (!clubes.length) return h('p', { class: 'album-sin-resultados' }, 'Ningún club coincide con la búsqueda.');
    return [h('p', { class: 'album-cuenta' }, `${clubes.length} ${clubes.length === 1 ? 'club' : 'clubes'}`),
      h('ul', { class: 'clubes' }, clubes.map((c) => h('li', {},
        h('a', { class: ['club-card', c.completo && 'is-completo', !c.conseguidos && 'is-vacio'], href: `#/album/${c.id}`,
          'aria-label': `${c.nombre}: ${c.conseguidos} de ${c.total}${c.completo ? ', completado' : ''}` },
        c.completo ? h('span', { class: 'club-card__corona', 'aria-hidden': 'true' }, Ilustrado('crown', 26)) : null,
        Escudo(c, { tamano: 'lg' }),
        h('span', { class: 'club-card__nombre' }, c.nombre),
        h('span', { class: 'club-card__cuenta' }, `${c.conseguidos} / ${c.total}`),
        Progreso(c.conseguidos, c.total),
        h('span', { class: 'club-card__pct' }, `${pct(c.conseguidos, c.total)}%`)))))];
  }

  function listaCromos() {
    if (!cromos) return LoadingState('Ordenando tus cromos…');
    const q = normalizar(f.textoC);
    let lista = cromos.filter((c) => (!q || normalizar(c.nombre).includes(q)) && (!f.rareza || c.rareza === f.rareza) && (!f.pos || c.pos === f.pos)
      && (!f.efecto || (c.especiales?.length && (f.efecto === 'con' || c.especiales.some((e) => e.efecto === f.efecto)))));
    const az = (a, b) => a.nombre.localeCompare(b.nombre);
    const orden = {
      recientes: (a, b) => String(b.ultima).localeCompare(String(a.ultima)) || b.orden - a.orden,
      antiguos: (a, b) => String(a.desde).localeCompare(String(b.desde)) || a.orden - b.orden,
      alfabetico: az,
      media: (a, b) => b.atributos.media - a.atributos.media || az(a, b),
      rareza: (a, b) => ORDEN_RAREZA[b.rareza] - ORDEN_RAREZA[a.rareza] || b.calidad - a.calidad || az(a, b),
    }[f.ordenC];
    lista = [...lista].sort(orden);
    if (!lista.length) return h('p', { class: 'album-sin-resultados' }, cromos.length ? 'Ningún cromo coincide con la búsqueda.' : 'Todavía no tienes cromos.');
    const fecha = (c) => (f.ordenC === 'antiguos' ? diaCorto(c.desde) : diaCorto(c.ultima));
    return [h('p', { class: 'album-cuenta' }, `${lista.length} ${lista.length === 1 ? 'cromo' : 'cromos'}`),
      h('ul', { class: 'mis-cromos' }, lista.map((c) => h('li', {},
        h('button', { class: ['mi-cromo', c.cedido && 'is-cedido'], type: 'button', onclick: () => abrirCromo(c.jugador), 'aria-label': `${c.nombre}, ${c.rareza}, media ${c.atributos.media}, ${c.cedido ? 'cambiado' : 'conseguido'} el ${fecha(c)}` },
          Cromo(c, { tamano: 'mini' }),
          c.copias > 1 ? h('span', { class: 'mi-cromo__copias', 'aria-hidden': 'true' }, `×${c.copias}`) : null,
          h('span', { class: 'mi-cromo__nombre', 'aria-hidden': 'true' }, c.nombre),
          c.especiales?.length ? h('span', { class: 'mi-cromo__especial', 'aria-hidden': 'true' }, `✦ ${c.especiales[0].efectoNombre}`) : null,
          h('span', { class: 'mi-cromo__fecha', 'aria-hidden': 'true' }, c.cedido ? 'Cambiado' : fecha(c))))))];
  }

  // Habilidades especiales (5 dic): selector «Habilidad» como los demás filtros: con habilidad (n) y cada una de
  // las de tus cromos con su cuenta. Se resalta en dorado cuando filtra.
  function SelectorEspecial() {
    const con = (cromos || []).filter((c) => c.especiales?.length);
    const cuenta = {}; const nombre = {};
    for (const c of con) for (const e of c.especiales) { cuenta[e.efecto] = (cuenta[e.efecto] || 0) + 1; nombre[e.efecto] = e.efectoNombre; }
    const opciones = [['', 'Habilidad'], ...(con.length ? [['con', '✦ Con habilidad']] : []),
      ...Object.keys(cuenta).sort((a, b) => nombre[a].localeCompare(nombre[b])).map((ef) => [ef, `${nombre[ef]} (${cuenta[ef]})`])];
    if (f.efecto && !opciones.some(([v]) => v === f.efecto)) f.efecto = '';
    const sel = selector('Habilidad especial', f.efecto, opciones, (v) => { f.efecto = v; sel.classList.toggle('is-activo', !!v); repintar(); });
    sel.classList.add('selector--especial');
    if (f.efecto) sel.classList.add('is-activo');
    return sel;
  }

  // Limpiar filtros (5 dic, a petición del usuario): búsqueda y filtros de la vista en curso; el orden se queda
  const hayFiltros = () => (vista === 'clubes' ? !!(f.texto || f.pais || f.estado) : !!(f.textoC || f.rareza || f.pos || f.efecto));
  const limpiar = h('button', { class: 'album-limpiar', type: 'button', hidden: true, onclick: () => {
    if (vista === 'clubes') Object.assign(f, { texto: '', pais: '', estado: '' });
    else Object.assign(f, { textoC: '', rareza: '', pos: '', efecto: '' });
    pintar();
  } }, icon('x', { size: 16 }), 'Limpiar filtros');
  const repintar = () => {
    limpiar.hidden = !hayFiltros();
    resultados.replaceChildren(...[].concat(vista === 'clubes' ? listaClubes() : listaCromos()));
  };

  function pintar() {
    if (!datos.conseguidos && !datos.cromosDistintos) {
      render(contenedor, h('div', { class: 'pantalla pantalla--album' }, TopBar({ titulo: 'Álbum', onVolver: onInicio }), Vacio(onRuta)));
      return;
    }
    const paises = [...new Set(datos.clubes.map((c) => c.pais).filter(Boolean))].sort();
    const tab = (id, texto) => h('button', { class: ['tab', vista === id && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': vista === id ? 'true' : 'false',
      onclick: () => { vista = id; guardar('album.vista', id); pintar(); if (id === 'cromos' && !cromos) cargarCromos(); } }, texto);
    const controles = vista === 'clubes'
      ? h('div', { class: 'album-controles' },
        Buscador('Buscar club', f.texto, (v) => { f.texto = v; repintar(); }),
        h('div', { class: 'filtros filtros--3' },
          selector('País', f.pais, [['', 'País'], ...paises.map((x) => [x, x])], (v) => { f.pais = v; repintar(); }),
          selector('Estado', f.estado, [['', 'Estado'], ['empezados', 'Con cromos'], ['completos', 'Completos'], ['vacios', 'Sin empezar']], (v) => { f.estado = v; repintar(); }),
          selector('Orden', f.orden, [['progreso', 'Progreso'], ['recientes', 'Recientes'], ['alfabetico', 'A-Z']], (v) => { f.orden = v; repintar(); })),
        limpiar)
      : h('div', { class: 'album-controles' },
        Buscador('Buscar jugador', f.textoC, (v) => { f.textoC = v; repintar(); }),
        h('div', { class: 'filtros filtros--cromos' },
          selector('Rareza', f.rareza, RAREZAS, (v) => { f.rareza = v; repintar(); }),
          selector('Posición', f.pos, POSICIONES, (v) => { f.pos = v; repintar(); }),
          SelectorEspecial(),
          selector('Orden', f.ordenC, [['recientes', 'Recientes'], ['antiguos', 'Antiguos'], ['alfabetico', 'A-Z'], ['media', 'Media'], ['rareza', 'Rareza']],
            (v) => { f.ordenC = v; repintar(); })),
        h('div', { class: 'album-acciones' }, limpiar));
    const completos = datos.clubes.filter((c) => c.completo).length;
    const empezados = datos.clubes.filter((c) => c.conseguidos && !c.completo).length;
    render(contenedor, h('div', { class: 'pantalla pantalla--album' },
      TopBar({ titulo: 'Álbum', onVolver: onInicio, derecha: BotonLeyenda() }),
      h('section', { class: 'album-resumen' },
        Ilustrado('book-open', 64, { clase: 'album-resumen__img' }),
        h('div', { class: 'album-resumen__datos' },
          h('p', { class: 'album-resumen__titulo' }, `${datos.cromosDistintos} ${datos.cromosDistintos === 1 ? 'cromo' : 'cromos'} · ${datos.totalFutbolistas} futbolistas`),
          h('ul', { class: 'album-resumen__cifras' },
            h('li', {}, h('small', {}, 'Clubes completos'), h('strong', {}, completos)),
            h('li', {}, h('small', {}, 'Páginas empezadas'), h('strong', {}, empezados)),
            h('li', {}, h('small', {}, 'Cromos pegados'), h('strong', {}, datos.conseguidos))))),
      h('div', { class: 'tabs tabs--2 album-tabs', role: 'tablist', 'aria-label': 'Ver el álbum' }, tab('cromos', `Mis cromos (${datos.cromosDistintos})`), tab('clubes', 'Por clubes')),
      controles,
      h('a', { class: 'enlace-repetidos', href: '#/album/repetidos' }, Ilustrado('layers-cromos', 28), 'Cromos repetidos', icon('chevron-right', { size: 18 })),
      resultados));
    repintar();
  }

  async function cargarCromos() {
    try { cromos = await api.coleccion(); } catch { cromos = []; Toast('No se han podido cargar tus cromos.', { tipo: 'error' }); }
    if (vista === 'cromos') pintar(); // pinta también el selector de habilidad, que sale de tus cromos
  }

  async function cargar() {
    render(contenedor, LoadingState('Abriendo el álbum…'));
    try { datos = await api.album(); pintar(); if (vista === 'cromos') cargarCromos(); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio })); }
  }
  cargar();
}

export function ClubScreen({ contenedor, club, onVolver }) {
  async function cargar() {
    render(contenedor, LoadingState());
    let p;
    try { p = await api.paginaClub(club); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); return; }
    render(contenedor, h('div', { class: 'pantalla pantalla--club', style: { '--club-1': p.colores[0], '--club-2': p.colores[1] } },
      TopBar({ titulo: p.nombre, onVolver, derecha: BotonLeyenda() }),
      h('header', { class: ['club-cabecera', p.completo && 'is-completa'] },
        Escudo(p, { tamano: 'xl' }),
        h('div', {},
          h('p', { class: 'club-cabecera__nombre' }, 'Página del club'),
          Progreso(p.conseguidos, p.total),
          h('p', { class: 'club-cabecera__cuenta' }, `${p.conseguidos} de ${p.total} futbolistas`),
          h('span', { class: ['club-cabecera__chapa', p.completo && 'is-hecha'] }, p.completo ? '¡Página completada!' : '¡Completa la página!'))),
      h('ul', { class: 'casillas' }, p.casillas.map((c) => h('li', { class: c.cromo?.cedido ? 'is-cedido' : null },
        c.cromo
          ? Cromo(c.cromo, { tamano: 'mini', onClick: () => abrirCromo(c.cromo.jugador) })
          : h('div', { class: 'hueco', 'aria-label': `Hueco ${c.numero}: ${c.posicion}, ${c.epoca}` },
            h('span', { class: 'hueco__numero' }, `#${c.numero}`), h('span', {}, c.posicion), h('span', {}, `· ${c.epoca}`))))),
      h('section', { class: ['premio', p.completo && 'is-conseguido'] },
        Ilustrado('crown', 34, { clase: 'premio__icono' }),
        h('p', {}, h('strong', {}, p.completo ? 'Premio conseguido' : 'Premio por completar la página'), h('br'),
          'Escudo dorado con corona en la portada de tu álbum'))));
  }
  cargar();
}

export function RepetidosScreen({ contenedor, onVolver }) {
  async function cargar() {
    render(contenedor, LoadingState());
    let lista;
    try { lista = await api.repetidos(); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); return; }
    const total = lista.reduce((s, x) => s + x.repetidos, 0);
    render(contenedor, h('div', { class: 'pantalla pantalla--repetidos' },
      TopBar({ titulo: 'Repetidos', onVolver }),
      h('section', { class: 'aviso-repetidos' }, Ilustrado('layers-cromos', 56, { clase: 'aviso-repetidos__img' }),
        h('p', {}, total ? `Tienes ${total} ${total === 1 ? 'cromo repetido' : 'cromos repetidos'}` : 'Aún no tienes cromos repetidos', h('br'),
          h('span', {}, 'Te quedas siempre con el mejor: recíclalos o cámbialos en tu liga.'))),
      lista.length ? h('ul', { class: 'repetidos' }, lista.map((c) => h('li', { class: 'repetido' },
        Cromo(c, { tamano: 'mini', onClick: () => abrirCromo(c.jugador) }),
        h('div', { class: 'repetido__datos' }, h('strong', {}, c.nombre),
          h('span', { class: ['pos-chip', `is-${String(c.pos).toLowerCase()}`] }, c.pos)),
        h('span', { class: 'repetido__media' }, c.atributos.media),
        h('span', { class: 'repetido__cuenta' }, `×${c.repetidos}`)))) : h('p', { class: 'texto-suave' }, 'Cuando aciertes a un jugador que ya tenías, su cromo aparecerá aquí.'),
      h('a', { class: 'btn btn--primario', href: '#/reciclaje' }, Ilustrado('recycle', 26), 'Reciclar repetidos y consolación'),
      lista.length ? h('a', { class: 'btn btn--secundario', href: '#/fichajes/mios' },
        Ilustrado('handshake', 26), 'Cambiarlos en el mercado de fichajes') : null));
  }
  cargar();
}
