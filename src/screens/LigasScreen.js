// Ligas de amigos (diseños: Mis ligas, Clasificación, Jornada del domingo).
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { EscudoEquipo } from '../components/EscudoEquipo.js';
import { Escudo } from '../components/Escudo.js';
import { abrirHoja } from '../components/Hoja.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';
import { compartir } from '../lib/share.js';
import { SubirEscudo } from '../components/SubirEscudo.js';
import { RetratoMister } from '../components/AvatarEntrenador.js';
import { BotonReglasLiga, TarjetaReglasLiga } from '../components/ReglasLiga.js';
import { FilaPartido, FilaPrevia } from '../components/Partido.js';
import { abrirEquipoLiga } from '../components/FichaEquipoLiga.js';
import { jornadaVista as yaVista, marcarVista } from './DirectoScreen.js';
import { directoDe } from '../logica/equipo.js';
import { leer, guardar } from '../lib/storage.js';

// Antispoiler: una jornada jugada hace 3 días o menos que aún no se ha visto (ni en directo ni en la repetición)
const DIAS_SIN_DESTRIPAR = 3;
const recienJugada = (semana) => !!semana && Date.now() - directoDe(semana).fin < DIAS_SIN_DESTRIPAR * 86400000;
const porVer = (l) => recienJugada(l.ultimaSemana) && !yaVista(l.id, l.ultimaSemana);
const irA = (ruta) => { document.querySelectorAll('dialog.hoja').forEach((x) => { x.close(); x.remove(); }); window.location.hash = `#/${ruta}`; };

/** Lunes 'YYYY-MM-DD' de la semana → «6/12» (el domingo de la jornada). */
const fechaJornada = (lunes) => { const f = new Date(Date.parse(`${lunes}T12:00:00Z`) + 6 * 86400000); return `${f.getUTCDate()}/${f.getUTCMonth() + 1}`; };

function enlaceInvitacion(codigo) {
  let origen = 'https://fotrack.vercel.app';
  try { if (window.location.origin.startsWith('http')) origen = window.location.origin; } catch { /* sin ventana */ }
  return `${origen}/#/unirse/${codigo}`;
}

function TarjetaCodigo(liga) {
  return h('section', { class: 'codigo-liga' },
    h('p', { class: 'codigo-liga__titulo' }, 'Código de invitación'),
    h('button', { class: 'codigo-liga__codigo', type: 'button', 'aria-label': `Copiar el código ${liga.codigo}`, onclick: async () => {
      try { await navigator.clipboard.writeText(liga.codigo); Toast('Código copiado.'); } catch { Toast(`El código es ${liga.codigo}`); }
    } }, liga.codigo, icon('copy', { size: 20 })),
    h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: async () => {
      const r = await compartir(`¡Únete a mi liga «${liga.nombre}» en FUTRACK! Código: ${liga.codigo}\n${enlaceInvitacion(liga.codigo)}`);
      if (r === 'copiado') Toast('Invitación copiada. ¡Pásasela a tus amigos!');
    } }, icon('share-2', { size: 18 }), 'Compartir invitación'));
}

function formulario({ titulo, campos, boton, onEnviar }) {
  return abrirHoja({
    titulo,
    contenido: ({ cerrar }) => {
      const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
      const inputs = campos.map((c) => h('input', { class: 'campo-texto', name: c.nombre, placeholder: c.placeholder, value: c.valor || '', maxlength: c.max || 30,
        autocomplete: 'off', autocapitalize: c.mayusculas ? 'characters' : 'words', required: true, 'aria-label': c.etiqueta, readonly: !!c.fijo }));
      return h('form', { class: 'form', onsubmit: async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(inputs.map((i) => [i.name, i.value.trim()]));
        aviso.textContent = '';
        try { await onEnviar(datos, cerrar); } catch (err) { aviso.textContent = err?.message || 'No se ha podido completar.'; }
      } },
      campos.map((c, i) => h('label', { class: 'form__campo' }, h('span', {}, c.etiqueta), inputs[i], c.fijo ? h('small', { class: 'form__nota' }, c.fijo) : null)),
      aviso,
      h('button', { class: 'btn btn--primario', type: 'submit' }, boton));
    },
  });
}

export async function abrirUnirse(codigo = '', onHecho) {
  const club = await api.entrenador().then((e) => (e?.creado ? e.club : '')).catch(() => '');
  formulario({
    titulo: 'Unirse con código',
    campos: [
      { nombre: 'codigo', etiqueta: 'Código de la liga', placeholder: 'A7F3KD', valor: codigo, max: 6, mayusculas: true },
      { nombre: 'equipo', etiqueta: club ? 'Tu equipo' : 'Nombre de tu equipo', placeholder: 'Rayo de mi pueblo', valor: club, max: 24, fijo: club ? 'Es el nombre de tu club: en la liga juegas con él y con su escudo.' : null },
    ],
    boton: 'Unirme a la liga',
    onEnviar: async ({ codigo: c, equipo }, cerrar) => {
      const liga = await api.unirseLiga(c, equipo);
      cerrar(); Toast(`Ya estás en «${liga.nombre}».`); onHecho?.(liga);
    },
  });
}

