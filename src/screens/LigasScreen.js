// Ligas de amigos (diseños: Mis ligas, Clasificación, Jornada del domingo).
import { AvisosPush } from '../components/AvisosPush.js';
import { abrirAjustes } from '../components/Ajustes.js';
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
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
import { conLimite, esperaSondeo, alVolver } from '../lib/sondeo.js';
import { SubirEscudo } from '../components/SubirEscudo.js';
import { RetratoMister } from '../components/AvatarEntrenador.js';
import { BotonReglasLiga, TarjetaReglasLiga } from '../components/ReglasLiga.js';
import { FilaPartido, FilaPrevia, abrirPartido, escudoDe } from '../components/Partido.js';
import { ConTitular, rellenarTitulares } from '../components/Cronica.js';
import { abrirEquipoLiga } from '../components/FichaEquipoLiga.js';
import { jornadaVista as yaVista, marcarVista } from './DirectoScreen.js';
import { directoDe, domingoDe, horaDe, semanaActual } from '../logica/equipo.js';
import { leer, guardar } from '../lib/storage.js';
import { abrirSorteo } from '../components/SorteoCopa.js';

// Antispoiler: una jornada jugada hace 3 días o menos que aún no se ha visto (ni en directo ni en la repetición)
const DIAS_SIN_DESTRIPAR = 3;
const SONDEO_MARCADORES = 5000; // marcadores en vivo de Jornadas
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

/** Hoja con una pregunta y dos salidas: recuperar la cuenta (Ajustes › «Ya tengo cuenta») o seguir. */
function preguntarCuenta({ titulo, textos, recuperar, seguir, onSeguir }) {
  abrirHoja({
    titulo,
    contenido: ({ cerrar }) => {
      const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
      return h('div', { class: 'form' },
        textos.map((t) => h('p', {}, t)),
        aviso,
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => { cerrar(); abrirAjustes({ seccion: 'canjear' }); } }, recuperar),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: async (ev) => {
          const boton = ev.currentTarget;
          boton.disabled = true; aviso.textContent = '';
          try { await onSeguir(); cerrar(); } catch (e) { aviso.textContent = e?.message || 'No se ha podido completar.'; boton.disabled = false; }
        } }, seguir));
    },
  });
}

/** Unirse a una liga sin duplicar el equipo (22 dic, a petición del usuario): si esta cuenta ya está en ella, la abre; si la
 *  cuenta es nueva, pregunta antes si ya tenía equipo; y si en la liga hay uno con el mismo nombre, lo avisa (servidor). */
export async function abrirUnirse(codigo = '', onHecho) {
  const [entrenador, ligas] = await Promise.all([api.entrenador().catch(() => null), codigo ? api.ligas().catch(() => null) : null]);
  const club = entrenador?.creado ? entrenador.club : '';
  // El cambio de pantalla borra los avisos flotantes: se enseña cuando ya se ve la liga
  const irYAvisar = (liga, texto) => { onHecho?.(liga); setTimeout(() => Toast(texto), 200); };
  const entrar = (liga) => irYAvisar(liga, liga.ya ? `Ya estabas en «${liga.nombre}» con tu equipo.` : `Ya estás en «${liga.nombre}».`);
  const mia = codigo && ligas?.find((l) => l.codigo === codigo);
  if (mia) { irYAvisar(mia, `Ya estás en «${mia.nombre}»${club ? ` con ${club}` : ''}.`); return; }
  const abrirFormulario = () => formulario({
    titulo: 'Unirse con código',
    campos: [
      { nombre: 'codigo', etiqueta: 'Código de la liga', placeholder: 'A7F3KD', valor: codigo, max: 6, mayusculas: true },
      { nombre: 'equipo', etiqueta: club ? 'Tu equipo' : 'Nombre de tu equipo', placeholder: 'Rayo de mi pueblo', valor: club, max: 24, fijo: club ? 'Es el nombre de tu club: en la liga juegas con él y con su escudo.' : null },
    ],
    boton: 'Unirme a la liga',
    onEnviar: async ({ codigo: c, equipo }, cerrar) => {
      let liga;
      try { liga = await api.unirseLiga(c, equipo); } catch (e) {
        if (e?.tipo !== 'equipo_repetido') throw e;
        preguntarCuenta({
          titulo: '¿Este equipo es tuyo?',
          textos: [e.message.split('. Si es el tuyo')[0] + '.', 'Si es el tuyo, no entres otra vez: empezarías de cero, sin tus cromos ni tus puntos. Recupera tu cuenta y seguirás donde lo dejaste.'],
          recuperar: 'Es mío: recuperar mi cuenta', seguir: 'No es mío: entrar igualmente',
          onSeguir: async () => { const l = await api.unirseLiga(c, equipo, true); cerrar(); entrar(l); },
        });
        return;
      }
      cerrar(); entrar(liga);
    },
  });
  if (entrenador && !club) {
    preguntarCuenta({
      titulo: '¿Ya tienes equipo en Futrack?',
      textos: ['En este navegador no hay ningún equipo guardado. Si ya jugabas en otro navegador, en otro móvil o en la app instalada, recupera tu cuenta: si te unes desde aquí empezarás de cero.'],
      recuperar: 'Sí, recuperar mi cuenta', seguir: 'No, es mi primer equipo',
      onSeguir: async () => { abrirFormulario(); },
    });
  } else abrirFormulario();
}

// ── Tarjetas de Mis ligas (28 dic, a petición del usuario): la misma para una liga de cromos y para el club de la carrera ──
/** «Dom 3 ene · 20:00» en hora de Madrid. */
function fechaCorta(ms) {
  const f = new Date(ms).toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid', weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, '');
  return `${f[0].toUpperCase()}${f.slice(1)} · ${horaDe(ms)}`;
}
const Punto = () => h('span', { class: 'directo__punto', 'aria-hidden': 'true' });
const textoTemporada = (x) => (x.estado === 'terminada' ? `Temporada ${x.temporada} terminada` : `Jornada ${x.jornada} de ${x.total}`);
const equipos = (n) => `${n} ${n === 1 ? 'equipo' : 'equipos'}`;

/** Escudo, nombre, una línea con lo básico y, debajo, el puesto y lo próximo (o lo que está pasando ahora). */
function TarjetaLiga({ href, escudo, nombre, linea, puesto = null, puntos = 0, estado = null, proxima = null }) {
  return h('a', { class: ['liga-card', estado?.clase], href },
    escudo,
    h('span', { class: 'liga-card__datos' },
      h('strong', {}, nombre),
      h('span', {}, linea),
      h('span', { class: 'liga-card__pie' },
        puesto ? h('span', { class: 'liga-card__puesto' }, icon('trophy', { size: 16, className: 'icono-oro' }), `${puesto}.º`, h('span', {}, `${puntos} pts`)) : null,
        estado ? h('span', { class: ['liga-card__puesto', estado.pildora] }, estado.icono, estado.texto)
          : proxima ? h('span', { class: 'liga-card__proxima' }, icon('calendar-days', { size: 15 }), fechaCorta(proxima)) : null)),
    icon('chevron-right', { size: 22 }));
}

function datosLiga(l) {
  const directo = (texto) => ({ clase: 'is-directo', pildora: 'liga-card__directo', icono: Punto(), texto });
  const previa = (icono, texto) => ({ clase: 'is-previa', pildora: 'liga-card__previa', icono: icon(icono, { size: 14 }), texto });
  const porEstrenar = porVer(l);
  const estado = l.copa?.estado === 'directo' ? directo(`Copa en directo · ${l.copa.ronda}`)
    : l.copa?.estado === 'previa' ? previa('trophy', `Copa · ${l.copa.ronda} · 20:00`)
    : l.enDirecto ? directo('Jornada en directo')
    : l.copa?.estado === 'sorteo' ? previa('trophy', 'Copa: ya hay sorteo')
    : l.enPrevia ? previa('newspaper', 'Previa · 20:00')
    : porEstrenar ? { pildora: 'liga-card__directo is-repe', icono: icon('play', { size: 14 }), texto: 'Jornada jugada: ¡mírala!' } : null;
  return {
    href: l.copa && l.copa.estado !== 'sorteo' ? `#/directo/${l.id}/copa-vivo` : l.copa ? `#/liga/${l.id}/copa` : `#/liga/${l.id}`,
    escudo: l.escudo ? h('img', { class: 'liga-card__icono liga-card__escudo', src: l.escudo, alt: '', loading: 'lazy' }) : h('span', { class: 'liga-card__icono' }, Ilustrado('users', 26)),
    nombre: l.nombre, linea: `${equipos(l.equipos)} · ${l.estado === 'inscripcion' ? 'En inscripción' : textoTemporada(l)}`,
    // Sin destripar: con la jornada en juego o por ver, el puesto no sale
    puesto: l.enDirecto || porEstrenar || !l.jornada ? null : l.posicion, puntos: l.puntos, estado, proxima: l.proxima,
  };
}

