// Mercado de fichajes (#/fichajes, #/fichajes/<mercado|repetidos|propuestas>): intercambio de cromos repetidos
// con los equipos de tus ligas. Mercado = lo que ofrecen los demás; Mis repetidos = tu escaparate;
// Propuestas = recibidas (aceptar o rechazar) y enviadas (cancelar). Lógica en logica/servicio.js y fichajes.js.
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Cromo } from '../components/Cromo.js';
import { abrirCromo } from '../components/CromoDetalle.js';
import { Escudo } from '../components/Escudo.js';
import { EscudoEquipo } from '../components/EscudoEquipo.js';
import { abrirHoja } from '../components/Hoja.js';
import { Toast } from '../components/Toast.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { compartir } from '../lib/share.js';

const PESTANAS = ['mercado', 'repetidos', 'propuestas'];
const ESTADO = { pendiente: 'Pendiente', aceptada: 'Aceptada', rechazada: 'Rechazada', caducada: 'Caducada', cancelada: 'Cancelada' };
const escudoDe = (x, tamano = 'sm') => (x.escudo ? Escudo(x.escudo, { tamano }) : EscudoEquipo(x.equipo, { tamano }));
const enlaceFichajes = () => `${window.location.origin}/#/fichajes/propuestas`;

function horasHasta(iso) {
  const h0 = Math.max(0, Math.round((new Date(iso) - Date.now()) / 3600000));
  return h0 >= 1 ? `${h0} h` : 'menos de 1 h';
}

/** Cromo mini con nombre debajo (toca para ver la ficha). */
const Mini = (c, { falta = false } = {}) => h('button', { class: 'fichaje-cromo', type: 'button', onclick: () => abrirCromo(c.jugador), 'aria-label': `Ver ${c.nombre}` },
  falta ? h('span', { class: 'fichaje-cromo__falta' }, '¡Te falta!') : null,
  Cromo(c, { tamano: 'mini' }),
  h('span', { class: 'fichaje-cromo__nombre' }, c.nombre));