export function LigasScreen({ contenedor, onInicio, onRuta }) {
  async function cargar() {
    render(contenedor, LoadingState());
    let ligas;
    let club = '';
    let avisos = null;
    try { [ligas, club, avisos] = await Promise.all([api.ligas(), api.entrenador().then((e) => (e?.creado ? e.club : '')).catch(() => ''), api.avisos().catch(() => null)]); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio })); return; }
    const crear = () => formulario({
      titulo: 'Crear liga',
      campos: [
        { nombre: 'nombre', etiqueta: 'Nombre de la liga', placeholder: 'Liga de Amigos', max: 30 },
        { nombre: 'equipo', etiqueta: club ? 'Tu equipo' : 'Nombre de tu equipo', placeholder: 'Rayo de mi pueblo', valor: club, max: 24, fijo: club ? 'Es el nombre de tu club: en la liga juegas con él y con su escudo.' : null },
      ],
      boton: 'Crear liga',
      onEnviar: async ({ nombre, equipo }, cerrar) => {
        const liga = await api.crearLiga(nombre, equipo);
        cerrar(); onRuta(`liga/${liga.id}`);
      },
    });
    render(contenedor, h('div', { class: 'pantalla pantalla--ligas' },
      TopBar({ titulo: 'Mis ligas', onVolver: onInicio, derecha: BotonReglasLiga() }),
      ligas.length ? h('ul', { class: 'ligas' }, ligas.map((l) => h('li', {},
        h('a', { class: 'liga-card', href: `#/liga/${l.id}` },
          l.escudo ? h('img', { class: 'liga-card__icono liga-card__escudo', src: l.escudo, alt: '', loading: 'lazy' }) : h('span', { class: 'liga-card__icono' }, icon('users', { size: 26 })),
          h('span', { class: 'liga-card__datos' },
            h('strong', {}, l.nombre),
            h('span', {}, `${l.equipos} ${l.equipos === 1 ? 'equipo' : 'equipos'} · ${l.estado === 'inscripcion' ? 'En inscripción' : l.estado === 'terminada' ? `Temporada ${l.temporada} terminada` : `Temporada ${l.temporada} · jornada ${l.jornada}/${l.total}`}`),
            l.enDirecto ? h('span', { class: 'liga-card__puesto liga-card__directo' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), 'Jornada en directo')
              : l.enPrevia ? h('span', { class: 'liga-card__puesto liga-card__previa' }, icon('newspaper', { size: 14 }), 'Previa · 20:00')
              : porVer(l) ? h('span', { class: 'liga-card__puesto liga-card__directo is-repe' }, icon('play', { size: 14 }), 'Jornada jugada: ¡mírala!')
                : h('span', { class: 'liga-card__puesto' }, icon('trophy', { size: 16, className: 'icono-oro' }), l.posicion ? `${l.posicion}.º` : '—', h('span', {}, `${l.puntos} pts`))),
          icon('chevron-right', { size: 22 }))))) : h('section', { class: 'ligas-vacio' },
        icon('users', { size: 48 }), h('p', {}, 'Todavía no estás en ninguna liga. Crea una y comparte el código con tus amigos, o únete a la suya.')),
      ligas.length ? h('a', { class: 'tarjeta-fichajes', href: '#/fichajes' },
        h('span', { class: 'tarjeta-fichajes__icono', 'aria-hidden': 'true' }, icon('handshake', { size: 26 })),
        h('span', {}, h('strong', {}, 'Mercado de fichajes'), h('small', {}, avisos?.fichajes ? `${avisos.fichajes} ${avisos.fichajes === 1 ? 'propuesta' : 'propuestas'} esperando respuesta` : 'Cambia tus repetidos con los equipos de tus ligas')),
        avisos?.fichajes ? h('span', { class: 'nav__aviso nav__aviso--suelto' }, String(avisos.fichajes)) : null,
        icon('chevron-right', { size: 20 })) : null,
      h('button', { class: 'btn btn--primario', type: 'button', onclick: crear }, 'Crear liga'),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => abrirUnirse('', (liga) => onRuta(`liga/${liga.id}`)) }, 'Unirse con código'),
      TarjetaReglasLiga()));
  }
  cargar();
}

