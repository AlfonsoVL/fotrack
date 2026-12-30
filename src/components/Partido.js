// Partidos de la liga: la fila de resultado de la jornada y la ficha del partido (hoja inferior) con el
// marcador, las estadísticas, lo que pasó minuto a minuto, la crónica, el MVP y las dos alineaciones.
// Las jornadas anteriores al 2 dic no traen `hechos` ni `estadisticas`: entonces solo se ven los goles.
import { Ilustrado, IconoTactica } from './IconoPartido.js';
import { h } from '../lib/dom.js';
import { CronicaCompleta } from './Cronica.js';
import { IconoPartido } from './IconoPartido.js';
import { textoAccion } from '../logica/acciones.js';
import { icon } from '../lib/icons.js';
import { climaPorId, textoCondiciones, nombreEstadioDe, estiloArbitro } from '../logica/condiciones.js';
import { abrirHoja } from './Hoja.js';
import { Escudo } from './Escudo.js';
import { EscudoEquipo } from './EscudoEquipo.js';
import { tactica as tacticaDe } from '../logica/manager.js';
import { FORMACIONES, FORMACION_INICIAL, zonasDe, ROLES } from '../logica/equipo.js';
import { notasCompletas } from '../logica/notas.js';
import { notasCarrera } from '../logica/carreraEstadisticas.js';
import { CaraJugador } from './Caras.js';
import { CondicionesPartido } from './CondicionesPartido.js';
import { RetratoMister } from './AvatarEntrenador.js';
import { avatarFutbolistaPorDefecto } from '../logica/carrera.js';

export const escudoDe = (e, tamano) => (e.porDecidir ? h('span', { class: ['escudo-incognita', `escudo-incognita--${tamano}`], 'aria-hidden': 'true' }, icon('help-circle', { size: tamano === 'lg' ? 40 : 20 }))
  : e.escudo ? Escudo(e.escudo, { tamano, etiqueta: `Escudo de ${e.nombre}` }) : EscudoEquipo(e.nombre, { tamano }));
export const nombreDe = (p, lado) => (p.mio === lado ? `${p.equipos[lado].nombre} (tú)` : p.equipos[lado].nombre);
/**
 * Puesto en la clasificación de cada equipo (13 dic, a petición del usuario): `p.puestos` {local, visitante} lo pone la
 * pestaña Jornadas con la clasificación actual (por `claves`); si no, el de la previa (antes de esa jornada; solo con
 * partidos jugados). Invitados de la copa y equipos que se estrenan: nada.
 */
export function puestoDe(p, lado) {
  const n = p.puestos?.[lado] ?? (p.previa?.[lado]?.pj ? p.previa[lado].puesto : null);
  return Number.isFinite(n) && n > 0 ? n : null;
}
/** Chapita «3.º» bajo el nombre (o nada). */
export function Puesto(p, lado) {
  const n = puestoDe(p, lado);
  return n ? h('small', { class: 'puesto-liga', 'aria-label': `${n}.º en la clasificación` }, `${n}.º`) : null;
}
const nombreConPuesto = (p, lado) => h('span', { class: 'fila-partido__nombre' }, h('span', {}, nombreDe(p, lado)), Puesto(p, lado));

/** Fila de la jornada: escudos, nombres y marcador. Toda la fila abre el partido. */
export function FilaPartido(p, { jornada, titulo = null, onRepeticion = null, hora = null, fecha = null } = {}) {
  const l = p.equipos.local; const v = p.equipos.visitante;
  const gana = p.ganador || (p.golesLocal > p.golesVisitante ? 'local' : p.golesVisitante > p.golesLocal ? 'visitante' : null);
  return h('button', {
    class: ['fila-partido', p.mio && 'is-mio', hora && 'con-hora'], type: 'button', onclick: () => abrirPartido(p, { jornada, titulo, onRepeticion, fecha }),
    'aria-label': `${l.nombre} ${p.golesLocal}, ${v.nombre} ${p.golesVisitante}. Ver el partido`,
  },
    p.mio || hora ? h('span', { class: 'fila-partido__mio' }, hora ? h('span', { class: 'fila-partido__hora' }, hora) : null, p.mio ? 'Tu partido' : null) : null,
    h('span', { class: ['fila-partido__equipo', gana === 'local' && 'is-gana'] }, escudoDe(l, 'sm'), nombreConPuesto(p, 'local')),
    h('span', { class: 'fila-partido__marcador' }, `${p.golesLocal} - ${p.golesVisitante}`,
      p.penaltis ? h('small', { class: 'fila-partido__pen' }, `(${p.penaltis.local}-${p.penaltis.visitante} pen.)`) : p.prorroga ? h('small', { class: 'fila-partido__pen' }, 'prórr.') : null),
    h('span', { class: ['fila-partido__equipo', 'fila-partido__equipo--visitante', gana === 'visitante' && 'is-gana'] }, nombreConPuesto(p, 'visitante'), escudoDe(v, 'sm')),
    icon('chevron-right', { size: 18 }));
}

/** Fila de un partido por jugar: escudos y nombres con «vs» en medio (no se abre). */
/**
 * Partido aún sin resultado. Con `href` (6 dic: desde las 19:00, cuando la página del partido ya está montada) la fila
 * entera es un enlace a ella y lleva la insignia `insignia` ('live' en juego, 'previa' de 19:00 a 20:00). `marcador`:
 * [local, visitante] hasta el minuto actual, si el jugador ha elegido ver los marcadores en vivo.
 */
