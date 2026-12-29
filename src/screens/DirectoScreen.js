// Jornada en directo (#/directo/<liga>) y repetición (#/directo/<liga>/<jornada>). 3 dic 2026.
// Desde el 5 dic, de 19:00 a 20:00 es la previa: cara a cara, estadio, tiempo, público, crónica previa, claves y
// alineaciones, con la cuenta atrás; al llegar a cero, «¡Comienza el partido!» y empieza el directo.
// El domingo a las 20:00 la jornada se juega en 5 minutos reales (DURACION_DIRECTO, 3,3 s por minuto de partido),
// igual para todos. En directo el servidor solo manda lo que ha pasado hasta el minuto en curso: se pregunta cada
// SONDEO ms y el reloj corre en el móvil entre medias (desde el 20 dic manda unos minutos por delante, que el móvil
// enseña al llegar su minuto, y el partido entero cerca del final). Terminada, se puede ver la repetición entera (×1, ×2, ×4) o
// saltar al final. La repetición es de un solo partido (23 dic): el elegido, sin los goles ni los marcadores de los
// demás; los otros se eligen antes de empezar o al acabar, siempre sin su resultado. Cuando alguien ve el final, la jornada queda vista (jornadaVista) y la liga ya no la tapa.
// Partidos escalonados (13 dic, desde la jornada del 13 dic): cada partido de la jornada empieza cuando ha acabado el
// anterior (20:00, 20:06…; `inicio` de cada partido). El reloj de cada uno corre desde su `inicio`; el que aún no ha
// empezado se ve como su previa con su cuenta atrás. Sin un partido pedido, la pantalla «sigue la jornada»: salta al
// partido que empieza; al tocar otro en el carrusel, se queda en ese.
import { RecorteCronica } from '../components/Cronica.js';
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { leer, guardar } from '../lib/storage.js';
import * as api from '../api/index.js';
import { TarjetaVestuario } from '../components/Vestuario.js';
import { climaPorId, nombreEstadioDe } from '../logica/condiciones.js';
import { TopBar } from '../components/TopBar.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { escudoDe, nombreDe, Puesto, Goleadores, filaHecho, eventosDe, Estadisticas, Alineaciones, AlineacionesPrevia, abrirPartido, textoDesempate, TandaPenaltis } from '../components/Partido.js';
import { DURACION_DIRECTO, duracionRealDe, horaDe, minutoTranscurrido } from '../logica/equipo.js';
import { CaraACara, DatosPartido, CronicaPrevia, ClavesPartido, textoCuenta } from '../components/Previa.js';
import { rotulo } from '../components/Rotulo.js';
import { miles } from '../components/CondicionesPartido.js';
import { precargarIconosRotulo, IconoPartido, Ilustrado } from '../components/IconoPartido.js';
import { prepararAudio, sonidoActivo, ponerSonido } from '../lib/sonidos.js';
import { prepararNarrador, jugadaMarcador, ocasionDe, ocasionPrincipal, narrarOcasion, narrarIntro, narrarCuna, finalApretado, narrarUltimo } from '../lib/narrador.js';
import { compartir } from '../lib/share.js';
import { conLimite, esperaSondeo, alVolver } from '../lib/sondeo.js';
import { Toast } from '../components/Toast.js';

const SONDEO = 5000; // 8000 del 20 al 24 dic, por la transferencia de Neon; además, justo tras cada inicio y cada final
const REINTENTO = 2000; // tras un fallo de red
const MS_MINUTO = (DURACION_DIRECTO * 1000) / 90;
/** Día de Madrid (AAAA-MM-DD) de un instante. */
const diaDe = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const INTRO_ANTES = 12000; // la intro hablada del narrador suena a falta de 12 s para el pitido

/** Jornada de una liga ya vista (en directo, en la repetición o al elegir «ver el resultado»). */
export const jornadaVista = (ligaId, semana) => (leer('futrack.jornadasVistas', {}) || {})[ligaId] >= semana;
export function marcarVista(ligaId, semana) {
  const v = leer('futrack.jornadasVistas', {}) || {};
  if (!(v[ligaId] >= semana)) { v[ligaId] = semana; guardar('futrack.jornadasVistas', v); }
}

/** Botón para silenciar el pitido y el gol (se recuerda en este móvil). */
export function BotonSonido() {
  const b = h('button', { type: 'button', class: ['directo__sonido', sonidoActivo() && 'is-activo'], 'aria-pressed': String(sonidoActivo()),
    'aria-label': sonidoActivo() ? 'Silenciar el pitido y los goles' : 'Activar el sonido', onclick: () => {
      ponerSonido(!sonidoActivo());
      b.replaceWith(BotonSonido());
    } }, icon(sonidoActivo() ? 'volume-2' : 'volume-x', { size: 18 }));
  return b;
}

/** El partido tal como iba en el minuto `m` (en la repetición se recorta en el móvil, con el partido entero). */
export function hastaMinuto(p, m) {
  const goles = (p.goles || []).filter((g) => g.minuto <= m);
  const hechos = (p.hechos || []).filter((x) => x.minuto <= m);
  const de = (lado, tipos) => hechos.filter((x) => x.equipo === lado && tipos.includes(x.tipo)).length;
  const gl = goles.filter((g) => g.equipo === 'local').length; const gv = goles.length - gl;
  const aPuerta = (lado) => hechos.filter((x) => x.equipo === lado && (x.tipo === 'parada' || ((x.tipo === 'penalti' || x.tipo === 'falta_directa') && x.resultado === 'parada'))).length;
  const e = p.estadisticas;
  return {
    ...p, goles, hechos, golesLocal: gl, golesVisitante: gv, penaltis: undefined, ganador: undefined, prorroga: m >= 90 ? p.prorroga : undefined,
    estadisticas: e ? {
      posesion: e.posesion,
      tiros: [gl + de('local', ['parada', 'palo', 'fuera', 'penalti', 'falta_directa', 'tiro_bloqueado']), gv + de('visitante', ['parada', 'palo', 'fuera', 'penalti', 'falta_directa', 'tiro_bloqueado'])],
      aPuerta: [gl + aPuerta('local'), gv + aPuerta('visitante')],
      ...(e.faltas ? { faltas: e.faltas.map((n) => Math.round((n * m) / 90)) } : {}),
      // Con los córners narrados (partidos de 11, desde el 12 dic) se cuentan los que ya han pasado
      ...(e.corners ? { corners: (p.hechos || []).some((x) => x.tipo === 'corner')
        ? ['local', 'visitante'].map((l) => de(l, ['corner']) + goles.filter((g) => g.equipo === l && g.jugada === 'corner').length)
        : e.corners.map((n) => Math.round((n * m) / 90)) } : {}),
      tarjetas: [de('local', ['amarilla', 'roja']), de('visitante', ['amarilla', 'roja'])],
    } : null,
  };
}

