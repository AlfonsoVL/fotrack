// Mercado de fichajes (#/fichajes, #/fichajes/<mercado|mios|propuestas>), rehecho el 30 dic: se cambia cualquier cromo,
// uno por uno o varios por uno, con los equipos de tus ligas. Mercado = los que te faltan de los demás, solo si ya han jugado con su equipo o los ofrecen; Mis
// cromos = cuáles ofreces, cuáles no se cambian y qué buscas; Propuestas = recibidas, enviadas y a quién le interesan
// los tuyos. Nunca se busca por nombre: diría quién está en el juego. Reglas en logica/fichajes.js.
import { CabeceraSeccion } from '../components/CabeceraSeccion.js';
import { Ilustrado } from '../components/IconoPartido.js';
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Cromo, Atributos } from '../components/Cromo.js';
import { abrirCromo } from '../components/CromoDetalle.js';
import { Escudo } from '../components/Escudo.js';
import { EscudoEquipo } from '../components/EscudoEquipo.js';
import { abrirHoja } from '../components/Hoja.js';
import { Toast } from '../components/Toast.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { compartir } from '../lib/share.js';
import { guardar } from '../lib/storage.js';
import { plural } from '../lib/format.js';
import { mediaConForma } from '../logica/atributos.js';
import { cambioValido } from '../logica/fichajes.js';

const PESTANAS = ['mercado', 'mios', 'propuestas'];
const ESTADO = { pendiente: 'Pendiente', aceptada: 'Aceptada', rechazada: 'Rechazada', caducada: 'Caducada', cancelada: 'Cancelada' };
const POSICION = { POR: 'portero', DEF: 'defensa', MC: 'centrocampista', DEL: 'delantero' };
const COLOR = { leyenda: 'leyenda', oro: 'oro', plata: 'plata', bronce: 'bronce' };
const PRIMEROS = 20; // cromos que se pintan antes de «Ver más»
const escudoDe = (x, tamano = 'sm') => (x.escudo ? Escudo(x.escudo, { tamano }) : EscudoEquipo(x.equipo, { tamano }));
const enlaceFichajes = () => `${window.location.origin}/#/fichajes/propuestas`;
const nombres = (lista) => lista.map((c) => c.nombre ?? c).join(' + ');
const jugaria = (x) => mediaConForma(x.cromo.atributos.media, x.forma);

function horasHasta(iso) {
  const h0 = Math.max(0, Math.round((new Date(iso) - Date.now()) / 3600000));
  return h0 >= 1 ? `${h0} h` : 'menos de 1 h';
}
const selector = (etiqueta, valor, opciones, onCambio) => h('label', { class: ['selector', valor && etiqueta !== 'Orden' && 'is-activo'] },
  h('span', { class: 'visually-hidden' }, etiqueta),
  h('select', { onchange: (e) => onCambio(e.target.value) }, opciones.map(([v, t]) => h('option', { value: v, selected: v === valor }, t))),
  icon('chevron-down', { size: 16 }));
const Forma = (n) => h('span', { class: ['mercado__forma', n > 0 ? 'is-buena' : n < 0 ? 'is-mala' : null] }, n ? `Forma ${n > 0 ? '+' : '−'}${Math.abs(n)}` : 'Forma 0');
const Pos = (c) => h('span', { class: ['pos-chip', `is-${String(c.pos).toLowerCase()}`] }, c.pos);