function datosCarrera(c) {
  if (!c) {
    return { href: '#/carrera', escudo: h('span', { class: 'liga-card__icono is-ilustrado' }, Ilustrado(null, 48, { dibujo: 'camiseta' })), nombre: 'Crea o únete a un club',
      linea: 'Sé un futbolista del club de tus amigos y mejóralo con los retos' };
  }
  return {
    href: c.enDirecto ? '#/carrera/directo' : '#/carrera', escudo: h('span', { class: 'liga-card__icono is-ilustrado' }, escudoDe({ nombre: c.nombre, escudo: c.escudo }, 'md')), nombre: c.nombre,
    linea: `${c.division} · ${c.estado === 'jugando' || c.estado === 'terminada' ? textoTemporada(c) : 'Pretemporada'}`,
    puesto: c.enDirecto || !c.jornada ? null : c.posicion, puntos: c.puntos, proxima: c.proxima,
    estado: c.enDirecto ? { clase: 'is-directo', pildora: 'liga-card__directo', icono: Punto(), texto: 'Partido en directo' } : null,
  };
}

/** Con la jornada de hoy en dos ligas o más: una página para seguirlas a la vez (#/directo). */
function SeguirTodas(hoy) {
  const vivo = hoy.some((l) => l.enDirecto);
  return h('a', { class: ['en-directo', !vivo && 'en-directo--previa'], href: '#/directo' },
    h('span', { class: 'en-directo__cabecera' }, vivo ? Punto() : icon('newspaper', { size: 14 }), vivo ? 'En directo' : 'Hoy a las 20:00'),
    h('strong', {}, `Sigue tus ${hoy.length} ligas a la vez`),
    h('span', { class: 'en-directo__nota' }, `Los partidos de ${hoy.map((l) => l.nombre).join(' y ')}, en una sola página.`),
    h('span', { class: 'btn btn--primario btn--compacto' }, icon(vivo ? 'play' : 'newspaper', { size: 16 }), vivo ? 'Ver el directo' : 'Ver los partidos'));
}

/** Botón grande de Mis ligas con su icono ilustrado (28 dic, dibujos del usuario). */
const BotonLiga = (dibujo, texto, clase, onclick) => h('button', { class: ['btn', 'boton-liga', clase], type: 'button', onclick },
  Ilustrado(null, 56, { dibujo }), h('span', {}, texto));

export function LigasScreen({ contenedor, onInicio, onRuta }) {
  async function cargar() {
    render(contenedor, LoadingState());
    let ligas;
    let club = '';
    let avisos = null;
    let carrera = null;
    try { [ligas, club, avisos, carrera] = await Promise.all([api.ligas(), api.entrenador().then((e) => (e?.creado ? e.club : '')).catch(() => ''), api.avisos().catch(() => null), api.carreraResumen().catch(() => null)]); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio })); return; }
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
    const hoy = ligas.filter((l) => l.enDirecto || l.enPrevia);
    render(contenedor, h('div', { class: 'pantalla pantalla--ligas' },
      TopBar({ titulo: 'Mis ligas', onVolver: onInicio, derecha: BotonReglasLiga() }),
      hoy.length > 1 ? SeguirTodas(hoy) : null,
      h('section', { class: 'ligas-grupo' },
        h('h2', {}, 'Liga de cromos', h('span', {}, '7 contra 7')),
        ligas.length ? h('ul', { class: 'ligas' }, ligas.map((l) => h('li', {}, TarjetaLiga(datosLiga(l))))) : h('div', { class: 'ligas-vacio' },
          Ilustrado('users', 88, { clase: 'vacio__img' }), h('p', {}, 'Todavía no estás en ninguna liga. Crea una y comparte el código con tus amigos, o únete a la suya.')),
        h('div', { class: 'ligas-botones' },
          BotonLiga('crear-liga', 'Crear liga', 'btn--primario', crear),
          BotonLiga('unirse-liga', 'Unirse con\u00a0código', 'btn--secundario boton-liga--unirse', () => abrirUnirse('', (liga) => onRuta(`liga/${liga.id}`))))),
      h('section', { class: 'ligas-grupo' },
        h('h2', {}, 'Modo carrera', h('span', {}, '11 contra 11')),
        TarjetaLiga(datosCarrera(carrera))),
      AvisosPush({ abrir: () => abrirAjustes({ seccion: 'avisos' }) }),
      ligas.length ? h('a', { class: 'tarjeta-fichajes', href: '#/fichajes' },
        h('span', { class: 'tarjeta-fichajes__icono', 'aria-hidden': 'true' }, Ilustrado('handshake', 26)),
        h('span', {}, h('strong', {}, 'Mercado de fichajes'), h('small', {}, avisos?.fichajes ? `${avisos.fichajes} ${avisos.fichajes === 1 ? 'propuesta' : 'propuestas'} esperando respuesta` : 'Cambia tus repetidos con los equipos de tus ligas')),
        avisos?.fichajes ? h('span', { class: 'nav__aviso nav__aviso--suelto' }, String(avisos.fichajes)) : null,
        icon('chevron-right', { size: 20 })) : null,
      TarjetaReglasLiga()));
  }
  cargar();
}

