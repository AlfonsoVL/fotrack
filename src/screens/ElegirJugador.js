// «Elegir jugador» a pantalla completa (24 dic, diseño del usuario): quién puede ocupar un sitio del campo o del
// banquillo, con filas bajas (ficha circular, con quién del equipo coincide y cuánto cambia la química), filtros por
// selección, club, veteranos y «Coinciden con mi equipo», y la comparación con el que sale antes de confirmar.
// Los datos salen de `candidatos` y `candidatosBanquillo` (src/logica/equipo.js); aquí solo se pinta y se filtra.
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { normalizar, plural, apellidoDe } from '../lib/format.js';
import { abrirHoja } from '../components/Hoja.js';
import { abrirCromo } from '../components/CromoDetalle.js';
import { FichaJugador, signo } from '../components/FichaJugador.js';
import { mediaConForma } from '../logica/atributos.js';
import { Puestos as ChapasPuestos, IconoPuesto, nombrePuesto } from '../components/Puestos.js';
import { Retrato } from '../components/Retrato.js';
import { Escudo } from '../components/Escudo.js';
import { posCantera } from '../logica/equipo.js';

const LINEA = { POR: ['Portero', 'Porteros'], DEF: ['Defensa', 'Defensas'], MC: ['Medio', 'Medios'], DEL: ['Delantero', 'Delanteros'] };
const ORDENES = [
  { id: 'media', texto: 'Media', valor: (c) => c.mediaAqui ?? c.media },
  { id: 'quimica', texto: 'Química', valor: (c) => c.quimica },
  { id: 'puntuacion', texto: 'Total', valor: (c) => c.puntuacion },
];
const VETERANOS = [
  { id: 'todos', texto: 'Con y sin veteranos', corto: 'Veteranos' },
  { id: 'solo', texto: 'Solo veteranos', corto: 'Solo veteranos' },
  { id: 'sin', texto: 'Sin veteranos', corto: 'Sin veteranos' },
];
const claseCambio = (n) => (n > 0 ? 'is-sube' : n < 0 ? 'is-baja' : 'is-igual');
const anios = (x) => (x.desde === x.hasta ? String(x.desde) : `${x.desde}–${x.hasta}`);
/** Color de una coincidencia: el mismo que su línea en el campo. */
const claseVinculo = (x) => (x.suma ? `is-${x.tipo === 'fuerte' && x.suma < x.puntos ? 'suma' : x.tipo}` : 'is-nada');

/**
 * lista = candidatos; sitio = casilla del campo (o null en el banquillo); sale = quien ocupa ahora el sitio
 * ({ cromo, media, forma, … } o null); canterano = la casilla del banquillo que se cambia ({ pos }), por si la ocupa uno.
 * caraCantera(pos) = el retrato del canterano de ese sitio, el mismo que se ve en el banquillo.
 * alElegir(id) y alVaciar() los guarda quien abre la pantalla; en el banquillo, alElegir('cantera:DEF') sienta a un
 * canterano de esa posición (30 dic, a petición del usuario).
 */
