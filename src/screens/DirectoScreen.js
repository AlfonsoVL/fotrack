// Jornada en directo (#/directo/<liga>) y repetición (#/directo/<liga>/<jornada>). 3 dic 2026.
// Desde el 5 dic, de 19:00 a 20:00 es la previa: cara a cara, estadio, tiempo, público, crónica previa, claves y
// alineaciones, con la cuenta atrás; al llegar a cero, «¡Comienza el partido!» y empieza el directo.
// El domingo a las 20:00 la jornada se juega en 5 minutos reales (DURACION_DIRECTO, 3,3 s por minuto de partido),
// igual para todos. En directo el servidor solo manda lo que ha pasado hasta el minuto en curso: se pregunta cada
// SONDEO ms y el reloj corre en el móvil entre medias. Terminada, se puede ver la repetición entera (×1, ×2, ×4) o
// saltar al final. Cuando alguien ve el final, la jornada queda vista (jornadaVista) y la liga ya no la tapa.
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { leer, guardar } from '../lib/storage.js';
import * as api from '../api/index.js';
import { TarjetaVestuario } from '../components/Vestuario.js';
import { climaPorId, nombreEstadioDe } from '../logica/condiciones.js';
import { TopBar } from '../components/TopBar.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { escudoDe, nombreDe, filaHecho, eventosDe, Estadisticas, Alineaciones, AlineacionesPrevia, abrirPartido, textoDesempate, TandaPenaltis } from '../components/Partido.js';
import { DURACION_DIRECTO } from '../logica/equipo.js';
import { CaraACara, DatosPartido, CronicaPrevia, ClavesPartido, textoCuenta } from '../components/Previa.js';
import { rotulo } from '../components/Rotulo.js';
import { precargarIconosRotulo, Ilustrado } from '../components/IconoPartido.js';
import { prepararAudio, sonidoActivo, ponerSonido } from '../lib/sonidos.js';
import { compartir } from '../lib/share.js';
import { Toast } from '../components/Toast.js';

const SONDEO = 4000;
const MS_MINUTO = (DURACION_DIRECTO * 1000) / 90;

/** Jornada de una liga ya vista (en directo, en la repetición o al elegir «ver el resultado»). */
export const jornadaVista = (ligaId, semana) => (leer('futrack.jornadasVistas', {}) || {})[ligaId] >= semana;
export function marcarVista(ligaId, semana) {
  const v = leer('futrack.jornadasVistas', {}) || {};
  if (!(v[ligaId] >= semana)) { v[ligaId] = semana; guardar('futrack.jornadasVistas', v); }
}