export function FilaPrevia(p, { href = null, insignia = null, marcador = null, hora = null } = {}) {
  const l = p.equipos.local; const v = p.equipos.visitante;
  // 13 dic (partidos escalonados): `hora` del partido; insignia también 'final' (ya acabó) o 'espera' (aún no ha empezado)
  const texto = { live: 'LIVE', previa: 'PREVIA', final: 'FINAL', espera: 'POR JUGAR' }[insignia];
  return h(href ? 'a' : 'div', { class: ['fila-partido', 'fila-partido--previa', p.mio && 'is-mio', hora && 'con-hora', href && 'is-enlace'], ...(href ? { href } : {}),
    'aria-label': `${l.nombre} contra ${v.nombre}${hora ? `, a las ${hora}` : ''}${insignia === 'live' ? ', en directo' : insignia === 'previa' ? ', previa' : insignia === 'final' ? ', terminado' : ''}` },
    p.mio || hora ? h('span', { class: 'fila-partido__mio' }, hora ? h('span', { class: 'fila-partido__hora' }, hora) : null, p.mio ? 'Tu partido' : null) : null,
    h('span', { class: 'fila-partido__equipo is-gana' }, escudoDe(l, 'sm'), nombreConPuesto(p, 'local')),
    insignia ? h('span', { class: 'fila-partido__centro' },
      h('span', { class: ['insignia-live', insignia !== 'live' && `is-${insignia}`] }, insignia === 'live' ? h('span', { class: 'directo__punto', 'aria-hidden': 'true' }) : null, texto),
      marcador ? h('span', { class: 'fila-partido__vivo' }, `${marcador[0]} - ${marcador[1]}`) : h('span', { class: 'fila-partido__vs' }, 'vs'))
      : h('span', { class: 'fila-partido__marcador fila-partido__vs' }, 'vs'),
    h('span', { class: 'fila-partido__equipo fila-partido__equipo--visitante is-gana' }, nombreConPuesto(p, 'visitante'), escudoDe(v, 'sm')));
}

const TIPO = {
  gol: { icono: 'goal', texto: (x) => `¡Gol de ${x.autor}${JUGADA_GOL[x.jugada] || ''}! (${x.marcador})` },
  penalti: { icono: 'circle-dot', texto: (x) => (x.resultado === 'parada' ? `¡${x.portero} le para el penalti a ${x.autor}!` : x.resultado === 'palo' ? `Penalti al palo de ${x.autor}` : `${x.autor} manda el penalti fuera`) },
  falta_directa: { icono: 'circle-dot', texto: (x) => (x.resultado === 'parada' ? `Falta directa de ${x.autor}: la saca ${x.portero}` : x.resultado === 'palo' ? `Falta directa de ${x.autor} al palo` : `Falta directa de ${x.autor}: se va fuera`) },
  parada: { icono: 'hand', texto: (x) => `Paradón de ${x.portero} a un tiro de ${x.autor}` },
  palo: { icono: 'target', texto: (x) => `${x.autor} la estrella en el palo` },
  fuera: { icono: 'x', texto: (x) => `${x.autor} la manda fuera` },
  amarilla: { icono: null, texto: (x) => `Amarilla para ${x.autor}${x.motivo ? ` por ${MOTIVO[x.motivo] || x.motivo}` : ''}` },
  roja: { icono: null, texto: (x) => (x.motivo === 'segunda amarilla' ? `¡Segunda amarilla y a la calle, ${x.autor}!`
    : `¡Roja directa a ${x.autor}${x.motivo ? ` por ${MOTIVO[x.motivo] || x.motivo}` : ''}!`) },
  cambio: { icono: 'repeat', texto: (x) => `Entra ${x.entra} por ${x.sale}${x.motivo ? ` (${x.motivo})` : ''}` },
  tactica: { icono: 'clipboard-list', img: 'pizarra', texto: (x) => `Cambio de táctica: ${x.nombre}` },
  guantes: { icono: 'hand', texto: (x) => `${x.autor} se pone los guantes` },
  lesion: { icono: 'plus', img: 'lesion', texto: (x) => `${x.autor} se retira lesionado${x.sinCambio ? ': su equipo se queda con uno menos' : ''}` },
  marcaje: { icono: 'crosshair', img: 'marcaje', texto: (x) => (x.libre ? `${x.autor} juega libre: el rival no tiene una estrella clara` : `Marcaje al hombre: ${x.autor} sobre ${x.objetivo}`) },
  sancion: { icono: null, tarjeta: 'roja', texto: (x) => `${x.autor}, sancionado por la roja del partido anterior: juega ${x.entra}` },
  momento: { icono: 'zap', texto: (x) => x.frase || `Momento de ${x.autor}` },
  orden: { icono: 'clipboard-list', img: 'pizarra', texto: (x) => x.frase || 'Orden del capitán' },
  // Córners y faltas narrados (12 dic, partidos de 11): la frase sale de acciones.js (textoAccion)
  corner: { icono: 'corner-up-right', texto: (x) => `Córner de ${x.autor}` },
  falta: { icono: 'boot', texto: (x) => `Falta de ${x.autor}${x.sobre ? ` sobre ${x.sobre}` : ''}` },
  falta_barrera: { icono: 'brick-wall', texto: (x) => `Falta de ${x.autor}: a la barrera` },
  // Tiros tapados y jugadas sin tiro (13 dic, narracion.js)
  tiro_bloqueado: { icono: 'shield', texto: (x) => `Tiro de ${x.autor} bloqueado` },
  jugada: { icono: 'footprints', texto: (x) => `Jugada de ${x.autor}` },
  lesion_copa: { icono: 'plus', img: 'lesion', texto: (x) => `${x.autor} se lesionó en la copa y no juega: entra ${x.entra}` },
  ensayo: { icono: 'clipboard-list', img: 'pizarra', texto: (x) => `Partido preparado: ensayaron el viernes contra ${tacticaDe(x.tactica).nombre}` },
  lesion_amistoso: { icono: 'plus', img: 'lesion', texto: (x) => `${x.autor} se lesionó en el amistoso y no juega: entra ${x.entra}` },
};
// Goles a balón parado (4 dic): penalti, falta directa y de cabeza tras un córner
const JUGADA_GOL = { penalti: ' de penalti', falta: ' de falta directa', corner: ' de cabeza tras un córner' };
// Cómo fue la falta (simularPartido en logica/liga.js mide su intensidad)
const MOTIVO = { 'falta táctica': 'una falta táctica', 'entrada a destiempo': 'una entrada a destiempo', 'entrada dura': 'una entrada dura', 'entrada temeraria': 'una entrada temeraria' };