export function FichajesScreen({ contenedor, pestana: inicial, onVolver, onRuta }) {
  let pestana = PESTANAS.includes(inicial) ? inicial : 'mercado';
  let d = null;

  function proponer(item) {
    const opciones = d.misRepetidos;
    let elegido = null;
    abrirHoja({
      titulo: 'Proponer cambio',
      clase: 'hoja--fichaje',
      contenido: ({ cerrar }) => {
        const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
        if (!opciones.length) {
          return h('div', { class: 'fichaje-proponer' },
            h('p', {}, 'Para proponer un cambio necesitas un cromo repetido que dar a cambio. Sigue jugando los retos y abriendo sobres.'),
            h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Entendido'));
        }
        return h('div', { class: 'fichaje-proponer' },
          h('div', { class: 'fichaje-proponer__pide' },
            Mini(item.cromo, { falta: item.teFalta }),
            h('p', {}, h('small', {}, 'Te llevas'), h('strong', {}, item.cromo.nombre), h('span', {}, `De ${item.equipo} · ${item.liga}`))),
          h('h3', { class: 'elegir__titulo' }, 'Y das a cambio uno de tus repetidos'),
          h('div', { class: 'candidatos', role: 'radiogroup', 'aria-label': 'Tus repetidos' }, opciones.map((r) => h('label', { class: 'candidato' },
            h('input', { type: 'radio', name: 'da', value: r.futbolista, onchange: () => { elegido = r.futbolista; } }),
            Cromo(r.cromo, { tamano: 'mini' }),
            h('span', { class: 'candidato__datos' }, h('strong', {}, r.cromo.nombre),
              h('span', {}, `${r.cromo.pos} · Media ${r.cromo.atributos.media} · tienes ${r.copias}`)),
            h('span', { class: 'candidato__marca', 'aria-hidden': 'true' })))),
          aviso,
          h('div', { class: 'elegir__acciones' },
            h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
              if (!elegido) { aviso.textContent = 'Elige qué cromo das a cambio.'; return; }
              ev.currentTarget.disabled = true;
              try {
                const r = await api.proponerFichaje(item.oferta, elegido);
                cerrar(); avisarPorWhatsApp(r); cargar();
              } catch (e) { aviso.textContent = e?.message || 'No se ha podido enviar.'; ev.currentTarget.disabled = false; }
            } }, icon('handshake', { size: 20 }), 'Enviar propuesta')));
      },
    });
  }

  function avisarPorWhatsApp(r) {
    abrirHoja({
      titulo: '¡Propuesta enviada!',
      contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
        h('p', {}, `Has ofrecido a ${r.equipo} tu ${r.da} por su ${r.pide}. Tiene 48 horas para contestar.`),
        h('p', { class: 'texto-suave' }, 'Lo verá la próxima vez que entre en Futrack. Si quieres que se entere ya, avísale:'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
          const res = await compartir(`¡Te propongo un fichaje en FUTRACK! Mi ${r.da} por tu ${r.pide}. Míralo aquí: ${enlaceFichajes()}`);
          if (res === 'copiado') Toast('Mensaje copiado: pégalo en vuestro chat.');
          cerrar();
        } }, icon('share-2', { size: 18 }), 'Avisar por WhatsApp'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Ahora no')),
    });
  }

  async function accion(fn, ok) {
    try { await fn(); if (ok) Toast(ok); cargar(); } catch (e) { Toast(e?.message || 'No se ha podido hacer.', { tipo: 'error' }); cargar(); }
  }

  // 7 dic: diseño del usuario (maqueta de ChatGPT): «¡Te falta!» en tarjetas grandes y «En el mercado» en filas.
  // Un mismo futbolista lo pueden ofrecer varios equipos: una tarjeta por futbolista y, al cambiar, se elige a quién.
  function agrupar(lista) {
    const grupos = new Map();
    for (const m of lista) { const k = m.cromo.jugador; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(m); }
    return [...grupos.values()];
  }
  function elegirEquipo(g) {
    const libres = g.filter((m) => !m.propuesta);
    if (libres.length === 1) { proponer(libres[0]); return; }
    abrirHoja({
      titulo: `¿A quién se lo pides?`,
      contenido: ({ cerrar }) => h('div', { class: 'elegir-equipo' },
        h('p', { class: 'texto-suave' }, `${libres.length} equipos ofrecen a ${g[0].cromo.nombre}.`),
        h('ul', {}, libres.map((m) => h('li', {}, h('button', { class: 'elegir-equipo__fila', type: 'button', onclick: () => { cerrar(); proponer(m); } },
          escudoDe(m), h('span', {}, h('strong', {}, m.equipo), h('small', {}, m.liga)), icon('chevron-right', { size: 18 })))))),
    });
  }
  const botonCambio = (g, { grande = false } = {}) => g.every((m) => m.propuesta)
    ? h('span', { class: 'mercado__enviada' }, icon('clock', { size: 14 }), 'Propuesta enviada')
    : h('button', { class: ['btn', 'btn--compacto', 'mercado__cambiar', !g[0].teFalta && 'is-tienes', grande && 'is-grande'], type: 'button', onclick: () => elegirEquipo(g), 'aria-label': `Proponer un cambio por ${g[0].cromo.nombre}` },
      grande ? 'Proponer cambio' : 'Cambiar');
  const ofrece = (g) => h('span', { class: 'mercado__dueno' }, escudoDe(g[0]),
    h('span', {}, h('small', {}, g.length > 1 ? 'Lo ofrecen:' : 'Lo ofrece:'), h('span', { class: 'mercado__equipo' }, g.length > 1 ? `${g.length} equipos` : g[0].equipo)));

  function TeFalta(lista) {
    return h('section', { class: 'te-falta' },
      h('h3', { class: 'te-falta__titulo' }, '¡Te falta!'),
      h('ul', { class: ['te-falta__lista', agrupar(lista).length > 3 && 'is-desliza'] }, agrupar(lista).map((g) => { const m = g[0]; return h('li', { class: 'te-falta__item' },
        h('button', { class: 'te-falta__cromo', type: 'button', onclick: () => abrirCromo(m.cromo.jugador), 'aria-label': `Ver ${m.cromo.nombre}` },
          Cromo(m.cromo, { tamano: 'mini' }), h('span', { class: 'te-falta__chip' }, 'Te falta')),
        h('strong', { class: 'te-falta__nombre' }, m.cromo.nombre),
        ofrece(g),
        botonCambio(g, { grande: true })); })));
  }

  function FilaMercado(g) {
    const m = g[0];
    return h('li', { class: ['mercado__item', m.teFalta && 'is-falta'] },
      h('button', { class: 'mercado__cromo', type: 'button', onclick: () => abrirCromo(m.cromo.jugador), 'aria-label': `Ver ${m.cromo.nombre}` }, Cromo(m.cromo, { tamano: 'mini' })),
      h('div', { class: 'mercado__datos' },
        h('strong', {}, m.cromo.nombre),
        h('span', { class: 'mercado__pos' }, h('span', { class: ['pos-chip', `is-${String(m.cromo.pos).toLowerCase()}`] }, m.cromo.pos),
          h('span', { class: 'mercado__media' }, m.cromo.atributos.media)),
        m.teFalta ? null : h('span', { class: 'mercado__tienes' }, 'Ya lo tienes')),
      ofrece(g),
      botonCambio(g));
  }

  function Mercado() {
    const mios = (d.misRepetidos || []).filter((r) => r.ofrecido).length;
    const nota = mios ? h('p', { class: 'mercado__nota texto-suave' }, `${mios === 1 ? 'Tu cromo en el escaparate no sale aquí' : `Tus ${mios} cromos en el escaparate no salen aquí`}: aquí solo ves lo que ofrecen los demás. Ellos ${mios === 1 ? 'lo ven' : 'los ven'} en su mercado.`) : null;
    if (!d.mercado.length) {
      return h('section', { class: 'fichajes-vacio' }, Ilustrado(null, 80, { dibujo: 'fichajes', clase: 'vacio__img' }),
        h('p', {}, 'Nadie más de tus ligas ofrece cromos todavía.'),
        mios ? nota : h('p', { class: 'texto-suave' }, 'Pon tus repetidos en el escaparate: así los demás también se animan.'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => { pestana = 'repetidos'; pintar(); } }, 'Ver mis repetidos'));
    }
    const faltan = d.mercado.filter((m) => m.teFalta);
    const resto = d.mercado.filter((m) => !m.teFalta);
    return h('div', { class: 'mercado-pagina' },
      faltan.length ? TeFalta(faltan) : null,
      resto.length ? h('section', { class: 'en-mercado' },
        h('h3', { class: 'en-mercado__titulo' }, 'En el mercado'),
        h('p', { class: 'en-mercado__nota' }, 'Ya los tienes, pero puedes cambiarlos por una copia mejor o para completar otra página.'),
        h('ul', { class: 'mercado' }, agrupar(resto).map(FilaMercado))) : null,
      nota);
  }

  function Repetidos() {
    if (!d.misRepetidos.length) {
      return h('section', { class: 'fichajes-vacio' }, Ilustrado(null, 80, { dibujo: 'fichajes', clase: 'vacio__img' }),
        h('p', {}, 'Aún no tienes cromos repetidos.'),
        h('p', { class: 'texto-suave' }, 'Cuando te salga uno que ya tenías, podrás ponerlo aquí en el escaparate para cambiarlo.'),
        h('a', { class: 'btn btn--secundario', href: '#/reciclaje' }, icon('recycle', { size: 18 }), 'Reciclar cromos de consolación'));
    }
    // 7 dic: mismo estilo que el Mercado (caja con título dorado y filas)
    const enEscaparate = d.misRepetidos.filter((r) => r.ofrecido).length;
    return h('div', { class: 'mercado-pagina' }, h('section', { class: 'en-mercado fichajes-caja' },
      h('h3', { class: 'en-mercado__titulo' }, 'Tu escaparate', h('span', { class: 'fichajes-caja__cuenta' }, `${enEscaparate} de ${d.misRepetidos.length}`)),
      h('p', { class: 'en-mercado__nota' }, 'Los que pongas en el escaparate los ven los equipos de tus ligas. Solo se cambia una copia: el jugador sigue en tu álbum.'),
      h('ul', { class: 'mercado' }, d.misRepetidos.map((r) => h('li', { class: ['mercado__item', 'is-repetido', r.ofrecido && 'is-ofrecido'] },
        h('button', { class: 'mercado__cromo', type: 'button', onclick: () => abrirCromo(r.cromo.jugador), 'aria-label': `Ver ${r.cromo.nombre}` }, Cromo(r.cromo, { tamano: 'mini' })),
        h('div', { class: 'mercado__datos' },
          h('strong', {}, r.cromo.nombre),
          h('span', { class: 'mercado__pos' }, h('span', { class: ['pos-chip', `is-${String(r.cromo.pos).toLowerCase()}`] }, r.cromo.pos),
            h('span', { class: 'mercado__media' }, r.cromo.atributos.media)),
          h('span', { class: 'mercado__tienes' }, `Tienes ${r.copias} · se cambia la de ${r.cromo.calidad}★`)),
        h('button', { class: ['btn', 'btn--compacto', 'mercado__cambiar', r.ofrecido && 'is-ofrecido'], type: 'button', 'aria-pressed': r.ofrecido ? 'true' : 'false',
          onclick: () => accion(() => api.ofrecerCromo(r.futbolista, !r.ofrecido), r.ofrecido ? `${r.cromo.nombre} ya no está en el escaparate.` : `${r.cromo.nombre} está en el escaparate.`) },
        r.ofrecido ? [icon('check', { size: 14 }), 'Ofrecido'] : 'Ofrecer'))))),
      h('a', { class: 'enlace-repetidos fichajes-reciclar', href: '#/reciclaje' }, Ilustrado(null, 36, { dibujo: 'reciclaje' }), 'O recíclalos por un cromo nuevo', icon('chevron-right', { size: 18 })));
  }

  function Propuesta(p, recibida) {
    const pendiente = p.estado === 'pendiente';
    // p.da = lo que da quien propone; p.pide = lo que pide a cambio
    const izquierda = p.da;
    const derecha = p.pide;
    return h('li', { class: ['propuesta', `is-${p.estado}`] },
      h('p', { class: 'propuesta__cabecera' }, escudoDe(p),
        recibida ? h('span', {}, h('strong', {}, p.equipo), ' te propone') : h('span', {}, 'A ', h('strong', {}, p.equipo)),
        h('span', { class: `propuesta__estado is-${p.estado}` }, ESTADO[p.estado])),
      h('div', { class: 'propuesta__cambio' },
        h('div', {}, h('small', {}, recibida ? 'Recibes' : 'Das'), Mini(izquierda, { falta: recibida && p.teFalta })),
        h('span', { class: 'propuesta__flecha', 'aria-hidden': 'true' }, icon('repeat', { size: 22 })),
        h('div', {}, h('small', {}, recibida ? 'Das' : 'Recibes'), Mini(derecha))),
      pendiente && p.caduca ? h('p', { class: 'propuesta__caduca' }, icon('clock', { size: 14 }), `Caduca en ${horasHasta(p.caduca)}`) : null,
      pendiente && recibida ? h('div', { class: 'propuesta__acciones' },
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => accion(() => api.responderFichaje(p.id, false), 'Propuesta rechazada.') }, 'Rechazar'),
        h('button', { class: 'btn btn--compacto mercado__cambiar', type: 'button', onclick: () => accion(() => api.responderFichaje(p.id, true), `¡Fichaje cerrado! ${p.da.nombre} ya está en tu álbum.`) },
          icon('handshake', { size: 18 }), 'Aceptar')) : null,
      pendiente && !recibida ? h('div', { class: 'propuesta__acciones' },
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => accion(() => api.cancelarFichaje(p.id), 'Propuesta retirada.') }, 'Retirar'),
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: async () => {
          const res = await compartir(`¡Te propongo un fichaje en FUTRACK! Mi ${p.da.nombre} por tu ${p.pide.nombre}. Míralo aquí: ${enlaceFichajes()}`);
          if (res === 'copiado') Toast('Mensaje copiado: pégalo en vuestro chat.');
        } }, icon('share-2', { size: 16 }), 'Avisar')) : null);
  }

  function Propuestas() {
    if (!d.recibidas.length && !d.enviadas.length) {
      return h('section', { class: 'fichajes-vacio' }, Ilustrado(null, 80, { dibujo: 'fichajes', clase: 'vacio__img' }),
        h('p', {}, 'No tienes propuestas.'), h('p', { class: 'texto-suave' }, 'Busca en el mercado un cromo que te falte y propón un cambio.'));
    }
    // 7 dic: mismo estilo que el Mercado (cajas con título dorado)
    return h('div', { class: 'propuestas mercado-pagina' },
      d.recibidas.length ? h('section', { class: 'te-falta fichajes-caja' }, h('h3', { class: 'te-falta__titulo' }, 'Recibidas'),
        h('ul', {}, d.recibidas.map((p) => Propuesta(p, true)))) : null,
      d.enviadas.length ? h('section', { class: 'en-mercado fichajes-caja' }, h('h3', { class: 'en-mercado__titulo' }, 'Enviadas'),
        h('ul', {}, d.enviadas.map((p) => Propuesta(p, false)))) : null);
  }

  function abrirAyuda() {
    abrirHoja({
      titulo: '¿Cómo funcionan los fichajes?',
      contenido: () => h('ul', { class: 'fichajes-ayuda' },
        h('li', {}, h('strong', {}, 'Uno por uno y solo repetidos. '), 'Cambias una copia que te sobra por una que ofrece otro equipo de tus ligas. El jugador sigue en tu álbum.'),
        h('li', {}, h('strong', {}, `${d.limite.max} fichajes por semana. `), 'Cuentan los aceptados, de lunes a domingo.'),
        h('li', {}, h('strong', {}, 'Las propuestas caducan a las 48 h. '), 'Puedes tener 5 enviadas a la vez.'),
        h('li', {}, h('strong', {}, 'Mis repetidos: '), 'pon en el escaparate los que quieras cambiar. Solo los ven los equipos de tus ligas.'),
        h('li', {}, h('strong', {}, 'En tu equipo, '), 'lo que fichas juega como veterano: no cuenta como cromo de la semana.')),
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
      : (pestana === 'mercado' ? Mercado() : pestana === 'repetidos' ? Repetidos() : Propuestas());
    const dato = (titulo, valor) => h('div', { class: 'fichajes-resumen__dato' }, h('small', {}, titulo), h('strong', {}, valor));
    render(contenedor, h('div', { class: 'pantalla pantalla--fichajes' },
      TopBar({ titulo: 'Fichajes', onVolver, derecha: h('button', { class: 'topbar__info', type: 'button', 'aria-label': '¿Cómo funcionan los fichajes?', title: '¿Cómo funcionan los fichajes?', onclick: abrirAyuda }, h('span', { 'aria-hidden': 'true' }, '?')) }),
      h('section', { class: 'fichajes-resumen' },
        Ilustrado(null, 72, { dibujo: 'fichajes', clase: 'fichajes-resumen__img' }),
        dato('Fichajes esta semana', `${d.limite.usados}/${d.limite.max}`),
        dato('Propuestas pendientes', String(d.pendientes || 0)),
        dato('Caducan en', [icon('timer', { size: 22 }), '48 h'])),
      h('div', { class: 'tabs fichajes-tabs', role: 'tablist' }, tab('mercado', 'Mercado'), tab('repetidos', 'Mis repetidos'), tab('propuestas', 'Propuestas', d.pendientes)),
      cuerpo));
  }

  async function cargar() {
    if (!d) render(contenedor, LoadingState('Abriendo el mercado…'));
    try { d = await api.fichajes(); pintar(); window.dispatchEvent(new CustomEvent('futrack:avisos')); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  cargar();
}