export function abrirElegirJugador({ titulo, lista, sitio = null, sale = null, equipo, maxVeteranos, agotados = [], mediaCanterano = 60, canterano = null, caraCantera = null, alElegir, alVaciar }) {
  const enCampo = Boolean(sitio);
  const retratos = new Map(lista.map((c) => [c.cromo.jugador, c.cromo.avatar?.retrato]));
  const otros = lista.filter((c) => !c.esteSitio);
  const juega = (c) => (enCampo ? c.alineado : c.enBanquillo);
  const libres = otros.filter((c) => !juega(c));
  const pestanas = (enCampo
    ? [{ id: 'puesto', texto: LINEA[sitio.pos][1], de: (c) => !juega(c) && c.enSuPosicion },
      { id: 'otra', texto: 'Otra posición', de: (c) => !juega(c) && !c.enSuPosicion },
      { id: 'juegan', texto: 'Ya juegan', de: juega }]
    : ['DEF', 'MC', 'DEL', 'POR'].map((p) => ({ id: p, texto: LINEA[p][1], de: (c) => !juega(c) && c.cromo.pos === p }))
      .concat({ id: 'juegan', texto: 'Ya sentados', de: juega }))
    // En el banquillo, las cuatro posiciones siempre: aunque no haya cromos, se puede sentar a un canterano
    .filter((p) => enCampo || p.id !== 'juegan' || otros.some(p.de));

  let pestana = (enCampo ? null : canterano?.pos) || pestanas[0].id;
  let orden = ORDENES[0];
  let elegido = null;
  let coinciden = false;
  let veteranos = 'todos';
  const hayVeteranos = otros.some((c) => c.veterano);
  const filtro = { pais: new Set(), club: new Set() };

  // ── Filtros: dentro de selección (o de club) vale cualquiera de los marcados; entre los dos, tienen que cumplirse ambos ──
  const pasa = (c, f = filtro) => (!coinciden || c.coincide?.length > 0)
    && (veteranos === 'todos' || Boolean(c.veterano) === (veteranos === 'solo'))
    && (!f.pais.size || f.pais.has(c.pais?.nombre))
    && (!f.club.size || c.clubes.some((x) => f.club.has(x.id)));
  const hayFiltro = () => coinciden || veteranos !== 'todos' || filtro.pais.size > 0 || filtro.club.size > 0;
  const limpiar = () => { coinciden = false; veteranos = 'todos'; filtro.pais.clear(); filtro.club.clear(); };
  // Con un filtro que vacía la pestaña abierta, se pasa a la primera que tenga a alguien
  const recolocar = () => {
    if (!enCampo && !hayFiltro()) return;
    const hay = (p) => otros.some((c) => p.de(c) && pasa(c));
    const actual = pestanas.find((p) => p.id === pestana);
    if (actual && !hay(actual)) pestana = (pestanas.find(hay) || actual).id;
    if (elegido && !visibles().some((c) => c.cromo.jugador === elegido)) elegido = null;
  };
  const visibles = () => {
    const p = pestanas.find((x) => x.id === pestana);
    return p ? otros.filter((c) => p.de(c) && pasa(c))
      .sort((a, b) => Number(a.bloqueado) - Number(b.bloqueado) || orden.valor(b) - orden.valor(a) || ORDENES[0].valor(b) - ORDENES[0].valor(a)) : [];
  };

  const caja = h('div', { class: 'elige' });
  const dialogo = h('dialog', { class: 'hoja hoja--elige', 'aria-label': titulo }, caja);
  const cerrar = () => { dialogo.close(); dialogo.remove(); };

  const ficha = (c) => FichaJugador({ cromo: c.cromo, media: c.mediaAqui ?? c.media, forma: c.forma, veterano: c.veterano, baja: c.baja }, { pie: false });
  const cara = (id) => h('span', { class: 'elige__cara', 'aria-hidden': 'true' }, retratos.get(id) ? Retrato(retratos.get(id)) : icon('user', { size: 14 }));

  const fichaCantera = (pos) => (caraCantera && pos ? FichaJugador({ cromo: null, pos, media: mediaCanterano }, { cantera: caraCantera(pos), pie: false })
    : h('span', { class: 'elige__sale-hueco', 'aria-hidden': 'true' }, icon('sprout', { size: 22 })));

  /** Banquillo: el canterano de la posición de la pestaña abierta, la primera fila (con filtros puestos no sale). */
  const hayCantera = () => !enCampo && pestana !== 'juegan' && !hayFiltro();
  function FilaCantera() {
    const id = `cantera:${pestana}`;
    const abierta = elegido === id;
    const ahora = !sale && canterano?.elegido && canterano.pos === pestana;
    return h('li', { class: ['elige__fila', abierta && 'is-elegida'] },
      h('button', { type: 'button', class: 'elige__boton', disabled: ahora, 'aria-pressed': String(abierta), dataset: { id }, onclick: () => { elegido = abierta ? null : id; pintar(`[data-id="${id}"]`); } },
        fichaCantera(pestana),
        h('span', { class: 'elige__datos' },
          h('span', { class: 'elige__nombre' }, h('strong', {}, 'Canterano'), abierta ? icon('circle-check', { size: 20 }) : null),
          h('span', { class: 'elige__notas' }, h('span', {}, ahora ? 'Ya está en este sitio' : `${LINEA[pestana][0]} de la cantera, media ${mediaCanterano}`)))));
  }

  function Sale() {
    const nombre = sale ? apellidoDe(sale.cromo.nombre) : 'Canterano';
    const pos = enCampo ? sitio.pos : sale?.pos || canterano?.pos;
    return h('div', { class: 'elige__sale' },
      sale ? FichaJugador({ ...sale, capitan: false }, { pie: false }) : fichaCantera(pos),
      h('p', {}, h('small', {}, sale ? 'Sale' : 'Ahora'), h('strong', {}, nombre), pos ? h('span', {}, pos) : null),
      sale && alVaciar ? h('button', { type: 'button', class: 'elige__vaciar', onclick: () => { cerrar(); alVaciar(); } }, 'Poner canterano', icon('chevron-right', { size: 16 })) : null);
  }

  function Filtros() {
    const boton = (tipo, texto) => h('button', { type: 'button', class: ['elige__filtro', filtro[tipo].size && 'is-activo'], onclick: () => abrirFiltro(tipo) },
      filtro[tipo].size ? `${texto} · ${filtro[tipo].size}` : texto, icon('chevron-down', { size: 14 }));
    return h('div', { class: 'elige__filtros' },
      enCampo ? h('label', { class: ['elige__coinciden', coinciden && 'is-activo'] }, 'Coinciden con mi equipo',
        h('input', { type: 'checkbox', role: 'switch', checked: coinciden, onchange: (e) => { coinciden = e.target.checked; recolocar(); pintar('.elige__coinciden input'); } }), h('i', { 'aria-hidden': 'true' })) : null,
      enCampo ? h('button', { type: 'button', class: 'elige__filtro elige__orden', 'aria-label': `Ordenados por ${orden.texto.toLowerCase()}. Cambiar el orden`,
        onclick: () => { orden = ORDENES[(ORDENES.indexOf(orden) + 1) % ORDENES.length]; pintar('.elige__orden'); } }, icon('arrow-down', { size: 14 }), orden.texto) : null,
      boton('pais', 'Selección'), boton('club', 'Club'),
      hayVeteranos ? h('label', { class: ['elige__filtro', 'elige__veteranos', veteranos !== 'todos' && 'is-activo'] }, VETERANOS.find((x) => x.id === veteranos).corto, icon('chevron-down', { size: 14 }),
        h('select', { 'aria-label': 'Veteranos (cromos de semanas anteriores)', onchange: (e) => { veteranos = e.target.value; recolocar(); pintar('.elige__veteranos select'); } },
          VETERANOS.map((x) => h('option', { value: x.id, selected: x.id === veteranos }, x.texto)))) : null);
  }

  /** Los filtros puestos, cada uno con su X. */
  function Puestos() {
    const nombreClub = (id) => lista.flatMap((c) => c.clubes).find((x) => x.id === id)?.escudo.nombre || id;
    const chapa = (tipo, id, texto) => h('button', { type: 'button', class: 'elige__puesto', 'aria-label': `Quitar el filtro ${texto}`, onclick: () => { filtro[tipo].delete(id); recolocar(); pintar(); } }, texto, icon('x', { size: 14 }));
    const lineas = [...[...filtro.pais].map((x) => chapa('pais', x, x)), ...[...filtro.club].map((x) => chapa('club', x, nombreClub(x)))];
    return lineas.length ? h('div', { class: 'elige__puestos' }, lineas) : null;
  }

  function Pestanas() {
    return h('div', { class: 'elige__pestanas', role: 'tablist' }, pestanas.map((p) => h('button', {
      type: 'button', role: 'tab', 'aria-selected': String(p.id === pestana), class: p.id === pestana ? 'is-activa' : null,
      onclick: () => { pestana = p.id; elegido = null; pintar('.elige__pestanas .is-activa', true); },
    }, p.texto, h('b', {}, String(otros.filter((c) => p.de(c) && pasa(c)).length)))));
  }

  function Pildora(x) {
    return h('span', { class: ['elige__pildora', claseVinculo(x)] }, cara(x.jugador), h('span', {}, apellidoDe(x.nombre)), x.suma ? h('b', {}, `+${x.suma}`) : null);
  }

  /** Lo que se sabe de cada fila además de la media: dónde está ahora, si rinde menos aquí y sus partidos de veterano. */
  function notasDe(c) {
    const notas = [];
    if (c.baja) notas.push(h('span', { class: 'is-mala' }, icon('triangle-alert', { size: 12 }), c.baja.corto));
    if (c.bloqueado) return [h('span', { class: 'is-mala' }, icon('lock', { size: 12 }), `Ya tienes ${maxVeteranos} de semanas anteriores`)];
    if (enCampo && c.alineado) notas.push(h('span', {}, icon('shirt', { size: 12 }), `Juega de ${c.enSitio}`));
    if (c.enBanquillo) notas.push(h('span', {}, icon('armchair', { size: 12 }), 'Ya está en el banquillo'));
    if (enCampo && c.fuera?.domina) {
      notas.push(h('span', { class: 'is-domina' }, IconoPuesto(c.fuera.domina, 20), `Aquí juega de ${nombrePuesto(c.fuera.domina).toLowerCase()} · es ${c.cromo.pos}: allí, ${mediaConForma(c.cromo.atributos.media, c.forma)}`));
    } else if (enCampo && !c.enSuPosicion) {
      notas.push(h('span', { class: c.mejoraCanterano ? 'is-aviso' : 'is-mala' }, c.mejoraCanterano ? `Es ${c.cromo.pos}: allí, ${mediaConForma(c.cromo.atributos.media, c.forma)}` : `Es ${c.cromo.pos}: peor que un canterano (${mediaCanterano})`));
    }
    if (c.veterano) {
      notas.push(h('span', { class: c.quedan != null && c.quedan <= 1 ? 'is-aviso' : null },
        c.quedan == null ? 'De semanas anteriores' : c.quedan <= 1 ? 'Su último partido' : `Quedan ${c.quedan} partidos`));
    }
    return notas;
  }

  function Detalle(c) {
    const e = c.cromo.especiales || [];
    const suman = (c.coincide || []).filter((x) => x.suma);
    // Las que no suman, en una sola línea y agrupadas por lo que comparten: «Casillas, Hierro (España) · Figo (Barcelona)»
    const resto = new Map();
    for (const x of c.coincide || []) if (!x.suma) { const k = x.pais || x.club; resto.set(k, [...(resto.get(k) || []), apellidoDe(x.nombre)]); }
    return h('div', { class: 'elige__detalle' },
      suman.length ? h('h4', {}, 'Coincide con') : null,
      suman.length ? h('ul', {}, suman.map((x) => h('li', { class: claseVinculo(x) }, cara(x.jugador),
        h('span', {}, h('strong', {}, apellidoDe(x.nombre)), ' · ',
          x.tipo === 'medio' ? `selección (${x.pais})` : x.tipo === 'debil' ? `${x.club}, en otra época` : [`${x.club} · `, h('span', { class: 'elige__anios' }, anios(x))],
          x.suma < x.puntos ? h('small', {}, 'Ya están unidos por otros: suma +1') : null),
        h('b', {}, `+${x.suma}`)))) : null,
      resto.size ? h('p', { class: 'elige__nosuman' }, `También coincide, pero no suma porque ya están unidos por otros: ${[...resto].map(([k, n]) => `${n.join(', ')} (${k})`).join(' · ')}.`) : null,
      c.cromo.puestos?.length ? h('p', { class: 'elige__puestos-extra' }, 'También juega de ', ChapasPuestos(c.cromo.puestos)) : null,
      e.length ? h('p', { class: 'elige__especial' }, `✦ ${e.map((x) => x.efectoNombre).join(' · ')}`) : null,
      h('button', { type: 'button', class: 'elige__cromo', onclick: () => abrirCromo(c.cromo.jugador, { base: c.cromo.atributos.media, forma: c.forma || 0 }) }, 'Ver su cromo', icon('chevron-right', { size: 14 })));
  }

  function Fila(c) {
    const abierta = c.cromo.jugador === elegido;
    const notas = notasDe(c);
    const coincide = c.coincide || [];
    const vistas = coincide.slice(0, 2);
    return h('li', { class: ['elige__fila', abierta && 'is-elegida', c.bloqueado && 'is-bloqueada'] },
      h('button', { type: 'button', class: 'elige__boton', disabled: c.bloqueado, 'aria-pressed': String(abierta), dataset: { id: c.cromo.jugador },
        'aria-label': [c.cromo.nombre, `media ${c.mediaAqui ?? c.media}`, `forma ${signo(c.forma || 0)}`, c.baja?.corto, enCampo ? `química ${signo(c.quimica)}` : null,
          coincide.length ? `coincide con ${coincide.map((x) => apellidoDe(x.nombre)).join(', ')}` : null].filter(Boolean).join(', '),
        onclick: () => { elegido = abierta ? null : c.cromo.jugador; pintar(`[data-id="${c.cromo.jugador}"]`); } },
      ficha(c),
      h('span', { class: 'elige__datos' },
        h('span', { class: 'elige__nombre' }, h('strong', {}, apellidoDe(c.cromo.nombre)), c.cromo.nacionalidad?.bandera ? h('span', { 'aria-hidden': 'true' }, c.cromo.nacionalidad.bandera) : null,
          abierta ? icon('circle-check', { size: 20 }) : coincide.length > vistas.length && !c.bloqueado ? h('small', {}, `coincide con ${coincide.length}`) : null),
        notas.length ? h('span', { class: 'elige__notas' }, notas) : null,
        !enCampo || abierta || c.bloqueado ? null : h('span', { class: 'elige__pildoras' },
          vistas.length ? vistas.map(Pildora) : h('small', {}, 'No coincide con nadie'))),
      enCampo ? h('span', { class: ['elige__quimica', claseCambio(c.quimica)] }, h('b', {}, signo(c.quimica)), h('small', {}, 'química')) : null),
      abierta ? Detalle(c) : null);
  }

  function Vacio() {
    if (hayFiltro()) {
      return h('div', { class: 'elige__vacio' }, h('p', {}, 'Nadie cumple esos filtros.'),
        h('button', { type: 'button', class: 'btn btn--secundario btn--compacto', onclick: () => { limpiar(); recolocar(); pintar(); } }, 'Limpiar filtros'));
    }
    const texto = pestana === 'puesto' ? `No tienes ningún ${LINEA[sitio.pos][0].toLowerCase()} libre. Consigue más en los retos diarios; mientras, puede jugar un canterano (${mediaCanterano}).`
      : pestana === 'juegan' ? 'Todavía no juega nadie más.' : enCampo ? 'No te queda nadie de otras posiciones.' : `No te quedan ${LINEA[pestana][1].toLowerCase()} libres. Consigue más en los retos diarios o sienta a un canterano.`;
    return h('div', { class: 'elige__vacio' }, h('p', {}, texto));
  }

  function Confirmar() {
    const cantera = posCantera(elegido);
    if (cantera) {
      return h('footer', { class: 'elige__pie' }, h('button', { type: 'button', class: 'btn btn--primario', onclick: () => { cerrar(); alElegir(elegido); } },
        `Sentar a un canterano ${LINEA[cantera][0].toLowerCase()}`));
    }
    const c = otros.find((x) => x.cromo.jugador === elegido);
    if (!c) return null;
    const nombre = apellidoDe(c.cromo.nombre);
    const dato = (texto, antes, despues, conSigno = false) => h('li', {}, h('span', {}, texto), h('b', {}, conSigno ? signo(antes) : String(antes)), icon('arrow-right', { size: 14 }),
      h('b', { class: claseCambio(despues - antes) }, conSigno ? signo(despues) : String(despues)));
    const cambio = enCampo && c.alineado;
    return h('footer', { class: 'elige__pie' },
      enCampo ? h('div', { class: 'elige__comparar' },
        sale ? FichaJugador({ ...sale, capitan: false }, { pie: false }) : h('span', { class: 'elige__sale-hueco', 'aria-hidden': 'true' }, icon('sprout', { size: 22 })),
        icon('arrow-right', { size: 20 }), ficha(c),
        h('ul', { 'aria-label': 'Cómo queda el equipo' }, dato('Media', equipo.media, c.media), dato('Química', equipo.quimica, c.quimicaTotal, true), dato('Puntuación', equipo.puntuacion, c.puntuacion))) : null,
      h('button', { type: 'button', class: 'btn btn--primario', onclick: () => { cerrar(); alElegir(elegido); } },
        cambio ? (sale ? `Cambiar el sitio con ${nombre}` : `Mover aquí a ${nombre}`) : enCampo ? `Alinear a ${nombre}` : `Sentar a ${nombre}`));
  }

  // ── Hoja «Filtrar»: primero lo que comparten los titulares, después lo demás; con cuántos candidatos libres hay de cada uno ──
  function abrirFiltro(inicial) {
    let tipo = inicial;
    let busca = '';
    const nuevo = { pais: new Set(filtro.pais), club: new Set(filtro.club) };
    const titulares = enCampo ? otros.filter((c) => c.alineado) : [];
    const deTipo = {
      pais: (c) => (c.pais ? [{ id: c.pais.nombre, nombre: c.pais.nombre, bandera: c.pais.bandera }] : []),
      club: (c) => c.clubes.map((x) => ({ id: x.id, nombre: x.escudo.nombre, escudo: x.escudo })),
    };
    const opciones = (t) => {
      const m = new Map();
      for (const c of libres) for (const o of deTipo[t](c)) { const x = m.get(o.id) || m.set(o.id, { ...o, n: 0, gente: [] }).get(o.id); x.n += 1; x.bandera ||= o.bandera; }
      for (const c of titulares) for (const o of deTipo[t](c)) { const x = m.get(o.id); if (x) { x.gente.push(c.cromo); x.bandera ||= o.bandera; } }
      return [...m.values()].sort((a, b) => b.gente.length - a.gente.length || b.n - a.n || a.nombre.localeCompare(b.nombre, 'es'));
    };
    const todas = { pais: opciones('pais'), club: opciones('club') };
    const hoja = abrirHoja({ titulo: 'Filtrar', clase: 'hoja--filtrar', contenido: h('div', { class: 'filtrar' }) });
    const cuerpo = hoja.dialogo.querySelector('.filtrar');
    const resultados = h('div', { class: 'filtrar__lista' });
    const ver = h('button', { type: 'button', class: 'btn btn--primario', onclick: () => { filtro.pais = nuevo.pais; filtro.club = nuevo.club; hoja.cerrar(); recolocar(); pintar(); } });
    const contar = () => { const n = libres.filter((c) => pasa(c, nuevo)).length; ver.textContent = n ? `Ver ${plural(n, 'jugador', 'jugadores')}` : 'Nadie los cumple'; ver.disabled = !n; };
    const fila = (o) => h('button', { type: 'button', class: ['filtrar__fila', nuevo[tipo].has(o.id) && 'is-activa'], 'aria-pressed': String(nuevo[tipo].has(o.id)), 'data-sin-ampliar': true,
      onclick: (e) => { const s = nuevo[tipo]; const puesto = !s.delete(o.id); if (puesto) s.add(o.id); const b = e.currentTarget; b.classList.toggle('is-activa', puesto); b.setAttribute('aria-pressed', String(puesto)); contar(); } },
    h('span', { class: 'filtrar__marca', 'aria-hidden': 'true' }, icon('check', { size: 14 })),
    tipo === 'club' ? Escudo(o.escudo, { tamano: 'sm' }) : h('span', { class: 'filtrar__bandera', 'aria-hidden': 'true' }, o.bandera || icon('globe', { size: 22 })),
    h('span', { class: 'filtrar__nombre' }, h('strong', {}, o.nombre),
      o.gente.length ? h('small', {}, o.gente.slice(0, 3).map((g) => cara(g.jugador)), h('span', {}, o.gente.slice(0, 2).map((g) => apellidoDe(g.nombre)).join(', ') + (o.gente.length > 2 ? ` y ${o.gente.length - 2} más` : ''))) : null),
    h('span', { class: 'filtrar__cuantos' }, h('b', {}, String(o.n)), o.n === 1 ? 'jugador' : 'jugadores'));
    const pintarLista = () => {
      const q = normalizar(busca);
      const l = todas[tipo].filter((o) => !q || normalizar(o.nombre).includes(q));
      const mios = l.filter((o) => o.gente.length); const resto = l.filter((o) => !o.gente.length);
      render(resultados, ...[
        mios.length ? h('h3', {}, 'Con gente de tu equipo') : null, mios.map(fila),
        resto.length && (mios.length || titulares.length) ? h('h3', {}, tipo === 'club' ? 'Otros clubes' : 'Otras selecciones') : null, resto.map(fila),
        l.length ? null : h('p', { class: 'texto-suave' }, `Ninguno de tus jugadores libres ${tipo === 'club' ? 'pasó por ese club' : 'es de esa selección'}.`)].flat().filter(Boolean));
      resultados.scrollTop = 0;
    };
    const pintarFiltro = () => {
      const pest = (t, texto) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(t === tipo), class: t === tipo ? 'is-activa' : null, onclick: () => { tipo = t; busca = ''; pintarFiltro(); } }, texto, nuevo[t].size ? h('b', {}, String(nuevo[t].size)) : null);
      render(cuerpo,
        h('div', { class: 'filtrar__tipos', role: 'tablist' }, pest('pais', 'Selección'), pest('club', 'Club')),
        h('label', { class: 'filtrar__buscar' }, icon('search', { size: 18 }), h('input', { type: 'search', value: busca, placeholder: tipo === 'club' ? 'Busca un club' : 'Busca una selección', 'aria-label': tipo === 'club' ? 'Busca un club' : 'Busca una selección', autocomplete: 'off', oninput: (e) => { busca = e.target.value; pintarLista(); } })),
        resultados,
        h('div', { class: 'filtrar__pie' }, h('button', { type: 'button', class: 'btn btn--secundario', onclick: () => { nuevo.pais.clear(); nuevo.club.clear(); pintarFiltro(); } }, 'Limpiar'), ver));
      pintarLista(); contar();
    };
    pintarFiltro();
  }

  /** foco = selector del control que se acaba de tocar (al repintar se perdería); arriba = volver al principio de la lista. */
  function pintar(foco = null, arriba = false) {
    const antes = caja.querySelector('.elige__cuerpo')?.scrollTop || 0;
    const filas = visibles();
    const gastados = enCampo && pestana === 'puesto' && veteranos !== 'sin' ? agotados.filter((x) => x.pos === sitio.pos) : [];
    render(caja,
      h('header', { class: 'elige__cabecera' },
        h('button', { type: 'button', class: 'elige__volver', 'aria-label': 'Volver', onclick: cerrar }, icon('chevron-left', { size: 26 })),
        h('h2', { class: 'hoja__titulo' }, titulo)),
      h('div', { class: 'elige__cuerpo' },
        Sale(), Filtros(), Puestos(), Pestanas(),
        filas.length || hayCantera() ? h('ul', { class: 'elige__lista' }, hayCantera() ? FilaCantera() : null, filas.map(Fila)) : null,
        filas.length ? null : Vacio(),
        enCampo && pestana === 'otra' && filas.length ? h('p', { class: 'elige__nota' }, 'La media ya es la que tendrían en este sitio: baja menos si su habilidad especial (✦) encaja con el puesto. Jugar fuera del suyo resta además 1 de química.') : null,
        enCampo && pestana === 'juegan' && filas.length ? h('p', { class: 'elige__nota' }, 'Si eliges a uno, se cambian el sitio.') : null,
        gastados.length ? h('p', { class: 'elige__nota' }, icon('lock', { size: 13 }), ` Sin partidos de veterano esta temporada: ${gastados.map((x) => apellidoDe(x.nombre)).join(', ')}.`) : null),
      Confirmar());
    const cuerpo = caja.querySelector('.elige__cuerpo');
    cuerpo.scrollTop = arriba ? 0 : antes;
    if (foco) caja.querySelector(foco)?.focus({ preventScroll: true });
    // La fila desplegada, entera a la vista por encima del panel
    const abierta = caja.querySelector('.is-elegida');
    if (abierta) {
      const f = abierta.getBoundingClientRect(); const c = cuerpo.getBoundingClientRect();
      if (f.bottom > c.bottom - 8) cuerpo.scrollTop += Math.min(f.bottom - c.bottom + 8, f.top - c.top - 8);
      else if (f.top < c.top + 8) cuerpo.scrollTop += f.top - c.top - 8;
    }
  }

  recolocar();
  pintar();
  dialogo.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });
  document.body.append(dialogo);
  dialogo.showModal();
  return { cerrar, dialogo };
}