/** Goles y hechos de un partido en orden (los goles como hechos de tipo «gol»). */
// La falta que da pie a una falta directa (`previo`) va antes que su lanzamiento en el mismo minuto
export const eventosDe = (p) => [...(p.goles || []).map((g) => ({ ...g, tipo: 'gol' })), ...(p.hechos || [])].sort((a, b) => a.minuto - b.minuto || Number(!!b.previo) - Number(!!a.previo));

// Dibujo de cada hecho en el directo y la ficha de la liga (24 dic); los demás, con su icono de siempre
const DIBUJO_HECHO = { gol: '/sellos/balon.webp', parada: 'guante', guantes: 'guante', palo: 'bota', fuera: 'bota', tiro_bloqueado: 'escudo', penalti: 'bota', falta_directa: 'bota',
  corner: 'corner', cambio: 'cambio', amarilla: 'tarjeta-amarilla', roja: 'tarjeta-roja', sancion: 'tarjeta-roja', falta: 'silbato', falta_barrera: 'escudo', jugada: 'bota' };
function dibujoHecho(x, t) {
  const d = (x.resultado === 'parada' && x.tipo !== 'corner' ? 'guante' : DIBUJO_HECHO[x.tipo]) || t.img;
  return d ? h('img', { class: 'hecho__img', src: d.startsWith('/') ? d : `/iconos/${d}.webp`, alt: '', draggable: 'false', decoding: 'async' }) : null;
}

/** Una línea de «Lo que pasó» (también en el directo). `ilustrado`: con los dibujos en vez de los iconos de línea. */
export function filaHecho(p, x, { ilustrado = false } = {}) {
  const t = TIPO[x.tipo] || TIPO.fuera;
  // Frase según cómo fue (6 dic, logica/acciones.js); penaltis, faltas fallidas y sanciones, con la de siempre
  const frase = String(x.frase || textoAccion(x) || t.texto(x)).replace(/(\d)-(\d)/g, '$1\u2060-\u2060$2'); // el marcador no se parte en dos líneas; los momentos del modo carrera traen su frase
  return h('li', { class: ['hecho', `hecho--${x.tipo}`, `hecho--${x.equipo}`] },
    h('span', { class: ['hecho__minuto', !x.minuto && 'is-previa'] }, x.minuto ? `${x.minuto}'` : 'Previa'),
    h('span', { class: 'hecho__icono', 'aria-hidden': 'true' }, (ilustrado && dibujoHecho(x, t)) || (t.img ? IconoPartido(t.img, { clase: 'hecho__img' }) : t.icono ? icon(t.icono, { size: 16 }) : h('span', { class: `tarjeta tarjeta--${t.tarjeta || x.tipo}` }))),
    h('span', { class: 'hecho__texto' }, frase, x.tipo === 'gol' && x.asistencia && !x.frase ? h('span', { class: 'hecho__pase' }, `Asistencia de ${x.asistencia}`) : null, h('small', {}, nombreDe(p, x.equipo))));
}

// Jugadas de relleno: en la ficha de la liga salen al pedir todas
const MENORES = ['corner', 'falta', 'falta_barrera', 'tiro_bloqueado', 'jugada', 'fuera'];
/** «Lo que pasó» de la ficha de la liga: lo importante y, con el botón, todas las jugadas. */
function CronologiaLiga(p) {
  const total = eventosDe(p).length;
  const hay = eventosDe(p).some((x) => MENORES.includes(x.tipo));
  let todas = false;
  const caja = h('div', {});
  const pintar = () => caja.replaceChildren(...[Cronologia(p, { ilustrado: true, menores: todas }),
    hay ? h('button', { class: 'directo__ver-todo', type: 'button', 'aria-expanded': String(todas), onclick: () => { todas = !todas; pintar(); } },
      todas ? 'Ver solo lo importante' : `Ver todas las jugadas (${total})`, icon(todas ? 'chevron-up' : 'chevron-down', { size: 18 })) : null].filter(Boolean));
  pintar();
  return caja;
}

/** `ilustrado` (ficha de la liga): con dibujos y el marcador en el descanso y en el final. */
function Cronologia(p, { ilustrado = false, menores = true } = {}) {
  const todos = eventosDe(p).filter((x) => menores || !MENORES.includes(x.tipo));
  if (!todos.length) return h('p', { class: 'texto-suave' }, 'Un partido sin ocasiones claras.');
  const filas = [];
  let descanso = false;
  const al = (m) => (ilustrado ? ` (${['local', 'visitante'].map((l) => p.goles.filter((g) => g.equipo === l && g.minuto <= m).length).join('-')})` : '');
  let prorroga = false;
  for (const x of todos) {
    if (!descanso && x.minuto > 45) { filas.push(h('li', { class: 'hecho hecho--descanso' }, h('span', {}, `Descanso${al(45)}`))); descanso = true; }
    if (!prorroga && x.minuto > 90) { filas.push(h('li', { class: 'hecho hecho--descanso' }, h('span', {}, 'Prórroga'))); prorroga = true; }
    filas.push(filaHecho(p, x, { ilustrado }));
  }
  if (ilustrado && !descanso) filas.push(h('li', { class: 'hecho hecho--descanso' }, h('span', {}, `Descanso${al(45)}`)));
  if (p.prorroga && !prorroga) filas.push(h('li', { class: 'hecho hecho--descanso' }, h('span', {}, 'Prórroga: sin goles')));
  return h('ol', { class: 'cronologia' }, filas, p.penaltis ? TandaPenaltis(p) : null, h('li', { class: 'hecho hecho--descanso' }, h('span', {}, `Final${al(Infinity)}`)));
}