export function FichajesScreen({ contenedor, pestana: inicial, onVolver, onRuta }) {
  let pestana = PESTANAS.includes(inicial) ? inicial : inicial === 'repetidos' ? 'mios' : 'mercado';
  let d = null;
  let ideas = null; // llegan aparte (miran la plantilla de cada compañero)
  let agotados = {};
  let titulares = []; // mis onces de esta semana: si doy a uno, la cuenta de lo que gano ya no vale
  let encajes = {}; // qué cambia en mi once con cada fichaje; llega con las ideas
  const f = { pos: '', color: '', pais: '', club: '', equipo: '', orden: 'juega' };
  const m = { texto: 'todos' };
  let cuantos = PRIMEROS;

  const equipo = (ref) => d.equipos.find((x) => x.ref === ref) || { equipo: 'Otro equipo', escudo: null };
  const mio = (id) => d.misCromos.find((x) => x.futbolista === id);
  const suyo = (id) => d.mercado.find((x) => x.futbolista === id);
  const quedan = () => Math.max(0, d.limite.max - d.limite.usados);

  /** Qué gana mi equipo si lo ficho: a quién quitaría y cuánto cambian la química y la media de ese sitio. */
  function Encaje(id, { largo = false } = {}) {
    const x = encajes[id];
    if (!x) return null;
    const Cifra = (texto, n) => h('span', { class: ['encaje__cifra', n > 0 ? 'is-buena' : n < 0 ? 'is-mala' : null] }, `${texto} ${n > 0 ? '+' : n < 0 ? '−' : '='}${n ? Math.abs(n) : ''}`);
    return h('div', { class: ['encaje', largo && 'is-largo'] },
      h('small', {}, `${x.mejora ? 'Mejora tu equipo' : 'No mejora tu equipo'}${x.liga ? ` de ${x.liga}` : ''}, en el sitio de ${x.por || 'un canterano'}`),
      h('span', { class: 'encaje__cifras' }, Cifra('Química', x.quimica), Cifra('Media', x.media)),
      largo && x.con.length ? h('small', {}, `Hace química con ${x.con.join(', ')}. La de tu equipo quedaría en ${x.quimicaTotal}.`) : null,
      largo ? h('small', {}, 'La media es la diferencia con quien ocupa ese sitio, ya con su forma de esta semana.') : null);
  }
  const conForma = (x) => `Contigo juega con ${jugaria(x)}${x.forma ? `: ${x.cromo.atributos.media} ${x.forma > 0 ? '+' : '−'}${Math.abs(x.forma)} de forma${x.cromo.atributos.media + x.forma > jugaria(x) ? ' (máximo 99)' : ''}` : ''}`;

  async function accion(fn, ok) {
    try { await fn(); if (ok) Toast(ok); } catch (e) { Toast(e?.message || 'No se ha podido hacer.', { tipo: 'error' }); }
    cargar();
  }

  /** Ficha de un cromo que no tienes (abrirCromo solo sirve para los tuyos). */
  function abrirFicha(x) {
    if (mio(x.futbolista)) { abrirCromo(x.futbolista); return; }
    abrirHoja({
      titulo: 'Te falta', clase: 'hoja--cromo',
      contenido: ({ cerrar }) => h('div', { class: 'cromo-detalle' },
        Cromo(x.cromo, { tamano: 'grande' }),
        h('p', { class: 'texto-suave cromo-detalle__semana' }, `Te llega con su media de base, ${x.cromo.atributos.media}, sin sello ni estrellas. ${x.forma ? `Esta semana contigo tendría ${x.forma > 0 ? '+' : '−'}${Math.abs(x.forma)} de forma: jugaría con ${jugaria(x)}.` : 'Esta semana contigo su forma ni suma ni resta.'}`),
        encajes[x.futbolista] ? h('section', { class: 'cromo-detalle__bloque' }, h('h3', {}, 'En tu equipo'), Encaje(x.futbolista, { largo: true })) : null,
        Atributos(x.cromo.atributos),
        x.duenos ? h('section', { class: 'cromo-detalle__bloque' }, h('h3', {}, x.duenos.length > 1 ? 'Quién lo tiene' : 'Lo tiene'),
          h('ul', { class: 'mercado-duenos' }, x.duenos.map((o) => Dueno(x, o, cerrar)))) : null),
    });
  }
  function Dueno(x, o, cerrar) {
    const e = equipo(o.ref);
    const boton = h('button', { class: ['btn', 'btn--compacto', 'btn--secundario', o.interesa && 'is-ofrecido'], type: 'button', 'aria-pressed': o.interesa ? 'true' : 'false', onclick: async () => {
      boton.disabled = true;
      try {
        o.interesa = (await api.interesCromo(o.ref, x.futbolista, !o.interesa)).interesa;
        boton.replaceWith(Dueno(x, o, cerrar).querySelector('.btn--secundario'));
        Toast(o.interesa ? `${e.equipo} verá que te interesa ${x.cromo.nombre}.` : 'Ya no te interesa.'); pintar();
      } catch (err) { boton.disabled = false; Toast(err?.message || 'No se ha podido hacer.', { tipo: 'error' }); }
    } }, icon(o.interesa ? 'check' : 'star', { size: 14 }), 'Me interesa');
    return h('li', {}, escudoDe(e), h('span', { class: 'mercado-duenos__equipo' }, h('strong', {}, e.equipo), h('small', {}, o.ofrecido ? 'Lo ofrece' : agotados[x.futbolista]?.includes(o.ref) ? 'Ya no puede alinearlo' : e.liga)),
      boton,
      o.propuesta ? h('span', { class: 'mercado__enviada' }, icon('clock', { size: 14 }), 'Enviada')
        : h('button', { class: 'btn btn--compacto mercado__cambiar', type: 'button', onclick: () => { cerrar(); proponer(o.ref, { pide: [x.futbolista] }); } }, 'Cambiar'));
  }

  /** Montar un cambio con un equipo: arriba, los dos lados y si vale; abajo, la lista del lado que se está eligiendo. */
  async function proponer(ref, { pide = [], da = [] } = {}) {
    const e = equipo(ref);
    let opciones;
    try { opciones = await api.opcionesFichaje(ref); } catch (err) { Toast(err?.message || 'No se ha podido abrir.', { tipo: 'error' }); return; }
    const mios = opciones.mios.map(mio).filter((x) => x && !x.protegido);
    const suyos = d.mercado.filter((x) => x.duenos.some((o) => o.ref === ref));
    const el = { pide: pide.filter((id) => suyos.some((x) => x.futbolista === id)), da: da.filter((id) => mios.some((x) => x.futbolista === id)) };
    let lado = el.pide.length ? 'da' : 'pide';
    const color = (lista, ids) => ids.map((id) => lista.find((x) => x.futbolista === id).cromo.rareza);
    abrirHoja({
      titulo: `Cambio con ${e.equipo}`, clase: 'hoja--fichaje',
      contenido: ({ cerrar }) => {
        const caja = h('div', { class: 'fichaje-proponer' });
        const estado = () => {
          if (!el.pide.length) return ['falta', 'Elige qué te llevas'];
          if (!el.da.length) return ['falta', 'Elige qué das a cambio'];
          const mal = cambioValido(color(mios, el.da), color(suyos, el.pide));
          if (mal) return ['mal', mal];
          if (el.pide.length > quedan()) return ['mal', quedan() ? `Esta semana ya solo puedes recibir ${plural(quedan(), 'cromo', 'cromos')}` : 'Ya has recibido el máximo de cromos de esta semana'];
          if (el.da.length > opciones.leCaben) return ['mal', opciones.leCaben ? `${e.equipo} solo puede recibir ${plural(opciones.leCaben, 'cromo', 'cromos')} más esta semana` : `${e.equipo} ya ha recibido el máximo de cromos de esta semana`];
          return ['bien', 'El cambio vale'];
        };
        const cambiar = (cual, id) => {
          const l = el[cual]; const otro = cual === 'da' ? 'pide' : 'da';
          if (l.includes(id)) el[cual] = l.filter((x) => x !== id);
          else if (el[otro].length > 1 || l.length >= d.limite.porLado) el[cual] = [id]; // en un lado tiene que haber uno solo
          else el[cual] = [...l, id];
          repintar();
        };
        const Lado = (cual, titulo, lista) => h('button', { class: ['fichaje-lado', lado === cual && 'is-activo'], type: 'button', 'aria-pressed': lado === cual ? 'true' : 'false', onclick: () => { lado = cual; repintar(); } },
          h('small', {}, titulo),
          h('span', { class: 'fichaje-lado__cromos' }, el[cual].length ? el[cual].map((id) => Cromo(lista.find((x) => x.futbolista === id).cromo, { tamano: 'mini' })) : h('span', { class: 'fichaje-lado__hueco' }, icon('plus', { size: 22 }))),
          h('span', { class: 'fichaje-lado__nombre' }, el[cual].length ? nombres(el[cual].map((id) => lista.find((x) => x.futbolista === id).cromo)) : 'Elegir'));
        const Fila = (cual, x) => h('label', { class: 'candidato' },
          h('input', { type: 'checkbox', checked: el[cual].includes(x.futbolista), onchange: () => cambiar(cual, x.futbolista) }),
          Cromo(x.cromo, { tamano: 'mini' }),
          h('span', { class: 'candidato__datos' }, h('strong', {}, x.cromo.nombre),
            h('span', { class: 'mercado__pos' }, Pos(x.cromo), `Media ${x.cromo.atributos.media}`, Forma(x.forma)),
            cual === 'pide' && !el.da.some((id) => titulares.includes(id)) ? Encaje(x.futbolista) : null,
            cual === 'da' && x.enEquipo ? h('span', { class: 'fichaje-aviso' }, 'Está en tu equipo de esta semana') : null,
            cual === 'pide' && x.duenos.find((o) => o.ref === ref)?.ofrecido ? h('span', { class: 'fichaje-ofrecido' }, 'Lo ofrece') : null),
          h('span', { class: 'candidato__marca candidato__marca--check', 'aria-hidden': 'true' }));
        function repintar() {
          const arriba = caja.querySelector('.candidatos')?.scrollTop || 0; const antes = caja.dataset.lado;
          const [tipo, texto] = estado();
          const lista = lado === 'da' ? mios : suyos;
          // Primero los elegidos; luego los que valen por lo que hay al otro lado
          const vale = (x) => { const otro = lado === 'da' ? color(suyos, el.pide) : color(mios, el.da); return !otro.length || !cambioValido([x.cromo.rareza], otro); };
          const orden = [...lista].sort((a, b) => Number(vale(b)) - Number(vale(a)) || jugaria(b) - jugaria(a));
          const enEquipo = el.da.map(mio).filter((x) => x.enEquipo);
          caja.dataset.lado = lado;
          caja.replaceChildren(...[
            h('div', { class: 'fichaje-lados' }, Lado('da', 'Das', mios), h('span', { class: 'propuesta__flecha', 'aria-hidden': 'true' }, icon('repeat', { size: 22 })), Lado('pide', 'Te llevas', suyos)),
            h('p', { class: ['fichaje-estado', `is-${tipo}`], 'aria-live': 'polite' }, icon(tipo === 'bien' ? 'check' : tipo === 'mal' ? 'x' : 'arrow-right', { size: 16 }), texto),
            enEquipo.length ? h('p', { class: 'fichaje-aviso' }, `Ojo: si acepta, ${nombres(enEquipo.map((x) => x.cromo))} ${enEquipo.length > 1 ? 'saldrán' : 'saldrá'} de tu equipo de esta semana.`) : null,
            h('h3', { class: 'elegir__titulo' }, lado === 'da' ? 'Tus cromos que le puedes dar' : `Cromos de ${e.equipo} que te faltan`),
            lista.length ? h('div', { class: 'candidatos', role: 'group' }, orden.map((x) => Fila(lado, x))) : h('p', { class: 'texto-suave' }, lado === 'da' ? 'No tienes ninguno que le puedas dar ahora.' : 'No hay ninguno suyo a la vista que te falte. Salen cuando juegan con su equipo o cuando los ofrece.'),
            h('div', { class: 'elegir__acciones' }, h('button', { class: 'btn btn--primario', type: 'button', disabled: tipo !== 'bien', onclick: async (ev) => {
              const b = ev.currentTarget; b.disabled = true;
              try { const r = await api.proponerFichaje(ref, el.pide, el.da); cerrar(); avisarPorWhatsApp(r); cargar(); } catch (err) { b.disabled = false; Toast(err?.message || 'No se ha podido enviar.', { tipo: 'error' }); }
            } }, icon('handshake', { size: 20 }), 'Enviar propuesta')),
          ].filter(Boolean));
          if (antes === lado && caja.querySelector('.candidatos')) caja.querySelector('.candidatos').scrollTop = arriba;
        }
        repintar();
        return caja;
      },
    });
  }

  const mensaje = (da, pide) => `¡Te propongo un fichaje en FUTRACK! ${nombres(da)} por ${nombres(pide)}. Míralo aquí: ${enlaceFichajes()}`;
  async function avisar(da, pide) { if (await compartir(mensaje(da, pide)) === 'copiado') Toast('Mensaje copiado: pégalo en vuestro chat.'); }
  function avisarPorWhatsApp(r) {
    abrirHoja({
      titulo: '¡Propuesta enviada!',
      contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
        h('p', {}, `Has ofrecido a ${r.equipo}: ${nombres(r.da)} por ${nombres(r.pide)}. Tiene 48 horas para contestar.`),
        h('p', { class: 'texto-suave' }, 'Lo verá la próxima vez que entre en Futrack. Si quieres que se entere ya, avísale:'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => { await avisar(r.da, r.pide); cerrar(); } }, icon('share-2', { size: 18 }), 'Avisar por WhatsApp'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Ahora no')),
    });
  }
  function elegirEquipo(x) {
    const libres = x.duenos.filter((o) => !o.propuesta);
    if (libres.length === 1) { proponer(libres[0].ref, { pide: [x.futbolista] }); return; }
    abrirHoja({
      titulo: '¿A quién se lo pides?',
      contenido: ({ cerrar }) => h('div', { class: 'elegir-equipo' },
        h('p', { class: 'texto-suave' }, `${plural(libres.length, 'equipo tiene', 'equipos tienen')} a ${x.cromo.nombre}.`),
        h('ul', {}, libres.map((o) => { const e = equipo(o.ref); return h('li', {}, h('button', { class: 'elegir-equipo__fila', type: 'button', onclick: () => { cerrar(); proponer(o.ref, { pide: [x.futbolista] }); } },
          escudoDe(e), h('span', {}, h('strong', {}, e.equipo), h('small', {}, o.ofrecido ? 'Lo ofrece' : agotados[x.futbolista]?.includes(o.ref) ? 'Ya no puede alinearlo' : e.liga)), icon('chevron-right', { size: 18 }))); }))),
    });
  }

  // ── Mercado ──
  function Ideas() {
    const lista = (ideas || []).filter((x) => mio(x.da) && suyo(x.pide));
    if (!lista.length) return null;
    return h('section', { class: 'te-falta fichajes-caja' }, h('h3', { class: 'te-falta__titulo' }, 'Os viene bien a los dos'),
      h('p', { class: 'en-mercado__nota' }, 'Os llega a los dos alguien que esta semana rinde más, por la forma o porque el vuestro ya no se puede alinear. Primero, los que mejoran tu equipo.'),
      h('ul', { class: 'fichajes-ideas' }, lista.map((x) => { const e = equipo(x.ref); const a = mio(x.da); const b = suyo(x.pide); return h('li', { class: 'fichajes-idea' },
        h('div', { class: 'fichajes-idea__cambio' },
          h('button', { class: 'mercado__cromo', type: 'button', onclick: () => abrirFicha(a), 'aria-label': `Ver ${a.cromo.nombre}` }, Cromo(a.cromo, { tamano: 'mini' })),
          icon('repeat', { size: 22 }),
          h('button', { class: 'mercado__cromo', type: 'button', onclick: () => abrirFicha(b), 'aria-label': `Ver ${b.cromo.nombre}` }, Cromo(b.cromo, { tamano: 'mini' }))),
        h('div', { class: 'fichajes-idea__texto' }, h('strong', {}, `${a.cromo.nombre} por ${b.cromo.nombre}`), h('small', {}, x.mutuo ? `A ${e.equipo} le interesa el tuyo y a ti el suyo` : `Con ${e.equipo}`), h('small', {}, conForma(b)), Encaje(x.pide)),
        h('button', { class: 'btn btn--compacto mercado__cambiar', type: 'button', onclick: () => proponer(x.ref, { pide: [x.pide], da: [x.da] }) }, 'Ver')); })));
  }
  const queBusca = (b) => {
    const t = `${b.pos ? POSICION[b.pos] : 'jugador'}${b.rareza ? ` de ${COLOR[b.rareza]}` : ''}${b.pais ? ` de ${b.pais}` : ''}`;
    return b.rareza && b.pais ? t.replace(` de ${b.pais}`, `, selección: ${b.pais}`) : t.replace(` de ${b.pais}`, ` · ${b.pais}`);
  };
  function LoQueBuscan() {
    const con = d.buscan.filter((b) => b.tengo.length);
    if (!con.length) return null;
    return h('section', { class: 'en-mercado fichajes-caja' }, h('h3', { class: 'en-mercado__titulo' }, 'Buscan algo que tienes'),
      h('ul', { class: 'fichajes-buscan' }, con.slice(0, 8).map((b) => h('li', {}, escudoDe(b), h('span', {}, h('strong', {}, b.equipo), h('small', {}, `Busca un ${queBusca(b)} · tienes ${b.tengo.length}`)),
        h('button', { class: 'btn btn--compacto mercado__cambiar', type: 'button', onclick: () => proponer(b.ref, { da: b.tengo.length === 1 ? b.tengo : [] }) }, 'Ofrecer')))));
  }
  function FilaMercado(x) {
    const pedido = x.duenos.every((o) => o.propuesta); const e = equipo(x.duenos[0].ref);
    const etiqueta = x.duenos.some((o) => o.ofrecido) ? 'Lo ofrece' : agotados[x.futbolista] ? 'Ya no puede alinearlo' : 'Lo tiene';
    return h('li', { class: 'mercado__item' },
      h('button', { class: 'mercado__cromo', type: 'button', onclick: () => abrirFicha(x), 'aria-label': `Ver ${x.cromo.nombre}` }, Cromo(x.cromo, { tamano: 'mini' })),
      h('div', { class: 'mercado__datos' }, h('strong', {}, x.cromo.nombre),
        h('span', { class: 'mercado__pos' }, Pos(x.cromo), h('span', { class: 'mercado__media' }, String(jugaria(x))), Forma(x.forma)),
        Encaje(x.futbolista),
        x.duenos.some((o) => o.interesa) ? h('span', { class: 'mercado__tienes fichaje-ofrecido' }, '★ Te interesa') : null),
      h('span', { class: ['mercado__dueno', etiqueta !== 'Lo tiene' && 'is-destacado'] }, escudoDe(e),
        h('span', {}, h('small', {}, x.duenos.length > 1 ? etiqueta.replace('Lo tiene', 'Lo tienen').replace('Lo ofrece', 'Alguno lo ofrece') : etiqueta), h('span', { class: 'mercado__equipo' }, x.duenos.length > 1 ? `${x.duenos.length} equipos` : e.equipo))),
      pedido ? h('span', { class: 'mercado__enviada' }, icon('clock', { size: 14 }), 'Enviada')
        : h('button', { class: 'btn btn--compacto mercado__cambiar', type: 'button', onclick: () => elegirEquipo(x), 'aria-label': `Proponer un cambio por ${x.cromo.nombre}` }, 'Cambiar'));
  }
  function filtrados() {
    const l = d.mercado.filter((x) => (!f.pos || x.cromo.pos === f.pos) && (!f.color || x.cromo.rareza === f.color) && (!f.pais || x.cromo.nacionalidad?.pais === f.pais)
      && (!f.club || x.clubes.includes(f.club)) && (!f.equipo || x.duenos.some((o) => o.ref === f.equipo)));
    const por = { juega: (x) => jugaria(x), forma: (x) => x.forma * 100 + jugaria(x), base: (x) => x.cromo.atributos.media, equipo: (x) => { const e = encajes[x.futbolista]; return e ? (e.mejora ? 1000 : 0) + e.quimica * 10 + e.media : -1000; }, facil: (x) => (x.duenos.some((o) => o.ofrecido) ? 200 : agotados[x.futbolista] ? 100 : 0) + jugaria(x) / 2 }[f.orden];
    return l.sort((a, b) => por(b) - por(a) || a.cromo.nombre.localeCompare(b.cromo.nombre));
  }
  function Mercado() {
    if (!d.mercado.length) {
      return h('section', { class: 'fichajes-vacio' }, Ilustrado(null, 80, { dibujo: 'fichajes', clase: 'vacio__img' }),
        h('p', {}, 'Todavía no hay ningún cromo a la vista que te falte.'), h('p', { class: 'texto-suave' }, 'Los cromos de los demás son secretos: aquí salen cuando juegan un partido con su equipo o cuando su dueño los ofrece.'));
    }
    const filtrar = (k) => (v) => { f[k] = v; cuantos = PRIMEROS; pintar(); };
    const az = (l) => [...l].sort((a, b) => a[1].localeCompare(b[1]));
    const paises = az([...new Set(d.mercado.map((x) => x.cromo.nacionalidad?.pais))].map((x) => [x, x]));
    const clubes = az([...new Set(d.mercado.flatMap((x) => x.clubes))].map((c) => [c, d.clubes[c] || c]));
    const lista = filtrados();
    const alguno = f.pos || f.color || f.pais || f.club || f.equipo;
    return h('div', { class: 'mercado-pagina' }, Ideas(), LoQueBuscan(),
      h('section', { class: 'en-mercado' },
        h('h3', { class: 'en-mercado__titulo' }, 'Te faltan', h('span', { class: 'fichajes-caja__cuenta' }, plural(lista.length, 'cromo', 'cromos'))),
        h('p', { class: 'en-mercado__nota' }, 'Jugadores que ya han jugado con los equipos de tus ligas o que ellos ofrecen. El número es la media con la que jugarían contigo esta semana.'),
        h('div', { class: 'filtros fichajes-filtros' },
          selector('Posición', f.pos, [['', 'Posición'], ['POR', 'Porteros'], ['DEF', 'Defensas'], ['MC', 'Medios'], ['DEL', 'Delanteros']], filtrar('pos')),
          selector('Color', f.color, [['', 'Color'], ['leyenda', 'Leyenda'], ['oro', 'Oro'], ['plata', 'Plata'], ['bronce', 'Bronce']], filtrar('color')),
          selector('Selección', f.pais, [['', 'Selección'], ...paises], filtrar('pais')),
          selector('Club', f.club, [['', 'Club'], ...clubes], filtrar('club')),
          selector('Equipo', f.equipo, [['', 'De quién'], ...az(d.equipos.map((e) => [e.ref, e.equipo]))], filtrar('equipo')),
          selector('Orden', f.orden, [['juega', 'Por media'], ['forma', 'Mejor forma'], ['equipo', 'Mejor para mi equipo'], ['facil', 'Más fáciles']], filtrar('orden'))),
        alguno ? h('button', { class: 'album-limpiar', type: 'button', onclick: () => { Object.assign(f, { pos: '', color: '', pais: '', club: '', equipo: '' }); pintar(); } }, icon('x', { size: 14 }), 'Limpiar filtros') : null,
        lista.length ? h('ul', { class: 'mercado' }, lista.slice(0, cuantos).map(FilaMercado)) : h('p', { class: 'texto-suave' }, 'Ningún cromo coincide con los filtros.'),
        lista.length > cuantos ? h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => { cuantos += PRIMEROS; pintar(); } }, `Ver más (${lista.length - cuantos})`) : null));
  }

  // ── Mis cromos ──
  function Buscos() {
    const x = { pos: '', rareza: '', pais: '' };
    const paises = [...new Set([...d.misCromos, ...d.mercado].map((y) => y.cromo.nacionalidad?.pais))].sort((a, b) => a.localeCompare(b));
    return h('section', { class: 'te-falta fichajes-caja' }, h('h3', { class: 'te-falta__titulo' }, 'Busco'),
      h('p', { class: 'en-mercado__nota' }, 'Di qué tipo de jugador necesitas y lo verán los equipos de tus ligas que tengan alguno.'),
      d.misBuscos.length ? h('ul', { class: 'fichajes-buscos' }, d.misBuscos.map((b) => h('li', {}, `Un ${queBusca(b)}`,
        h('button', { type: 'button', 'aria-label': 'Quitar', onclick: () => accion(() => api.buscoCromo({ quitar: b.id })) }, icon('x', { size: 16 }))))) : null,
      d.misBuscos.length < d.limite.busco ? h('div', { class: 'filtros fichajes-filtros' },
        selector('Posición', '', [['', 'Posición'], ['POR', 'Portero'], ['DEF', 'Defensa'], ['MC', 'Medio'], ['DEL', 'Delantero']], (v) => { x.pos = v; }),
        selector('Color', '', [['', 'Color'], ['leyenda', 'Leyenda'], ['oro', 'Oro'], ['plata', 'Plata'], ['bronce', 'Bronce']], (v) => { x.rareza = v; }),
        selector('Selección', '', [['', 'Selección'], ...paises.map((p) => [p, p])], (v) => { x.pais = v; }),
        h('button', { class: 'btn btn--compacto mercado__cambiar fichajes-filtros__boton', type: 'button', onclick: () => {
          if (!x.pos && !x.rareza && !x.pais) { Toast('Elige al menos una cosa.', { tipo: 'error' }); return; }
          accion(() => api.buscoCromo(x), 'Los demás ya ven lo que buscas.');
        } }, 'Añadir')) : null);
  }
  function Mios() {
    if (!d.misCromos.length) return h('section', { class: 'fichajes-vacio' }, Ilustrado(null, 80, { dibujo: 'fichajes', clase: 'vacio__img' }), h('p', {}, 'Todavía no tienes cromos.'), h('p', { class: 'texto-suave' }, 'Acierta un reto y tendrás el primero.'));
    const grupos = { todos: ['Todos', () => true], ofrecidos: ['Ofrezco', (x) => x.ofrecido], fijos: ['No se cambian', (x) => x.protegido], repetidos: ['Repetidos', (x) => x.copias > 1] };
    const lista = d.misCromos.filter(grupos[m.texto][1]).sort((a, b) => b.copias - a.copias || jugaria(b) - jugaria(a));
    const Estado = (x) => {
      const poner = (estado, texto) => accion(() => api.ofrecerCromo(x.futbolista, estado), texto);
      return h('div', { class: 'fichajes-estado' },
        h('button', { class: ['btn', 'btn--compacto', 'mercado__cambiar', x.ofrecido && 'is-ofrecido'], type: 'button', 'aria-pressed': x.ofrecido ? 'true' : 'false', onclick: () => poner(x.ofrecido ? 'normal' : 'ofrecido', x.ofrecido ? `${x.cromo.nombre} ya no se ofrece.` : `Ofreces a ${x.cromo.nombre}.`) }, x.ofrecido ? [icon('check', { size: 14 }), 'Ofrecido'] : 'Ofrecer'),
        h('button', { class: ['fichajes-fijo', x.protegido && 'is-activo'], type: 'button', 'aria-pressed': x.protegido ? 'true' : 'false', onclick: () => poner(x.protegido ? 'normal' : 'protegido', x.protegido ? `${x.cromo.nombre} vuelve al mercado.` : `${x.cromo.nombre} no se cambia: nadie te lo pedirá.`) }, icon('lock', { size: 14 }), 'No se cambia'));
    };
    return h('div', { class: 'mercado-pagina' }, Buscos(),
      h('section', { class: 'en-mercado fichajes-caja' }, h('h3', { class: 'en-mercado__titulo' }, 'Mis cromos'),
        h('p', { class: 'en-mercado__nota' }, 'Tus cromos son secretos hasta que juegan un partido con tu equipo. Si marcas «Ofrecer», los demás lo ven ya; con «No se cambia», nadie te lo puede pedir.'),
        h('div', { class: 'fichajes-grupos', role: 'group' }, Object.entries(grupos).map(([id, [t, q]]) => h('button', { class: ['fichajes-grupo', m.texto === id && 'is-activo'], type: 'button', 'aria-pressed': m.texto === id ? 'true' : 'false', onclick: () => { m.texto = id; pintar(); } }, `${t} (${d.misCromos.filter(q).length})`))),
        lista.length ? h('ul', { class: 'mercado' }, lista.map((x) => h('li', { class: ['mercado__item', 'is-repetido', x.ofrecido && 'is-ofrecido'] },
          h('button', { class: 'mercado__cromo', type: 'button', onclick: () => abrirCromo(x.futbolista), 'aria-label': `Ver ${x.cromo.nombre}` }, Cromo(x.cromo, { tamano: 'mini' })),
          h('div', { class: 'mercado__datos' }, h('strong', {}, x.cromo.nombre),
            h('span', { class: 'mercado__pos' }, Pos(x.cromo), h('span', { class: 'mercado__media' }, String(jugaria(x))), Forma(x.forma)),
            h('span', { class: 'mercado__tienes' }, [x.copias > 1 ? `Tienes ${x.copias}` : null, x.enEquipo ? 'En tu equipo' : null, x.hoy ? 'De hoy: se cambia desde mañana' : null].filter(Boolean).join(' · '))),
          Estado(x)))) : h('p', { class: 'texto-suave' }, 'No hay ninguno aquí.')),
      h('a', { class: 'enlace-repetidos fichajes-reciclar', href: '#/reciclaje' }, Ilustrado(null, 36, { dibujo: 'reciclaje' }), 'O recicla los que te sobran', icon('chevron-right', { size: 18 })));
  }

  // ── Propuestas ──
  function Propuesta(p, recibida) {
    const pendiente = p.estado === 'pendiente';
    const recibes = recibida ? p.da : p.pide; const das = recibida ? p.pide : p.da;
    const Lado = (titulo, lista, falta) => h('div', {}, h('small', {}, titulo), h('div', { class: 'propuesta__cromos' }, lista.map((c) => h('button', { class: 'fichaje-cromo', type: 'button', onclick: () => abrirFicha({ futbolista: c.jugador, cromo: c, forma: c.forma }), 'aria-label': `Ver ${c.nombre}` },
      Cromo(c, { tamano: 'mini' }), h('span', { class: 'fichaje-cromo__nombre' }, c.nombre),
      falta && pendiente ? h('span', { class: 'propuesta__juega' }, `Contigo, ${mediaConForma(c.atributos.media, c.forma)}`) : null))));
    const aceptar = () => {
      const hacer = () => accion(() => api.responderFichaje(p.id, true), `¡Fichaje cerrado! ${nombres(recibes)} ya ${recibes.length > 1 ? 'están' : 'está'} en tu álbum.`);
      const fuera = das.filter((c) => p.enEquipo.includes(c.jugador));
      if (!fuera.length) { hacer(); return; }
      abrirHoja({ titulo: '¿Cerrar el fichaje?', contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
        h('p', {}, `${nombres(fuera)} ${fuera.length > 1 ? 'están' : 'está'} en tu equipo de esta semana. Si aceptas, ${fuera.length > 1 ? 'dejarán' : 'dejará'} un hueco que tendrás que cubrir.`),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => { cerrar(); hacer(); } }, 'Aceptar el cambio'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Volver')) });
    };
    return h('li', { class: ['propuesta', `is-${p.estado}`] },
      h('p', { class: 'propuesta__cabecera' }, escudoDe(p),
        recibida ? h('span', {}, h('strong', {}, p.equipo), ' te propone') : h('span', {}, 'A ', h('strong', {}, p.equipo)),
        h('span', { class: `propuesta__estado is-${p.estado}` }, ESTADO[p.estado])),
      h('div', { class: 'propuesta__cambio' }, Lado('Das', das), h('span', { class: 'propuesta__flecha', 'aria-hidden': 'true' }, icon('repeat', { size: 22 })), Lado('Recibes', recibes, true)),
      pendiente && p.caduca ? h('p', { class: 'propuesta__caduca' }, icon('clock', { size: 14 }), `Caduca en ${horasHasta(p.caduca)}`) : null,
      pendiente && recibida && !p.enEquipo.length && !das.some((c) => titulares.includes(c.jugador)) ? recibes.filter((c) => encajes[c.jugador]).map((c) => h('div', { class: 'propuesta__encaje' }, recibes.length > 1 ? h('strong', {}, c.nombre) : null, Encaje(c.jugador))) : null,
      pendiente && recibida ? h('div', { class: 'propuesta__acciones' },
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => accion(() => api.responderFichaje(p.id, false), 'Propuesta rechazada.') }, 'Rechazar'),
        h('button', { class: 'btn btn--compacto mercado__cambiar', type: 'button', disabled: d.cerrado, onclick: aceptar }, icon('handshake', { size: 18 }), 'Aceptar')) : null,
      pendiente && !recibida ? h('div', { class: 'propuesta__acciones' },
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => accion(() => api.cancelarFichaje(p.id), 'Propuesta retirada.') }, 'Retirar'),
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => avisar(p.da, p.pide) }, icon('share-2', { size: 16 }), 'Avisar')) : null);
  }
  function Propuestas() {
    if (!d.recibidas.length && !d.enviadas.length && !d.lesInteresa.length) {
      return h('section', { class: 'fichajes-vacio' }, Ilustrado(null, 80, { dibujo: 'fichajes', clase: 'vacio__img' }),
        h('p', {}, 'No tienes propuestas.'), h('p', { class: 'texto-suave' }, 'Busca en el mercado un cromo que te falte y propón un cambio.'));
    }
    return h('div', { class: 'propuestas mercado-pagina' },
      d.cerrado ? h('p', { class: 'fichaje-aviso' }, `Los fichajes se cierran desde las ${d.hora} del domingo hasta el lunes, mientras se juega la jornada.`) : null,
      d.recibidas.length ? h('section', { class: 'te-falta fichajes-caja' }, h('h3', { class: 'te-falta__titulo' }, 'Recibidas'),
        h('ul', {}, d.recibidas.map((p) => Propuesta(p, true)))) : null,
      d.lesInteresa.length ? h('section', { class: 'en-mercado fichajes-caja' }, h('h3', { class: 'en-mercado__titulo' }, 'Les interesan los tuyos'),
        h('ul', { class: 'fichajes-buscan' }, d.lesInteresa.map((x) => { const c = mio(x.futbolista); return h('li', {}, Cromo(c.cromo, { tamano: 'mini' }), h('span', {}, h('strong', {}, c.cromo.nombre), h('small', {}, `Le interesa a ${x.equipo}`)),
          h('button', { class: 'btn btn--compacto mercado__cambiar', type: 'button', onclick: () => proponer(x.ref, { da: [x.futbolista] }) }, 'Pedir algo')); }))) : null,
      d.enviadas.length ? h('section', { class: 'en-mercado fichajes-caja' }, h('h3', { class: 'en-mercado__titulo' }, 'Enviadas'),
        h('ul', {}, d.enviadas.map((p) => Propuesta(p, false)))) : null);
  }

  function abrirAyuda() {
    const li = (t, x) => h('li', {}, h('strong', {}, `${t} `), x);
    abrirHoja({
      titulo: '¿Cómo funcionan los fichajes?',
      contenido: () => h('ul', { class: 'fichajes-ayuda' },
        li('Cualquier cromo.', 'Cambias uno tuyo que le falte a otro equipo de tus ligas por uno suyo que te falte a ti. No hace falta que esté repetido.'),
        li('Secretos hasta que juegan.', 'De los demás solo ves a los que ya han jugado un partido con su equipo, y los que ellos ofrecen. Con los tuyos pasa lo mismo.'),
        li('Uno por uno, dos por uno o tres por uno.', 'Uno por uno, del mismo color o con un color de diferencia. Si das varios por uno, tienen que sumar al menos lo que vale ese: bronce 1, plata 2, oro 3 y leyenda 4. Y ninguno puede ser de más color que él.'),
        li('Juega ya.', 'El fichado cuenta como cromo de la semana en la que llega: ese domingo no ocupa sitio de veterano. Desde el lunes, es un veterano más.'),
        li('Sin extras.', 'Llega con su media de base, sin el sello del reto ni las estrellas.'),
        li('Tu álbum no pierde nada.', 'El cromo que das sigue pegado en su página, pero ya no lo puedes alinear.'),
        li('Sin idas y vueltas.', 'Si recuperas a un jugador que ya fue tuyo, vuelve como veterano y con los partidos que ya había gastado.'),
        li(`${d.limite.max} cromos recibidos por semana,`, 'de lunes a domingo. Un tres por uno gasta los tres del que recibe tres.'),
        li('Las propuestas caducan a las 48 h.', `Puedes tener 5 enviadas a la vez. Desde las ${d.hora} del domingo hasta el lunes no se cierran fichajes.`),
        li('Los de hoy, mañana.', 'Un cromo se puede cambiar desde el día siguiente de conseguirlo.')),
    });
  }

  function pintar() {
    const tab = (id, texto, n = 0) => h('button', { class: ['tab', pestana === id && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': pestana === id ? 'true' : 'false',
      onclick: () => { pestana = id; window.history.replaceState(null, '', `#/fichajes/${id}`); pintar(); } },
      texto, n ? h('span', { class: 'tab__aviso', 'aria-label': `${n} pendientes` }, String(n)) : null);
    const cuerpo = d.sinLiga
      ? h('section', { class: 'fichajes-vacio' }, Ilustrado(null, 80, { dibujo: 'fichajes', clase: 'vacio__img' }),
        h('p', {}, 'Los fichajes son entre los equipos de tus ligas.'),
        h('p', { class: 'texto-suave' }, 'Crea una liga o únete a la de tus amigos para empezar a cambiar cromos.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => onRuta('ligas') }, 'Ir a mis ligas'))
      : (pestana === 'mercado' ? Mercado() : pestana === 'mios' ? Mios() : Propuestas());
    if (pestana === 'propuestas') { try { guardar('interes.visto', d.claveInteres || ''); } catch { /* sin almacenamiento */ } }
    const dato = (titulo, valor) => h('div', { class: 'fichajes-resumen__dato' }, h('small', {}, titulo), h('strong', {}, valor));
    render(contenedor, h('div', { class: 'pantalla pantalla--fichajes' },
      TopBar({ titulo: 'Fichajes', onVolver, derecha: h('button', { class: 'topbar__info', type: 'button', 'aria-label': '¿Cómo funcionan los fichajes?', title: '¿Cómo funcionan los fichajes?', onclick: abrirAyuda }, h('span', { 'aria-hidden': 'true' }, '?')) }),
      CabeceraSeccion({ imagen: 'fichajes', nombre: 'Mercado de fichajes' }),
      h('section', { class: 'fichajes-resumen' },
        dato('Recibidos esta semana', `${d.limite.usados}/${d.limite.max}`),
        dato('Propuestas pendientes', String(d.pendientes || 0)),
        dato('Caducan en', [Ilustrado('timer', 22), '48 h'])),
      h('div', { class: 'tabs fichajes-tabs', role: 'tablist' }, tab('mercado', 'Mercado'), tab('mios', 'Mis cromos'), tab('propuestas', 'Propuestas', d.pendientes)),
      cuerpo));
  }

  async function cargar() {
    if (!d) render(contenedor, LoadingState('Abriendo el mercado…'));
    try { d = await api.fichajes(); pintar(); window.dispatchEvent(new CustomEvent('futrack:avisos')); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); return; }
    if (d.sinLiga) return;
    try { const r = await api.fichajesIdeas(); ideas = r.ideas; agotados = r.agotados; encajes = r.encajes || {}; titulares = r.titulares || []; if (pestana !== 'mios' && contenedor.querySelector('.pantalla--fichajes')) pintar(); } catch { /* sin sugerencias, el mercado sigue igual */ }
  }
  cargar();
}