export function LigaScreen({ contenedor, id, pestanaInicial = null, onVolver }) {
  let pestana = ['clasificacion', 'jornadas', 'retos', 'copa'].includes(pestanaInicial) ? pestanaInicial : 'clasificacion';
  let d = null;
  let jornadaVista = null;
  // Marcadores en vivo (6 dic): tapados por defecto, para quien quiere ver la repetición sin saber nada; la elección se recuerda
  let verMarcadores = leer('marcadoresEnVivo', false) === true;
  let sondeo = null;
  let recibida = Date.now(); // cuándo llegó la última respuesta (para el reloj del servidor)

  /** Últimos 5 resultados de mi equipo (V/E/D), del más antiguo al más reciente. */
  function misUltimos() {
    const out = [];
    for (const j of d.jornadas || []) {
      const p = (j.partidos || []).find((x) => x.mio);
      if (!p || p.golesLocal == null) continue;
      const mios = p.mio === 'local' ? p.golesLocal : p.golesVisitante; const suyos = p.mio === 'local' ? p.golesVisitante : p.golesLocal;
      out.push({ letra: mios > suyos ? 'V' : mios < suyos ? 'D' : 'E', texto: `J${j.numero} · ${p.equipos.local.nombre} ${p.golesLocal}-${p.golesVisitante} ${p.equipos.visitante.nombre}` });
    }
    return out.slice(-5);
  }

  /** Tarjeta dorada de mi equipo (7 dic, diseño del usuario): escudo, puesto, puntos y últimos 5. */
  function TuEquipo() {
    const yo = d.clasificacion.find((x) => x.soyYo);
    if (!yo || d.estado === 'inscripcion') return null;
    const ult = misUltimos();
    return h('section', { class: 'tu-equipo' },
      h('span', { class: 'tu-equipo__escudo' }, yo.escudo ? Escudo(yo.escudo, { tamano: 'lg', etiqueta: `Escudo de ${yo.equipo}` }) : EscudoEquipo(yo.equipo, { tamano: 'lg' })),
      h('span', { class: 'tu-equipo__dato' }, h('small', {}, 'Tu equipo'), h('strong', { class: 'tu-equipo__puesto' }, String(yo.posicion), h('sup', {}, 'º'))),
      h('span', { class: 'tu-equipo__dato tu-equipo__pts' }, h('strong', {}, String(yo.pts)), h('small', {}, 'pts')),
      h('span', { class: 'tu-equipo__dato tu-equipo__forma' }, h('small', {}, 'Últimos 5'),
        ult.length ? h('span', { class: 'tu-equipo__pastillas' }, ult.map((r) => h('span', { class: ['forma-pastilla', `is-${r.letra}`], title: r.texto }, r.letra)))
          : h('span', { class: 'texto-suave' }, 'Sin jugar')));
  }

  function Clasificacion() {
    const jugado = d.clasificacion.some((x) => x.pj > 0);
    const ultimo = jugado && d.clasificacion.length >= 4 ? Math.max(...d.clasificacion.map((x) => x.posicion)) : null;
    return h('div', { class: 'tabla-scroll tabla-liga' }, h('table', { class: 'tabla' },
      h('thead', {}, h('tr', {}, ['#', 'Equipo', 'PJ', 'DG', 'PTS'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, d.clasificacion.map((x) => h('tr', { class: [x.soyYo && 'is-yo', x.posicion === ultimo && !x.soyYo && 'is-ultimo', x.clave && 'is-tocable'], tabindex: x.clave ? '0' : null, role: x.clave ? 'button' : null,
        'aria-label': x.clave ? `Ver la ficha de ${x.equipo}` : null,
        onclick: x.clave ? () => abrirEquipoLiga(x, d) : null, onkeydown: x.clave ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirEquipoLiga(x, d); } } : null },
        h('td', { class: 'tabla__puesto' }, jugado && x.posicion <= 3 ? h('span', { class: ['tabla__medalla', `is-${x.posicion}`] }, String(x.posicion)) : String(x.posicion)),
        h('td', { class: 'tabla__equipo' }, x.escudo ? Escudo(x.escudo, { tamano: 'sm', etiqueta: `Escudo de ${x.equipo}` }) : EscudoEquipo(x.equipo, { tamano: 'sm' }), h('span', { class: 'tabla__nombres' },
          h('span', { class: 'tabla__club' }, x.soyYo ? `${x.equipo} (tú)` : x.equipo, x.entroTarde ? h('sup', { class: 'tabla__tarde', title: 'Entró con la temporada empezada' }, '*') : null),
          x.mister ? h('small', { class: 'tabla__mister' }, x.misterAvatar ? RetratoMister(x.misterAvatar.avatar, { escudo: x.escudo, nombre: x.mister, tamano: 'sm' }) : null, /^m[ií]ster\b/i.test(x.mister) ? x.mister : `Míster ${x.mister}`) : null)),
        h('td', {}, String(x.pj)),
        h('td', {}, `${x.dg > 0 ? '+' : ''}${x.dg}`),
        h('td', { class: 'tabla__pts' }, String(x.pts)))))),
      h('p', { class: 'texto-suave tabla__nota' }, 'Toca un equipo para ver su ficha (victorias, goles, forma…).',
        d.clasificacion.some((x) => x.entroTarde) ? ' * Entró con la temporada empezada: empieza con los puntos, partidos y goles del último en ese momento.' : ''));
  }

  // ── Duelo de retos (4 dic): quién acierta mejor el reto diario esta semana ──
  function Duelo() {
    const du = d.duelo;
    if (!du) return null;
    const dias = Math.max(0, Math.round((Date.parse(`${du.fin}T00:00:00`) - Date.now()) / 86400000));
    const ant = du.anterior;
    const jugado = du.tabla.some((x) => x.puntos > 0);
    return h('section', { class: 'duelo' },
      h('div', { class: 'duelo__premio' }, Ilustrado('gift', 64, { dibujo: 'regalo' }),
        h('div', {}, h('h3', {}, 'El mejor de la semana se lleva un ', h('strong', {}, 'sobre')),
          h('p', {}, dias <= 1 ? 'Se cierra esta noche, cuando acaba el reto del domingo.' : `Quedan ${dias} días: se cierra el domingo a medianoche.`))),
      h('ul', { class: 'duelo__puntos', 'aria-label': 'Puntos por cada reto acertado' },
        [['6 a 1', 'según los intentos'], ['+1', 'reto Normal'], ['+2', 'reto Difícil'], ['+3', 'reto Leyenda']].map(([n, t]) => h('li', {}, h('strong', {}, n), h('small', {}, t)))),
      h('div', { class: 'tabla-scroll tabla-liga' }, h('table', { class: 'tabla tabla--duelo' },
        h('thead', {}, h('tr', {}, ['#', 'Equipo', 'Retos', 'PTS'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, du.tabla.map((x) => h('tr', { class: x.soyYo ? 'is-yo' : null },
          h('td', { class: 'tabla__puesto' }, jugado && x.puntos > 0 && x.puesto <= 3 ? h('span', { class: ['tabla__medalla', `is-${x.puesto}`] }, String(x.puesto)) : String(x.puesto)),
          h('td', { class: 'tabla__equipo' }, x.escudo ? Escudo(x.escudo, { tamano: 'sm', etiqueta: `Escudo de ${x.equipo}` }) : EscudoEquipo(x.equipo, { tamano: 'sm' }),
            h('span', { class: 'tabla__club' }, x.soyYo ? `${x.equipo} (tú)` : x.equipo)),
          h('td', {}, `${x.aciertos}/${x.jugados}`),
          h('td', { class: 'tabla__pts' }, String(x.puntos)))))),
        h('p', { class: 'texto-suave tabla__nota' }, '«Retos» = aciertos / jugados.')),
      ant && ant.ganadores.length ? h('p', { class: 'duelo__anterior' }, Ilustrado('trophy', 28),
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
        h('p', { class: 'temporada__titulo' }, Ilustrado('trophy', 22, { clase: 'icono-oro' }), `Temporada ${d.temporada} terminada`),
        ult?.campeon ? h('p', { class: 'temporada__campeon' }, 'Campeón: ', h('strong', {}, ult.campeon), ` (${ult.puntos} pts)`) : null,
        d.soyCreador ? h('p', { class: 'texto-suave' }, `La siguiente serían ${nombreJornadas(d.totalSiEmpieza)}.`) : h('p', { class: 'texto-suave' }, 'Quien creó la liga empezará la siguiente temporada.'),
        boton(`Empezar temporada ${d.temporada + 1}`));
    }
    // En juego (7 dic): temporada y jornada van en la cabecera; aquí, solo la barra y la próxima jornada
    return h('section', { class: 'temporada temporada--fina' },
      h('span', { class: 'barra-progreso' }, h('span', { style: { width: `${(d.jornada / Math.max(1, d.total)) * 100}%` } })),
      d.directo ? h('p', { class: 'texto-suave' }, `La jornada ${d.directo.numero} se está jugando ahora`)
        : d.proximaJornada ? h('p', { class: 'texto-suave' }, `Próxima jornada: domingo ${d.proximaJornada.slice(8, 10)}/${d.proximaJornada.slice(5, 7)} a las 20:00`) : null);
  }

  /** Trofeos de equipo de la temporada en juego (o de la última terminada): goleador, defensa y racha. */
  function Trofeos() {
    const t = d.trofeos;
    if (!t || !d.jornadas.length) return null;
    const enJuego = d.estado === 'jugando';
    const columna = (x, img, titulo, valor) => h('li', { class: ['trofeo', x.soyYo && 'is-mio'] },
      h('span', { class: 'trofeo__icono', 'aria-hidden': 'true' }, img),
      h('span', { class: 'trofeo__cinta' }, titulo),
      h('strong', { class: 'trofeo__equipo' }, x.soyYo ? `${x.equipo} (tú)` : x.equipo),
      h('span', { class: 'trofeo__valor' }, valor));
    return h('section', { class: 'trofeos' },
      h('h3', { class: 'trofeos__titulo' }, enJuego ? 'Trofeos de la temporada' : `Trofeos de la temporada ${d.temporada}`,
        enJuego ? h('span', { class: 'trofeos__vivo' }, ' · provisionales') : null),
      h('ul', {},
        columna(t.goleador, Ilustrado(null, 64, { dibujo: 'trofeo-goleador' }), 'Más goleador', `${t.goleador.valor} ${t.goleador.valor === 1 ? 'gol' : 'goles'}`),
        columna(t.defensa, Ilustrado(null, 64, { dibujo: 'trofeo-defensa' }), 'Mejor defensa', `${t.defensa.valor} ${t.defensa.valor === 1 ? 'encajado' : 'encajados'}`),
        columna(t.racha, Ilustrado(null, 64, { dibujo: 'trofeo-racha' }), 'Mejor racha', t.racha.valor === 1 ? '1 sin perder' : `${t.racha.valor} sin perder`)),
      // 6 dic: «en juego» se confundía con la jornada en juego; son los de la temporada y no dan sobre
      enJuego ? h('p', { class: 'texto-suave trofeos__nota' }, 'Se entregan al acabar la última jornada y quedan en el palmarés. No dan sobres.') : null);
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
        x.copa ? h('span', { class: 'palmares__copa' }, icon('trophy', { size: 13 }), 'Copa: ', h('strong', {}, x.copa.campeon), ` (final contra ${x.copa.finalista})`) : null,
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

  /**
   * Jornada que se abre al entrar: la jugada este domingo hasta que acaba el día; desde el lunes (hora de Madrid), la
   * próxima por jugar (16 dic, a petición del usuario: antes la jugada seguía 3 días y medio).
   */
  function jornadaInicial() {
    const lista = listaJornadas();
    const siguiente = lista.findIndex((j) => !j.jugada);
    if (siguiente < 0) return Math.max(0, lista.length - 1);
    const anterior = lista[siguiente - 1];
    if (anterior?.semana && anterior.semana >= semanaActual(new Date(Date.now())).lunes) return siguiente - 1;
    return siguiente;
  }

  /**
   * Desde las 19:00 la página del partido ya está montada: la fila enlaza a ella, con PREVIA (antes de las 20:00) y,
   * con la jornada en juego, LIVE (se juega ahora), FINAL (ya acabó) o su hora (aún no ha empezado; 13 dic: escalonados).
   */
  function enVivo(j, p) {
    const href = `#/directo/${encodeURIComponent(d.id)}/vivo/${encodeURIComponent(p.equipos.local.nombre)}`;
    if (!d.directo && d.previa?.numero === j.numero) return { insignia: 'previa', href };
    if (d.directo?.numero !== j.numero) return {};
    const x = d.directo.partidos?.find((q) => q.equipos.local.nombre === p.equipos.local.nombre);
    const estado = x?.estado || 'vivo';
    const insignia = estado === 'final' ? 'final' : estado === 'espera' ? 'espera' : 'live';
    const marcador = insignia !== 'espera' && verMarcadores && x && x.golesLocal != null ? [x.golesLocal, x.golesVisitante] : null;
    return { insignia, marcador, href };
  }
  /** ¿Los partidos de esa jornada se juegan uno detrás de otro? */
  const escalonada = (j) => new Set((j.partidos || []).map((p) => p.inicio).filter(Boolean)).size > 1;
  function cambiarMarcadores() { verMarcadores = !verMarcadores; guardar('marcadoresEnVivo', verMarcadores); pintar(); }
  const BotonMarcadores = () => h('button', { class: 'btn btn--secundario btn--compacto jornada__marcadores', type: 'button', 'aria-pressed': verMarcadores ? 'true' : 'false', onclick: cambiarMarcadores },
    icon(verMarcadores ? 'eye-off' : 'eye', { size: 16 }), verMarcadores ? 'Ocultar los marcadores' : 'Ver los marcadores en vivo');

  /**
   * Mientras hay directo, pide los marcadores cada 5 s y justo al empezar o acabar un partido (24 dic; antes, la liga
   * entera cada 20 s). Al acabar la jornada, el servidor manda la liga entera, con los resultados.
   */
  const estadoMarcadores = () => JSON.stringify((d?.directo?.partidos || []).map((p) => [p.estado, p.golesLocal, p.golesVisitante]));
  const enLiga = () => contenedor.isConnected && window.location.hash.startsWith(`#/liga/${encodeURIComponent(id)}`);
  function sondear(ya = false) {
    clearTimeout(sondeo);
    // En la previa, una sola recarga al pitido (20:00) para que salga LIVE
    const espera = d?.directo ? esperaSondeo(d.directo.ahora + (Date.now() - recibida), SONDEO_MARCADORES, [d.directo.fin, ...d.directo.partidos.flatMap((p) => [p.inicio, p.fin])].filter(Boolean)) : d?.previa ? Math.max(2000, d.previa.inicio - d.previa.ahora + 2000) : null;
    if (espera == null) return;
    sondeo = setTimeout(async () => {
      if (!enLiga()) return;
      if (document.hidden) return; // con la pestaña oculta no se pregunta; al volver, `alVolver` pregunta al momento
      try {
        const n = await conLimite(api.liga(id, { soloDirecto: !!d.directo }));
        if (!enLiga()) return;
        recibida = Date.now();
        if (n.soloDirecto) {
          const antes = estadoMarcadores();
          d = { ...d, directo: n.directo };
          if (estadoMarcadores() !== antes) pintar();
          sondear();
          return;
        }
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
    }, ya ? 0 : espera);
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

  /** Entrada a La Gaceta (21 dic): solo en las jornadas ya jugadas y terminadas (a petición del usuario). */
  function BannerGaceta(x) {
    if (!x.jugada || x.directo || !x.semana) return null;
    return h('a', { class: 'banner-gaceta', href: `#/liga/${encodeURIComponent(d.id)}/gaceta/${x.semana}` },
      h('img', { class: 'banner-gaceta__papel', src: '/iconos/periodico.webp', alt: '', width: 112, height: 112, draggable: 'false' }),
      h('span', { class: 'banner-gaceta__texto' }, 'Lee La Gaceta', h('br'), `de la jornada ${x.numero}`), icon('chevron-right', { size: 24 }));
  }

  function Jornadas() {
    const lista = listaJornadas();
    if (!lista.length) {
      return h('section', { class: 'sin-jornadas' }, Ilustrado('calendar-days', 40),
        h('p', {}, d.estado === 'inscripcion' ? 'La temporada aún no ha empezado. Cuando el creador la empiece verás aquí el calendario con los partidos de cada domingo.' : 'Aún no hay jornadas.'));
    }
    jornadaVista = Math.min(Math.max(0, jornadaVista), lista.length - 1);
    const j = lista[jornadaVista];
    const mio = j.partidos.find((p) => p.mio);
    // Escalonados (13 dic): en el orden en que se juegan, cada uno con su hora; antes, el tuyo primero
    const esc = escalonada(j);
    const partidos = esc ? j.partidos : mio ? [mio, ...j.partidos.filter((p) => p !== mio)] : j.partidos;
    // 13 dic (a petición del usuario): puesto de cada equipo en la clasificación de ahora, bajo su nombre
    const jugado = d.clasificacion.some((x) => x.pj > 0);
    const puestoClave = new Map(jugado ? d.clasificacion.filter((x) => x.clave).map((x) => [x.clave, x.posicion]) : []);
    const conPuestos = (p) => {
      if (p.claves && puestoClave.size) p.puestos = { local: puestoClave.get(p.claves.local), visitante: puestoClave.get(p.claves.visitante) };
      return p;
    };
    const hora = (p) => (esc && p.inicio ? horaDe(p.inicio) : null);
    const fecha = j.jugada
      ? `Domingo ${fechaJornada(j.semana)} · toca un partido para verlo`
      : `Domingo ${fechaJornada(j.semana)} ${esc ? 'desde las 20:00, uno detrás de otro' : 'a las 20:00'} · ${d.directo?.numero === j.numero ? 'en juego: toca un partido' : !d.directo && d.previa?.numero === j.numero ? 'previa: toca un partido' : 'por jugar'}`;
    return h('div', { class: 'jornada' },
      h('div', { class: 'jornada__selector' },
        h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Jornada anterior', disabled: jornadaVista === 0, onclick: () => { jornadaVista -= 1; pintar(); } }, icon('chevron-left', { size: 22 })),
        h('span', {}, `Jornada ${j.numero} de ${j.total || d.total}`),
        h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Jornada siguiente', disabled: jornadaVista === lista.length - 1, onclick: () => { jornadaVista += 1; pintar(); } }, icon('chevron-right', { size: 22 }))),
      h('p', { class: ['jornada__fecha', 'texto-suave', !j.jugada && 'is-pendiente'] }, fecha),
      d.directo?.numero === j.numero ? BotonMarcadores() : null,
      BannerGaceta(j),
      j.directo ? h('a', { class: 'en-directo en-directo--fila', href: `#/directo/${encodeURIComponent(d.id)}` },
        h('span', { class: 'en-directo__cabecera' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), 'Se está jugando ahora'),
        h('span', { class: 'btn btn--primario btn--compacto' }, icon('play', { size: 16 }), 'Ver el directo')) : null,
      h('div', { class: 'jornada__partidos' }, partidos.map(conPuestos).map((p) => (j.jugada
        ? ConTitular(FilaPartido(p, { jornada: j.numero, fecha: domingoDe(j.semana), hora: hora(p), onRepeticion: () => irA(`directo/${encodeURIComponent(d.id)}/${j.numero}/${encodeURIComponent(p.equipos.local.nombre)}`) }), p, { jornada: j.numero }) : FilaPrevia(p, { ...enVivo(j, p), hora: hora(p) })))),
      j.jugada ? SobresJornada(j) : null,
      j.descansa ? h('p', { class: 'texto-suave texto-centro' }, j.descansa === d.miEquipo ? (j.jugada ? 'Esta jornada tu equipo descansó.' : 'Esta jornada tu equipo descansa.') : `${j.jugada ? 'Descansó' : 'Descansa'}: ${j.descansa}`) : null,
      !j.jugada && jornadaVista === lista.findIndex((x) => !x.jugada)
        ? h('p', { class: 'texto-suave texto-centro' }, esc
          ? 'Juega con el equipo que tengas alineado el domingo a las 19:00 (desde esa hora ya se puede ver la previa). El primer partido empieza a las 20:00 y cada uno cuando ha terminado el anterior, para que puedas verlos todos. Si entra alguien nuevo, los cruces y las horas que faltan se recolocan.'
          : 'Juega con el equipo que tengas alineado el domingo a las 19:00 (la jornada empieza a las 20:00; desde las 19:00 ya se puede ver la previa). Si entra alguien nuevo, los cruces que faltan se recolocan.')
        : null,
      CalendarioTemporada(d.copa?.disponible ? d.copa : {}));
  }

  /** Jornada en directo ahora: tarjeta arriba con tu partido y el botón para verla. De 19:00 a 20:00, la previa. */
  /** Tarjeta de la ronda de copa de hoy (miércoles): previa desde las 19:00 y en directo desde las 20:00. */
  function CopaHoy() {
    const r = (d.copa?.rondas || []).find((x) => x.estado === 'previa' || x.estado === 'directo');
    if (!r) return null;
    const c = r.cruces.find((x) => x.mio);
    const vivo = r.estado === 'directo';
    return h('a', { class: ['en-directo', !vivo && 'en-directo--previa', 'en-directo--copa'], href: `#/directo/${encodeURIComponent(d.id)}/copa-vivo${c?.local ? `/${encodeURIComponent(c.local.nombre)}` : ''}` },
      h('span', { class: 'en-directo__cabecera' }, vivo ? h('span', { class: 'directo__punto', 'aria-hidden': 'true' }) : icon('trophy', { size: 14 }), `${vivo ? 'En directo' : 'Previa'} · Copa · ${r.nombre}`),
      c?.local && c?.visitante ? h('strong', {}, `${c.local.nombre} - ${c.visitante.nombre}`) : h('strong', {}, 'Hoy hay copa'),
      h('span', { class: 'en-directo__nota' }, vivo ? 'Se está jugando ahora: si hay empate, prórroga y penaltis.' : 'Alineaciones cerradas. Empieza a las 20:00.'),
      h('span', { class: 'btn btn--primario btn--compacto' }, icon(vivo ? 'radio' : 'newspaper', { size: 16 }), vivo ? 'Ver el directo' : 'Ver la previa'));
  }

  function EnDirecto() {
    if (!d.directo && d.previa) {
      const mio = (d.calendario || []).find((c) => c.numero === d.previa.numero)?.partidos?.find((p) => p.mio);
      return h('a', { class: 'en-directo en-directo--previa', href: `#/directo/${encodeURIComponent(d.id)}` },
        h('span', { class: 'en-directo__cabecera' }, icon('newspaper', { size: 14 }), `Previa · Jornada ${d.previa.numero}`),
        mio ? h('strong', {}, `${mio.equipos.local.nombre} - ${mio.equipos.visitante.nombre}`) : h('strong', {}, 'Hoy hay jornada'),
        h('span', { class: 'en-directo__nota' }, `Alineaciones cerradas. ${mio?.inicio && mio.inicio !== d.previa.inicio ? `La jornada empieza a las 20:00 y tu partido a las ${horaDe(mio.inicio)}` : 'El partido empieza a las 20:00'}: mira el estadio, el tiempo, los místers y la crónica previa.`),
        h('span', { class: 'btn btn--primario btn--compacto' }, icon('newspaper', { size: 16 }), 'Ver la previa'));
    }
    if (!d.directo) return null;
    const mio = d.directo.partidos.find((p) => p.mio);
    return h('a', { class: 'en-directo', href: `#/directo/${encodeURIComponent(d.id)}` },
      h('span', { class: 'en-directo__cabecera' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), `En directo · Jornada ${d.directo.numero}`),
      mio ? h('strong', {}, verMarcadores && mio.golesLocal != null ? `${mio.equipos.local.nombre} ${mio.golesLocal} - ${mio.golesVisitante} ${mio.equipos.visitante.nombre}`
        : `${mio.equipos.local.nombre} - ${mio.equipos.visitante.nombre}`) : h('strong', {}, 'Se está jugando la jornada'),
      h('span', { class: 'en-directo__nota' }, mio?.estado === 'espera' ? `Tu partido empieza a las ${horaDe(mio.inicio)}. Mientras, mira los demás. La clasificación se actualiza al acabar el último.`
        : (d.directo.partidos || []).some((p) => p.estado === 'espera') ? 'La clasificación se actualiza al acabar el último partido.' : 'La clasificación se actualiza al pitido final.'),
      h('span', { class: 'btn btn--primario btn--compacto' }, icon('play', { size: 16 }), 'Ver el directo'));
  }

  /** Antes de enseñar la liga (con la clasificación ya cambiada), pregunta si ver la repetición o el resultado. */
  function pintarPregunta(ultima) {
    const mio = (ultima.partidos || []).find((p) => p.mio);
    render(contenedor, h('div', { class: 'pantalla pantalla--liga' },
      TopBar({ titulo: d.nombre, onVolver, derecha: BotonReglasLiga() }),
      h('section', { class: 'directo__pregunta' },
        Ilustrado('radio', 44),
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

  /** Cabecera de la liga (7 dic, diseño del usuario): escudo, nombre, temporada y jornada, y PREVIA / EN DIRECTO. */
  function CabeceraLiga() {
    const vivo = d.directo ? 'directo' : d.previa ? 'previa' : null;
    const sub = d.estado === 'jugando' ? `Temporada ${d.temporada} · Jornada ${d.jornada} de ${d.total}`
      : d.estado === 'terminada' ? `Temporada ${d.temporada} terminada` : `En inscripción · ${d.equipos} ${d.equipos === 1 ? 'equipo' : 'equipos'}`;
    const escudo = d.escudo ? h('img', { class: 'liga-cabecera__img', src: d.escudo, alt: `Escudo de ${d.nombre}` }) : Ilustrado('users', 64, { clase: 'liga-cabecera__img is-vacio' });
    return h('section', { class: 'liga-cabecera' },
      d.soyCreador ? h('button', { class: 'liga-cabecera__escudo', type: 'button', onclick: cambiarEscudo, 'aria-label': d.escudo ? 'Cambiar el escudo de la liga' : 'Poner escudo a la liga' },
        escudo, h('span', { class: 'liga-cabecera__editar', 'aria-hidden': 'true' }, icon('image', { size: 14 })))
        : h('span', { class: 'liga-cabecera__escudo' }, escudo),
      h('span', { class: 'liga-cabecera__datos' }, h('h2', {}, d.nombre), h('small', {}, sub)),
      vivo ? h('a', { class: ['liga-cabecera__vivo', `is-${vivo}`], href: `#/directo/${encodeURIComponent(d.id)}` },
        vivo === 'directo' ? [h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), 'En directo'] : 'Previa 20:00') : null);
  }

  // Copa de la liga (6 dic): trofeo con el nombre de la liga, cuadro por rondas (miércoles) y calendario con la liga
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaCorta = (f) => { const x = new Date(`${f}T12:00:00Z`); return `${DIAS[x.getUTCDay()]} ${x.getUTCDate()} ${MESES[x.getUTCMonth()]}`; };
  const fechaLarga = (f) => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const sumaDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

  function TrofeoCopa() {
    const nombre = String(d.nombre || '').toUpperCase();
    // Cabe más letra cuanto más corto es el nombre (tamaño en % del ancho del trofeo)
    const tamano = Math.max(3.4, Math.min(8, 72 / Math.max(nombre.length, 1)));
    return h('div', { class: 'copa__trofeo' },
      h('img', { src: '/copa/copa-liga.webp?v=1', alt: `Trofeo de la Copa de ${d.nombre}`, width: 641, height: 900, decoding: 'async' }),
      h('span', { class: 'copa__placa', style: { 'font-size': `${tamano}cqw` }, 'aria-hidden': 'true' }, nombre));
  }

  /** Quién sale de un cruce anterior: «Ganador de A / B». */
  const UNA_RONDA = { Semifinales: 'la semifinal', 'Cuartos de final': 'el cuarto de final', 'Octavos de final': 'el octavo de final', 'Dieciseisavos de final': 'el dieciseisavo' };
  function ganadorDeCruce(rondas, i, k) {
    const c = rondas[i - 1]?.cruces?.[k];
    if (!c) return 'Por decidir';
    if (c.local && c.visitante) return `Ganador de ${c.local.nombre} / ${c.visitante.nombre}`;
    return `Ganador de ${UNA_RONDA[rondas[i - 1].nombre] || 'la ronda'} ${k + 1}`;
  }

  function FilaCruce(r, i, c, rondas) {
    const enlace = r.estado === 'previa' || r.estado === 'directo';
    if (c.jugado && c.partido) return FilaPartido(c.partido, { titulo: `Copa · ${r.nombre}`, fecha: r.fecha });
    const eq = (e, lado) => e || { nombre: ganadorDeCruce(rondas, i, c.de?.[lado === 'local' ? 0 : 1]), escudo: null, porDecidir: true };
    const p = { mio: c.mio, equipos: { local: eq(c.local, 'local'), visitante: eq(c.visitante, 'visitante') } };
    if (c.jugado && c.sinJugar) {
      return h('div', { class: 'fila-partido fila-partido--previa' },
        h('span', { class: ['fila-partido__equipo', c.ganador === 'local' && 'is-gana'] }, escudoCopa(p.equipos.local), h('span', {}, p.equipos.local.nombre)),
        h('span', { class: 'fila-partido__vs' }, 'sin jugar'),
        h('span', { class: ['fila-partido__equipo', 'fila-partido__equipo--visitante', c.ganador === 'visitante' && 'is-gana'] }, h('span', {}, p.equipos.visitante.nombre), escudoCopa(p.equipos.visitante)));
    }
    if (!c.local || !c.visitante) {
      return h('div', { class: ['fila-partido', 'fila-partido--previa', 'fila-partido--incierta', c.mio && 'is-mio'] },
        h('span', { class: 'fila-partido__equipo' }, c.local ? escudoCopa(c.local) : null, h('span', {}, p.equipos.local.nombre)),
        h('span', { class: 'fila-partido__vs' }, 'vs'),
        h('span', { class: 'fila-partido__equipo fila-partido__equipo--visitante' }, h('span', {}, p.equipos.visitante.nombre), c.visitante ? escudoCopa(c.visitante) : null));
    }
    return FilaPrevia(p, enlace ? { insignia: r.estado === 'directo' ? 'live' : 'previa',
      href: `#/directo/${encodeURIComponent(d.id)}/copa-vivo/${encodeURIComponent(c.local.nombre)}` } : {});
  }
  const escudoCopa = (e) => (e.escudo ? Escudo(e.escudo, { tamano: 'sm', etiqueta: `Escudo de ${e.nombre}` }) : EscudoEquipo(e.nombre, { tamano: 'sm' }));

  function RondaCopa(r, i, rondas) {
    const repe = r.estado === 'jugada' ? h('a', { class: 'copa__repe', href: `#/directo/${encodeURIComponent(d.id)}/copa-${r.numero}` }, icon('play', { size: 14 }), 'Repetición') : null;
    return h('section', { class: ['copa__ronda', `is-${r.estado}`] },
      h('header', { class: 'copa__ronda-cabecera' },
        h('div', {}, h('strong', {}, r.nombre), h('small', {}, `${fechaCorta(r.fecha)} · 20:00`)),
        r.estado === 'directo' ? h('span', { class: 'insignia-live' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), 'LIVE')
          : r.estado === 'previa' ? h('span', { class: 'insignia-live is-previa' }, 'PREVIA') : repe),
      r.cruces.length ? h('div', { class: 'jornada__partidos' }, r.cruces.map((c) => FilaCruce(r, i, c, rondas)))
        : h('p', { class: 'texto-suave' }, i === 0 ? 'Los cruces salen en el sorteo.' : 'Se sabrán al jugarse la ronda anterior.'));
  }

  /** Calendario de la temporada: la liga los domingos y la copa los miércoles, con tu rival en cada fecha. */
  // Calendario de la temporada (6 dic, a petición del usuario): lista o calendario mensual; cada fecha abre su partido
  let sorteoLanzado = false;
  let vistaCal = leer('calendario.vista', 'calendario') === 'lista' ? 'lista' : 'calendario';
  let mesCal = null; // 'AAAA-MM' que se enseña en el calendario
  const fechaPartido = (f) => { const t = fechaLarga(f); return `${t.charAt(0).toUpperCase()}${t.slice(1)} · 20:00`; };

  /** Hoja de una fecha sin jugar (o de una jornada que descansaste): tu cruce grande y el resto de partidos. */
  function abrirFecha(ev) {
    abrirHoja({
      titulo: ev.titulo,
      contenido: ({ cerrar }) => {
        const mio = ev.cruces.find((x) => x.mio);
        const grande = (x) => h('div', { class: 'cal-hoja__cara' },
          h('div', { class: 'cal-hoja__equipo' }, x.equipos.local.porDecidir ? icon('help-circle', { size: 40 }) : escudoDe(x.equipos.local, 'lg'), h('strong', {}, x.equipos.local.nombre)),
          h('span', { class: 'cal-hoja__vs' }, 'VS'),
          h('div', { class: 'cal-hoja__equipo' }, x.equipos.visitante.porDecidir ? icon('help-circle', { size: 40 }) : escudoDe(x.equipos.visitante, 'lg'), h('strong', {}, x.equipos.visitante.nombre)));
        return h('div', { class: 'cal-hoja' },
          h('p', { class: 'cal-hoja__fecha' }, icon('calendar-days', { size: 16 }), fechaPartido(ev.fecha)),
          ev.tipo === 'copa' ? h('p', { class: 'cal-hoja__comp' }, icon('trophy', { size: 14 }), `Copa de ${d.nombre} · partido único`) : h('p', { class: 'cal-hoja__comp' }, `Liga · ${ev.titulo}`),
          mio ? grande(mio) : h('p', { class: 'texto-suave' }, ev.nota || 'No juegas esta fecha.'),
          mio ? h('p', { class: 'texto-suave texto-centro' }, mio.mio === 'si-pasas' ? 'Tu cruce si pasas la ronda anterior. Juega en casa el que iba más abajo el día del sorteo.'
            : mio.mio === 'local' ? 'En tu campo' : `En el campo de ${mio.equipos.local.nombre}`) : null,
          ev.enlace ? h('a', { class: 'btn btn--primario', href: ev.enlace, onclick: cerrar }, icon('radio', { size: 18 }), ev.enlaceTexto) : null,
          ev.cruces.length > 1 || (!mio && ev.cruces.length) ? h('section', { class: 'cal-hoja__resto' },
            h('h4', {}, ev.tipo === 'copa' ? 'Toda la ronda' : 'Toda la jornada'),
            h('div', { class: 'jornada__partidos' }, ev.cruces.filter((x) => x !== mio).map((x) => (x.jugado ? FilaPartido(x, { fecha: ev.fecha, jornada: ev.numero, titulo: ev.tipo === 'copa' ? ev.titulo : null }) : FilaPrevia(x))))) : null);
      },
    });
  }

  /** Fechas de la temporada: liga los domingos y copa los miércoles, con lo que hace falta para la fila, la celda y la hoja. */
  function eventosTemporada(c) {
    const out = [];
    for (const j of listaJornadas()) {
      const p = (j.partidos || []).find((x) => x.mio);
      let rival = j.jugada ? 'No jugaste' : 'Descansas';
      let res = null;
      if (p) {
        const otro = p.mio === 'local' ? 'visitante' : 'local';
        rival = `${p.mio === 'local' ? 'vs' : 'en casa de'} ${p.equipos[otro].nombre}`;
        if (j.jugada) {
          const mios = p.mio === 'local' ? p.golesLocal : p.golesVisitante; const suyos = p.mio === 'local' ? p.golesVisitante : p.golesLocal;
          res = { letra: mios > suyos ? 'G' : mios < suyos ? 'P' : 'E', texto: `${mios}-${suyos}` };
        }
      } else if (!j.jugada && !j.descansa) rival = 'Por jugar';
      const vivo = d.directo?.numero === j.numero ? 'directo' : d.previa?.numero === j.numero ? 'previa' : null;
      const ev = { fecha: sumaDias(j.semana, 6), tipo: 'liga', numero: j.numero, etiqueta: `J${j.numero}`, titulo: `Jornada ${j.numero}`, rival, res,
        cruces: (j.partidos || []).map((x) => ({ ...x, jugado: !!j.jugada })), nota: j.descansa ? `Descansa ${j.descansa}.` : null,
        enlace: vivo ? `#/directo/${encodeURIComponent(d.id)}` : null, enlaceTexto: vivo === 'directo' ? 'Ver el directo' : 'Ver la previa' };
      ev.abrir = () => (j.jugada && p ? abrirPartido(p, { jornada: j.numero, fecha: ev.fecha }) : abrirFecha(ev));
      out.push(ev);
    }
    // Mi cruce en cada ronda: el conocido o, si sigo vivo, el que me toca si paso (por el cuadro)
    const miIndice = (i) => {
      const k = c.rondas[i].cruces.findIndex((x) => x.mio);
      if (k >= 0) return k;
      if (i === 0 || c.eliminado || !c.participo) return -1;
      const antes = miIndice(i - 1);
      return antes >= 0 && !c.rondas[i - 1].cruces[antes].jugado ? Math.floor(antes / 2) : -1;
    };
    for (const [i, r] of (c.rondas || []).entries()) {
      let cr = r.cruces.find((x) => x.mio);
      const potencial = !cr && c.sorteada ? miIndice(i) : -1;
      let rival = !c.sorteada ? 'Sorteo pendiente' : c.participo === false ? 'No participas' : 'Eliminado';
      if (potencial >= 0) {
        const x = r.cruces[potencial];
        const yoLocal = c.rondas[i - 1] && miIndice(i - 1) % 2 === 0;
        const otro = yoLocal ? 'visitante' : 'local';
        rival = `Si pasas: vs ${x[otro]?.nombre || ganadorDeCruce(c.rondas, i, x.de?.[yoLocal ? 1 : 0])}`;
      }
      let res = null;
      if (cr) {
        const otro = cr.mio === 'local' ? 'visitante' : 'local';
        rival = cr[otro] ? `${cr.mio === 'local' ? 'vs' : 'en casa de'} ${cr[otro].nombre}` : `vs ${ganadorDeCruce(c.rondas, i, cr.de?.[cr.mio === 'local' ? 1 : 0])}`;
        if (cr.jugado) res = cr.ganador === cr.mio ? { letra: 'G', texto: 'Pasa' } : { letra: 'P', texto: 'Fuera' };
      }
      const eq = (x, k, lado) => x[lado] || { nombre: ganadorDeCruce(c.rondas, i, x.de?.[lado === 'local' ? 0 : 1]), escudo: null, porDecidir: true };
      const cruces = r.cruces.map((x, k) => (x.jugado && x.partido ? { ...x.partido, jugado: true }
        : { mio: x.mio || (k === potencial ? 'si-pasas' : null), jugado: false, equipos: { local: eq(x, k, 'local'), visitante: eq(x, k, 'visitante') } }));
      const enVivo = r.estado === 'previa' || r.estado === 'directo';
      const ev = { fecha: r.fecha, tipo: 'copa', numero: r.numero, etiqueta: { Semifinales: 'Semis', 'Dieciseisavos de final': '1/16' }[r.nombre] || r.nombre.replace(' de final', ''),
        titulo: `Copa · ${r.nombre}`, rival, res, cruces, sinRival: !cr && c.sorteada && (c.eliminado || c.participo === false),
        nota: !c.sorteada ? `Los cruces salen en el sorteo del ${fechaLarga(c.sorteo)}.` : c.eliminado ? 'Ya estás eliminado.' : 'No juegas esta ronda.',
        enlace: enVivo ? `#/directo/${encodeURIComponent(d.id)}/copa-vivo` : null, enlaceTexto: r.estado === 'directo' ? 'Ver el directo' : 'Ver la previa' };
      const mioJugado = cr?.jugado && cr.partido;
      ev.abrir = () => (mioJugado ? abrirPartido(cr.partido, { titulo: ev.titulo, fecha: ev.fecha }) : abrirFecha(ev));
      out.push(ev);
    }
    return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  function CalendarioMes(eventos, hoy) {
    const meses = [...new Set(eventos.map((e) => e.fecha.slice(0, 7)))];
    if (!mesCal || !meses.includes(mesCal)) mesCal = meses.includes(hoy.slice(0, 7)) ? hoy.slice(0, 7) : (eventos.find((e) => e.fecha >= hoy) || eventos[eventos.length - 1]).fecha.slice(0, 7);
    const k = meses.indexOf(mesCal);
    const [y, m] = mesCal.split('-').map(Number);
    const primero = new Date(Date.UTC(y, m - 1, 1));
    const dias = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const hueco = (primero.getUTCDay() + 6) % 7; // lunes primero
    const porDia = new Map(eventos.filter((e) => e.fecha.startsWith(mesCal)).map((e) => [Number(e.fecha.slice(8)), e]));
    const mesTexto = primero.toLocaleDateString('es-ES', { month: 'long', timeZone: 'UTC' });
    const nombreMes = `${mesTexto.charAt(0).toUpperCase()}${mesTexto.slice(1)} ${y}`;
    const celdas = [];
    for (let i = 0; i < hueco; i += 1) celdas.push(h('span', { class: 'cal__celda is-vacia' }));
    for (let dia = 1; dia <= dias; dia += 1) {
      const f = `${mesCal}-${String(dia).padStart(2, '0')}`;
      const e = porDia.get(dia);
      const clases = ['cal__celda', f === hoy && 'is-hoy', f < hoy && 'is-pasada'];
      if (!e) { celdas.push(h('span', { class: clases }, h('span', { class: 'cal__dia' }, String(dia)))); continue; }
      celdas.push(h('button', { class: [...clases, 'is-partido', `is-${e.tipo}`, e.res && `res-${e.res.letra}`], type: 'button', onclick: e.abrir,
        'aria-label': `${e.titulo}, ${fechaLarga(e.fecha)}: ${e.rival}${e.res ? ` (${e.res.texto})` : ''}` },
        h('span', { class: 'cal__dia' }, String(dia)),
        h('span', { class: ['copa__chip', `is-${e.tipo}`] }, e.tipo === 'copa' ? icon('trophy', { size: 10 }) : null, e.tipo === 'copa' ? ({ Octavos: '1/8', Cuartos: '1/4', Semis: 'Semi', '1/16': '1/16' }[e.etiqueta] || e.etiqueta) : e.etiqueta),
        e.res ? h('span', { class: ['cal__res', `is-${e.res.letra}`] }, e.res.letra === 'G' && e.tipo === 'copa' ? '✓' : e.res.letra === 'P' && e.tipo === 'copa' ? '✗' : e.res.texto)
          : e.enlace ? h('span', { class: 'directo__punto', 'aria-hidden': 'true' }) : null));
    }
    const mover = (n) => { mesCal = meses[k + n]; pintar(); };
    return h('div', { class: 'cal' },
      h('div', { class: 'cal__cabecera' },
        h('button', { class: 'icono-btn icono-btn--plano', type: 'button', 'aria-label': 'Mes anterior', disabled: k <= 0, onclick: () => mover(-1) }, icon('chevron-left', { size: 20 })),
        h('strong', { class: 'cal__mes' }, nombreMes),
        h('button', { class: 'icono-btn icono-btn--plano', type: 'button', 'aria-label': 'Mes siguiente', disabled: k >= meses.length - 1, onclick: () => mover(1) }, icon('chevron-right', { size: 20 }))),
      h('div', { class: 'cal__semana', 'aria-hidden': 'true' }, ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => h('span', {}, x))),
      h('div', { class: 'cal__rejilla' }, celdas),
      h('p', { class: 'cal__leyenda texto-suave' }, h('span', { class: 'copa__chip is-liga' }, 'J'), ' liga (domingo) · ',
        ...(eventos.some((e) => e.tipo === 'copa') ? [h('span', { class: 'copa__chip is-copa' }, icon('trophy', { size: 10 })), ' copa (miércoles) · '] : []), 'toca un partido para verlo'));
  }

  function CalendarioTemporada(c) {
    const eventos = eventosTemporada(c);
    if (!eventos.length) return null;
    const hoy = new Date().toISOString().slice(0, 10);
    const cambiar = (v) => { vistaCal = v; guardar('calendario.vista', v); pintar(); };
    return h('section', { class: 'mi-calendario copa__calendario' },
      h('div', { class: 'cal__titulo' },
        h('h3', { class: 'mi-calendario__titulo' }, icon('calendar-days', { size: 18 }), 'Calendario de la temporada'),
        h('div', { class: 'tabs cal__vista', role: 'tablist', 'aria-label': 'Ver como' },
          ...[['calendario', 'calendar-days', 'Calendario'], ['lista', 'list', 'Lista']].map(([v, ic, t]) => h('button', {
            class: ['tab', vistaCal === v && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': String(vistaCal === v), 'aria-label': t, onclick: () => cambiar(v),
          }, icon(ic, { size: 16 }))))),
      h('p', { class: 'texto-suave copa__nota' }, c.rondas?.length ? 'Liga los domingos y copa los miércoles, a las 20:00.' : 'La liga se juega los domingos a las 20:00.'),
      vistaCal === 'calendario' ? CalendarioMes(eventos, hoy)
        : h('ul', {}, eventos.map((f) => h('li', {}, h('button', { class: ['mi-calendario__fila', `is-${f.tipo}`, f.fecha < hoy && 'is-pasada'], type: 'button', onclick: f.abrir },
          h('span', { class: ['copa__chip', `is-${f.tipo}`] }, f.tipo === 'copa' ? icon('trophy', { size: 12 }) : null, f.etiqueta),
          h('span', { class: 'mi-calendario__fecha' }, fechaCorta(f.fecha)),
          h('span', { class: 'mi-calendario__rival' }, f.rival),
          f.res ? h('span', { class: ['mi-calendario__resultado', `is-${f.res.letra}`] }, f.tipo === 'copa' ? f.res.texto : `${f.res.texto} ${f.res.letra}`)
            : h('span', { class: 'mi-calendario__pendiente' }, f.fecha >= hoy && !f.sinRival ? 'por jugar' : ''))))));
  }

  /** Los equipos de la copa con su escudo (los invitados, con el suyo inventado) y cómo va cada uno. */
  function Participantes(c) {
    const lista = c.participantes || [];
    if (!lista.length) return null;
    return h('div', { class: 'copa__equipos' },
      h('h4', {}, `${lista.length} equipos`, lista.some((e) => e.invitado) ? h('span', { class: 'copa__leyenda' }, h('i', { class: 'copa__muestra' }), 'invitados') : null),
      h('ul', {}, lista.map((e) => h('li', { class: ['copa__equipo', e.soyYo && 'is-yo', e.eliminado && 'is-fuera', e.campeon && 'is-campeon', e.invitado && 'is-invitado'], title: `${e.nombre}${e.invitado ? ' · invitado' : ''}${e.eliminado ? ' · eliminado' : ''}` },
        escudoDe(e, 'sm'),
        h('span', { class: 'copa__equipo-nombre' }, e.soyYo ? `${e.nombre} (tú)` : e.nombre),
        e.campeon ? icon('trophy', { size: 14 }) : null))));
  }

  function Copa() {
    const c = d.copa || { disponible: false, motivo: 'sin_temporada' };
    const cabecera = h('div', { class: 'copa__cabecera' }, TrofeoCopa(), h('h3', { class: 'copa__titulo' }, c.nombre || `Copa de ${d.nombre}`));
    if (!c.disponible) {
      return h('section', { class: 'copa' }, cabecera,
        h('p', { class: 'texto-suave' }, c.motivo === 'corta'
          ? `La copa se juega en temporadas de ${c.minimo} jornadas o más: con pocos equipos no hay hueco para las eliminatorias.`
          : 'La copa se sortea durante la temporada. Cuando el creador empiece una, aquí verás el cuadro y las fechas.'));
    }
    const campeon = c.campeon ? h('div', { class: 'copa__campeon' }, Ilustrado('trophy', 22),
      h('div', {}, h('small', {}, 'Campeón'), h('strong', {}, c.campeon.soyYo ? `${c.campeon.nombre} (tú)` : c.campeon.nombre))) : null;
    const info = !c.sorteada
      ? h('p', { class: 'copa__info' }, h('strong', {}, `Sorteo: ${fechaLarga(c.sorteo)}`),
        h('br'), `${c.equipos} equipos de la liga${c.invitados ? ` y ${c.invitados} ${c.invitados === 1 ? 'invitado' : 'invitados'} de fuera` : ''}, a partido único. `
        + 'El sorteo deja hecho todo el cuadro y juega en casa el que vaya más abajo en la clasificación ese día.')
      : h('p', { class: 'copa__info texto-suave' }, `${c.equipos} equipos de la liga${c.invitados ? ` y ${c.invitados} invitados` : ''} · partido único · en casa el que iba más abajo el día del sorteo`);
    // Sorteo en animación (6 dic): sale solo la primera vez que se entra tras el sorteo; luego, con el botón
    const claveSorteo = `${d.id}|${c.sorteo}`;
    const verSorteo = () => abrirSorteo({ nombre: c.nombre, ronda: c.rondas[0].nombre, cruces: c.rondas[0].cruces.filter((x) => x.local && x.visitante),
      onFin: () => { const v = leer('sorteos.vistos', {}) || {}; v[claveSorteo] = true; guardar('sorteos.vistos', v); } });
    if (c.sorteada && !(leer('sorteos.vistos', {}) || {})[claveSorteo] && !sorteoLanzado) { sorteoLanzado = true; setTimeout(verSorteo, 400); }
    return h('div', { class: 'copa-pagina' },
      h('section', { class: 'copa' }, cabecera, campeon, info, Participantes(c),
        c.sorteada ? h('button', { class: 'btn btn--secundario btn--compacto copa__ver-sorteo', type: 'button', onclick: verSorteo }, icon('play', { size: 16 }), 'Ver el sorteo') : null),
      h('div', { class: 'copa__rondas' }, c.rondas.map((r, i) => RondaCopa(r, i, c.rondas))),
      CalendarioTemporada(c));
  }

  function pintar() {
    const tab = (clave, texto) => h('button', { class: ['tab', pestana === clave && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': pestana === clave ? 'true' : 'false', onclick: () => { pestana = clave; pintar(); } }, texto);
    // 7 dic: logo de Futrack en el centro de la barra (opción A elegida por el usuario); el título queda para lectores de pantalla
    const barra = TopBar({ titulo: d.nombre, onVolver, derecha: BotonReglasLiga() });
    barra.append(h('img', { class: 'topbar__logo', src: '/logo-futrack.webp', alt: '', 'aria-hidden': 'true', decoding: 'async', draggable: 'false' }));
    render(contenedor, h('div', { class: 'pantalla pantalla--liga' },
      barra,
      CabeceraLiga(),
      CopaHoy(),
      EnDirecto(),
      Temporada(),
      // El vestuario (moral y charla) está en Mi equipo desde el 4 dic; aquí, solo un aviso si hay charla pendiente
      d.charla && !d.charla.elegida ? h('button', { class: 'aviso-fichajes aviso-charla', type: 'button', onclick: () => { window.location.hash = '#/equipo/liga'; } },
        h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, Ilustrado('megaphone', 22)),
        h('span', {}, h('strong', {}, 'Charla pendiente con el vestuario'), h('small', {}, 'Está en Mi equipo › Liga, en «Vestuario»')),
        icon('chevron-right', { size: 20 })) : null,
      h('div', { class: 'tabs tabs--4 liga-tabs', role: 'tablist' }, tab('clasificacion', 'Clasificación'), tab('jornadas', 'Jornadas'), tab('retos', 'Duelo'), tab('copa', 'Copa')),
      pestana === 'clasificacion' ? TuEquipo() : null,
      pestana === 'clasificacion' ? Clasificacion() : pestana === 'retos' ? Duelo() : pestana === 'copa' ? Copa() : Jornadas(),
      pestana === 'copa' ? null : Trofeos(),
      pestana === 'copa' ? null : Palmares(),
      TarjetaCodigo(d),
      d.soyCreador && d.clasificacion.some((x) => x.ref)
        ? h('button', { class: 'btn btn--secundario btn--compacto liga__quitar', type: 'button', onclick: quitarEquipos }, icon('users', { size: 18 }), 'Quitar un equipo')
        : null,
      TarjetaReglasLiga()));
    // Titulares de los partidos de la jornada que se mira (los que falten se escriben ahora, una vez para todos)
    const j = pestana === 'jornadas' ? listaJornadas()[jornadaVista] : null;
    if (j?.jugada) rellenarTitulares(contenedor, d.id, j.semana);
  }

  async function cargar() {
    render(contenedor, LoadingState());
    try {
      d = await api.liga(id);
      recibida = Date.now();
      jornadaVista = jornadaInicial();
      const ultima = d.jornadas[d.jornadas.length - 1];
      if (!d.directo && ultima && recienJugada(ultima.semana) && !yaVista(d.id, ultima.semana)) { pintarPregunta(ultima); return; }
      pintar();
      sondear();
    } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  alVolver(() => sondear(true), enLiga);
  cargar();
}