/** Tanda de penaltis de un partido de copa: cada lanzamiento con ✓ o ✗ y el resultado. */
export function TandaPenaltis(p) {
  const t = p.penaltis;
  return h('li', { class: 'tanda' },
    h('strong', {}, `Penaltis: ${t.local}-${t.visitante}`),
    h('ol', { class: 'tanda__lista' }, (t.tiros || []).map((x) => h('li', { class: ['tanda__tiro', `is-${x.equipo}`, x.gol ? 'is-gol' : 'is-fallo'] },
      icon(x.gol ? 'check' : 'x', { size: 14 }), `${x.autor} (${nombreDe(p, x.equipo)})`))));
}

export function Estadisticas(p) {
  const e = p.estadisticas;
  if (!e) return null;
  const fila = (titulo, [a, b], sufijo = '') => {
    const total = Math.max(1, a + b);
    return h('div', { class: 'estadistica' },
      h('div', { class: 'estadistica__cifras' }, h('b', {}, `${a}${sufijo}`), h('span', {}, titulo), h('b', {}, `${b}${sufijo}`)),
      h('div', { class: 'estadistica__barra', 'aria-hidden': 'true' },
        h('span', { class: 'is-local', style: { width: `${(a / total) * 100}%` } }), h('span', { class: 'is-visitante', style: { width: `${(b / total) * 100}%` } })));
  };
  return h('section', { class: 'partido-seccion partido-seccion--est' }, h('h3', {}, icon('chart-column', { size: 18 }), 'Estadísticas'),
    fila('Posesión', e.posesion, ' %'), fila('Tiros', e.tiros), fila('A puerta', e.aPuerta), e.corners ? fila('Córners', e.corners) : null, e.faltas ? fila('Faltas', e.faltas) : null, fila('Tarjetas', e.tarjetas));
}

/** Alineación de un equipo en un medio campo, con goles, tarjetas y MVP marcados. */
/** `caras` (directo y ficha de la liga, 24 dic): el retrato de cada uno y, junto al nombre, su nota o su media. */
export function Alineacion(p, lado, { conBanquillo = true, notas = null, caras = false } = {}) {
  const eq = p.equipos[lado];
  const sitios = FORMACIONES[eq.formacion] || FORMACIONES[FORMACION_INICIAL];
  const deLado = (tipo) => [...(tipo === 'gol' ? p.goles : (p.hechos || []).filter((x) => x.tipo === tipo))].filter((x) => x.equipo === lado);
  const cuenta = (lista, nombre) => lista.filter((x) => x.autor === nombre).length;
  const goles = deLado('gol'); const amarillas = deLado('amarilla'); const rojas = deLado('roja');
  const cambios = deLado('cambio'); const lesionados = deLado('lesion');
  const mvpAqui = p.mvp && [...(eq.jugadores || []), ...(eq.suplentes || [])].some((j) => j.nombre === p.mvp.nombre) && (p.mvp.equipo ? p.mvp.equipo === lado : true);
  const sale = (nombre) => cambios.find((c) => c.sale === nombre);
  return h('div', { class: 'alineacion' },
    h('p', { class: 'alineacion__cabecera' }, escudoDe(eq, 'sm'), h('strong', {}, nombreDe(p, lado)),
      h('span', {}, `${eq.formacion || FORMACION_INICIAL}${eq.tactica ? ` · ${tacticaDe(eq.tactica).nombre}` : ''}`)),
    h('div', { class: ['alineacion__campo', caras && 'con-caras', (eq.jugadores || []).length > 7 && 'is-once'], role: 'list', 'aria-label': `Alineación de ${eq.nombre}` },
      (eq.jugadores || []).map((j, i) => {
        // Fútbol 11 (modo carrera): cada jugador trae su sitio en el campo (x, y) y su demarcación (etiqueta)
        const s0 = j.x != null && j.y != null ? { x: j.x, y: j.y, pos: j.etiqueta || j.pos } : (sitios[i] || { x: 50, y: 50, pos: j.pos });
        const s = (j.x == null && j.rol && (zonasDe(s0).find((z) => z.id === j.zona) || zonasDe(s0).find((z) => z.id === j.rol))) || s0; // su hueco en la pizarra
        const g = cuenta(goles, j.nombre); const am = cuenta(amarillas, j.nombre); const ro = cuenta(rojas, j.nombre);
        const esMvp = mvpAqui && p.mvp.nombre === j.nombre;
        const cantera = j.cantera || j.nombre === 'Canterano';
        return h('div', { class: ['alineado', cantera && 'is-cantera', j.humano && 'is-humano', j.rareza && `rareza-${j.rareza}`], role: 'listitem', style: { left: `${s.x}%`, top: `${s.y}%` } },
          !caras && notas?.[j.nombre] != null ? h('span', { class: ['alineado__nota', notas[j.nombre] >= 7 && 'is-buena', notas[j.nombre] < 6 && 'is-mala'] }, num1(notas[j.nombre])) : null,
          h('span', { class: 'alineado__ficha' }, caras ? CaraJugador(j, eq) : null, h('b', {}, j.etiqueta || j.pos || s.pos), j.media ? h('small', {}, String(j.media)) : null,
            esMvp ? h('span', { class: 'alineado__mvp', title: 'MVP' }, icon('star', { size: 10, fill: true })) : null),
          h('span', { class: 'alineado__nombre' }, j.nombre === 'Canterano' ? 'Canterano' : j.nombre.split(' ').slice(-1)[0],
            g ? h('span', { class: 'alineado__goles', title: `${g} ${g === 1 ? 'gol' : 'goles'}` }, icon('goal', { size: 10 }), g > 1 ? String(g) : '') : null,
            am ? h('span', { class: 'tarjeta tarjeta--amarilla', title: 'Amarilla' }) : null,
            ro ? h('span', { class: 'tarjeta tarjeta--roja', title: 'Roja' }) : null,
            cuenta(lesionados, j.nombre) ? h('span', { class: 'alineado__lesion', title: 'Lesionado' }, icon('plus', { size: 10 })) : null,
            caras && (notas?.[j.nombre] ?? j.media) != null ? h('span', { class: 'alineado__valor' }, notas ? (notas[j.nombre] != null ? num1(notas[j.nombre]) : '–') : String(j.media)) : null,
            sale(j.nombre) ? h('span', { class: 'alineado__sale', title: `Sale en el ${sale(j.nombre).minuto}'` }, icon('arrow-down', { size: 10 })) : null),
          h('span', { class: 'visually-hidden' }, `${j.nombre}${cantera ? ' (canterano)' : ''}, ${j.pos}${g ? `, ${g} ${g === 1 ? 'gol' : 'goles'}` : ''}${am ? ', amarilla' : ''}${ro ? ', roja' : ''}${sale(j.nombre) ? `, sustituido en el ${sale(j.nombre).minuto}` : ''}${esMvp ? ', MVP' : ''}`));
      })),
    conBanquillo ? BanquilloDe(p, lado, { notas, caras }) : null);
}