/** El partido tal como iba en el minuto `m` (en la repetición se recorta en el móvil, con el partido entero). */
function hastaMinuto(p, m) {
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
      tiros: [gl + de('local', ['parada', 'palo', 'fuera', 'penalti', 'falta_directa']), gv + de('visitante', ['parada', 'palo', 'fuera', 'penalti', 'falta_directa'])],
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

export function DirectoScreen({ contenedor, ligaId, numero = null, partido = null, copa = false, onVolver }) {
  let d = null;            // respuesta del servidor
  let modo = null;         // 'previa' | 'directo' | 'pregunta' | 'repeticion' | 'final'
  let elegido = 0;         // partido que se ve en grande
  let velocidad = 1;
  let minutoRepe = 0;      // minuto de la repetición (decimal)
  let desfase = 0;         // reloj del servidor − reloj del móvil
  let ultimoTic = 0;
  let vistos = new Set();  // eventos ya enseñados (para celebrar los goles nuevos)
  let temporizador = null;
  let sondeo = null;

  const vivo = () => contenedor.isConnected;
  const parar = () => { clearInterval(temporizador); clearTimeout(sondeo); temporizador = null; sondeo = null; };
  // Copa (6 dic): ronda del miércoles, hasta 120' si algún partido va a la prórroga; se marca vista aparte de la liga
  const dur = () => d?.duracion || 90;
  const titulo = () => (d.rotulo ? d.rotulo.replace(/^Copa · /, '') : `Jornada ${d.numero}${d.total ? ` de ${d.total}` : ''}`);
  const claveVista = () => (copa ? `${d.liga.id}:copa` : d.liga.id);
  const pedir = (n, opciones = {}) => api.directo(ligaId, n, { ...opciones, copa });
  const claveEvento = (p, x) => `${p.equipos.local.nombre}|${x.tipo}|${x.minuto}|${x.autor || x.entra || ''}`;

  /** Minuto que se enseña ahora. */
  function minutoActual() {
    if (modo === 'final') return dur();
    if (modo === 'repeticion') return Math.min(dur(), Math.floor(minutoRepe));
    return Math.max(0, Math.min(dur(), Math.floor((Date.now() + desfase - d.inicio) / MS_MINUTO)));
  }
  /** Partidos tal como van en el minuto en curso. */
  function partidosAhora() {
    const m = minutoActual();
    return d.partidos.map((p) => (modo === 'directo' || modo === 'final' ? p : hastaMinuto(p, m)));
  }

  // Rótulos del directo (6 dic, diseño del usuario): INICIO, GOL y FINAL cruzando la pantalla, con pitido y red
  let inicioVisto = false;
  function celebrar(p, x) {
    rotulo('gol', { detalle: `${x.autor} · ${nombreDe(p, x.equipo)} · ${x.marcador}`, mio: !!p.mio && x.equipo === p.mio });
  }
  function rotuloInicio() {
    if (inicioVisto) return;
    inicioVisto = true;
    const p = d.partidos[elegido] || d.partidos[0];
    rotulo('inicio', { detalle: p ? `${p.equipos.local.nombre} - ${p.equipos.visitante.nombre}` : '' });
  }
  /** Botón para silenciar el pitido y el gol (se recuerda en este móvil). */
  // ── Compartir el partido que se ve (6 dic, a petición del usuario) ──
  // El enlace /p/<liga>/<jornada>/<local>/<visitante> (api/partido.js) lleva la imagen con los dos escudos y
  // «Previa» / «En directo» y abre este mismo partido; nunca lleva el marcador.
  function enlacePartido(p) {
    return p?.claves ? `${window.location.origin}/p/${encodeURIComponent(d.liga.id)}/${copa ? 'c' : ''}${d.numero}/${p.claves.local}/${p.claves.visitante}` : null;
  }
  async function compartirPartido() {
    const p = d.partidos[elegido] || d.partidos[0];
    const url = enlacePartido(p) || window.location.href;
    const que = modo === 'previa' ? `Previa${copa ? ` · ${d.rotulo}` : ''}` : !d.terminado && !numero ? `🔴 En directo${copa ? ` · ${d.rotulo}` : ''}` : titulo();
    const r = await compartir(`${que}: ${p.equipos.local.nombre} - ${p.equipos.visitante.nombre} (${d.liga.nombre})\n${url}`);
    if (r === 'copiado') Toast('Enlace del partido copiado.');
  }
  /** La URL de la pestaña dice qué partido se ve, para que copiarla o recargar lleve a ese mismo. */
  function fijarHash() {
    const p = d?.partidos?.[elegido];
    if (!p) return;
    const h2 = `#/directo/${encodeURIComponent(d.liga.id)}/${copa ? 'copa-' : ''}${numero ? d.numero : 'vivo'}/${encodeURIComponent(p.equipos.local.nombre)}`;
    if (window.location.hash !== h2) history.replaceState(null, '', h2);
  }
  const Acciones = () => h('div', { class: 'directo__acciones' },
    h('button', { type: 'button', class: 'directo__sonido', 'aria-label': 'Compartir este partido', onclick: compartirPartido }, icon('share-2', { size: 18 })),
    BotonSonido());

  function BotonSonido() {
    const b = h('button', { type: 'button', class: ['directo__sonido', sonidoActivo() && 'is-activo'], 'aria-pressed': String(sonidoActivo()),
      'aria-label': sonidoActivo() ? 'Silenciar el pitido y los goles' : 'Activar el sonido', onclick: () => {
        ponerSonido(!sonidoActivo());
        b.replaceWith(BotonSonido());
      } }, icon(sonidoActivo() ? 'volume-2' : 'volume-x', { size: 18 }));
    return b;
  }

  function Marcador(p, m) {
    const pct = Math.min(100, (m / dur()) * 100);
    // En la copa, el partido que no fue a la prórroga ya ha acabado mientras los demás la juegan
    const acabado = modo === 'final' || (dur() > 90 && m > 90 && (p.duracion || 90) <= 90);
    const etiqueta = acabado ? 'Final' : m >= 45 && m < 46 ? 'Descanso' : m >= 90 && p.prorroga && m < 91 ? 'Prórroga' : `${m}'`;
    const desempate = modo === 'final' ? textoDesempate(p) : m > 90 && p.prorroga ? 'Prórroga' : null;
    return h('section', { class: ['directo__marcador', p.mio && 'is-mio'] },
      h('div', { class: 'directo__estado' },
        modo === 'directo' ? h('span', { class: 'directo__envivo' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), 'En directo')
          : modo === 'repeticion' ? h('span', { class: 'directo__repe' }, icon('play', { size: 12 }), 'Repetición')
            : h('span', { class: 'directo__repe' }, 'Final del partido'),
        h('span', { class: 'directo__reloj', 'aria-live': 'off' }, etiqueta)),
      p.condiciones ? h('p', { class: 'directo__sede' }, icon(climaPorId(p.condiciones.clima).icono, { size: 14 }),
        `${nombreEstadioDe(p.condiciones, p.equipos.local?.nombre)} · ${climaPorId(p.condiciones.clima).nombre.toLowerCase()}`
        + (p.previa?.espectadores ? ` · ${String(p.previa.espectadores.total).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} espectadores` : '')) : null,
      h('div', { class: 'directo__equipos' },
        h('div', { class: 'directo__equipo' }, escudoDe(p.equipos.local, 'lg'), h('strong', {}, nombreDe(p, 'local'))),
        h('span', { class: 'directo__goles', 'aria-label': `${p.golesLocal} a ${p.golesVisitante}` }, `${p.golesLocal} - ${p.golesVisitante}`),
        h('div', { class: 'directo__equipo' }, escudoDe(p.equipos.visitante, 'lg'), h('strong', {}, nombreDe(p, 'visitante')))),
      desempate ? h('p', { class: 'directo__desempate' }, desempate) : null,
      h('div', { class: 'directo__barra', 'aria-hidden': 'true' }, h('span', { style: { width: `${pct}%` } }), h('i', {})));
  }

  function Controles() {
    if (modo !== 'repeticion') return null;
    return h('div', { class: 'directo__controles' },
      h('div', { class: 'directo__velocidad' },
        h('small', { id: 'velocidad-repe' }, 'Velocidad de reproducción'),
        h('div', { class: 'tabs', role: 'radiogroup', 'aria-labelledby': 'velocidad-repe' }, [1, 2, 4].map((v) => h('button', {
          class: ['tab', velocidad === v && 'is-activa'], type: 'button', role: 'radio', 'aria-checked': String(velocidad === v),
          onclick: () => { velocidad = v; pintar(); },
        }, `×${v}`)))),
      h('button', { class: 'directo__saltar', type: 'button', onclick: () => alFinal() }, icon('skip-forward', { size: 20 }), h('span', {}, 'Saltar', h('br'), 'al final')));
  }

  function OtrosPartidos(lista) {
    if (lista.length < 2) return null;
    return h('section', { class: 'directo__otros' },
      h('h3', { class: 'seccion-titulo' }, icon('radio', { size: 18 }), copa ? 'Carrusel de la ronda' : 'Carrusel de la jornada'),
      h('ul', {}, lista.map((p, i) => h('li', {}, h('button', {
        class: ['directo__otro', i === elegido && 'is-actual', p.mio && 'is-mio'], type: 'button', onclick: () => { elegido = i; fijarHash(); pintar(); },
      }, h('span', {}, escudoDe(p.equipos.local, 'sm'), p.equipos.local.nombre),
      h('b', {}, modo === 'previa' ? 'vs' : `${p.golesLocal} - ${p.golesVisitante}`),
      h('span', {}, p.equipos.visitante.nombre, escudoDe(p.equipos.visitante, 'sm')))))));
  }

  function pintar() {
    if (!vivo()) { parar(); return; }
    if (modo === 'pregunta') { pintarPregunta(); return; }
    if (modo === 'previa') { pintarPrevia(); return; }
    const lista = partidosAhora();
    const m = minutoActual();
    // Goles nuevos desde la última vez: celebración (no al entrar a mitad del directo ni al saltar al final)
    const nuevos = [];
    for (const p of lista) for (const x of eventosDe(p)) {
      const k = claveEvento(p, x);
      if (!vistos.has(k)) { vistos.add(k); if (x.tipo === 'gol' && ultimoTic) nuevos.push([p, x]); }
    }
    const p = lista[elegido] || lista[0];
    const eventos = eventosDe(p).slice().reverse();
    render(contenedor, h('div', { class: 'pantalla pantalla--directo' },
      TopBar({ titulo: titulo(), onVolver: () => { parar(); onVolver(); }, derecha: Acciones() }),
      h('p', { class: 'directo__liga texto-suave' }, copa ? `Copa de ${d.liga.nombre}` : d.liga.nombre),
      Marcador(p, m),
      Controles(),
      modo === 'final' ? h('section', { class: 'directo__fin' },
        p.resumen ? h('p', {}, p.resumen) : null,
        h('div', { class: 'directo__fin-botones' },
          h('button', { class: 'btn btn--primario', type: 'button', onclick: () => abrirPartido(p, copa ? { titulo: d.rotulo } : { jornada: d.numero }) }, icon('list-ordered', { size: 18 }), 'Ficha del partido'),
          h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => { parar(); onVolver(); } }, icon('trophy', { size: 18 }), copa ? 'Ver el cuadro de la copa' : 'Ver la clasificación'))) : null,
      // Al pitido final, la charla con el vestuario (solo en tu último partido y mientras se pueda dar)
      modo === 'final' && d.charla && (d.partidos[elegido] || d.partidos[0])?.mio
        ? TarjetaVestuario({ ligaId: d.liga.id, charla: d.charla, soloCharla: true, onCambio: (r) => { d.charla = r.charla; pintar(); } }) : null,
      h('section', { class: 'partido-seccion directo__eventos' }, h('h3', {}, icon('list-ordered', { size: 18 }), 'Lo que está pasando'),
        modo === 'final' && p.penaltis ? h('ol', { class: 'cronologia cronologia--directo' }, TandaPenaltis(p)) : null,
        eventos.length ? h('ol', { class: 'cronologia cronologia--directo' }, eventos.map((x) => filaHecho(p, x)))
          : h('p', { class: 'texto-suave' }, m === 0 ? 'Rueda el balón…' : 'De momento, sin ocasiones claras.')),
      p.previa ? PreviaPlegada(p.previa) : null,
      OtrosPartidos(lista),
      Estadisticas(p),
      Alineaciones(p)));
    animarCambios();
    for (const [pp, x] of nuevos.slice(-1)) celebrar(pp, x);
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
      h('summary', {}, icon('newspaper', { size: 18 }), h('span', {}, h('small', {}, 'La previa'), pv.intro.titular)),
      CaraACara(pv), CronicaPrevia(pv), DatosPartido(pv), ClavesPartido(pv));
  }

  // ── Previa (de 19:00 a 20:00) ──
  const faltan = () => d.inicio - (Date.now() + desfase);
  function pintarPrevia() {
    const p = d.partidos[elegido] || d.partidos[0];
    const pv = p.previa;
    const cuenta = h('div', { class: 'previa__cuenta', role: 'timer', 'aria-live': 'off' },
      h('small', {}, 'Empieza en'), h('strong', {}, textoCuenta(faltan())), h('small', {}, 'a las 20:00'));
    render(contenedor, h('div', { class: 'pantalla pantalla--directo pantalla--previa' },
      TopBar({ titulo: titulo(), onVolver: () => { parar(); onVolver(); }, derecha: Acciones() }),
      h('p', { class: 'directo__liga texto-suave' }, copa ? `Copa de ${d.liga.nombre}` : d.liga.nombre),
      h('p', { class: 'previa__aviso' }, icon('lock', { size: 14 }), 'Alineaciones cerradas · previa del partido'),
      CaraACara(pv, cuenta),
      CronicaPrevia(pv, { fecha: copa ? d.rotulo : `Jornada ${d.numero}` }),
      DatosPartido(pv),
      ClavesPartido(pv),
      p.alineaciones ? AlineacionesPrevia(p)
        : h('section', { class: 'partido-seccion' }, h('h3', {}, icon('shirt', { size: 18 }), 'Alineaciones'),
          h('p', { class: 'texto-suave' }, 'Las alineaciones de este partido se verán al empezar. Mientras, mira las del tuyo.')),
      d.descansa ? h('p', { class: 'texto-suave texto-centro' }, `Descansa: ${d.descansa}`) : null,
      OtrosPartidos(d.partidos)));
  }
  function empezarPrevia() {
    modo = 'previa';
    pintar();
    temporizador = setInterval(() => {
      if (!vivo()) { parar(); return; }
      const t = contenedor.querySelector('.previa__cuenta strong');
      const ms = faltan();
      if (t) t.textContent = textoCuenta(ms);
      if (ms <= 0) { parar(); rotuloInicio(); arrancar(0); }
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
      const mio = d.partidos.findIndex((p) => p.mio);
      const pedido = viendo ? d.partidos.findIndex((p) => p.equipos.local.nombre === viendo) : -1;
      elegido = pedido >= 0 ? pedido : mio >= 0 ? mio : 0;
      fijarHash();
      if (d.terminado) alFinal(); else empezarDirecto();
    } catch { if (intento < 10) setTimeout(() => arrancar(intento + 1), 2000); }
  }

  function pintarPregunta() {
    const mio = d.partidos.find((p) => p.mio);
    render(contenedor, h('div', { class: 'pantalla pantalla--directo' },
      TopBar({ titulo: titulo(), onVolver: () => { parar(); onVolver(); } }),
      h('section', { class: 'directo__pregunta' },
        Ilustrado('radio', 44),
        h('h2', {}, copa ? `${d.rotulo.replace(/^Copa · /, '')}: ya se ha jugado` : `La jornada ${d.numero} ya se ha jugado`),
        mio ? h('p', {}, `${mio.equipos.local.nombre} contra ${mio.equipos.visitante.nombre}. Puedes verla como si fuera en directo o ir directamente al resultado.`)
          : h('p', {}, 'Puedes verla como si fuera en directo o ir directamente al resultado.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => empezarRepeticion() }, icon('play', { size: 18 }), `Ver la repetición (${dur() > 90 ? '7' : '5'} min)`),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => alFinal() }, 'Ver el resultado'))));
  }

  /** `pitido`: el partido ha llegado al 90' en directo o en la repetición (no al saltar ni al entrar ya terminado). */
  function alFinal(pitido = false) {
    parar();
    const venia = modo;
    modo = 'final';
    marcarVista(claveVista(), d.semana);
    ultimoTic = 0;
    pintar();
    if (pitido && (venia === 'directo' || venia === 'repeticion')) {
      const p = d.partidos[elegido] || d.partidos[0];
      rotulo('final', { detalle: p ? `${p.equipos.local.nombre} ${p.golesLocal}-${p.golesVisitante} ${p.equipos.visitante.nombre}${p.penaltis ? ` (${p.penaltis.local}-${p.penaltis.visitante} pen.)` : ''}` : '' });
    }
  }

  function empezarRepeticion() {
    parar();
    modo = 'repeticion'; minutoRepe = 0; vistos = new Set(); ultimoTic = 0; inicioVisto = false;
    pintar();
    rotuloInicio();
    ultimoTic = Date.now();
    temporizador = setInterval(() => {
      if (!vivo()) { parar(); return; }
      const ahora = Date.now();
      const antes = Math.floor(minutoRepe);
      minutoRepe += ((ahora - ultimoTic) / MS_MINUTO) * velocidad;
      ultimoTic = ahora;
      if (minutoRepe >= dur()) { alFinal(true); return; }
      if (Math.floor(minutoRepe) !== antes) pintar();
    }, 250);
  }

  async function sondear() {
    if (!vivo()) { parar(); return; }
    try {
      const n = await pedir(numero);
      desfase = n.ahora - Date.now();
      // La previa solo llega al entrar: se conserva entre sondeos
      const previas = new Map(d.partidos.map((p) => [`${p.equipos.local.nombre}|${p.equipos.visitante.nombre}`, p.previa]));
      for (const p of n.partidos) p.previa ||= previas.get(`${p.equipos.local.nombre}|${p.equipos.visitante.nombre}`);
      d = n;
      if (d.terminado) { alFinal(true); return; }
      pintar();
    } catch { /* un fallo pasajero: se vuelve a intentar */ }
    sondeo = setTimeout(sondear, SONDEO);
  }

  function empezarDirecto() {
    modo = 'directo';
    // Al entrar a mitad no se celebran los goles que ya habían caído
    for (const p of d.partidos) for (const x of eventosDe(p)) vistos.add(claveEvento(p, x));
    pintar();
    if (minutoActual() <= 1) rotuloInicio(); // recién empezado (si vienes de la previa, ya salió)
    ultimoTic = Date.now();
    let minutoPintado = minutoActual();
    temporizador = setInterval(() => {
      if (!vivo()) { parar(); return; }
      const m = minutoActual();
      if (m !== minutoPintado) { minutoPintado = m; pintar(); }
    }, 500);
    sondeo = setTimeout(sondear, SONDEO);
  }

  async function cargar() {
    render(contenedor, LoadingState('Saltando al césped…'));
    try {
      d = await pedir(numero, { previa: true });
      desfase = d.ahora - Date.now();
      const mio = d.partidos.findIndex((p) => p.mio);
      const pedido = partido ? d.partidos.findIndex((p) => p.equipos.local.nombre === partido) : -1; // el de la fila tocada
      elegido = pedido >= 0 ? pedido : mio >= 0 ? mio : 0;
      fijarHash();
      if (d.previa) empezarPrevia();
      else if (d.enCurso) empezarDirecto();
      else if (numero || !jornadaVista(claveVista(), d.semana)) { modo = 'pregunta'; pintar(); }
      else alFinal();
    } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  prepararAudio();
  precargarIconosRotulo();
  cargar();
}