export function LigaScreen({ contenedor, id, onVolver }) {
  let pestana = 'clasificacion';
  let d = null;
  let jornadaVista = null;
  // Marcadores en vivo (6 dic): tapados por defecto, para quien quiere ver la repetición sin saber nada; la elección se recuerda
  let verMarcadores = leer('marcadoresEnVivo', false) === true;
  let sondeo = null;

  function Clasificacion() {
    return h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla' },
      h('thead', {}, h('tr', {}, ['#', 'Equipo', 'Pts', 'PJ', 'G', 'E', 'P', 'DG'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, d.clasificacion.map((x) => h('tr', { class: [x.soyYo && 'is-yo', x.clave && 'is-tocable'], tabindex: x.clave ? '0' : null, role: x.clave ? 'button' : null,
        'aria-label': x.clave ? `Ver la ficha de ${x.equipo}` : null,
        onclick: x.clave ? () => abrirEquipoLiga(x, d) : null, onkeydown: x.clave ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirEquipoLiga(x, d); } } : null },
        h('td', {}, String(x.posicion)),
        h('td', { class: 'tabla__equipo' }, x.escudo ? Escudo(x.escudo, { tamano: 'sm', etiqueta: `Escudo de ${x.equipo}` }) : EscudoEquipo(x.equipo, { tamano: 'sm' }), h('span', { class: 'tabla__nombres' },
          h('span', {}, x.soyYo ? `${x.equipo} (tú)` : x.equipo, x.entroTarde ? h('sup', { class: 'tabla__tarde', title: 'Entró con la temporada empezada' }, '*') : null),
          x.mister ? h('small', { class: 'tabla__mister' }, x.misterAvatar ? RetratoMister(x.misterAvatar.avatar, { escudo: x.escudo, nombre: x.mister, tamano: 'sm' }) : null, /^m[ií]ster\b/i.test(x.mister) ? x.mister : `Míster ${x.mister}`) : null)),
        h('td', { class: 'tabla__pts' }, String(x.pts)), h('td', {}, String(x.pj)), h('td', {}, String(x.g)), h('td', {}, String(x.e)), h('td', {}, String(x.p)),
        h('td', {}, `${x.dg > 0 ? '+' : ''}${x.dg}`))))),
      d.clasificacion.some((x) => x.entroTarde) ? h('p', { class: 'texto-suave tabla__nota' }, '* Entró con la temporada empezada: empieza con los puntos, partidos y goles del último en ese momento.') : null);
  }

  // ── Duelo de retos (4 dic): quién acierta mejor el reto diario esta semana ──
  function Duelo() {
    const du = d.duelo;
    if (!du) return null;
    const dias = Math.max(0, Math.round((Date.parse(`${du.fin}T00:00:00`) - Date.now()) / 86400000));
    const ant = du.anterior;
    return h('section', { class: 'duelo' },
      h('p', { class: 'duelo__intro' }, icon('swords', { size: 18 }),
        h('span', {}, 'Cada reto que aciertas esta semana suma: 6 puntos a la primera, 5 a la segunda… 1 a la sexta, y además +1 en Normal, +2 en Difícil y +3 en Leyenda. ',
          h('strong', {}, 'El que más sume el domingo se lleva un sobre.'))),
      h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla tabla--duelo' },
        h('thead', {}, h('tr', {}, ['#', 'Equipo', 'Pts', 'Retos'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, du.tabla.map((x) => h('tr', { class: x.soyYo ? 'is-yo' : null },
          h('td', {}, String(x.puesto)),
          h('td', { class: 'tabla__equipo' }, x.escudo ? Escudo(x.escudo, { tamano: 'sm', etiqueta: `Escudo de ${x.equipo}` }) : EscudoEquipo(x.equipo, { tamano: 'sm' }),
            h('span', {}, x.soyYo ? `${x.equipo} (tú)` : x.equipo)),
          h('td', { class: 'tabla__pts' }, String(x.puntos)),
          h('td', {}, `${x.aciertos}/${x.jugados}`)))))),
      h('p', { class: 'texto-suave duelo__nota' }, dias <= 1 ? 'Se cierra esta noche, cuando acaba el reto del domingo.' : `Quedan ${dias} días: se cierra el domingo a medianoche.`, ' «Retos» = aciertos / jugados.'),
      ant && ant.ganadores.length ? h('p', { class: 'duelo__anterior' }, icon('trophy', { size: 16 }),
        h('span', {}, 'La semana pasada ganó ', h('strong', {}, ant.ganadores.map((g) => (g.soyYo ? `${g.equipo} (tú)` : g.equipo)).join(' y ')), ` con ${ant.ganadores[0].puntos} puntos.`,
          ant.ganadores.some((g) => g.soyYo) ? ' ¡Tu sobre te espera en el inicio!' : '')) : null);
  }

  function Temporada() {
    const nombreJornadas = (n) => `${n} ${n === 1 ? 'jornada' : 'jornadas'}`;
    const boton = (texto) => (d.soyCreador ? h('button', { class: 'btn btn--primario', type: 'button', disabled: d.equipos < 2, onclick: () => confirmarInicio() }, icon('play', { size: 18 }), texto) : null);
    if (d.estado === 'inscripcion') {
      return h('section', { class: 'temporada temporada--inscripcion' },
        h('p', { class: 'temporada__titulo' }, icon('users', { size: 20 }), 'Temporada 1 · en inscripción'),
        h('p', {}, d.equipos < 2 ? 'Comparte el código de invitación: hacen falta al menos 2 equipos.'
          : `${d.equipos} equipos apuntados. Serán ${nombreJornadas(d.totalSiEmpieza)} a ida y vuelta.`),
        d.soyCreador ? null : h('p', { class: 'texto-suave' }, 'Cuando estéis todos, quien creó la liga empezará la temporada.'),
        boton('Empezar temporada'));
    }
    if (d.estado === 'terminada') {
      const ult = d.palmares[d.palmares.length - 1];
      return h('section', { class: 'temporada temporada--terminada' },
        h('p', { class: 'temporada__titulo' }, icon('trophy', { size: 22, className: 'icono-oro' }), `Temporada ${d.temporada} terminada`),
        ult?.campeon ? h('p', { class: 'temporada__campeon' }, 'Campeón: ', h('strong', {}, ult.campeon), ` (${ult.puntos} pts)`) : null,
        d.soyCreador ? h('p', { class: 'texto-suave' }, `La siguiente serían ${nombreJornadas(d.totalSiEmpieza)}.`) : h('p', { class: 'texto-suave' }, 'Quien creó la liga empezará la siguiente temporada.'),
        boton(`Empezar temporada ${d.temporada + 1}`));
    }
    return h('section', { class: 'temporada' },
      h('p', { class: 'temporada__titulo' }, icon('calendar-days', { size: 20 }), `Temporada ${d.temporada} · jornada ${d.jornada} de ${d.total}`),
      h('span', { class: 'barra-progreso' }, h('span', { style: { width: `${(d.jornada / Math.max(1, d.total)) * 100}%` } })),
      d.directo ? h('p', { class: 'texto-suave' }, `La jornada ${d.directo.numero} se está jugando ahora`)
        : d.proximaJornada ? h('p', { class: 'texto-suave' }, `Próxima jornada: domingo ${d.proximaJornada.slice(8, 10)}/${d.proximaJornada.slice(5, 7)} a las 20:00`) : null);
  }

  /** Trofeos de equipo de la temporada en juego (o de la última terminada): goleador, defensa y racha. */
  function Trofeos() {
    const t = d.trofeos;
    if (!t || !d.jornadas.length) return null;
    const enJuego = d.estado === 'jugando';
    const tarjeta = (x, icono, titulo, valor) => h('li', { class: ['trofeo', x.soyYo && 'is-mio'] },
      h('span', { class: 'trofeo__icono', 'aria-hidden': 'true' }, icon(icono, { size: 22 })),
      h('span', { class: 'trofeo__datos' },
        h('small', {}, titulo),
        h('strong', {}, x.soyYo ? `${x.equipo} (tú)` : x.equipo),
        h('span', {}, valor)));
    return h('section', { class: 'trofeos' },
      h('h3', { class: 'seccion-titulo' }, enJuego ? `Trofeos · temporada ${d.temporada}` : `Trofeos de la temporada ${d.temporada}`,
        enJuego ? h('span', { class: 'trofeos__vivo' }, 'provisionales') : null),
      // 6 dic: «en juego» se confundía con la jornada en juego; son los de la temporada y no dan sobre
      enJuego ? h('p', { class: 'texto-suave trofeos__nota' }, 'Cómo van los trofeos de la temporada: se entregan al acabar la última jornada y quedan en el palmarés. No dan sobres.') : null,
      h('ul', {},
        tarjeta(t.goleador, 'goal', 'Equipo más goleador', `${t.goleador.valor} ${t.goleador.valor === 1 ? 'gol' : 'goles'} a favor`),
        tarjeta(t.defensa, 'shield', 'Mejor defensa', `${t.defensa.valor} ${t.defensa.valor === 1 ? 'gol encajado' : 'goles encajados'}`),
        tarjeta(t.racha, 'flame', 'Mejor racha', t.racha.valor === 1 ? '1 partido sin perder' : `${t.racha.valor} partidos seguidos sin perder`)));
  }

  function Palmares() {
    if (!d.palmares.length) return null;
    const trofeos = (x) => (x.trofeos ? h('span', { class: 'palmares__trofeos' },
      x.trofeos.goleador ? h('span', {}, icon('goal', { size: 13 }), x.trofeos.goleador.equipo) : null,
      x.trofeos.defensa ? h('span', {}, icon('shield', { size: 13 }), x.trofeos.defensa.equipo) : null,
      x.trofeos.racha ? h('span', {}, icon('flame', { size: 13 }), x.trofeos.racha.equipo) : null) : null);
    return h('section', { class: 'palmares' }, h('h3', { class: 'seccion-titulo' }, 'Palmarés'),
      h('ul', {}, [...d.palmares].reverse().map((x) => h('li', {},
        h('span', {}, icon('trophy', { size: 16, className: 'icono-oro' }), `Temporada ${x.temporada}: `, h('strong', {}, x.campeon || '—'), ` · ${x.puntos} pts`),
        trofeos(x)))));
  }

  function confirmarInicio() {
    abrirHoja({
      titulo: d.temporada ? `Temporada ${d.temporada + 1}` : 'Empezar la temporada',
      contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
        h('p', {}, `${d.equipos} equipos · ${d.totalSiEmpieza} jornadas a ida y vuelta, una cada domingo a las 20:00.`),
        h('p', {}, d.empiezaEsta ? 'La primera jornada se juega este domingo.' : 'La primera jornada se juega el domingo que viene.'),
        h('p', { class: 'texto-suave' }, 'Si alguien entra después, jugará desde la siguiente jornada con el balance del último.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
          try { await api.empezarTemporada(d.id); cerrar(); Toast('¡Arranca la temporada!'); cargar(); } catch (e) { Toast(e?.message || 'No se ha podido empezar.', { tipo: 'error' }); }
        } }, icon('play', { size: 18 }), 'Empezar'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Todavía no')),
    });
  }

  /** Solo el creador: lista de equipos con «Quitar» y confirmación en la misma hoja. */
  function quitarEquipos() {
    const hoja = abrirHoja({
      titulo: 'Quitar un equipo',
      clase: 'hoja--quitar',
      contenido: ({ cerrar }) => {
        const cuerpo = h('div', { class: 'quitar' });
        const lista = () => {
          const otros = d.clasificacion.filter((x) => x.ref);
          cuerpo.replaceChildren(
            h('p', { class: 'texto-suave' }, 'Como creador de la liga puedes sacar a un equipo. Podrá volver a entrar solo si le pasas otra vez el código.'),
            h('ul', { class: 'quitar__lista' }, otros.map((x) => h('li', {},
              x.escudo ? Escudo(x.escudo, { tamano: 'sm' }) : EscudoEquipo(x.equipo, { tamano: 'sm' }),
              h('span', { class: 'quitar__equipo' }, h('strong', {}, x.equipo), d.estado === 'jugando' ? h('small', {}, `${x.posicion}.º · ${x.pts} pts`) : null),
              h('button', { class: 'btn btn--peligro btn--compacto', type: 'button', onclick: () => confirmar(x) }, icon('x', { size: 16 }), 'Quitar')))),
            h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Cerrar'));
        };
        const confirmar = (x) => {
          const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
          cuerpo.replaceChildren(
            h('div', { class: 'quitar__confirmar' }, x.escudo ? Escudo(x.escudo, { tamano: 'lg' }) : EscudoEquipo(x.equipo, { tamano: 'lg' }), h('h3', {}, `¿Quitar a «${x.equipo}»?`)),
            h('p', {}, d.estado === 'jugando'
              ? 'Sale de la liga ahora mismo. Sus partidos de esta temporada se anulan: los puntos que se jugaron contra él desaparecen de la clasificación de todos, y desde la próxima jornada el calendario se reparte entre los que quedan.'
              : 'Sale de la liga ahora mismo. Como la temporada no está en juego, no afecta a ningún resultado.'),
            aviso,
            h('button', { class: 'btn btn--peligro', type: 'button', onclick: async (ev) => {
              ev.currentTarget.disabled = true;
              try { await api.quitarEquipo(d.id, x.ref); cerrar(); Toast(`«${x.equipo}» ya no está en la liga.`); cargar(); }
              catch (e) { aviso.textContent = e?.message || 'No se ha podido quitar.'; ev.currentTarget.disabled = false; }
            } }, icon('x', { size: 18 }), 'Sí, quitar equipo'),
            h('button', { class: 'btn btn--secundario', type: 'button', onclick: lista }, 'No, volver'));
        };
        lista();
        return cuerpo;
      },
    });
    return hoja;
  }

  // Jornadas de la temporada: las jugadas (con resultado) y las que faltan (con los cruces). Sin temporada en
  // juego (terminada) solo quedan las jugadas.
  const listaJornadas = () => (d.calendario?.length
    ? d.calendario.map((c) => (c.jugada ? { ...(d.jornadas.find((j) => j.numero === c.numero) || c), jugada: true } : c))
    : d.jornadas.map((j) => ({ ...j, jugada: true })));

  /** Jornada que se abre al entrar: la última jugada si fue hace 3 días o menos; si no, la próxima por jugar. */
  function jornadaInicial() {
    const lista = listaJornadas();
    const siguiente = lista.findIndex((j) => !j.jugada);
    if (siguiente < 0) return Math.max(0, lista.length - 1);
    const anterior = lista[siguiente - 1];
    if (anterior) {
      const domingo = Date.parse(`${anterior.semana}T19:00:00Z`) + 6 * 86400000;
      if (Date.now() - domingo < 3.5 * 86400000) return siguiente - 1;
    }
    return siguiente;
  }

  /** Mi rival en cada jornada, con el resultado si ya se jugó. Tocar una fila lleva a esa jornada. */
  function MiCalendario(lista) {
    if (!d.calendario?.length) return null;
    const filas = lista.map((j, i) => {
      const p = (j.partidos || []).find((x) => x.mio);
      let rival = 'Descansas'; let extra = null;
      if (p) {
        const otro = p.mio === 'local' ? 'visitante' : 'local';
        rival = `${p.mio === 'local' ? 'vs' : 'en casa de'} ${p.equipos[otro].nombre}`;
        if (j.jugada) {
          const mios = p.mio === 'local' ? p.golesLocal : p.golesVisitante;
          const suyos = p.mio === 'local' ? p.golesVisitante : p.golesLocal;
          const r = mios > suyos ? 'G' : mios < suyos ? 'P' : 'E';
          extra = h('span', { class: ['mi-calendario__resultado', `is-${r}`] }, `${mios}-${suyos} ${r}`);
        }
      } else if (j.jugada && j.descansa !== d.miEquipo) {
        rival = 'No jugaste';
      }
      return h('li', {}, h('button', { class: ['mi-calendario__fila', i === jornadaVista && 'is-actual'], type: 'button', onclick: () => { jornadaVista = i; pintar(); } },
        h('span', { class: 'mi-calendario__jornada' }, `J${j.numero}`),
        h('span', { class: 'mi-calendario__fecha' }, fechaJornada(j.semana)),
        h('span', { class: 'mi-calendario__rival' }, rival),
        extra || h('span', { class: 'mi-calendario__pendiente' }, j.jugada ? '' : 'por jugar')));
    });
    return h('section', { class: 'mi-calendario' }, h('h3', { class: 'mi-calendario__titulo' }, icon('calendar-days', { size: 18 }), 'Tu calendario'), h('ul', {}, filas));
  }

  /** Desde las 19:00 la página del partido ya está montada: la fila enlaza a ella, con LIVE (en juego) o PREVIA. */
  function enVivo(j, p) {
    const insignia = d.directo?.numero === j.numero ? 'live' : !d.directo && d.previa?.numero === j.numero ? 'previa' : null;
    if (!insignia) return {};
    const vivo = insignia === 'live' && verMarcadores ? marcadorVivo(p.equipos.local.nombre) : null;
    return { insignia, marcador: vivo, href: `#/directo/${encodeURIComponent(d.id)}/vivo/${encodeURIComponent(p.equipos.local.nombre)}` };
  }
  const marcadorVivo = (local) => {
    const x = d.directo?.partidos?.find((q) => q.equipos.local.nombre === local);
    return x && x.golesLocal != null ? [x.golesLocal, x.golesVisitante] : null;
  };
  function cambiarMarcadores() { verMarcadores = !verMarcadores; guardar('marcadoresEnVivo', verMarcadores); pintar(); }
  const BotonMarcadores = () => h('button', { class: 'btn btn--secundario btn--compacto jornada__marcadores', type: 'button', 'aria-pressed': verMarcadores ? 'true' : 'false', onclick: cambiarMarcadores },
    icon(verMarcadores ? 'eye-off' : 'eye', { size: 16 }), verMarcadores ? `Ocultar marcadores · min. ${d.directo.minuto}'` : 'Ver los marcadores en vivo');

  /** Mientras hay directo, recarga la liga cada 20 s sin pantalla de carga (marcadores y, al acabar, los resultados). */
  function sondear() {
    clearTimeout(sondeo);
    // En la previa, una sola recarga al pitido (20:00) para que salga LIVE; en directo, cada 20 s
    const espera = d?.directo ? 20000 : d?.previa ? Math.max(2000, d.previa.inicio - d.previa.ahora + 2000) : null;
    if (espera == null) return;
    sondeo = setTimeout(async () => {
      if (!contenedor.isConnected || !window.location.hash.startsWith(`#/liga/${encodeURIComponent(id)}`)) return;
      try {
        const n = await api.liga(id);
        const terminado = d.directo && !n.directo;
        d = n;
        // Quien seguía los marcadores ya ha visto la jornada; quien no, recibe la pregunta de siempre (repetición o resultado)
        if (terminado) {
          const ultima = d.jornadas[d.jornadas.length - 1];
          if (verMarcadores && ultima) marcarVista(d.id, ultima.semana);
          else if (ultima && !yaVista(d.id, ultima.semana)) { pintarPregunta(ultima); return; }
        }
        pintar();
      } catch { /* se reintenta en el siguiente */ }
      sondear();
    }, espera);
  }

  /** Quién se llevó sobre en esa jornada y por qué (6 dic, a petición del usuario). */
  const ICONO_SOBRE = { quiniela: 'target', rescate: 'flame', duelo: 'swords' };
  function SobresJornada(j) {
    const x = (d.jornadas || []).find((y) => y.semana === j.semana);
    if (!x) return null;
    const lista = x.sobres || [];
    return h('section', { class: 'sobres-jornada' },
      h('h4', {}, icon('gift', { size: 16 }), 'Sobres de la jornada'),
      lista.length ? h('ul', {}, lista.map((sb) => h('li', { class: ['sobres-jornada__fila', sb.soyYo && 'is-mio'] },
        sb.escudo ? Escudo(sb.escudo, { tamano: 'sm' }) : EscudoEquipo(sb.equipo, { tamano: 'sm' }),
        h('span', {}, h('strong', {}, sb.soyYo ? `${sb.equipo} (tú)` : sb.equipo), h('small', {}, sb.texto)),
        icon(ICONO_SOBRE[sb.tipo] || 'gift', { size: 18 }))))
        : h('p', { class: 'texto-suave' }, 'Nadie acertó el marcador exacto de la quiniela ni se llevó el sobre de rescate.'),
      h('p', { class: 'texto-suave sobres-jornada__nota' }, x.dueloAbierto
        ? 'Además, cada míster que jugó abre el sobre de su jugador de la semana. El duelo de retos de esta semana se cierra el lunes a las 00:00: quien más sume se lleva otro.'
        : 'Además, cada míster que jugó abrió el sobre de su jugador de la semana.'));
  }

  function Jornadas() {
    const lista = listaJornadas();
    if (!lista.length) {
      return h('section', { class: 'sin-jornadas' }, icon('calendar-days', { size: 40 }),
        h('p', {}, d.estado === 'inscripcion' ? 'La temporada aún no ha empezado. Cuando el creador la empiece verás aquí el calendario con los partidos de cada domingo.' : 'Aún no hay jornadas.'));
    }
    jornadaVista = Math.min(Math.max(0, jornadaVista), lista.length - 1);
    const j = lista[jornadaVista];
    const mio = j.partidos.find((p) => p.mio);
    const partidos = mio ? [mio, ...j.partidos.filter((p) => p !== mio)] : j.partidos;
    const fecha = j.jugada
      ? `Domingo ${fechaJornada(j.semana)} · toca un partido para verlo`
      : `Domingo ${fechaJornada(j.semana)} a las 20:00 · ${d.directo?.numero === j.numero ? 'en juego: toca un partido' : !d.directo && d.previa?.numero === j.numero ? 'previa: toca un partido' : 'por jugar'}`;
    return h('div', { class: 'jornada' },
      h('div', { class: 'jornada__selector' },
        h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Jornada anterior', disabled: jornadaVista === 0, onclick: () => { jornadaVista -= 1; pintar(); } }, icon('chevron-left', { size: 22 })),
        h('span', {}, `Jornada ${j.numero} de ${j.total || d.total}`),
        h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Jornada siguiente', disabled: jornadaVista === lista.length - 1, onclick: () => { jornadaVista += 1; pintar(); } }, icon('chevron-right', { size: 22 }))),
      h('p', { class: ['jornada__fecha', 'texto-suave', !j.jugada && 'is-pendiente'] }, fecha),
      d.directo?.numero === j.numero ? BotonMarcadores() : null,
      j.directo ? h('a', { class: 'en-directo en-directo--fila', href: `#/directo/${encodeURIComponent(d.id)}` },
        h('span', { class: 'en-directo__cabecera' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), 'Se está jugando ahora'),
        h('span', { class: 'btn btn--primario btn--compacto' }, icon('play', { size: 16 }), 'Ver el directo')) : null,
      h('div', { class: 'jornada__partidos' }, partidos.map((p) => (j.jugada
        ? FilaPartido(p, { jornada: j.numero, onRepeticion: () => irA(`directo/${encodeURIComponent(d.id)}/${j.numero}`) }) : FilaPrevia(p, enVivo(j, p))))),
      j.jugada ? SobresJornada(j) : null,
      j.descansa ? h('p', { class: 'texto-suave texto-centro' }, j.descansa === d.miEquipo ? (j.jugada ? 'Esta jornada tu equipo descansó.' : 'Esta jornada tu equipo descansa.') : `${j.jugada ? 'Descansó' : 'Descansa'}: ${j.descansa}`) : null,
      !j.jugada && jornadaVista === lista.findIndex((x) => !x.jugada)
        ? h('p', { class: 'texto-suave texto-centro' }, 'Juega con el equipo que tengas alineado el domingo a las 19:00 (la jornada empieza a las 20:00; desde las 19:00 ya se puede ver la previa). Si entra alguien nuevo, los cruces que faltan se recolocan.')
        : null,
      MiCalendario(lista));
  }

  /** Jornada en directo ahora: tarjeta arriba con tu partido y el botón para verla. De 19:00 a 20:00, la previa. */
  function EnDirecto() {
    if (!d.directo && d.previa) {
      const mio = (d.calendario || []).find((c) => c.numero === d.previa.numero)?.partidos?.find((p) => p.mio);
      return h('a', { class: 'en-directo en-directo--previa', href: `#/directo/${encodeURIComponent(d.id)}` },
        h('span', { class: 'en-directo__cabecera' }, icon('newspaper', { size: 14 }), `Previa · Jornada ${d.previa.numero}`),
        mio ? h('strong', {}, `${mio.equipos.local.nombre} - ${mio.equipos.visitante.nombre}`) : h('strong', {}, 'Hoy hay jornada'),
        h('span', { class: 'en-directo__nota' }, 'Alineaciones cerradas. El partido empieza a las 20:00: mira el estadio, el tiempo, los místers y la crónica previa.'),
        h('span', { class: 'btn btn--primario btn--compacto' }, icon('newspaper', { size: 16 }), 'Ver la previa'));
    }
    if (!d.directo) return null;
    const mio = d.directo.partidos.find((p) => p.mio);
    return h('a', { class: 'en-directo', href: `#/directo/${encodeURIComponent(d.id)}` },
      h('span', { class: 'en-directo__cabecera' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), `En directo · Jornada ${d.directo.numero}`),
      mio ? h('strong', {}, verMarcadores && mio.golesLocal != null ? `${mio.equipos.local.nombre} ${mio.golesLocal} - ${mio.golesVisitante} ${mio.equipos.visitante.nombre}`
        : `${mio.equipos.local.nombre} - ${mio.equipos.visitante.nombre}`) : h('strong', {}, 'Se está jugando la jornada'),
      h('span', { class: 'en-directo__nota' }, 'La clasificación se actualiza al pitido final.'),
      h('span', { class: 'btn btn--primario btn--compacto' }, icon('play', { size: 16 }), 'Ver el directo'));
  }

  /** Antes de enseñar la liga (con la clasificación ya cambiada), pregunta si ver la repetición o el resultado. */
  function pintarPregunta(ultima) {
    const mio = (ultima.partidos || []).find((p) => p.mio);
    render(contenedor, h('div', { class: 'pantalla pantalla--liga' },
      TopBar({ titulo: d.nombre, onVolver, derecha: BotonReglasLiga() }),
      h('section', { class: 'directo__pregunta' },
        icon('radio', { size: 44 }),
        h('h2', {}, `La jornada ${ultima.numero} ya se ha jugado`),
        h('p', {}, mio ? `${mio.equipos.local.nombre} contra ${mio.equipos.visitante.nombre}. ` : '', 'Puedes verla como si fuera en directo (5 minutos) o ir directamente al resultado.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => irA(`directo/${encodeURIComponent(d.id)}/${ultima.numero}`) }, icon('play', { size: 18 }), 'Ver la repetición'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => { marcarVista(d.id, ultima.semana); pintar(); } }, 'Ver el resultado'))));
  }

  // Escudo de la liga (5 dic): lo pone quien la creó, con una imagen (sin fondo, cuadrada y ligera)
  function cambiarEscudo() {
    let valor;
    abrirHoja({
      titulo: 'Escudo de la liga',
      contenido: ({ cerrar }) => {
        const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
        return h('div', { class: 'confirmar' },
          SubirEscudo({ actual: d.escudo || null, onCambio: (v) => { valor = v; aviso.textContent = ''; } }),
          aviso,
          h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
            if (valor === undefined) { aviso.textContent = 'Sube una imagen o quita la que hay.'; return; }
            const b = ev.currentTarget; b.disabled = true;
            try {
              const r = await api.escudoLiga(d.id, valor);
              d.escudo = r.escudo; cerrar(); Toast(r.escudo ? 'Escudo de la liga guardado.' : 'Escudo de la liga quitado.'); pintar();
            } catch (e) { aviso.textContent = e?.message || 'No se ha podido guardar.'; b.disabled = false; }
          } }, 'Guardar escudo'),
          h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Cancelar'));
      },
    });
  }

  function CabeceraLiga() {
    if (!d.escudo && !d.soyCreador) return null;
    return h('section', { class: 'liga-cabecera' },
      d.escudo ? h('img', { class: 'liga-cabecera__escudo', src: d.escudo, alt: `Escudo de ${d.nombre}` })
        : h('span', { class: 'liga-cabecera__escudo is-vacio', 'aria-hidden': 'true' }, icon('trophy', { size: 30 })),
      h('span', { class: 'liga-cabecera__datos' }, h('strong', {}, d.nombre), h('small', {}, `${d.equipos} ${d.equipos === 1 ? 'equipo' : 'equipos'}`)),
      d.soyCreador ? h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: cambiarEscudo },
        icon('image', { size: 16 }), d.escudo ? 'Cambiar' : 'Escudo') : null);
  }

  // Copa de la liga (6 dic): el trofeo es una imagen con la placa lisa; el nombre de la liga se escribe encima
  function Copa() {
    const nombre = String(d.nombre || '').toUpperCase();
    // Cabe más letra cuanto más corto es el nombre (tamaño en % del ancho del trofeo)
    const tamano = Math.max(3.4, Math.min(8, 72 / Math.max(nombre.length, 1)));
    return h('section', { class: 'copa' },
      h('div', { class: 'copa__trofeo' },
        h('img', { src: '/copa/copa-liga.webp?v=1', alt: `Trofeo de la Copa de ${d.nombre}`, width: 641, height: 900, decoding: 'async' }),
        h('span', { class: 'copa__placa', style: { 'font-size': `${tamano}cqw` }, 'aria-hidden': 'true' }, nombre)),
      h('h3', { class: 'copa__titulo' }, `Copa de ${d.nombre}`),
      h('span', { class: 'copa__pronto' }, 'Próximamente'),
      h('p', { class: 'texto-suave' }, 'La copa de la liga llegará pronto: un torneo aparte, a eliminatorias, con su propio trofeo.'));
  }

  function pintar() {
    const tab = (clave, texto) => h('button', { class: ['tab', pestana === clave && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': pestana === clave ? 'true' : 'false', onclick: () => { pestana = clave; pintar(); } }, texto);
    render(contenedor, h('div', { class: 'pantalla pantalla--liga' },
      TopBar({ titulo: d.nombre, onVolver, derecha: BotonReglasLiga() }),
      CabeceraLiga(),
      EnDirecto(),
      Temporada(),
      // El vestuario (moral y charla) está en Mi equipo desde el 4 dic; aquí, solo un aviso si hay charla pendiente
      d.charla && !d.charla.elegida ? h('button', { class: 'aviso-fichajes aviso-charla', type: 'button', onclick: () => { window.location.hash = '#/equipo/liga'; } },
        h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, icon('megaphone', { size: 22 })),
        h('span', {}, h('strong', {}, 'Charla pendiente con el vestuario'), h('small', {}, 'Está en Mi equipo › Liga, en «Vestuario»')),
        icon('chevron-right', { size: 20 })) : null,
      h('div', { class: 'tabs tabs--4', role: 'tablist' }, tab('clasificacion', 'Clasificación'), tab('jornadas', 'Jornadas'), tab('retos', 'Duelo'), tab('copa', 'Copa')),
      pestana === 'clasificacion' ? Clasificacion() : pestana === 'retos' ? Duelo() : pestana === 'copa' ? Copa() : Jornadas(),
      pestana === 'copa' ? null : Trofeos(),
      pestana === 'copa' ? null : Palmares(),
      TarjetaCodigo(d),
      d.soyCreador && d.clasificacion.some((x) => x.ref)
        ? h('button', { class: 'btn btn--secundario btn--compacto liga__quitar', type: 'button', onclick: quitarEquipos }, icon('users', { size: 18 }), 'Quitar un equipo')
        : null,
      TarjetaReglasLiga()));
  }

  async function cargar() {
    render(contenedor, LoadingState());
    try {
      d = await api.liga(id);
      jornadaVista = jornadaInicial();
      const ultima = d.jornadas[d.jornadas.length - 1];
      if (!d.directo && ultima && recienJugada(ultima.semana) && !yaVista(d.id, ultima.semana)) { pintarPregunta(ultima); return; }
      pintar();
      sondear();
    } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  cargar();
}