/** Banquillo de un lado del partido (con sus goles, tarjetas, cambios y MVP). */
function BanquilloDe(p, lado, opciones = {}) {
  const eq = p.equipos[lado];
  const deLado = (tipo) => [...(tipo === 'gol' ? p.goles : (p.hechos || []).filter((x) => x.tipo === tipo))].filter((x) => x.equipo === lado);
  const mvpAqui = p.mvp && (eq.suplentes || []).some((j) => j && j.nombre === p.mvp.nombre) && (p.mvp.equipo ? p.mvp.equipo === lado : true);
  return Banquillo(eq, { goles: deLado('gol'), amarillas: deLado('amarilla'), rojas: deLado('roja'), cambios: deLado('cambio'), mvp: mvpAqui ? p.mvp.nombre : null, ...opciones });
}

/** Suplentes: quién entró (minuto y por quién, con sus goles y tarjetas) y quién se quedó sin jugar. */
function Banquillo(eq, { goles, amarillas, rojas, cambios, mvp, notas = null, caras = false }) {
  const lista = (eq.suplentes || []).filter(Boolean);
  if (!lista.length) return null;
  const cuenta = (l, n) => l.filter((x) => x.autor === n).length;
  return h('div', { class: ['alineacion__banquillo', caras && 'con-caras'] },
    h('h4', {}, icon('armchair', { size: 14 }), 'Banquillo'),
    h('ul', {}, lista.map((j) => {
      const c = cambios.find((x) => x.entra === j.nombre);
      const g = cuenta(goles, j.nombre);
      return h('li', { class: [c && 'is-entro', j.cantera && 'is-cantera', j.rareza && `rareza-${j.rareza}`] },
        caras ? h('span', { class: 'alineado__ficha' }, CaraJugador(j, eq)) : null,
        h('b', {}, j.pos), h('span', {}, j.nombre),
        caras && (notas ? notas[j.nombre] != null : j.media) ? h('span', { class: 'alineado__valor' }, notas ? num1(notas[j.nombre]) : String(j.media)) : null,
        c ? h('small', {}, icon('arrow-up', { size: 11 }), `${c.minuto}' por ${c.sale.split(' ').slice(-1)[0]}`) : h('small', {}, 'No jugó'),
        g ? h('span', { class: 'alineado__goles' }, icon('goal', { size: 10 }), g > 1 ? String(g) : '') : null,
        cuenta(amarillas, j.nombre) ? h('span', { class: 'tarjeta tarjeta--amarilla' }) : null,
        cuenta(rojas, j.nombre) ? h('span', { class: 'tarjeta tarjeta--roja' }) : null,
        mvp === j.nombre ? h('span', { class: 'alineado__mvp', title: 'MVP' }, icon('star', { size: 10, fill: true })) : null);
    })));
}

/**
 * Alineaciones con pestañas local/visitante. Con `compacta` (ficha del partido: al lado de las estadísticas)
 * devuelve { seccion, banquillo }: el banquillo va aparte, debajo y a lo ancho, y cambia con la pestaña.
 */
/*
 * Pestaña elegida por partido (13 dic, aviso del usuario: el directo se repinta entero cada pocos segundos y
 * volvía siempre al local). Se recuerda mientras la página esté abierta, por los nombres de los dos equipos.
 */
const PESTANAS = new Map();
const clavePestana = (p, tipo) => `${tipo}|${p.equipos?.local?.nombre}|${p.equipos?.visitante?.nombre}`;
const recordada = (p, tipo, porDefecto) => PESTANAS.get(clavePestana(p, tipo)) ?? porDefecto;
const recordar = (p, tipo, valor) => PESTANAS.set(clavePestana(p, tipo), valor);