export function DirectoScreen({ contenedor, ligaId, numero = null, partido = null, copa = false, amistoso = false, onVolver }) {
  let d = null;            // respuesta del servidor
  let modo = null;         // 'previa' | 'directo' | 'pregunta' | 'repeticion' | 'final'
  let elegido = 0;         // partido que se ve en grande
  let velocidad = 1;
  let deRepeticion = false; // se está viendo (o se acaba de ver) la repetición de un partido: nada de los demás
  let minutoRepe = 0;      // minuto de la repetición (decimal)
  let desfase = 0;         // reloj del servidor − reloj del móvil
  let ultimoTic = 0;
  const cunas = new Set(); // partidos (índice) con la cuña del descanso ya dicha
  const ultimos = new Set(); // partidos (índice) con la frase de los últimos minutos ya dicha
  let pausaHasta = 0; // la repetición no avanza hasta esta hora (cuña del descanso)
  let vistos = new Set();  // eventos ya enseñados (para celebrar los goles nuevos)
  let temporizador = null;
  let sondeo = null;
  let variasLigas = false; // hoy juega en más de una liga
  let seguir = !partido;   // salta solo al partido que empieza (hasta que se toque otro)
  const iniciados = new Set(); const finales = new Set(); // rótulos INICIO y FINAL ya enseñados, por partido
  const introducidos = new Set(); // partidos con la intro hablada ya dicha (14 dic)
  /** Intro hablada del narrador unos 12 s antes del pitido del partido que se mira (una vez por partido). */
  function quizaIntro(p = actual()) {
    if (!p?.previa) return;
    const k = `${p.equipos?.local?.nombre}|${p.equipos?.visitante?.nombre}`;
    const f = faltan(p);
    if (introducidos.has(k) || f > INTRO_ANTES || f < 3000) return;
    introducidos.add(k);
    narrarIntro(p.previa);
  }

  const vivo = () => contenedor.isConnected;
  const parar = () => { clearInterval(temporizador); clearTimeout(sondeo); temporizador = null; sondeo = null; };
  // Copa (6 dic): ronda del miércoles, hasta 120' si algún partido va a la prórroga; se marca vista aparte de la liga
  // La repetición es de un solo partido: dura lo que duró ese
  const dur = () => (deRepeticion ? actual()?.duracion : d?.duracion) || 90;
  const titulo = () => (d.rotulo ? d.rotulo.replace(/^Copa · /, '') : `Jornada ${d.numero}${d.total ? ` de ${d.total}` : ''}`);
  const claveVista = () => (copa ? `${d.liga.id}:copa` : d.liga.id); // el amistoso, por su liga «amistoso»
  const pedir = (n, opciones = {}) => api.directo(ligaId, n, { ...opciones, copa, amistoso });
  const claveEvento = (p, x) => `${p.equipos.local.nombre}|${x.tipo}|${x.minuto}|${x.autor || x.entra || ''}`;

  const ahoraSrv = () => Date.now() + desfase;
  const inicioDe = (p) => p?.inicio ?? d.inicio;
  const horaP = (p) => horaDe(inicioDe(p));
  const actual = () => d.partidos[elegido] || d.partidos[0];
  /** Tarjeta-botón del siguiente partido de la jornada: hora, los dos escudos y nombres, y «Ver el siguiente partido». */
  const SiguientePartido = (q, ir) => {
    const vivo = estadoDe(q) === 'vivo';
    return h('button', { class: 'directo__siguiente', type: 'button', onclick: ir },
      h('span', { class: 'directo__siguiente-cab' }, icon(vivo ? 'radio' : 'clock', { size: 15 }),
        vivo ? `Siguiente partido · en juego, ${minutoDe(q)}'` : `Siguiente partido · ${horaP(q)}`),
      h('span', { class: 'directo__siguiente-equipos' },
        h('span', { class: 'directo__siguiente-equipo' }, escudoDe(q.equipos.local, 'sm'), h('strong', {}, nombreDe(q, 'local'))),
        h('span', { class: 'directo__siguiente-vs' }, 'VS'),
        h('span', { class: 'directo__siguiente-equipo directo__siguiente-equipo--visitante' }, h('strong', {}, nombreDe(q, 'visitante')), escudoDe(q.equipos.visitante, 'sm'))),
      h('span', { class: 'directo__siguiente-ir' }, icon('skip-forward', { size: 18 }), 'Ver el siguiente partido'));
  };
  /**
   * espera | vivo | final de un partido. En directo, por su reloj; «final» solo cuando el servidor ya lo da por acabado
   * (así el marcador final llega entero). Sin `estado` del servidor (copa), como antes: vivo hasta el final de la jornada.
   */
  function estadoDe(p) {
    if (modo === 'final' || modo === 'pregunta') return 'final';
    if (modo === 'repeticion') return 'vivo';
    if (modo === 'previa') return 'espera';
    const t = ahoraSrv(); const i = inicioDe(p);
    if (t < i) return 'espera';
    // 20 dic: con el partido entero ya recibido (`completo`), el final llega con el reloj, no con el siguiente sondeo
    return p.estado === 'final' || (p.completo && p.fin && t >= p.fin) ? 'final' : 'vivo';
  }
  /** Minuto de un partido (cada uno con su reloj). */
  function minutoDe(p) {
    if (modo === 'final') return dur();
    if (modo === 'repeticion') return Math.min(dur(), Math.floor(minutoRepe));
    if (modo === 'directo' && p && estadoDe(p) === 'final') return dur();
    return minutoTranscurrido(ahoraSrv() - inicioDe(p), d?.descanso || 0, dur());
  }
  /** Minuto que se enseña ahora (el del partido que se ve). */
  const minutoActual = () => minutoDe(actual());
  /** Partidos tal como van en el minuto en curso. */
  function partidosAhora() {
    const m = minutoActual();
    if (modo === 'final') return d.partidos;
    // En directo el servidor manda unos minutos por delante (20 dic): cada partido se recorta a su minuto
    if (modo === 'directo') return d.partidos.map((p) => (estadoDe(p) === 'final' ? p : { ...hastaMinuto(p, minutoDe(p)), mvp: null, resumen: null }));
    return d.partidos.map((p) => hastaMinuto(p, m));
  }

  // Rótulos del directo (6 dic, diseño del usuario): INICIO, GOL y FINAL cruzando la pantalla, con pitido y red
  function celebrar(p, x) {
    const goles = p.goles || [];
    let i = goles.findIndex((g) => g.equipo === x.equipo && g.marcador === x.marcador);
    if (i < 0) i = goles.findIndex((g) => g.equipo === x.equipo && g.minuto === x.minuto && g.autor === x.autor);
    rotulo('gol', { detalle: `${x.autor} · ${nombreDe(p, x.equipo)} · ${x.marcador}`, mio: !!p.mio && x.equipo === p.mio, voz: jugadaMarcador(goles, i) });
  }
  /** INICIO del partido que se ve (una vez por partido). */
  function rotuloInicio() {
    if (iniciados.has(elegido)) return;
    iniciados.add(elegido);
    const p = actual();
    rotulo('inicio', { detalle: p ? `${p.equipos.local.nombre} - ${p.equipos.visitante.nombre}` : '' });
  }
  /** FINAL del partido que se ve (una vez por partido), con el marcador. */
  function rotuloFinal() {
    if (finales.has(elegido)) return;
    finales.add(elegido);
    const p = actual();
    rotulo('final', { detalle: p ? `${p.equipos.local.nombre} ${p.golesLocal}-${p.golesVisitante} ${p.equipos.visitante.nombre}${p.penaltis ? ` (${p.penaltis.local}-${p.penaltis.visitante} pen.)` : ''}` : '' });
  }
  // ── Compartir el partido que se ve (6 dic, a petición del usuario) ──
  // El enlace /p/<liga>/<jornada>/<local>/<visitante> (api/partido.js) lleva la imagen con los dos escudos y
  // «Previa» / «En directo» y abre este mismo partido; nunca lleva el marcador.
  function enlacePartido(p) {
    return p?.claves ? `${window.location.origin}/p/${encodeURIComponent(d.liga.id)}/${copa ? 'c' : ''}${d.numero}/${p.claves.local}/${p.claves.visitante}` : null;
  }
  async function compartirPartido() {
    const p = actual();
    const url = enlacePartido(p) || window.location.href;
    const est = estadoDe(p);
    const que = modo === 'previa' || (modo === 'directo' && est === 'espera') ? `Previa${copa ? ` · ${d.rotulo}` : ` · ${horaP(p)}`}`
      : !d.terminado && !numero && est === 'vivo' ? `🔴 En directo${copa ? ` · ${d.rotulo}` : ''}` : titulo();
    const r = await compartir(`${que}: ${p.equipos.local.nombre} - ${p.equipos.visitante.nombre} (${d.liga.nombre})\n${url}`);
    if (r === 'copiado') Toast('Enlace del partido copiado.');
  }
  /** La URL de la pestaña dice qué partido se ve, para que copiarla o recargar lleve a ese mismo. */
  function fijarHash() {
    const p = d?.partidos?.[elegido];
    if (!p) return;
    if (amistoso) return; // solo hay uno: su dirección no cambia
    const h2 = `#/directo/${encodeURIComponent(d.liga.id)}/${copa ? 'copa-' : ''}${numero ? d.numero : 'vivo'}/${encodeURIComponent(p.equipos.local.nombre)}`;
    if (window.location.hash !== h2) history.replaceState(null, '', h2);
  }
  const Acciones = () => h('div', { class: 'directo__acciones' },
    amistoso ? null : h('button', { type: 'button', class: 'directo__sonido', 'aria-label': 'Compartir este partido', onclick: compartirPartido }, icon('share-2', { size: 18 })),
    BotonSonido());

  /** Título de la pantalla: qué se está viendo; debajo, la liga y la jornada. */
  const Cabecera = (texto) => [
    TopBar({ titulo: texto, onVolver: () => { parar(); onVolver(); }, derecha: Acciones() }),
    h('p', { class: 'directo__liga' }, amistoso ? 'Amistoso del viernes' : copa ? `Copa de ${d.liga.nombre} · ${titulo()}` : `${d.liga.nombre} · ${titulo()}`),
    // Quien juega hoy en varias ligas puede seguirlas todas en una página (#/directo)
    variasLigas && (modo === 'previa' || modo === 'directo') ? h('a', { class: 'directo__todas', href: '#/directo' }, icon('layers', { size: 16 }), 'Seguir todas mis ligas a la vez') : null];

  function Marcador(p, m) {
    const pct = Math.min(100, (m / dur()) * 100);
    // En la copa, el partido que no fue a la prórroga ya ha acabado mientras los demás la juegan
    const acabado = modo === 'final' || estadoDe(p) === 'final' || (dur() > 90 && m > 90 && (p.duracion || 90) <= 90);
    const etiqueta = acabado ? 'Final' : m >= 45 && m < 46 ? 'Descanso' : m >= 90 && p.prorroga && m < 91 ? 'Prórroga' : `${m}'`;
    const desempate = acabado ? textoDesempate(p) : m > 90 && p.prorroga ? 'Prórroga' : null;
    const enVivo = modo === 'directo' && !acabado;
    const clima = p.condiciones ? climaPorId(p.condiciones.clima).nombre.toLowerCase() : null;
    return h('section', { class: ['directo__marcador', enVivo ? 'is-vivo' : modo === 'repeticion' ? 'is-repe' : 'is-final'] },
      h('div', { class: 'directo__equipos' },
        h('div', { class: 'directo__equipo' }, escudoDe(p.equipos.local, 'lg'), h('strong', {}, nombreDe(p, 'local')), Puesto(p, 'local')),
        h('div', { class: 'directo__centro' },
          h('div', { class: 'directo__estado' },
            enVivo ? h('span', { class: 'directo__chapa' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), 'En directo')
              : modo === 'repeticion' ? h('span', { class: 'directo__chapa' }, icon('play', { size: 13, fill: true }), 'Repetición') : null,
            h('span', { class: 'directo__reloj', 'aria-live': 'off' }, etiqueta)),
          h('span', { class: 'directo__goles', 'aria-label': `${p.golesLocal} a ${p.golesVisitante}` }, `${p.golesLocal} - ${p.golesVisitante}`),
          desempate ? h('p', { class: 'directo__desempate' }, desempate) : null),
        h('div', { class: 'directo__equipo' }, escudoDe(p.equipos.visitante, 'lg'), h('strong', {}, nombreDe(p, 'visitante')), Puesto(p, 'visitante'))),
      p.goles.length ? h('div', { class: 'directo__goleadores' }, Goleadores(p, 'local'), Goleadores(p, 'visitante')) : null,
      clima ? h('p', { class: 'directo__sede' }, IconoPartido('estadio', { perezoso: false }),
        [nombreEstadioDe(p.condiciones, p.equipos.local?.nombre), clima, p.previa?.espectadores ? `${miles(p.previa.espectadores.total)} espectadores` : null].filter(Boolean).join(' · ')) : null,
      h('div', { class: 'directo__tiempo', 'aria-hidden': 'true' },
        h('div', { class: 'directo__barra' }, h('span', { style: { width: `${pct}%` } }), h('i', { style: { left: `${(45 / dur()) * 100}%` } })),
        p.goles.map((g) => h('img', { class: 'directo__barra-gol', src: '/sellos/balon.webp', alt: '', style: { left: `${Math.min(100, (g.minuto / dur()) * 100)}%` } })),
        [0, 45, 90, ...(dur() > 90 ? [dur()] : [])].map((n) => h('small', { style: { left: `${(n / dur()) * 100}%` } }, `${n}'`, n === 45 ? h('em', {}, 'Descanso') : null))));
  }

  /** Posesión, tiros y córners a la vista; el resto, en Estadísticas. */
  function MiniEstadisticas(p) {
    const e = p.estadisticas;
    if (!e) return null;
    const mini = (img, texto, valor) => h('li', {}, img, h('p', {}, h('small', {}, texto), h('b', {}, valor)));
    return h('ul', { class: 'directo__mini' },
      mini(h('img', { src: '/sellos/balon.webp', alt: '' }), 'Posesión', e.posesion.map((n) => `${n}%`).join(' - ')),
      mini(IconoPartido('bota', { perezoso: false }), 'Tiros', e.tiros.join(' - ')),
      e.corners ? mini(IconoPartido('corner', { perezoso: false }), 'Córners', e.corners.join(' - ')) : null);
  }

  function Controles() {
    if (modo !== 'repeticion') return null;
    return h('div', { class: 'directo__controles' },
      h('small', { id: 'velocidad-repe' }, 'Velocidad'),
      h('div', { class: 'directo__velocidad', role: 'radiogroup', 'aria-labelledby': 'velocidad-repe' }, [1, 2, 4].map((v) => h('button', {
        class: velocidad === v && 'is-activa', type: 'button', role: 'radio', 'aria-checked': String(velocidad === v),
        onclick: () => { velocidad = v; pintar(); },
      }, `×${v}`))),
      h('button', { class: 'directo__saltar', type: 'button', onclick: () => alFinal() }, icon('skip-forward', { size: 18, fill: true }), 'Saltar al final'));
  }

  // Lo que pasa en el partido: las últimas líneas y un botón para verlas todas
  const LINEAS = 6;
  let verTodo = false;
  let lineasVistas = new Set(); // las ya pintadas no vuelven a entrar con animación
  function Eventos(p, m, acabado) {
    const eventos = eventosDe(p).slice().reverse();
    const lista = verTodo ? eventos : eventos.slice(0, LINEAS);
    const antesDe = lineasVistas; lineasVistas = new Set(eventos.map((x) => claveEvento(p, x)));
    const mismo = eventos.some((x) => antesDe.has(claveEvento(p, x)));
    return h('section', { class: 'partido-seccion directo__eventos' }, h('h3', {}, acabado ? 'Lo que pasó' : 'Lo que está pasando'),
      modo === 'final' && p.penaltis ? h('ol', { class: 'cronologia cronologia--directo' }, TandaPenaltis(p)) : null,
      lista.length ? h('ol', { class: 'cronologia cronologia--directo' }, lista.map((x) => {
        const li = filaHecho(p, x, { ilustrado: true });
        if (mismo && !antesDe.has(claveEvento(p, x))) li.classList.add('is-nuevo');
        return li;
      })) : h('p', { class: 'texto-suave' }, acabado ? 'Sin ocasiones claras.' : m === 0 ? 'Rueda el balón…' : 'De momento, sin ocasiones claras.'),
      eventos.length > LINEAS ? h('button', { class: 'directo__ver-todo', type: 'button', onclick: () => { verTodo = !verTodo; pintar(); } },
        verTodo ? 'Ver menos' : `Ver todo (${eventos.length})`, icon(verTodo ? 'chevron-up' : 'chevron-down', { size: 18 })) : null);
  }

  // La pantalla se repinta entera cada minuto de partido: las piezas pesadas (caras, previa) se reutilizan mientras no
  // cambie su clave, para que no parpadeen ni se cierre lo que esté abierto.
  const fijas = new Map(); // hueco → { clave, nodo }
  function fija(hueco, clave, crear) {
    const ya = fijas.get(hueco);
    if (ya?.clave === clave) return ya.nodo;
    const nodo = crear();
    fijas.set(hueco, { clave, nodo });
    return nodo;
  }

  /** ¿Los partidos de esta jornada empiezan a distintas horas? */
  const escalonada = () => new Set(d.partidos.map(inicioDe)).size > 1;
  /** Tarjeta de un partido en el carrusel: estado u hora, escudos y marcador (o VS). */
  const TarjetaPartido = (p, i, { estado, marcador, enJuego = false, alTocar }) => h('li', {}, h('button', {
    class: ['directo__otro', i === elegido && 'is-actual', p.mio && 'is-mio', enJuego && 'is-vivo'], type: 'button', 'aria-pressed': String(i === elegido),
    'aria-label': `${p.equipos.local.nombre} contra ${p.equipos.visitante.nombre}, ${estado || ''} ${marcador}`,
    onclick: () => { elegido = i; seguir = false; fijarHash(); alTocar(); },
  }, h('span', { class: 'directo__otro-estado' }, estado || (p.mio ? 'Tu partido' : '\u00a0')),
  h('span', { class: 'directo__otro-escudos' }, escudoDe(p.equipos.local, 'sm'), escudoDe(p.equipos.visitante, 'sm')),
  h('b', {}, marcador),
  h('small', {}, p.equipos.local.nombre), h('small', {}, p.equipos.visitante.nombre)));

  function OtrosPartidos(lista) {
    if (lista.length < 2) return null;
    return h('section', { class: 'partido-seccion directo__otros' },
      h('h3', {}, copa ? 'Los partidos de la ronda' : 'Los partidos de la jornada'),
      escalonada() && (modo === 'previa' || modo === 'directo') ? h('p', { class: 'texto-suave directo__otros-nota' }, 'Uno detrás de otro, para que puedas verlos todos.') : null,
      h('ul', {}, lista.map((p, i) => {
        const e = estadoDe(p);
        return TarjetaPartido(p, i, { enJuego: modo === 'directo' && e === 'vivo', marcador: e === 'espera' ? 'VS' : `${p.golesLocal} - ${p.golesVisitante}`,
          estado: e === 'espera' ? horaP(p) : e === 'final' ? 'Final' : `En juego ${minutoDe(p)}'`, alTocar: () => pintar() });
      })));
  }

  /** Los partidos de la jornada sin su resultado, para elegir de cuál ver la repetición. */
  function ElegirRepeticion(texto, indices, alElegir) {
    if (!indices.length) return null;
    return h('section', { class: 'partido-seccion directo__otros' }, h('h3', {}, texto),
      h('ul', {}, indices.map((i) => TarjetaPartido(d.partidos[i], i, { marcador: 'VS', alTocar: alElegir }))));
  }
  /** Al repintar, el carrusel sigue donde estaba; al cambiar de partido, el elegido queda a la vista. */
  let carrusel = { x: 0, elegido: null };
  const guardarCarrusel = () => { const ul = contenedor.querySelector('.directo__otros ul'); if (ul) carrusel.x = ul.scrollLeft; };
  function ponerCarrusel() {
    const ul = contenedor.querySelector('.directo__otros ul');
    if (!ul) return;
    ul.scrollLeft = carrusel.x;
    const li = ul.querySelector('.is-actual')?.parentElement;
    if (li && carrusel.elegido !== elegido) ul.scrollLeft = li.offsetLeft - ul.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2;
    carrusel = { x: ul.scrollLeft, elegido };
  }

  function pintar() {
    if (!vivo()) { parar(); return; }
    if (modo === 'pregunta') { pintarPregunta(); return; }
    if (modo === 'previa') { pintarPrevia(); return; }
    const lista = partidosAhora();
    const m = minutoActual();
    // Goles nuevos desde la última vez: celebración (no al entrar a mitad del directo ni al saltar al final)
    const nuevos = []; const ocasiones = [];
    for (const p of lista) for (const x of eventosDe(p)) {
      const k = claveEvento(p, x);
      if (!vistos.has(k)) { vistos.add(k); if (x.tipo === 'gol' && ultimoTic) { if (!deRepeticion || p === lista[elegido]) nuevos.push([p, x]); } else if (ultimoTic && ocasionDe(x)) ocasiones.push([p, x]); }
    }
    const p = lista[elegido] || lista[0];
    // Paradas, palos, lesiones y rojas nuevos del partido que se está viendo: la voz del narrador (si no hay gol nuevo, que manda)
    const ocasion = nuevos.length ? null : ocasionPrincipal(ocasiones.filter(([q]) => q === p).map(([, x]) => x));
    if (ocasion) narrarOcasion(ocasionDe(ocasion));
    // Últimos minutos con el partido que se ve empatado o a un gol: una vez por partido
    if (ultimoTic && !nuevos.length && !ocasion && (modo === 'directo' || modo === 'repeticion') && estadoDe(p) === 'vivo' && !ultimos.has(`${elegido}`)) {
      const frase = finalApretado(minutoDe(p), p.golesLocal, p.golesVisitante);
      if (frase) { ultimos.add(`${elegido}`); narrarUltimo(frase); }
    }
    // Descanso del partido que se ve: una cuña publicitaria según cómo va (una vez; no si se entra ya en la 2.ª parte)
    if (ultimoTic && (modo === 'directo' || modo === 'repeticion') && estadoDe(p) === 'vivo') {
      const mp = minutoDe(p); const k = `${elegido}`;
      if (mp >= 45 && mp <= 50 && !cunas.has(k)) {
        cunas.add(k);
        // En la repetición el partido espera en el descanso a que acabe la cuña
        if (modo === 'repeticion') {
          pausaHasta = Date.now() + 2500;
          narrarCuna(p).then((ms) => { pausaHasta = ms ? Date.now() + ms + 400 : 0; }).catch(() => { pausaHasta = 0; });
        } else narrarCuna(p);
      }
    }
    // Partido de la jornada que aún no ha empezado: su previa con la cuenta atrás (partidos escalonados)
    // Si caen varios goles a la vez, el del partido que se ve
    const celebrarNuevos = () => { const deEste = nuevos.filter(([q]) => q === p); for (const [pp, x] of (deEste.length ? deEste : nuevos).slice(-1)) celebrar(pp, x); };
    if (modo === 'directo' && estadoDe(p) === 'espera') { pintarPrevia(); quizaIntro(p); celebrarNuevos(); return; }
    const acabado = modo === 'final' || estadoDe(p) === 'final';
    // Partidos escalonados: el que viene después de este (el que aún no ha acabado y empieza más tarde)
    const siguiente = modo === 'directo'
      ? d.partidos.filter((q) => q !== p && estadoDe(q) !== 'final' && +new Date(inicioDe(q)) > +new Date(inicioDe(p)))
        .sort((a, b) => +new Date(inicioDe(a)) - +new Date(inicioDe(b)))[0] || null
      : null;
    const irA = (q) => { elegido = d.partidos.indexOf(q); seguir = true; fijarHash(); pintar(); };
    // Lo que cambia la alineación pintada: goles, tarjetas, cambios y lesiones
    const marcas = p.goles.length + (p.hechos || []).filter((x) => ['cambio', 'amarilla', 'roja', 'lesion'].includes(x.tipo)).length;
    guardarCarrusel();
    render(contenedor, h('div', { class: 'pantalla pantalla--directo' },
      Cabecera(modo === 'repeticion' ? 'Repetición' : acabado ? 'Final' : 'En directo'),
      Marcador(p, m),
      Controles(),
      acabado ? null : MiniEstadisticas(p),
      acabado ? h('section', { class: 'directo__fin' },
        RecorteCronica(p),
        // Jornada escalonada aún en juego: el siguiente partido (la clasificación cambia al acabar el último)
        siguiente ? SiguientePartido(siguiente, () => irA(siguiente)) : null,
        h('div', { class: 'directo__fin-botones' },
          h('button', { class: 'btn btn--primario', type: 'button', onclick: () => abrirPartido(p, copa || amistoso ? { titulo: d.rotulo, fecha: diaDe(inicioDe(p)) } : { jornada: d.numero, fecha: diaDe(inicioDe(p)) }) }, icon('list-ordered', { size: 18 }), 'Ficha del partido'),
          modo === 'directo'
            ? null
            : h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => { parar(); onVolver(); } }, icon(amistoso ? 'shirt' : 'trophy', { size: 18 }), amistoso ? 'Volver a Mi equipo' : copa ? 'Ver el cuadro de la copa' : 'Ver la clasificación'))) : null,
      // Al pitido final, la charla con el vestuario (solo en tu último partido y mientras se pueda dar)
      modo === 'final' && d.charla && actual()?.mio
        ? TarjetaVestuario({ ligaId: d.liga.id, charla: d.charla, soloCharla: true, onCambio: (r) => { d.charla = r.charla; pintar(); } }) : null,
      Eventos(p, m, acabado),
      p.previa ? fija('previa', `${elegido}`, () => PreviaPlegada(p.previa)) : null,
      !deRepeticion ? OtrosPartidos(lista)
        : modo === 'final' ? ElegirRepeticion('Ver otra repetición', d.partidos.map((_, i) => i).filter((i) => i !== elegido), () => { empezarRepeticion(); window.scrollTo(0, 0); }) : null,
      Estadisticas(p),
      fija('alineaciones', `${elegido}|${acabado}|${marcas}`, () => Alineaciones(p, { caras: true }))));
    ponerCarrusel();
    animarCambios();
    celebrarNuevos();
  }

  // Las barras (estadísticas y la del partido) se deslizan desde su valor anterior y la cifra que cambia
  // destaca un momento. Como la pantalla se repinta entera, se recuerda lo de la vez anterior por posición.
  let antes = { anchos: [], cifras: [], partido: null };
  function animarCambios() {
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const barras = [...contenedor.querySelectorAll('.estadistica__barra > span, .directo__barra > span')];
    const cifras = [...contenedor.querySelectorAll('.estadistica__cifras b')];
    const mismoPartido = antes.partido === elegido;
    const anchos = barras.map((b) => b.style.width);
    if (!reducido && mismoPartido) {
      barras.forEach((b, i) => {
        if (antes.anchos[i] == null || antes.anchos[i] === anchos[i]) return;
        b.style.transition = 'none';
        b.style.width = antes.anchos[i];
        void b.offsetWidth; // aplica el ancho anterior antes de soltar la transición
        b.style.transition = '';
        b.style.width = anchos[i];
      });
      cifras.forEach((c, i) => { if (antes.cifras[i] != null && antes.cifras[i] !== c.textContent) c.classList.add('is-cambio'); });
    }
    antes = { anchos, cifras: cifras.map((c) => c.textContent), partido: elegido };
  }

  /** La previa dentro del directo y la repetición: plegada, con el titular a la vista. */
  function PreviaPlegada(pv) {
    return h('details', { class: 'partido-seccion previa-plegada' },
      h('summary', {}, Ilustrado('newspaper', 34), h('span', {}, h('small', {}, 'La previa'), pv.intro.titular)),
      CaraACara(pv), CronicaPrevia(pv), DatosPartido(pv), ClavesPartido(pv));
  }

  // ── Previa (de 19:00 a 20:00) ──
  const faltan = (p = actual()) => inicioDe(p) - ahoraSrv();
  function pintarPrevia() {
    const p = actual();
    const pv = p.previa;
    guardarCarrusel();
    const cuenta = h('div', { class: 'previa__cuenta', role: 'timer', 'aria-live': 'off' },
      h('strong', {}, textoCuenta(faltan())), h('small', {}, `Empieza a las ${horaP(p)}`));
    render(contenedor, h('div', { class: 'pantalla pantalla--directo pantalla--previa' },
      Cabecera('Previa'),
      modo === 'directo'
        ? h('p', { class: 'previa__aviso is-vivo' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), `La jornada ya está en juego · este partido empieza a las ${horaP(p)}`)
        : h('p', { class: 'previa__aviso' }, IconoPartido('candado', { perezoso: false }), 'Alineaciones cerradas'),
      pv ? CaraACara(pv, cuenta) : h('section', { class: 'partido-seccion' }, cuenta),
      pv ? CronicaPrevia(pv) : null,
      pv ? fija('datos', `${elegido}`, () => DatosPartido(pv)) : null,
      pv ? ClavesPartido(pv) : null,
      p.alineaciones || p.equipos?.local?.jugadores ? fija('once', `${elegido}`, () => AlineacionesPrevia(p))
        : h('section', { class: 'partido-seccion' }, h('h3', {}, 'Alineaciones'),
          h('p', { class: 'texto-suave' }, 'Las alineaciones de este partido se verán al empezar. Mientras, mira las del tuyo.')),
      d.descansa ? h('p', { class: 'texto-suave texto-centro' }, `Descansa: ${d.descansa}`) : null,
      OtrosPartidos(modo === 'directo' ? partidosAhora() : d.partidos)));
    ponerCarrusel();
  }
  /** Cuenta atrás del partido que espera, sin repintar la pantalla. */
  function contarAtras() {
    const t = contenedor.querySelector('.previa__cuenta strong');
    if (t) t.textContent = textoCuenta(faltan());
    quizaIntro();
  }
  function empezarPrevia() {
    modo = 'previa';
    pintar();
    temporizador = setInterval(() => {
      if (!vivo()) { parar(); return; }
      contarAtras();
      // A las 20:00 empieza la jornada (el primer partido): se pide el directo; INICIO si se mira ese partido
      if (d.inicio - ahoraSrv() <= 0) { parar(); if (inicioDe(actual()) <= d.inicio) rotuloInicio(); arrancar(0); }
    }, 1000);
  }
  /** Al pitido: pide el directo (el servidor ya ha simulado la jornada) y lo empieza; si aún no, reintenta. */
  async function arrancar(intento) {
    if (!vivo()) return;
    try {
      const previas = new Map(d.partidos.map((p) => [`${p.equipos.local.nombre}|${p.equipos.visitante.nombre}`, p.previa]));
      const n = await pedir(null, { previa: true });
      if (n.previa) { if (intento < 10) setTimeout(() => arrancar(intento + 1), 1500); return; }
      desfase = n.ahora - Date.now();
      for (const p of n.partidos) p.previa ||= previas.get(`${p.equipos.local.nombre}|${p.equipos.visitante.nombre}`);
      const viendo = (d.partidos[elegido] || {}).equipos?.local?.nombre; // sigue en el partido que estaba mirando en la previa
      d = n;
      modo = 'directo';
      const mio = d.partidos.findIndex((p) => p.mio);
      const pedido = viendo ? d.partidos.findIndex((p) => p.equipos.local.nombre === viendo) : -1;
      const enJuego = d.partidos.findIndex((p) => estadoDe(p) === 'vivo');
      // Siguiendo la jornada, al partido que empieza; si no, el que se miraba
      elegido = seguir && enJuego >= 0 ? enJuego : pedido >= 0 ? pedido : mio >= 0 ? mio : 0;
      fijarHash();
      if (estadoDe(actual()) === 'vivo') rotuloInicio();
      if (d.terminado) alFinal(); else empezarDirecto();
    } catch { if (intento < 10) setTimeout(() => arrancar(intento + 1), 2000); }
  }

  function pintarPregunta() {
    const p = actual();
    render(contenedor, h('div', { class: 'pantalla pantalla--directo' },
      TopBar({ titulo: titulo(), onVolver: () => { parar(); onVolver(); } }),
      h('section', { class: 'directo__pregunta' },
        Ilustrado('radio', 56),
        h('h2', {}, amistoso ? 'Tu amistoso ya se ha jugado' : copa ? `${d.rotulo.replace(/^Copa · /, '')}: ya se ha jugado` : `La jornada ${d.numero} ya se ha jugado`),
        h('p', {}, `${p.equipos.local.nombre} contra ${p.equipos.visitante.nombre}. Puedes ver el partido como si fuera en directo o ir directamente al resultado.`),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => empezarRepeticion() }, icon('play', { size: 18 }), dur() > 90 ? 'Ver la repetición' : 'Ver la repetición (5 min)'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => alFinal() }, 'Ver el resultado')),
      d.partidos.length > 1 ? ElegirRepeticion('¿Qué partido quieres ver?', d.partidos.map((_, i) => i), pintar) : null));
  }

  /** `pitido`: el partido ha llegado al 90' en directo o en la repetición (no al saltar ni al entrar ya terminado). */
  function alFinal(pitido = false) {
    parar();
    const venia = modo;
    modo = 'final';
    marcarVista(claveVista(), d.semana);
    ultimoTic = 0;
    pintar();
    if (pitido && (venia === 'directo' || venia === 'repeticion')) rotuloFinal();
  }

  function empezarRepeticion() {
    parar();
    modo = 'repeticion'; deRepeticion = true; minutoRepe = 0; vistos = new Set(); ultimoTic = 0; iniciados.clear(); finales.clear(); cunas.clear(); ultimos.clear(); pausaHasta = 0;
    pintar();
    // La intro hablada antes del pitido: el rótulo de inicio sale cuando ya está en cola (su frase la espera)
    const intro = narrarIntro(actual()?.previa).catch(() => false);
    intro.then(() => { if (modo === 'repeticion' && minutoRepe < 5) rotuloInicio(); });
    ultimoTic = Date.now();
    temporizador = setInterval(() => {
      if (!vivo()) { parar(); return; }
      const ahora = Date.now();
      if (ahora < pausaHasta) { ultimoTic = ahora; return; }
      const antes = Math.floor(minutoRepe);
      minutoRepe += ((ahora - ultimoTic) / MS_MINUTO) * velocidad;
      ultimoTic = ahora;
      if (minutoRepe >= dur()) { alFinal(true); return; }
      if (Math.floor(minutoRepe) !== antes) pintar();
    }, 250);
  }

  // Lo que el móvil no puede saber por delante: qué pasa al empezar cada partido, su final entero y, en la copa, si hay prórroga
  function programarSondeo() {
    clearTimeout(sondeo);
    const hitos = [d.fin, ...d.partidos.flatMap((p) => [inicioDe(p), p.fin]), copa ? d.inicio + duracionRealDe(d.semana) : null].filter(Boolean);
    sondeo = setTimeout(sondear, esperaSondeo(ahoraSrv(), SONDEO, hitos));
  }
  let preguntando = false;
  // Con la pestaña oculta también se pregunta (desde el 24 dic), para que el narrador siga contando el partido
  async function sondear() {
    if (!vivo()) { parar(); return; }
    if (preguntando || modo !== 'directo') return;
    clearTimeout(sondeo);
    preguntando = true;
    try {
      const n = await conLimite(pedir(numero));
      if (!vivo() || modo !== 'directo') return;
      desfase = n.ahora - Date.now();
      // La previa solo llega al entrar: se conserva entre sondeos
      const previas = new Map(d.partidos.map((p) => [`${p.equipos.local.nombre}|${p.equipos.visitante.nombre}`, p.previa]));
      for (const p of n.partidos) p.previa ||= previas.get(`${p.equipos.local.nombre}|${p.equipos.visitante.nombre}`);
      // El partido que se mira acaba de terminar (el servidor ya lo da entero): FINAL
      const antesFinal = d.partidos[elegido] && estadoDe(d.partidos[elegido]) === 'final';
      d = n;
      if (d.terminado) { pintar(); alFinal(!antesFinal); return; }
      if (!antesFinal && d.partidos[elegido] && estadoDe(d.partidos[elegido]) === 'final') rotuloFinal();
      pintar();
      programarSondeo();
    } catch { sondeo = setTimeout(sondear, REINTENTO); /* un fallo pasajero: se vuelve a intentar */ } finally { preguntando = false; }
  }

  function empezarDirecto() {
    modo = 'directo';
    // Al entrar a mitad no se celebran los goles que ya habían caído
    // (solo hasta el minuto de cada uno: lo que el servidor manda por delante se celebra al llegar)
    for (const p of partidosAhora()) for (const x of eventosDe(p)) vistos.add(claveEvento(p, x));
    pintar();
    if (estadoDe(actual()) === 'vivo' && minutoActual() <= 1) rotuloInicio(); // recién empezado (si vienes de la previa, ya salió)
    ultimoTic = Date.now();
    // Cada medio segundo: ¿ha empezado algún partido o ha cambiado algún minuto? (cada partido con su reloj)
    const firma = () => d.partidos.map((q) => `${estadoDe(q)}${minutoDe(q)}`).join('|');
    let estados = d.partidos.map(estadoDe);
    let pintada = firma();
    temporizador = setInterval(() => {
      if (!vivo()) { parar(); return; }
      const ahora = d.partidos.map(estadoDe);
      ahora.forEach((e, i) => {
        // Acaba el partido que se ve (con el reloj, ya entero): FINAL
        if (estados[i] === 'vivo' && e === 'final' && i === elegido) rotuloFinal();
        if (estados[i] !== 'espera' || e !== 'vivo') return;
        if (seguir && i !== elegido) { elegido = i; fijarHash(); }
        if (i === elegido) rotuloInicio();
      });
      estados = ahora;
      const f = firma();
      if (f !== pintada) { pintada = f; pintar(); } else if (estadoDe(actual()) === 'espera') contarAtras();
    }, 500);
    programarSondeo();
  }

  async function cargar() {
    render(contenedor, LoadingState('Saltando al césped…'));
    try {
      d = await pedir(numero, { previa: true });
      desfase = d.ahora - Date.now();
      const mio = d.partidos.findIndex((p) => p.mio);
      const pedido = partido ? d.partidos.findIndex((p) => p.equipos.local.nombre === partido) : -1; // el de la fila tocada
      // En directo y siguiendo la jornada, el partido que se está jugando (o el siguiente en empezar)
      const enJuego = d.enCurso && !d.previa ? d.partidos.findIndex((p) => p.estado === 'vivo') : -1;
      const proximo = d.enCurso && !d.previa ? d.partidos.findIndex((p) => p.estado === 'espera') : -1;
      elegido = pedido >= 0 ? pedido : enJuego >= 0 ? enJuego : proximo >= 0 && escalonada() ? proximo : mio >= 0 ? mio : 0;
      if (pedido >= 0) seguir = false;
      fijarHash();
      if (!copa && !numero && (d.previa || d.enCurso)) {
        api.avisos().then((a) => { if (Math.max(a?.directo?.length || 0, a?.previa?.length || 0) > 1) { variasLigas = true; pintar(); } }).catch(() => { /* sin el enlace */ });
      }
      if (d.previa) empezarPrevia();
      else if (d.enCurso) empezarDirecto();
      else if (numero || !jornadaVista(claveVista(), d.semana)) { modo = 'pregunta'; pintar(); }
      else alFinal();
    } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  alVolver(sondear, vivo);
  prepararAudio();
  prepararNarrador();
  precargarIconosRotulo();
  cargar();
}