export function Alineaciones(p, { compacta = false, conNotas = false, caras = false, notas = null } = {}) {
  let lado = recordada(p, 'lado', p.mio || 'local');
  const caja = h('div', {});
  const banca = h('div', { class: 'partido-banquillo' });
  const tab = (l) => h('button', { class: ['tab', lado === l && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': lado === l ? 'true' : 'false', onclick: () => { lado = l; recordar(p, 'lado', l); pintar(); } },
    p.equipos[l].nombre);
  const pintar = () => {
    caja.replaceChildren(h('div', { class: 'tabs tabs--2', role: 'tablist' }, tab('local'), tab('visitante')), Alineacion(p, lado, { conBanquillo: !compacta, caras, notas: notas ? notas[lado] : conNotas ? Object.fromEntries(notasCarrera(p, lado).map((n) => [n.nombre, n.nota])) : null }));
    if (compacta) { const b = BanquilloDe(p, lado); banca.replaceChildren(...(b ? [b] : [])); }
  };
  pintar();
  const seccion = h('section', { class: ['partido-seccion', compacta && 'partido-seccion--compacta'] }, h('h3', {}, icon('shirt', { size: 18 }), 'Alineaciones'), caja);
  return compacta ? { seccion, banquillo: banca } : seccion;
}

/**
 * Alineaciones de la previa (6 dic, a petición del usuario): ya no se pueden tocar, así que se ven en lista, por
 * líneas, con la demarcación de cada uno (su rol en la pizarra) y su media, y el banquillo; o en el campo.
 */
const LINEAS = [['POR', 'Portería'], ['DEF', 'Defensa'], ['MC', 'Centro del campo'], ['DEL', 'Delantera']];
const demarcacion = (j) => {
  const r = (ROLES[j.pos] || []).find((x) => x.id === j.rol) || (ROLES[j.pos] || []).find((x) => x.defecto);
  return r ? r.nombre : j.pos;
};
function ListaAlineacion(p, lado) {
  const eq = p.equipos[lado];
  const fila = (j, suplente = false) => h('li', { class: ['alin-lista__fila', j.rareza && `rareza-${j.rareza}`, (j.cantera || j.nombre === 'Canterano') && 'is-cantera'] },
    h('b', { class: 'alin-lista__pos' }, j.pos || '—'),
    h('span', { class: 'alin-lista__nombre' }, h('strong', {}, j.nombre), h('small', {}, suplente ? 'Suplente' : j.cantera ? 'Canterano' : demarcacion(j))),
    j.media ? h('span', { class: 'alin-lista__media' }, String(j.media)) : null);
  const jug = eq.jugadores || [];
  return h('div', { class: 'alin-lista' },
    h('p', { class: 'alineacion__cabecera' }, escudoDe(eq, 'sm'), h('strong', {}, nombreDe(p, lado)), h('span', {}, eq.formacion || FORMACION_INICIAL)),
    ...LINEAS.map(([pos, titulo]) => {
      const de = jug.filter((j) => (j.pos || 'MC') === pos);
      return de.length ? h('div', { class: 'alin-lista__linea' }, h('h4', {}, titulo), h('ul', {}, de.map((j) => fila(j)))) : null;
    }),
    (eq.suplentes || []).length ? h('div', { class: 'alin-lista__linea' }, h('h4', {}, 'Banquillo'), h('ul', {}, eq.suplentes.map((j) => fila(j, true)))) : null);
}
export function AlineacionesPrevia(p) {
  let lado = recordada(p, 'lado', p.mio || 'local');
  let vista = recordada(p, 'vista', 'lista');
  const caja = h('div', {});
  const tab = (l) => h('button', { class: ['tab', lado === l && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': lado === l ? 'true' : 'false', onclick: () => { lado = l; recordar(p, 'lado', l); pintar(); } },
    p.equipos[l].nombre);
  const modo = (v, texto, ic) => h('button', { class: ['alin-modo__btn', vista === v && 'is-activa'], type: 'button', 'aria-pressed': vista === v ? 'true' : 'false', onclick: () => { vista = v; recordar(p, 'vista', v); pintar(); } },
    icon(ic, { size: 14 }), texto);
  const pintar = () => caja.replaceChildren(
    h('div', { class: 'tabs tabs--2', role: 'tablist' }, tab('local'), tab('visitante')),
    h('div', { class: 'alin-modo' }, modo('lista', 'Lista', 'list'), modo('campo', 'Campo', 'shirt')),
    vista === 'lista' ? ListaAlineacion(p, lado) : Alineacion(p, lado, { caras: true }));
  pintar();
  return h('section', { class: 'partido-seccion' }, h('h3', {}, icon('shirt', { size: 18 }), 'Alineaciones'), caja);
}

/** Clima, estadio y césped del partido en una línea (ficha del modo carrera). */
function Condiciones(p) {
  if (!p.condiciones) return null;
  const clima = climaPorId(p.condiciones.clima);
  return h('p', { class: 'partido__condiciones' }, icon(clima.icono, { size: 16 }),
    h('span', {}, h('strong', {}, nombreEstadioDe(p.condiciones, p.equipos?.local?.nombre)), ` · ${textoCondiciones(p.condiciones)}`,
      p.condiciones.espectadores ? ` · ${String(p.condiciones.espectadores).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} espectadores` : '',
      p.condiciones.arbitro ? ` · árbitro ${p.condiciones.arbitro.nombre} (${estiloArbitro(p.condiciones.arbitro.estilo).nombre.toLowerCase()})` : ''));
}

/** Goleadores de un lado con sus minutos: «Bravo 12', 58'». */
export function Goleadores(p, lado) {
  const de = new Map();
  for (const g of p.goles.filter((x) => x.equipo === lado)) de.set(g.autor, [...(de.get(g.autor) || []), `${g.minuto}'`]);
  return h('ul', { class: 'goleadores' }, [...de].map(([autor, minutos]) => h('li', {}, h('img', { src: '/sellos/balon.webp', alt: '', width: 16, height: 16 }),
    h('span', {}, `${autor.split(' ').slice(-1)[0]} ${minutos.join(', ')}`))));
}

/** «Tras la prórroga» / «Penaltis 4-3» de un partido de copa (6 dic). */
export function textoDesempate(p) {
  if (p.penaltis) return `Penaltis ${p.penaltis.local}-${p.penaltis.visitante}`;
  if (p.prorroga) return 'Tras la prórroga';
  return null;
}

const num1 = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

/** Estadio y clima en una línea («Campo de la Vía · lluvia»), para el directo del modo carrera. */
export function estadioYClima(p) {
  if (!p?.condiciones) return null;
  const c = climaPorId(p.condiciones.clima);
  return { icono: c.icono, texto: `${nombreEstadioDe(p.condiciones, p.equipos?.local?.nombre)} · ${c.nombre.toLowerCase()}` };
}

/**
 * Ficha del partido de 11 (modo carrera) con el diseño del usuario (12 dic, tablero `9_partidos`): marcador con
 * el resultado del club, planteamientos, «Lo que pasó» en línea de tiempo (el club a un lado, el rival al otro),
 * estadísticas enfrentadas, los mejores del club con su nota, la alineación con las notas y la crónica en recorte.
 */
function FichaCarrera(p, subtitulo) {
  const l = p.equipos.local; const v = p.equipos.visitante;
  const mio = p.local === 'club' ? 'local' : p.visitante === 'club' ? 'visitante' : (p.mio || 'local');
  const pm = { ...p, mio };
  const [a, b] = mio === 'local' ? [p.golesLocal, p.golesVisitante] : [p.golesVisitante, p.golesLocal];
  const res = a > b ? ['Ganado', 'v'] : a < b ? ['Perdido', 'd'] : ['Empate', 'e'];
  // Partido entre dos rivales (pestaña Jornada, 17 dic): sin Ganado/Perdido, que es desde el club
  const ajeno = p.amistoso == null && !p.mio && p.local && p.visitante && p.local !== 'club' && p.visitante !== 'club';
  const goleadores = (lado) => h('ul', { class: 'fc-marcador__goleadores' },
    p.goles.filter((g) => g.equipo === lado).map((g) => h('li', {}, `${g.autor.split(' ').slice(-1)[0]} ${g.minuto}'`)));
  const plan = (lado) => { const e = p.equipos[lado]; const t = tacticaDe(p.tacticas?.[lado] || e.tactica);
    return h('span', {}, IconoTactica(t, 22), h('b', {}, `${e.formacion ? `${e.formacion} · ` : ''}${t.nombre}`)); };
  const notas = notasCarrera(pm, mio).slice(0, 3); // la misma nota que las estadísticas del club
  const mvpNombre = p.mvp?.nombre;
  const caraDe = (n) => { const j = [...(p.equipos[mio].jugadores || []), ...(p.equipos[mio].suplentes || [])].find((x) => x && x.nombre === n.nombre);
    return RetratoMister(j?.avatar || avatarFutbolistaPorDefecto(n.nombre, p.equipos[mio].escudo?.colores), { escudo: p.equipos[mio].escudo, nombre: n.nombre, tamano: 'md', etiqueta: `Cara de ${n.nombre}` }); };
  return h('div', { class: 'ficha-partido ficha-carrera' },
    subtitulo ? h('p', { class: 'fc-sub' }, subtitulo) : null,
    h('section', { class: 'fc-marcador' },
      h('div', { class: 'fc-marcador__equipo' }, escudoDe(l, 'lg'), h('strong', {}, l.nombre), goleadores('local')),
      h('div', { class: 'fc-marcador__centro' },
        h('span', { class: 'fc-marcador__goles', 'aria-label': `${p.golesLocal} a ${p.golesVisitante}` }, `${p.golesLocal} - ${p.golesVisitante}`),
        ajeno ? null : h('span', { class: ['fc-marcador__res', `is-${res[1]}`] }, res[0])),
      h('div', { class: 'fc-marcador__equipo' }, escudoDe(v, 'lg'), h('strong', {}, v.nombre), goleadores('visitante'))),
    h('p', { class: 'fc-planes' }, plan('local'), h('i', { 'aria-hidden': 'true' }), plan('visitante')),
    Condiciones(p),
    h('section', { class: 'partido-seccion fc-seccion' }, h('h3', {}, icon('clock', { size: 20 }), 'Lo que pasó'), h('div', { class: 'fc-linea' }, Cronologia(pm))),
    Estadisticas(p),
    notas.length ? h('section', { class: 'partido-seccion fc-seccion' }, h('h3', {}, icon('star', { size: 20, fill: true, className: 'icono-oro' }), 'Mejores del partido'),
      h('ul', { class: 'fc-mejores' }, notas.map((n) => h('li', { class: n.nombre === mvpNombre && 'is-mvp' },
        h('span', { class: 'fc-mejores__cara' }, caraDe(n)), h('b', { class: 'fc-mejores__nota' }, num1(n.nota)),
        h('strong', {}, n.nombre.split(' ').slice(-1)[0]), n.nombre === mvpNombre ? h('span', { class: 'fc-mejores__mvp' }, 'MVP') : null)))) : null,
    h('div', { class: 'fc-alineacion' }, Alineaciones(pm, { conNotas: true })),
    p.resumen || p.cronicaRef ? h('section', { class: 'cronica-completa' }, CronicaCompleta(p)) : null);
}

/** `fecha` (AAAA-MM-DD): el día que se jugó, para la cabecera de la ficha. */
export function abrirPartido(p, { jornada, titulo = null, onRepeticion = null, carrera = false, subtitulo = null, fecha = null } = {}) {
  if (carrera) {
    abrirHoja({ titulo: titulo || 'Ficha del partido', clase: 'hoja--partido hoja--carrera hoja--ficha-carrera', contenido: FichaCarrera(p, subtitulo) });
    return;
  }
  abrirHoja({ titulo: titulo || (jornada ? `Jornada ${jornada}` : 'Partido'), clase: 'hoja--partido hoja--ficha-liga', contenido: FichaLiga(p, { jornada, onRepeticion, fecha }) });
}

/**
 * Ficha de un partido de liga o copa (24 dic, tablero del usuario `ficha_partido` de tools/prompts_partidos_liga.json):
 * marcador con goleadores, tácticas con su encaje, condiciones, repetición, línea de tiempo, estadísticas, los tres
 * mejores con el MVP en medio, alineaciones con caras y notas, y la crónica.
 */
function FichaLiga(p, { jornada, onRepeticion, fecha }) {
  const rival = p.mio === 'local' ? 'visitante' : 'local';
  const gana = p.ganador || (p.golesLocal > p.golesVisitante ? 'local' : p.golesVisitante > p.golesLocal ? 'visitante' : null);
  const res = !p.mio ? null : gana === p.mio ? ['Ganado', 'v'] : gana === rival ? ['Perdido', 'd'] : ['Empate', 'e'];
  const equipo = (lado) => h('div', { class: 'fl-marcador__equipo' }, escudoDe(p.equipos[lado], 'lg'), h('strong', {}, nombreDe(p, lado)), Puesto(p, lado), Goleadores(p, lado));
  const plan = (lado) => { const t = tacticaDe(p.tacticas?.[lado]); const encaje = p.encaje?.[lado];
    return h('li', { class: `is-${lado}` }, IconoTactica(t, 44), h('p', {}, h('strong', {}, t.nombre), encaje != null ? h('span', {}, 'Encaje ', h('b', {}, `${encaje} %`)) : null),
      encaje != null ? h('i', { 'aria-hidden': 'true' }, h('b', { style: { width: `${encaje}%` } })) : null); };
  const todas = ['local', 'visitante'].flatMap((lado) => notasCompletas(p, lado, { todos: true }).map((n) => ({ ...n, lado })));
  const notas = Object.fromEntries(['local', 'visitante'].map((lado) => [lado, Object.fromEntries(todas.filter((n) => n.lado === lado).map((n) => [n.nombre, n.nota]))]));
  const esMvp = (n) => n.nombre === p.mvp?.nombre && (!p.mvp.equipo || p.mvp.equipo === n.lado);
  const [primero, segundo, tercero] = [...todas].sort((a, b) => Number(esMvp(b)) - Number(esMvp(a)) || b.nota - a.nota || b.bruta - a.bruta);
  const mejor = (n) => { const eq = p.equipos[n.lado]; const j = [...(eq.jugadores || []), ...(eq.suplentes || [])].find((x) => x?.nombre === n.nombre) || n;
    return h('li', { class: [esMvp(n) && 'is-mvp', j.rareza && `rareza-${j.rareza}`] }, CaraJugador(j, eq), h('b', { class: 'fl-mejores__nota' }, num1(n.nota)),
      esMvp(n) ? h('span', { class: 'fl-mejores__mvp' }, h('img', { src: '/sellos/estrella.webp', alt: '', width: 20, height: 20 }), 'MVP') : null,
      h('strong', {}, n.nombre.split(' ').slice(-1)[0]), n.motivo?.length ? h('small', {}, n.motivo.join(' · ')) : null); };
  const dia = fecha ? new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) : null;
  return h('div', { class: 'ficha-partido ficha-liga' },
    h('p', { class: 'fl-fecha' }, [dia, 'Final'].filter(Boolean).join(' · ')),
    h('section', { class: 'fl-marcador' }, equipo('local'),
      h('div', { class: 'fl-marcador__centro' },
        h('span', { class: 'fl-marcador__goles', 'aria-label': `${p.golesLocal} a ${p.golesVisitante}` }, `${p.golesLocal} - ${p.golesVisitante}`),
        res ? h('span', { class: ['fl-marcador__res', `is-${res[1]}`] }, res[0]) : null,
        textoDesempate(p) ? h('small', {}, textoDesempate(p)) : null),
      equipo('visitante')),
    p.tacticas?.local || p.tacticas?.visitante ? h('ul', { class: 'fl-planes' }, plan('local'), plan('visitante')) : null,
    CondicionesPartido(p.condiciones, { local: p.equipos.local.nombre }),
    onRepeticion ? h('button', { class: 'btn btn--primario btn--repeticion', type: 'button', onclick: onRepeticion }, icon('play', { size: 20 }), 'Ver la repetición') : null,
    h('section', { class: 'partido-seccion' }, h('h3', {}, 'Lo que pasó'), CronologiaLiga(p)),
    Estadisticas(p),
    primero ? h('section', { class: 'partido-seccion' }, h('h3', {}, 'Mejores del partido'),
      h('ul', { class: 'fl-mejores' }, [segundo, primero, tercero].filter(Boolean).map(mejor))) : null,
    Alineaciones(p, { caras: true, notas }),
    h('section', { class: 'cronica-completa' }, CronicaCompleta(p, { jornada })));
}
