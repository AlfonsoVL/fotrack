// Equipo de la semana (diseños: Mi equipo, Elegir jugador, Detalle de química, Semana sin cromos,
// Equipo cerrado). La lógica está en src/logica/equipo.js; aquí solo se pinta y se guarda.
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { PlacaEspecial } from '../components/PlacaEspecial.js';
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TarjetaJugadorSemana } from '../components/JugadorSemana.js';
import { TarjetaVestuario } from '../components/Vestuario.js';
import { TopBar } from '../components/TopBar.js';
import { abrirCromo } from '../components/CromoDetalle.js';
import { MEDIA_MAX, mediaConForma } from '../logica/atributos.js';
import { Estrellas, RAREZA } from '../components/Cromo.js';
import { FichaJugador, ChapaForma, ChapaMedia, MarcaBaja, NIVELES_MEDIA, signo } from '../components/FichaJugador.js';
import { trazosQuimica } from '../logica/trazosQuimica.js';
import { Retrato } from '../components/Retrato.js';
import { abrirHoja } from '../components/Hoja.js';
import { abrirElegirJugador } from './ElegirJugador.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';
import { duracionCorta, apellidoDe } from '../lib/format.js';
import { Marca } from '../components/Sello.js';
import { escudoPropio, SinClub, CabeceraEquipo, CabeceraEntrenador, PuntosYHabilidades, EstadioClub } from './MiClubScreen.js';
import { CabeceraSeccion } from '../components/CabeceraSeccion.js';
import { Escudo } from '../components/Escudo.js';
import { EscudoEquipo } from '../components/EscudoEquipo.js';
import { tactica as tacticaDe, FAMILIARIDAD, INTENSIDADES, intensidadDe, formaEntrenamiento, extraFamiliaridad, extraLibreta, nivelHabilidad, formaVestuario, PLAN_B_MINUTOS, PLAN_B_CUANDO } from '../logica/manager.js';
import { lecturaColocacion, rivalCon } from '../logica/colocacion.js';
import { liderazgoDe, FORMACIONES, FORMACION_INICIAL, zonasDe, ROLES, HORA_LIMITE, CIERRE_HORA, MAX_VETERANOS, posCantera, idSuplente, rolBase, rolDe, rolPolivalente } from '../logica/equipo.js';
import { EFECTOS } from '../logica/especiales.js';
import { DEMARCACIONES, dominaPuesto, mediaFuera } from '../logica/posiciones.js';
import { Puestos, IconoPuesto, nombrePuesto, textoPuestos } from '../components/Puestos.js';
import { eficaciaMarcaje, LINEA_PLAN_B } from '../logica/liga.js';
import { IconoPartido } from '../components/IconoPartido.js';
import { TarjetaAmistoso, lesionadosAmistoso, bajasAmistoso } from '../components/Amistoso.js';
import { ComoSeCalculaQuimica } from '../components/ReglasLiga.js';
import { ALTURAS, RIEGOS, estadioDe, factorCondiciones, estiloArbitro } from '../logica/condiciones.js';

// Partidos como veterano que le quedan esta temporada (12 dic); contando el de esta semana si juega
const textoQuedan = (c) => (c.veterano && c.quedan != null ? h('span', { class: ['candidato__quedan', c.quedan <= 1 && 'is-ultimo'] }, icon('repeat', { size: 12 }),
  c.quedan <= 1 ? 'Su último partido como veterano esta temporada' : `Le quedan ${c.quedan} partidos como veterano esta temporada`) : null);
const NOMBRE_POS = { POR: 'Portero', DEF: 'Defensa', MC: 'Centrocampista', DEL: 'Delantero' };
const TIPO = {
  fuerte: { titulo: 'Compañeros', icono: 'handshake', texto: (v) => `Fueron compañeros de verdad en el ${v.clubNombre} (${v.desde}–${v.hasta}).` },
  medio: { titulo: 'Selección', icono: 'globe', texto: (v) => `Comparten la selección (${v.pais}).` },
  debil: { titulo: 'Mismo club', icono: 'shield', texto: (v) => `Jugaron en el mismo club en distintas épocas (${v.clubNombre}).` },
};

const metrica = (titulo, valor, extra = '', nota = null) => h('div', { class: ['metrica', extra] }, h('span', { class: 'metrica__titulo' }, titulo), h('span', { class: 'metrica__valor' }, valor),
  nota ? h('small', { class: 'metrica__nota' }, nota) : null);
const conSigno = (n) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;
const Delta = (n) => (n ? h('span', { class: ['marcador__delta', n < 0 && 'is-baja'], 'aria-hidden': 'true' }, `${n > 0 ? '▲' : '▼'}${Math.abs(n)}`) : null);

/** Marcador fijo encima del campo: media + lo que aporta la química = puntuación. `cambio` son las diferencias tras el
 *  último cambio en el equipo. Siempre oscuro, también con el tema claro. */
function Marcador(e, cambio) {
  // La química no se suma tal cual (12 dic): la flecha dice lo que aporta a la puntuación
  const aporte = e.aporte ?? e.quimica;
  const dato = (titulo, valor, clase, ...extra) => h('div', { class: ['marcador__dato', clase] },
    h('span', { class: 'marcador__titulo' }, titulo), h('span', { class: 'marcador__cifras' }, h('b', {}, valor), ...extra));
  return h('div', { class: ['marcador', cambio && 'is-cambio'], role: 'img',
    'aria-label': `Media ${e.media}. Química ${conSigno(e.quimica)}, que aporta ${conSigno(aporte)}. Puntuación ${e.puntuacion}.` },
    dato('Media', String(e.media), '', Delta(cambio?.media)),
    h('span', { class: 'marcador__signo' }, '+'),
    dato('Química', conSigno(e.quimica), `marcador__dato--quimica${e.quimica < 0 ? ' is-negativa' : ''}`, Delta(cambio?.quimica), h('span', { class: 'marcador__aporte' }, h('i', {}, conSigno(aporte)))),
    h('span', { class: 'marcador__signo' }, '='),
    h('div', { class: 'marcador__total' }, dato('Puntuación', String(e.puntuacion), '', Delta(cambio?.puntuacion))));
}

// Canterano: un chaval inventado distinto en cada hueco, con la camiseta del club del míster (o gris si aún no lo ha
// creado) y el aro gris pizarra.
const CANTERA = [
  { cara: 'b', piel: 1, pelo: 'corto', colorPelo: '#34251f' }, { cara: 'b', piel: 3, pelo: 'rapado', colorPelo: '#17191e' },
  { cara: 'a', piel: 0, pelo: 'flequillo', colorPelo: '#c49a43' }, { cara: 'c', piel: 2, pelo: 'tupe', colorPelo: '#17191e' },
  { cara: 'b', piel: 5, pelo: 'afro', colorPelo: '#17191e' }, { cara: 'e', piel: 1, pelo: 'rizado', colorPelo: '#70452e' },
  { cara: 'f', piel: 0, pelo: 'media-melena', colorPelo: '#70452e' },
];
function retratoCantera(c, i, club) {
  const [c1, c2] = club?.length === 2 ? club : ['#5a6b7d', '#8b9bab'];
  return { ...CANTERA[i % CANTERA.length], barba: null, camiseta: c.pos === 'POR' ? 'portero' : 'lisa',
    colores: c.pos === 'POR' ? ['#3a3a3a', '#1a1a1a', c1] : [c1, c2, c2], escudo: null };
}

// Rol de la pizarra junto al puesto (4 dic)
const ROL_CORTO = { lateral: 'LAT', pivote: 'PIV', llegador: 'LLE', falso9: 'F9' };

// Sitio de cada ficha en el campo, en % y en el orden de FORMACIONES (24 dic): más abierto que la pizarra para que ninguna
// pise la media, el nombre o las marcas de otra y quepan los puntos de química entre ellas, sin salirse de las líneas. El
// rol no mueve la ficha: no cabrían.
const ALTO_CAMPO = 450; // con 300 de ancho: la proporción 2:3 del campo
const SITIOS_CAMPO = {
  '2-3-1': [[50, 82], [25, 64], [75, 64], [16, 37], [50, 43], [84, 37], [50, 10]],
  '3-2-1': [[50, 82], [16, 66], [50, 59], [84, 66], [27, 36], [73, 36], [50, 10]],
  '2-2-2': [[50, 82], [26, 65], [74, 65], [18, 38], [82, 38], [30, 11], [70, 11]],
  '2-1-3': [[50, 82], [25, 64], [75, 64], [50, 41], [16, 17], [50, 10], [84, 17]],
  '3-1-2': [[50, 82], [16, 65], [50, 59], [84, 65], [50, 35], [28, 11], [72, 11]],
};

/**
 * Quién no puede jugar esta semana (28 dic, a petición del usuario): id → { tipo, corto, textos }. Con `ligaId` (2 o más
 * ligas, cada una con su alineación), solo las bajas de esa liga. Los lesionados del amistoso, solo cuando ya se ha visto
 * (lesionadosAmistoso).
 */
function bajasDe(d, ligaId = null) {
  const rivales = (d.rivales || []).filter((r) => ligaId == null || String(r.ligaId) === ligaId);
  const domingo = rivales.filter((r) => !r.descansa);
  const amistoso = !d.amistoso?.liga || ligaId == null || d.amistoso.liga.id === ligaId;
  const todas = [...rivales.flatMap((r) => (r.bajas || []).map((b) => ({ ...b, liga: r.liga, ligaId: r.ligaId }))),
    ...(domingo.length && amistoso ? bajasAmistoso(d.amistoso).map((b) => ({ ...b, motivo: 'lesion_amistoso' })) : [])];
  const TEXTO = {
    sancion: 'Sancionado: vio la roja en la última jornada y no juega este domingo.',
    lesion_copa: 'Lesionado en la copa: no juega la jornada de liga de este domingo.',
    sancion_copa: 'Sancionado en la copa: vio la roja en la ronda anterior y no juega la de este miércoles.',
    lesion_amistoso: 'Lesionado en el amistoso: no juega este domingo.',
  };
  const out = new Map();
  for (const id of new Set(todas.map((b) => b.id))) {
    const suyas = todas.filter((b) => b.id === id);
    const [b] = suyas;
    const tipo = b.motivo.startsWith('lesion') ? 'lesion' : 'sancion';
    out.set(id, { tipo, corto: `${tipo === 'lesion' ? 'Lesionado' : 'Sancionado'}${b.motivo === 'sancion_copa' ? ' en la copa' : ''}`, textos: suyas.map((x) => TEXTO[x.motivo]) });
  }
  return out;
}
/** Pone (o quita) la marca `baja` en una lista de casillas, suplentes o candidatos. */
const conBajas = (lista, bajas) => { for (const c of lista || []) if (c?.cromo) c.baja = bajas.get(c.cromo.jugador) || null; return lista; };

/** Etiqueta para lectores de pantalla de una ficha del campo o del banquillo. */
const describe = (c) => (c.cromo
  ? `${NOMBRE_POS[c.pos]}: ${c.cromo.nombre}, media ${c.media}, forma ${signo(c.forma || 0)}${c.capitan ? ', capitán' : ''}${c.veterano ? ', de una semana anterior' : ''}${c.fueraDePosicion ? ', fuera de su posición' : ''}${c.baja ? `, ${c.baja.corto}` : ''}`
  : `${NOMBRE_POS[c.pos]}: canterano, media ${c.media}`);

/** Campo visto desde arriba con las 7 fichas (24 dic, diseño del usuario) y las líneas de química que suman, cada una con
 * sus puntos. El tipo se distingue por el color y por el dibujo (gruesa, continua, a trazos o de puntos) y el reparto por
 * el campo lo hace trazosQuimica. Las relaciones que no suman no se dibujan
 * (están en la hoja de química). */
export function Campo(e, { onCasilla, club = null, escudo = null }) {
  const sitios = SITIOS_CAMPO[e.formacion] || SITIOS_CAMPO[FORMACION_INICIAL];
  const fichas = e.casillas.map((c, i) => {
    const [x, y] = sitios[i];
    const nombre = c.cromo ? apellidoDe(c.cromo.nombre) : 'Canterano';
    return { x: x * 3, y: (y * ALTO_CAMPO) / 100, ancho: Math.max(18, nombre.length * 2.7) };
  });
  const lineas = [...e.vinculos.map((v) => ({ ...v, clase: v.tipo })),
    ...(e.relaciones || []).filter((v) => v.refuerzo).map((v) => ({ ...v, puntos: v.refuerzo, clase: 'suma' }))];
  const trazos = trazosQuimica(fichas, lineas, { alto: ALTO_CAMPO });
  // Debajo, un borde oscuro que separa la línea del césped y de las que cruza; encima, la línea y un punto donde toca a cada ficha
  const svg = lineas.map((v, i) => {
    const d = `d="${trazos[i].d}"`;
    return `<g class="linea-quimica linea-quimica--${v.clase}" data-a="${v.a}" data-b="${v.b}" style="--i:${i}">`
      + `<path class="linea__borde" ${d}/><path class="linea__trazo" ${d}/>`
      + (v.clase === 'fuerte' ? `<path class="linea__luz" ${d} pathLength="100"/>` : '')
      + trazos[i].extremos.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${v.clase === 'suma' ? 2.4 : 3.4}"/>`).join('')
      + '</g>';
  }).join('');
  return h('div', { class: 'campo', role: 'group', 'aria-label': `Alineación ${e.formacion}` },
    escudo ? h('div', { class: 'campo__escudo', 'aria-hidden': 'true' }, Escudo(escudo, { tamano: 'lg' })) : null,
    h('div', { class: 'campo__lineas', 'aria-hidden': 'true', html: `<svg viewBox="0 0 300 ${ALTO_CAMPO}" preserveAspectRatio="none">${svg}</svg>` }),
    lineas.map((v, i) => h('span', { class: ['campo__puntos', `is-${v.clase}`], dataset: { a: v.a, b: v.b }, 'aria-hidden': 'true',
      style: { left: `${trazos[i].x / 3}%`, top: `${(trazos[i].y / ALTO_CAMPO) * 100}%` } }, `+${v.puntos}`)),
    e.casillas.map((c, i) => h('button', {
      class: 'casilla', type: 'button', dataset: { i }, style: { left: `${sitios[i][0]}%`, top: `${sitios[i][1]}%` },
      onclick: () => onCasilla(c.indice), 'aria-label': `${describe(c)}. ${c.cromo ? 'Ver' : 'Elegir jugador'}`,
    }, FichaJugador(c, { cantera: c.cromo ? null : retratoCantera(c, i, club), rol: ROL_CORTO[c.rol] }))));
}

/** Deja a todo color al jugador `indice`, sus líneas y los que unen; el resto, atenuado. Con null, todo como estaba. */
function resaltar(campo, indice) {
  if (!campo) return;
  campo.classList.toggle('tiene-elegido', indice != null);
  const vecinos = new Set();
  campo.querySelectorAll('[data-a]').forEach((el) => {
    const suya = indice != null && [el.dataset.a, el.dataset.b].includes(String(indice));
    el.classList.toggle('is-suya', suya);
    if (suya) { vecinos.add(el.dataset.a); vecinos.add(el.dataset.b); }
  });
  campo.querySelectorAll('.casilla').forEach((el) => {
    el.classList.toggle('is-elegida', el.dataset.i === String(indice));
    el.classList.toggle('is-vecina', vecinos.has(el.dataset.i));
  });
}

// ── Forma de la semana (4 dic): qué significa la flecha con +n / −n junto a la media de cada jugador ──
const textoForma = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;
function abrirForma(e, habilidades) {
  const vestuario = habilidades?.vestuario || 0; const extra = formaVestuario(habilidades); // Gestión de vestuario (24 dic)
  const jugadores = [...e.casillas, ...(e.banquillo || []).filter(Boolean)].filter((c) => c.cromo)
    .map((c) => ({ nombre: c.cromo.nombre, pos: c.pos, forma: c.forma || 0, suplente: !e.casillas.includes(c), crecido: !!e.crecido && c.cromo.jugador === e.crecido }))
    .sort((a, b) => b.forma - a.forma);
  abrirHoja({
    titulo: 'Forma de la semana',
    clase: 'hoja--forma',
    contenido: h('div', { class: 'forma-info' },
      h('p', {}, 'Como en la vida real, cada jugador no está igual todas las semanas. Cada cromo llega con una ', h('strong', {}, 'forma de −4 a +4'), ' que dura de lunes a domingo y se suma a su media en tu equipo. Aparte se suman el entrenamiento de la semana (suave +1, intensa −1), +2 si fue jugador de la semana y lo que dé tu Gestión de vestuario.'),
      h('ul', { class: 'forma-info__lista' },
        h('li', {}, icon('trending-up', { size: 16 }), h('span', {}, h('strong', {}, 'En forma (+)'), ': juega por encima de su media.')),
        h('li', { class: 'is-mala' }, icon('trending-down', { size: 16 }), h('span', {}, h('strong', {}, 'Bajo de forma (−)'), ': juega por debajo y, en el partido, se cansa antes (pierde un punto más por tramo desde el descanso), así que es el primero en salir si tienes un suplente mejor.')),
        h('li', {}, icon('zap', { size: 16 }), h('span', {}, h('strong', {}, 'Presión alta'), ': la forma media del equipo es lo que más pesa en su encaje.')),
        h('li', {}, icon('users', { size: 16 }), h('span', {}, h('strong', {}, 'Gestión de vestuario'), ': cada nivel suaviza un punto la mala forma, pero nunca la borra: un bajón se queda al menos en −1 (con nivel 4, un −4 se queda en −1). Desde el nivel 2, además, sube la forma de todos: +1, +2 y +3 con los niveles 2, 3 y 4, y +6 con la maestría.'))),
      h('p', { class: 'texto-suave' }, 'La forma cambia cada lunes y es distinta para cada entrenador: el mismo cromo puede estar +3 contigo y −2 con tu rival. Encima se suman el entrenamiento de la semana (suave +1, intensa −1) y, si fue tu jugador de la semana el domingo pasado, +2: llega crecido.'),
      e.amistoso ? h('p', { class: 'texto-suave' }, 'Con el amistoso del viernes, quien juega en mala forma recupera hasta 2 puntos para el domingo (como mucho hasta 0).') : null,
      vestuario ? h('p', { class: 'texto-suave' }, `Tu Gestión de vestuario (nivel ${vestuario}) ya está aplicada en estas cifras${extra ? `: +${extra} a todos` : ''}.`) : null,
      jugadores.length ? [h('h3', { class: 'quimica__titulo' }, 'Tus jugadores esta semana'),
        h('ul', { class: 'forma-info__jugadores' }, jugadores.map((j) => h('li', {},
          h('span', {}, h('strong', {}, j.nombre), ` · ${j.pos}${j.suplente ? ' · suplente' : ''}`,
            j.crecido ? h('span', { class: 'forma-info__crecido', title: 'Jugador de la semana pasada: +2 de forma' }, icon('medal', { size: 12 }), ' crecido +2') : null),
          h('b', { class: j.forma > 0 ? 'is-buena' : j.forma < 0 ? 'is-mala' : '' }, j.forma ? textoForma(j.forma) : '='))))] : null),
  });
}
// Colores de la química en una línea, bajo el campo (13 dic; compacta desde el 24 dic). Toca: el detalle
function LeyendaQuimica(e) {
  if (!e.casillas.some((c) => c.cromo)) return null;
  const tipos = [['fuerte', '+4', 'Compañeros'], ['medio', '+2', 'Selección'], ['debil', '+1', 'Otra época'], ['suma', '+1', 'Ya se conocen']];
  return h('button', { class: 'leyenda-quimica', type: 'button', onclick: () => abrirQuimica(e), 'aria-label': `Química ${signo(e.quimica)}. Ver el detalle` },
    h('span', { class: 'leyenda-quimica__tipos' }, tipos.map(([t, p, n]) => h('span', { class: `is-${t}` }, h('i', { 'aria-hidden': 'true' }), h('b', {}, p), ` ${n}`))),
    h('strong', {}, 'Detalle', icon('chevron-right', { size: 16 })));
}

// «Así se lee una ficha» (24 dic): qué es cada cosa, con las mismas piezas del campo
function abrirLeyendaFicha(e, habilidades) {
  const c = e.casillas.find((x) => x.capitan) || e.casillas.find((x) => x.cromo);
  const fila = (muestra, titulo, texto) => h('li', {}, h('span', { class: 'ficha-guia__muestra', 'aria-hidden': 'true' }, muestra), h('div', {}, h('strong', {}, titulo), h('p', {}, texto)));
  abrirHoja({
    titulo: 'Así se lee una ficha',
    clase: 'hoja--ficha-guia',
    contenido: h('div', { class: 'ficha-guia' },
      c ? h('div', { class: 'ficha-guia__grande' }, FichaJugador(c, { tamano: 'xl', rol: ROL_CORTO[c.rol] })) : null,
      h('ul', {},
        fila(ChapaMedia(c?.media ?? 90), 'Media', 'Con la que juega esta semana: ya lleva sumada la forma y, si está fuera de su sitio, lo que pierde.'),
        fila(h('span', { class: 'ficha-guia__cortes' }, NIVELES_MEDIA.map((n) => h('i', { class: `is-${n.id}` }))), 'Color de la media',
          `Verde, ${NIVELES_MEDIA[0].texto}; amarillo, ${NIVELES_MEDIA[1].texto}; naranja, ${NIVELES_MEDIA[2].texto}; rojo, ${NIVELES_MEDIA[3].texto}.`),
        fila([ChapaForma(3), ChapaForma(-2)], 'Forma', 'Cómo llega esta semana: suma o resta a su media y cambia cada lunes.'),
        fila(h('span', { class: 'ficha-guia__aros' }, Object.keys(RAREZA).map((r) => h('i', { class: `rareza-${r}` }))), 'Color del aro', 'El de su cromo: bronce, plata, oro o leyenda. Gris pizarra, un canterano.'),
        fila(h('span', { class: 'fj__capitan' }, 'C'), 'Capitán', 'Suma química por cada compañero con el que tiene relación.'),
        fila(PlacaEspecial({ efecto: 'regate', nombre: 'Habilidad especial', efectoNombre: 'Regate', principal: true }, { tamano: 'sm' }), 'Habilidad especial', 'Lo que fue su firma: ayuda un poco en el partido mientras juega.'),
        fila(Marca('veterano', { clase: 'fj__veterano' }), 'Veterano', 'Cromo de una semana anterior: solo caben unos pocos en el equipo.'),
        fila(h('span', { class: 'fj__pos is-fuera' }, icon('triangle-alert', { size: 11 }), 'DEF'), 'Fuera de su sitio', 'Juega en un puesto que no es el suyo: baja su media y resta 1 de química.'),
        fila([MarcaBaja('sancion'), MarcaBaja('lesion')], 'Sancionado o lesionado', 'Con el aro en rojo: no puede jugar el próximo partido. Si lo dejas, entra un suplente en su lugar. Toca su ficha para ver por qué.')),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => abrirForma(e, habilidades) }, icon('trending-up', { size: 20 }), 'Más sobre la forma')),
  });
}
function LeyendaFicha(e, habilidades) {
  if (!e.casillas.some((c) => c.cromo)) return null;
  return h('button', { class: 'leyenda-ficha', type: 'button', onclick: () => abrirLeyendaFicha(e, habilidades) }, icon('circle-help', { size: 18 }), 'Así se lee una ficha');
}

function abrirQuimica(e) {
  const grupos = ['fuerte', 'medio', 'debil'].map((t) => ({ t, lista: e.vinculos.filter((v) => v.tipo === t) })).filter((g) => g.lista.length);
  abrirHoja({
    titulo: 'Química del equipo',
    contenido: h('div', { class: 'quimica' },
      h('div', { class: 'quimica__total' }, Ilustrado('flask', 48), h('div', {}, h('span', {}, 'Química total'), h('strong', {}, `${e.quimica >= 0 ? '+' : ''}${e.quimica}`),
        e.aporte != null ? h('small', { class: 'quimica__aporte' }, `Suma ${e.aporte >= 0 ? '+' : ''}${e.aporte} a la puntuación (media ${e.media} + ${e.aporte} = ${e.puntuacion})`) : null)),
      h('h3', { class: 'quimica__titulo' }, `Vínculos del equipo (${e.vinculos.length})`),
      grupos.length ? h('ul', { class: 'vinculos' }, grupos.map((g) => h('li', { class: ['vinculo', `vinculo--${g.t}`] },
        icon(TIPO[g.t].icono, { size: 28 }),
        h('div', {},
          h('strong', {}, `${TIPO[g.t].titulo} (${g.lista.length})`),
          g.lista.map((v) => h('p', {}, `${v.nombreA} y ${v.nombreB}: ${TIPO[g.t].texto(v)}`))),
        h('span', { class: 'vinculo__puntos' }, `+${g.lista.reduce((s, v) => s + v.puntos, 0)}`)))) : h('p', { class: 'texto-suave' }, 'Todavía no hay vínculos entre tus jugadores.'),
      (() => {
        const sobra = (e.relaciones || []).filter((v) => v.refuerzo);
        return sobra.length ? h('div', { class: 'quimica__otras quimica__sobra' },
          h('h3', { class: 'quimica__titulo' }, `Se conocen de sobra (${sobra.length}) · +${sobra.reduce((s, v) => s + v.refuerzo, 0)}`),
          h('p', { class: 'texto-suave' }, 'Fueron compañeros de verdad, pero ya están unidos a través de otros vínculos: suman +1 cada pareja. Son las líneas verdes finas del campo.'),
          h('ul', {}, sobra.map((v) => h('li', {}, `${v.nombreA} y ${v.nombreB}: ${TIPO[v.tipo].texto(v)} · +${v.refuerzo}`)))) : null;
      })(),
      (() => {
        const resto = (e.relaciones || []).filter((v) => !v.refuerzo);
        return resto.length ? h('div', { class: 'quimica__otras' },
          h('h3', { class: 'quimica__titulo' }, `Otras relaciones (${resto.length}) · no suman`),
          h('p', { class: 'texto-suave' }, 'Cada jugador aporta un vínculo: se cuentan los más fuertes sin cerrar círculos, así que da igual en qué sitio pongas a cada uno. Estas relaciones (selección o mismo club en otra época) también existen, pero no salen en el campo porque no suman: esos jugadores ya están unidos por otros vínculos.'),
          h('ul', {}, resto.map((v) => h('li', {}, `${v.nombreA} y ${v.nombreB}: ${TIPO[v.tipo].texto(v)}`)))) : null;
      })(),
      h('p', { class: 'quimica__capitan' }, e.capitan
        ? `Liderazgo del capitán (${e.casillas.find((c) => c.capitan)?.cromo?.nombre}): +${e.liderazgo || 0}. Suma +1 por cada compañero con el que tenga relación: misma época en un club, misma selección o mismo club en otra época.`
        : 'Sin capitán. Toca a un jugador en el campo para darle el brazalete: suma química por cada compañero con el que tenga relación.'),
      e.casillas.some((c) => c.fueraDePosicion) ? h('p', { class: 'quimica__resta' }, `${e.casillas.filter((c) => c.fueraDePosicion).length} jugador(es) fuera de su posición: −1 cada uno.`) : null,
      h('h3', { class: 'quimica__titulo' }, '¿Cómo se calcula?'),
      ComoSeCalculaQuimica(),
      h('aside', { class: 'consejo' }, Ilustrado('lightbulb', 24),
        h('p', {}, h('strong', {}, 'Consejo'), h('br'), 'Busca parejas que jugaran juntas en el mismo club y en los mismos años: es lo que más suma. Y elige de capitán al que más relaciones tenga con el resto.'))),
  });
}

// Pestañas de Mi equipo (4 dic, a petición del usuario: «ahora hay cosas mezcladas»). Equipo = quién juega y dónde;
// Entrenador = el míster (club, táctica, entrenamiento, puntos y habilidades); Estadio = nombre, medidas y césped;
// Liga = rival del domingo (clima, sancionados, quiniela) y vestuario de cada liga. Ruta #/equipo/<pestaña>.
export const SECCIONES_EQUIPO = [
  { id: 'equipo', nombre: 'Equipo' },
  { id: 'entrenador', nombre: 'Entrenador' },
  { id: 'estadio', nombre: 'Estadio' },
  { id: 'liga', nombre: 'Liga' },
];

/** Liga que se verá elegida la próxima vez que se abra Mi equipo (desde el partido del inicio). */
let ligaAlAbrir = null;
export const abrirConLiga = (id) => { ligaAlAbrir = id ? String(id) : null; };

export function EquipoScreen({ contenedor, onInicio, onRuta, seccion: seccionInicial = 'equipo', foco = null }) {
  let d = null;
  let dc = null; // api.entrenador(): club, puntos, habilidades y estadio
  let retoHecho = false; // ya ha terminado el reto de hoy (oculta el aviso de pocos cromos)
  let seccion = SECCIONES_EQUIPO.some((s) => s.id === seccionInicial) ? seccionInicial : 'equipo';
  let guardando = false;

  const alineacion = () => d.equipo.casillas.map((c) => c.cromo?.jugador || null);

  // ── Decisiones por liga (16 dic la táctica; 28 dic también la alineación, a petición del usuario): con 2 o más ligas,
  // cada una tiene su equipo (`d.equipos`) y `d.equipo` es el de la elegida. Con una sola liga, todo sigue como siempre. ──
  let ligaSel = ligaAlAbrir; ligaAlAbrir = null;
  const ligasSemana = () => (d?.equipos && (d.ligasSemana || []).length > 1 ? d.ligasSemana : null);
  const ligaActual = () => {
    const ls = ligasSemana();
    if (!ls) return null;
    return ls.find((l) => l.id === ligaSel) || ls[0];
  };
  /** Datos recién cargados: se conserva la liga que se estaba mirando. */
  function recibir(x) {
    d = { ...x, formacionesSitios: x.formacionesSitios || FORMACIONES_POS };
    const l = ligaActual();
    if (l) d.equipo = d.equipos[l.id];
  }
  /** Equipo que devuelve el servidor tras guardar: con varias ligas trae también el de las demás (las que siguen a esta). */
  function ponerEquipo({ equipos, ...equipo }) { d.equipo = equipo; if (equipos) d.equipos = equipos; }
  function elegirLiga(id) { ligaSel = id; d.equipo = d.equipos[id]; pintar(); }
  /** Decisiones que se ven y se tocan. */
  const dec = () => ({ tactica: d.equipo.tactica, planB: d.equipo.planB, marcaje: d.equipo.marcaje, encajes: d.equipo.encajes, liga: ligaActual() });
  // Lo que suben o bajan las cifras tras un cambio en el equipo: se ve 8 s y no sale al pasar a otra liga
  let cifras = null; let cambio = null;
  function cambioCifras(e) {
    const ahora = { liga: ligaActual()?.id, media: e.media, quimica: e.quimica, puntuacion: e.puntuacion };
    const antes = cifras; cifras = ahora;
    if (!antes || antes.liga !== ahora.liga) cambio = null;
    else if (['media', 'quimica', 'puntuacion'].some((k) => antes[k] !== ahora[k])) {
      const este = { media: ahora.media - antes.media, quimica: ahora.quimica - antes.quimica, puntuacion: ahora.puntuacion - antes.puntuacion };
      cambio = este;
      setTimeout(() => {
        if (cambio !== este) return;
        cambio = null;
        document.querySelector('.marcador')?.classList.remove('is-cambio');
        document.querySelectorAll('.marcador__delta').forEach((x) => x.remove());
      }, 8000);
    }
    return cambio;
  }

  async function guardarDec(extra) {
    const l = ligaActual();
    const guardado = await guardar(d.equipo.formacion, alineacion(), extra);
    if (guardado && l) Toast(`Guardado para ${l.nombre}`, { icono: 'circle-check' });
  }

  /** Guarda y repinta. Devuelve true solo si el servidor lo ha guardado (23 dic: antes salía «Guardado» también al fallar). */
  async function guardar(formacion, lista, extra = {}) {
    if (guardando) return false;
    guardando = true;
    const enviar = () => api.guardarEquipo(formacion, lista, { tactica: d.equipo.tactica, capitan: d.equipo.capitan, liga: ligaActual()?.id, ...extra });
    try {
      // Un corte de red o un fallo del servidor se reintenta una vez: guardar dos veces lo mismo no cambia nada
      ponerEquipo(await enviar().catch(async (e) => {
        if (e?.tipo !== 'red' && !(e?.estado >= 500)) throw e;
        await new Promise((ok) => { setTimeout(ok, 800); });
        return enviar();
      }));
    } catch (e) {
      Toast(e?.tipo === 'terminada' ? 'El equipo de esta semana ya está cerrado.'
        : `No se ha podido guardar el equipo${e?.message ? `: ${e.message}` : ''}.`, { tipo: 'error', duracion: 6000 });
      return false;
    } finally { guardando = false; }
    pintar();
    return true;
  }

  // ── Pizarra (4 dic): formación y roles con fichas que se arrastran a su zona ──
  const nombreRol = (pos, id) => (ROLES[pos] || []).find((r) => r.id === id) || null;
  const rolesCambiados = (e) => e.casillas.filter((c) => { const r = nombreRol(c.pos, c.rol); return r && !r.defecto; }).length;
  function MiniPizarra(f, { activa = false, casillas = null } = {}) {
    const sitios = casillas || FORMACIONES[f] || [];
    return h('span', { class: ['pizarra-mini', activa && 'is-activa'] },
      sitios.map((s) => h('i', { class: `pizarra-mini__ficha pos-${s.pos}`, style: { left: `${s.x}%`, top: `${s.y}%` } })));
  }
  function BotonPizarra(e) {
    const n = rolesCambiados(e);
    return h('button', { class: 'pizarra-boton', type: 'button', onclick: abrirPizarra, 'aria-label': `Formación ${e.formacion}. Cambiar formación y roles` },
      MiniPizarra(e.formacion, { activa: true, casillas: e.casillas }),
      h('span', { class: 'pizarra-boton__texto' },
        h('strong', {}, `${e.formacion} · `, h('span', {}, 'Pizarra')),
        h('small', {}, n ? `${n} ${n === 1 ? 'rol cambiado' : 'roles cambiados'}` : 'Formación y roles')),
      icon('chevron-right', { size: 22 }));
  }
  function abrirPizarra() {
    let elegido = null; // índice de la ficha seleccionada
    const cuerpo = h('div', { class: 'pizarra' });
    const hoja = abrirHoja({ titulo: 'Pizarra', clase: 'hoja--pizarra', contenido: cuerpo });
    // Se guarda el hueco exacto (5 dic: «llegador:izq»; el rol del partido es la parte de antes de los dos puntos)
    const huecoDe = (c) => c.zona || c.rol;
    // Qué cambia la colocación (29 dic, logica/colocacion.js: las mismas cuentas que el partido), contra cada formación con
    // la que puede salir el rival, sin contar jugadores: sus cromos cambian cada semana (aviso del usuario). `cambio` = { indice, zona } mientras se arrastra una ficha.
    // Diseños del usuario (29 dic): tu formación en verde, la del rival en su tarjeta dorada con las veces que usó cada una y, en el propio campo, las tres zonas teñidas con sus
    // flechas (arriba tu ataque, abajo el suyo). Se crean una vez y pintarLectura solo cambia lo de dentro.
    const lectura = h('div', { class: 'pizarra__lectura' });
    let contra = null; // formación del rival que se mira
    const franjas = [0, 1, 2].map(() => h('i'));
    const luces = h('div', { class: 'pizarra__luces', 'aria-hidden': 'true' }, franjas);
    const flechasMias = h('div', { class: 'pizarra__flechas is-mias' });
    const flechasSuyas = h('div', { class: 'pizarra__flechas is-suyas' });
    const avisoAltura = h('p', { class: 'pizarra__aviso' });
    const rivalPizarra = () => {
      const id = ligaActual()?.id;
      const lista = (d.rivales || []).filter((r) => r.rival);
      return lista.find((r) => id != null && String(r.ligaId) === String(id)) || (id == null ? lista[0] : null) || null;
    };
    /** Media de la ficha en ese hueco: fuera de su línea depende del rol (y de si domina ese puesto). */
    const mediaEn = (c, zona) => (c.fuera ? mediaConForma(mediaFuera({ atributos: c.cromo.atributos, media: c.cromo.atributos.media, pos: c.cromo.pos, sitio: c.pos, rol: rolBase(zona),
      tactica: d.equipo.tactica, especiales: c.cromo.especiales, puestos: c.cromo.puestos }).media, c.forma) : c.media);
    function pintarLectura(cambio = null) {
      const e = d.equipo; const r = rivalPizarra();
      const suyas = r?.formacionesRival || { partidos: 0, usadas: {}, ultima: null };
      const veces = (f) => suyas.usadas[f]?.veces || 0;
      // De entrada, la que más usa (a igualdad, la última); sin partidos, la 2-3-1
      contra ||= Object.keys(FORMACIONES).sort((a, b) => veces(b) - veces(a) || (b === suyas.ultima) - (a === suyas.ultima) || (b === '2-3-1') - (a === '2-3-1'))[0];
      const mio = { formacion: e.formacion, tactica: e.tactica,
        jugadores: e.casillas.map((c) => ({ pos: c.pos, zona: cambio?.indice === c.indice ? cambio.zona : huecoDe(c), media: cambio?.indice === c.indice ? mediaEn(c, cambio.zona) : c.media, ataque: c.cromo ? undefined : 45, atributos: c.cromo?.atributos })) };
      const lecturas = Object.fromEntries(Object.keys(FORMACIONES).map((f) => [f, lecturaColocacion(mio, rivalCon(f, suyas.usadas[f]))]));
      const l = lecturas[contra];
      const nivel = (v) => (Math.abs(v) < 0.03 ? 0 : Math.abs(v) < 0.15 ? 1 : 2);
      const tono = (v, bueno, min = 0.0005) => (Math.abs(v) < min ? null : (v > 0) === bueno ? 'is-bien' : 'is-mal');
      const pct = (v) => (Math.abs(v) < 0.0005 ? 'igual' : `${v > 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(1).replace('.', ',')} %`);
      const LADOS = ['izquierda', 'centro', 'derecha'];
      const flechas = (texto, v, bueno) => v.map((x, k) => { const n = nivel(x);
        return h('span', { class: tono(x, bueno, 0.03), 'aria-label': `${texto} por ${k === 1 ? 'el' : 'la'} ${LADOS[k]}: ${!n ? 'igual' : `${x > 0 ? 'sube' : 'baja'}${n === 2 ? ' mucho' : ''}`}` },
          h('small', { 'aria-hidden': 'true' }, texto), h('b', { 'aria-hidden': 'true' }, n ? (x > 0 ? '▲' : '▼').repeat(n) : '=')); });
      const juicio = (x) => { const neto = x.mias - x.suyas;
        return !x.movido ? ['De serie', null, ''] : neto > 0.005 ? ['Te viene bien', 'is-bien', '▲'] : neto < -0.005 ? ['Te viene mal', 'is-mal', '▼'] : ['Se compensa', null, '=']; };
      const [veredicto, clase] = juicio(l);
      const opcion = (f) => { const [texto, color, signo] = juicio(lecturas[f]); const n = veces(f);
        return h('button', { type: 'button', role: 'radio', 'aria-checked': String(f === contra), class: ['pizarra__rival', color, f === contra && 'is-activa'],
          'aria-label': `Si sale con ${f}: ${texto}. ${n ? `La usó en ${n} de sus últimos ${suyas.partidos} partidos` : 'No la ha usado últimamente'}`,
          onclick: () => { contra = f; pintarLectura(); lectura.querySelector('.pizarra__rival.is-activa')?.focus(); } },
        h('strong', {}, f, signo ? h('i', { 'aria-hidden': 'true' }, signo) : null),
        suyas.partidos ? h('span', { class: 'pizarra__uso', 'aria-hidden': 'true' }, h('i', { style: { height: `${Math.max(8, (n / suyas.partidos) * 100)}%` } })) : null,
        suyas.partidos ? h('small', { 'aria-hidden': 'true' }, `${n} de ${suyas.partidos}`) : null); };
      const cifra = (texto, v, bueno) => h('span', { class: 'pizarra__cifra' }, h('small', {}, texto), h('strong', { class: tono(v, bueno) }, pct(v)));
      lectura.replaceChildren(
        h('p', { class: 'pizarra__contra' }, r?.escudos?.rival ? Escudo(r.escudos.rival, { tamano: 'sm', etiqueta: '' }) : null,
          h('span', {}, '¿Con qué saldrá'), h('strong', {}, r ? r.rival : 'tu rival'), h('span', {}, '?')),
        h('div', { class: 'pizarra__rivales', role: 'radiogroup', 'aria-label': 'Formación del rival' }, Object.keys(FORMACIONES).map(opcion)),
        h('div', { class: 'pizarra__saldo' }, h('b', { class: ['pizarra__veredicto', clase], 'aria-live': 'polite' }, veredicto), cifra('Tus ocasiones', l.mias, true), cifra('Las suyas', l.suyas, false)));
      // La luz de cada zona = lo que ganas atacando por ahí menos lo que gana él
      franjas.forEach((f, k) => { const v = l.ataque[k] - l.defensa[k]; f.className = [tono(v, true, 0.03), nivel(v) === 2 && 'is-fuerte'].filter(Boolean).join(' '); });
      flechasMias.replaceChildren(...flechas('Tu ataque', l.ataque, true));
      flechasSuyas.replaceChildren(...flechas('Su ataque', l.defensa, false));
      avisoAltura.replaceChildren(icon(l.movido ? 'shield' : 'hand', { size: 16 }), l.altura > 0.01 ? 'Defensa adelantada: llegas más, pero dejas espacio a la espalda.'
        : l.altura < -0.01 ? 'Defensa atrás: menos espacio a la espalda, pero llegas con menos gente.'
          : l.movido ? 'Defensa a la altura de siempre.' : 'Mueve una ficha y verás qué cambia en cada zona.');
    }
    const guardarRol = async (indice, rol) => {
      const roles = d.equipo.casillas.map(huecoDe);
      if (roles[indice] === rol) { pintarPizarra(); return; }
      roles[indice] = rol;
      await guardar(d.equipo.formacion, alineacion(), { roles });
      pintarPizarra();
    };
    const cambiar = async (f) => { if (f === d.equipo.formacion) return; elegido = null; await cambiarFormacion(f); pintarPizarra(); };
    function Ficha(c, campo) {
      const nombre = c.cromo ? apellidoDe(c.cromo.nombre) : 'Canterano';
      const ficha = h('button', {
        type: 'button', class: ['pizarra__ficha', `pos-${c.pos}`, !c.cromo && 'is-cantera', elegido === c.indice && 'is-elegida', c.cromo && `rareza-${c.cromo.rareza}`],
        style: { left: `${c.x}%`, top: `${c.y}%` }, 'aria-label': `${c.cromo ? c.cromo.nombre : 'Canterano'}, ${nombreRol(c.pos, c.rol)?.nombre || c.pos}`,
      },
      h('span', { class: 'pizarra__cara' }, c.cromo?.avatar?.retrato ? Retrato(c.cromo.avatar.retrato, { clase: 'pizarra__retrato' }) : h('b', {}, c.pos)),
      h('span', { class: 'pizarra__nombre' }, nombre));
      // Arrastrar (ratón o dedo): la ficha sigue al puntero y al soltar se queda en la zona más cercana de su línea
      const zonas = zonasDe({ ...c.base, pos: c.pos });
      let inicio = null; let movida = false;
      ficha.addEventListener('pointerdown', (ev) => {
        if (zonas.length < 2) { inicio = { x: ev.clientX, y: ev.clientY, fija: true }; return; }
        inicio = { x: ev.clientX, y: ev.clientY }; movida = false;
        ficha.setPointerCapture(ev.pointerId);
        campo.classList.add('is-arrastrando'); campo.dataset.sitio = String(c.indice);
        // Solo se ven los huecos de la ficha que arrastras
        campo.querySelectorAll('.pizarra__zona').forEach((el) => el.classList.toggle('is-del-arrastre', el.dataset.sitio === String(c.indice)));
      });
      ficha.addEventListener('pointermove', (ev) => {
        if (!inicio || inicio.fija) return;
        if (!movida && Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) < 6) return;
        movida = true;
        const r = campo.getBoundingClientRect();
        const x = Math.max(4, Math.min(96, ((ev.clientX - r.left) / r.width) * 100));
        const y = Math.max(4, Math.min(96, ((ev.clientY - r.top) / r.height) * 100));
        ficha.style.left = `${x}%`; ficha.style.top = `${y}%`; ficha.classList.add('is-moviendo');
        const cerca = zonas.reduce((m, z) => (Math.hypot(z.x - x, (z.y - y) * 1.5) < Math.hypot(m.x - x, (m.y - y) * 1.5) ? z : m));
        campo.querySelectorAll('.pizarra__zona').forEach((el) => el.classList.toggle('is-cerca', el.dataset.sitio === String(c.indice) && el.dataset.rol === cerca.id));
        if (campo.dataset.cerca !== cerca.id) { campo.dataset.cerca = cerca.id; pintarLectura({ indice: c.indice, zona: cerca.id }); }
      });
      const soltar = (ev) => {
        if (!inicio) return;
        const era = inicio; inicio = null;
        campo.classList.remove('is-arrastrando');
        if (!movida || era.fija) { elegido = c.indice; pintarPizarra(); return; } // un toque: seleccionar
        const r = campo.getBoundingClientRect();
        const x = ((ev.clientX - r.left) / r.width) * 100; const y = ((ev.clientY - r.top) / r.height) * 100;
        const cerca = zonas.reduce((m, z) => (Math.hypot(z.x - x, (z.y - y) * 1.5) < Math.hypot(m.x - x, (m.y - y) * 1.5) ? z : m));
        elegido = c.indice;
        ficha.style.left = `${cerca.x}%`; ficha.style.top = `${cerca.y}%`; ficha.classList.remove('is-moviendo');
        const quien = c.cromo ? c.cromo.nombre : 'El canterano';
        if (cerca.rol !== c.rol) Toast(`${quien}: ${cerca.nombre}${cerca.donde ? `, ${cerca.donde}` : ''}${c.fuera ? `, con ${mediaEn(c, cerca.id)} de media` : ''}. ${cerca.texto}`);
        else if (cerca.id !== huecoDe(c)) Toast(`${quien}: ${cerca.nombre}${cerca.donde ? `, ${cerca.donde}` : ''}. Mismo rol, otra zona: el campo te enseña qué cambia.`);
        guardarRol(c.indice, cerca.id);
      };
      ficha.addEventListener('pointerup', soltar);
      ficha.addEventListener('pointercancel', () => { inicio = null; campo.classList.remove('is-arrastrando'); pintarPizarra(); });
      return ficha;
    }
    function pintarPizarra() {
      const e = d.equipo;
      const campo = h('div', { class: 'pizarra__campo' }, luces);
      // Huecos de tiza de cada sitio con más de uno: solo se ven los de la ficha elegida o la que arrastras (5 dic: con
      // varios huecos por rol, los de todas a la vez llenaban el campo). El nombre, solo en el principal de cada rol.
      for (const c of e.casillas) {
        const zonas = zonasDe({ ...c.base, pos: c.pos });
        if (zonas.length < 2) continue;
        for (const z of zonas) {
          campo.append(h('span', { class: ['pizarra__zona', z.id === huecoDe(c) && 'is-actual', elegido === c.indice && 'is-de-elegida', z.rol !== c.rol && 'is-otro-rol', z.id === z.rol && 'is-principal'],
            'data-sitio': String(c.indice), 'data-rol': z.id, style: { left: `${z.x}%`, top: `${z.y}%` } },
          h('small', {}, z.id === z.rol ? z.nombre : `${z.nombre}${z.donde ? ` · ${z.donde}` : ''}`)));
        }
      }
      e.casillas.forEach((c) => campo.append(Ficha(c, campo)));
      const sel = elegido != null ? e.casillas[elegido] : null;
      pintarLectura();
      const zonasSel = sel ? zonasDe({ ...sel.base, pos: sel.pos }) : [];
      cuerpo.replaceChildren(
        h('p', { class: 'pizarra__mia', 'aria-hidden': 'true' }, 'Tu formación'),
        h('div', { class: 'pizarra__formaciones', role: 'radiogroup', 'aria-label': 'Tu formación' }, Object.keys(FORMACIONES).map((f) => h('button', {
          type: 'button', role: 'radio', 'aria-checked': String(f === e.formacion), class: ['pizarra__formacion', f === e.formacion && 'is-activa'], onclick: () => cambiar(f),
        }, h('strong', {}, f)))),
        lectura,
        h('div', { class: 'pizarra__tablero' }, flechasMias, campo, flechasSuyas),
        avisoAltura,
        sel ? h('div', { class: 'pizarra__rol' },
          h('p', {}, h('strong', {}, sel.cromo ? sel.cromo.nombre : 'Canterano'), ` · ${sel.pos}${sel.cromo ? ` · media ${sel.media}` : ''}`),
          zonasSel.length > 1 ? h('div', { class: 'segmentado' }, zonasSel.filter((z) => z.id === z.rol).map((z) => h('button', {
            type: 'button', class: ['segmentado__opcion', z.rol === sel.rol && 'is-activa'], onclick: () => { if (z.rol !== sel.rol) guardarRol(sel.indice, z.id); },
          }, z.nombre, sel.fuera ? h('small', { class: dominaPuesto(sel.cromo.puestos, sel.pos, z.rol) ? 'is-domina' : null }, ` ${mediaEn(sel, z.id)}`) : null))) : null,
          sel.fuera ? h('p', { class: 'pizarra__puestos' }, `Es ${sel.cromo.pos}, así que su media cambia con el rol. `, sel.cromo.puestos?.some((p) => DEMARCACIONES[p].pos === sel.pos) ? `Domina: ${textoPuestos(sel.cromo.puestos.filter((p) => DEMARCACIONES[p].pos === sel.pos))}.` : null) : null,
          (() => { const z = zonasSel.find((x) => x.id === huecoDe(sel)); const n = zonasSel.filter((x) => x.rol === sel.rol).length;
            return n > 1 ? h('p', { class: 'pizarra__hueco' }, icon('move', { size: 14 }), `${z?.donde ? `Hueco: ${z.donde}` : 'Hueco principal'} · ${n} huecos para este rol: arrástralo para cambiarlo: el rol es el mismo, pero cambia por dónde atacas y defiendes`) : null; })(),
          h('p', { class: 'texto-suave' }, nombreRol(sel.pos, sel.rol)?.texto || ''))
          : h('p', { class: 'texto-suave pizarra__ayuda' }, icon('hand', { size: 16 }), ' Toca una ficha para ver sus huecos y arrástrala a otro: cambia su rol o la zona por la que juega, y el campo se ilumina: verde donde ganas y rojo donde pierdes. Las barras doradas son las veces que tu rival usó cada formación en sus últimos partidos. Se guarda por sitio: si cambias al jugador, el sitio lo mantiene.'));
    }
    pintarPizarra();
    return hoja;
  }

  async function cambiarFormacion(f) {
    if (f === d.equipo.formacion) return;
    // Recoloca a cada jugador en el primer sitio libre de su posición en la nueva formación.
    const nueva = d.formacionesSitios?.[f];
    const actuales = d.equipo.casillas.filter((c) => c.cromo).map((c) => ({ id: c.cromo.jugador, pos: c.cromo.pos, puestos: c.cromo.puestos }));
    const lista = Array(7).fill(null);
    const sitios = FORMACIONES[f]; const roles = sitios.map((s) => rolDe(s));
    if (nueva) {
      for (const j of actuales) { const i = nueva.findIndex((p, k) => p === j.pos && !lista[k]); if (i >= 0) lista[i] = j.id; }
      // A quien no le queda sitio en su línea, en un hueco de otra que domine, con el rol de ese puesto (30 dic)
      for (const j of actuales.filter((x) => x.puestos && !lista.includes(x.id))) {
        const i = sitios.findIndex((s, k) => !lista[k] && (dominaPuesto(j.puestos, s.pos, roles[k]) || rolPolivalente(j.puestos, s, roles[k])));
        if (i >= 0) { lista[i] = j.id; roles[i] = rolPolivalente(j.puestos, sitios[i], roles[i]) || roles[i]; }
      }
    }
    await guardar(f, lista, { roles });
  }

  // ── Hoja del jugador (24 dic, diseño del usuario): se abre al tocar una ficha. Enseña de dónde sale su media y su
  // química, con sus líneas resaltadas en el campo, y desde ella se cambia o se le da el brazalete. ──
  function abrirJugador(c, { suplente = null } = {}) {
    const titular = suplente == null;
    const { cromo } = c;
    const suyas = titular ? [...d.equipo.vinculos, ...(d.equipo.relaciones || []).filter((v) => v.refuerzo).map((v) => ({ ...v, tipo: 'suma', puntos: v.refuerzo }))]
      .filter((v) => v.a === c.indice || v.b === c.indice)
      .map((v) => ({ tipo: v.tipo, puntos: v.puntos, nombre: v.a === c.indice ? v.nombreB : v.nombreA })) : [];
    const liderazgo = titular ? liderazgoDe([...d.equipo.vinculos, ...(d.equipo.relaciones || [])], c.indice) : 0;
    const base = c.fuera ? c.fuera.media : cromo.atributos.media;
    const brazalete = async () => {
      const dar = !c.capitan;
      if (!await guardar(d.equipo.formacion, alineacion(), { capitan: dar ? cromo.jugador : null })) return;
      Toast(!dar ? `${cromo.nombre} deja el brazalete.`
        : liderazgo ? `${cromo.nombre} lleva el brazalete: +${liderazgo} de química por sus relaciones en el vestuario.`
          : `${cromo.nombre} lleva el brazalete, pero no tiene relación con nadie del equipo: no suma química.`);
    };
    const hoja = abrirHoja({
      titulo: cromo.nombre,
      clase: 'hoja--jugador',
      contenido: ({ cerrar }) => h('div', { class: 'jugador-hoja' },
        h('div', { class: 'jugador-hoja__cabecera' },
          FichaJugador(c, { pie: false, tamano: 'lg' }),
          h('div', { class: 'jugador-hoja__datos' },
            h('p', { class: 'jugador-hoja__media' }, 'Media ', ChapaMedia(c.media), h('span', {}, ` = ${base} ${c.fuera ? 'en este sitio' : 'de su cromo'} `,
              c.forma ? h('b', { class: c.forma > 0 ? 'is-buena' : 'is-mala' }, signo(c.forma)) : '+0', ` de forma${base + (c.forma || 0) > MEDIA_MAX ? ` (máximo ${MEDIA_MAX})` : ''}`)),
            h('div', { class: 'jugador-hoja__chapas' }, Estrellas(cromo.calidad || (cromo.aLaPrimera ? 3 : 2)),
              h('span', {}, `${NOMBRE_POS[c.pos]}`),
              c.capitan ? h('span', { class: 'is-capitan' }, 'Capitán') : null,
              titular ? null : h('span', {}, 'Suplente')),
            c.baja ? c.baja.textos.map((t) => h('p', { class: 'jugador-hoja__aviso' }, icon('triangle-alert', { size: 14 }), t)) : null,
            c.baja && titular ? h('p', { class: 'jugador-hoja__aviso is-suave' }, 'Si lo dejas, entrará un suplente en su lugar o, si no tienes, un canterano.') : null,
            c.fuera?.domina ? h('p', { class: 'jugador-hoja__domina' }, IconoPuesto(c.fuera.domina, 22), `Domina este puesto (${nombrePuesto(c.fuera.domina).toLowerCase()}): solo pierde 3 de media y no resta química.`)
              : c.fuera ? h('p', { class: 'jugador-hoja__aviso' }, icon('triangle-alert', { size: 14 }), `Fuera de su sitio: es ${NOMBRE_POS[cromo.pos].toLowerCase()} y ahí tendría ${mediaConForma(cromo.atributos.media, c.forma)}.`) : null,
            c.fuera?.habilidad ? h('p', { class: 'candidato__especial' }, `✦ Su ${EFECTOS[c.fuera.habilidad.efecto].nombre} le ayuda en este puesto: +${c.fuera.habilidad.puntos} de media`) : null,
            cromo.especiales?.length ? h('p', { class: 'candidato__especial' }, `✦ ${cromo.especiales.map((x) => x.efectoNombre).join(' · ')}`) : null,
            cromo.puestos?.length ? h('p', { class: 'jugador-hoja__puestos' }, 'También juega de ', Puestos(cromo.puestos)) : null,
            textoQuedan(c))),
        titular ? h('div', { class: 'jugador-hoja__quimica' }, h('strong', {}, 'Su química'),
          suyas.length ? suyas.map((v) => h('span', { class: `is-${v.tipo}` }, apellidoDe(v.nombre), h('b', {}, ` +${v.puntos}`))) : h('small', {}, 'Ahora no suma con nadie del equipo.'),
          c.capitan && liderazgo ? h('span', { class: 'is-capitan' }, 'Brazalete', h('b', {}, ` +${liderazgo}`)) : null) : null,
        h('div', { class: 'jugador-hoja__acciones' },
          h('button', { class: 'btn btn--primario', type: 'button', onclick: () => { cerrar(); if (titular) elegir(c.indice); else elegirSuplente(suplente); } }, titular ? 'Cambiar jugador' : 'Cambiar suplente'),
          titular ? h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => { cerrar(); brazalete(); } }, c.capitan ? 'Quitar capitán' : `Hacer capitán · +${liderazgo}`) : null),
        h('button', { class: 'jugador-hoja__cromo', type: 'button', onclick: () => { cerrar(); abrirCromo(cromo.jugador, { base: cromo.atributos.media, forma: c.forma || 0 }); } }, 'Ver su cromo', icon('chevron-right', { size: 16 }))),
    });
    if (!titular) return;
    const campo = contenedor.querySelector('.campo');
    resaltar(campo, c.indice);
    hoja.dialogo.addEventListener('close', () => resaltar(campo, null));
    // La ficha, siempre a la vista por encima de la hoja; y, si caben, también las de quienes le dan química
    const sitioDe = (el) => el.getBoundingClientRect();
    const ficha = campo?.querySelector('.is-elegida');
    if (ficha) {
      const techo = window.innerHeight - hoja.dialogo.offsetHeight - 14;
      const abajo = Math.max(...[ficha, ...campo.querySelectorAll('.is-vecina')].map((el) => sitioDe(el).bottom));
      const mover = Math.min(Math.max(abajo - techo, 0), sitioDe(ficha).top - 24);
      if (mover) window.scrollBy({ top: mover, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }
  const tocarSitio = (indice) => { const c = d.equipo.casillas[indice]; if (c.cromo) abrirJugador(c); else elegir(indice); };

  async function elegir(indice) {
    const sitio = d.equipo.casillas[indice];
    let lista;
    try { lista = await api.candidatos(d.equipo.formacion, alineacion(), indice, { liga: ligaActual()?.id }); } catch { Toast('No se han podido cargar tus cromos.', { tipo: 'error' }); return; }
    abrirElegirJugador({
      titulo: 'Elegir jugador', lista: conBajas(lista, bajasDe(d, ligaActual()?.id)), sitio, sale: sitio.cromo ? sitio : null, equipo: d.equipo, maxVeteranos: d.equipo.maxVeteranos, agotados: d.equipo.veteranosAgotados, mediaCanterano: d.mediaCanterano,
      alElegir: (id) => {
        const l = alineacion(); const antes = l.indexOf(id);
        if (antes >= 0) l[antes] = l[indice];
        l[indice] = id;
        // Si domina otro puesto en esa línea, la pizarra le pone el rol que le toca (30 dic: Valverde, de lateral)
        const rol = lista.find((c) => c.cromo.jugador === id)?.rol;
        if (rol) Toast(`Jugará de ${nombreRol(sitio.pos, rol)?.nombre.toLowerCase() || rol}: es un puesto que domina. Puedes cambiarlo en la pizarra.`);
        guardar(d.equipo.formacion, l, rol ? { roles: d.equipo.casillas.map((c) => (c.indice === indice ? rol : c.zona || c.rol)) } : undefined);
      },
      alVaciar: () => { const l = alineacion(); l[indice] = null; guardar(d.equipo.formacion, l); },
    });
  }

  // ── Banquillo: cuatro suplentes (tres hasta el 30 dic), uno por posición, que entran solos en el partido (simularPartido) o si un titular está sancionado ──
  const suplentesActuales = () => (d.equipo.banquillo || []).map(idSuplente);
  // ── Vestuario (4 dic, antes en cada liga): moral de tu equipo en cada liga y la charla tras el partido ──
  function Vestuario() {
    const lista = primeroLaElegida(d.vestuario || [], (v) => v.liga.id);
    if (!lista.length) return null;
    return h('section', { class: 'vestuario-equipo' },
      lista.map((v) => TarjetaVestuario({
        ligaId: v.liga.id, moral: v.moral, charla: v.charla, quiniela: v.quiniela, titulo: lista.length > 1 ? `Vestuario · ${v.liga.nombre}` : 'Vestuario',
        onCambio: (r) => { d.vestuario[d.vestuario.indexOf(v)] = { ...v, moral: r.moral, charla: r.charla }; pintar(); },
      })),
      lista.length > 1 ? h('p', { class: 'texto-suave vestuario-equipo__nota' }, 'La moral es distinta en cada liga: sube y baja con los resultados y las charlas de esa liga.') : null);
  }

  // ── Habilidades especiales (5 dic): los especialistas del once y del banquillo, con lo que hacen ──
  function Especialistas() {
    const lista = [...(d.equipo.casillas || []).filter((c) => c.cromo?.especiales?.length).map((c) => ({ c: c.cromo, banquillo: false })),
      ...(d.equipo.banquillo || []).filter((b) => b?.cromo?.especiales?.length).map((b) => ({ c: b.cromo, banquillo: true }))];
    const fuera = d.equipo.especialistasFuera || [];
    if (!lista.length && !fuera.length) return null;
    return h('section', { class: 'especialistas' },
      h('h3', { class: 'seccion-titulo' }, icon('sparkles', { size: 18 }), 'Habilidades especiales'),
      h('ul', {}, lista.map(({ c, banquillo }) => h('li', {}, h('button', { type: 'button', class: 'especialistas__fila', onclick: () => abrirCromo(c.jugador) },
        PlacaEspecial(c.especiales[0], { tamano: 'md' }),
        h('span', {}, h('strong', {}, c.nombre, banquillo ? h('small', {}, ' · suplente') : null),
          h('small', {}, c.especiales.map((e) => e.nombre).join(' · '))))))),
      lista.length ? null : h('p', { class: 'texto-suave' }, 'Nadie de tu once tiene habilidad especial.'),
      fuera.length ? [h('h4', { class: 'especialistas__sub' }, `En tu plantilla, sin jugar (${fuera.length})`),
        h('ul', {}, fuera.map((c) => h('li', {}, h('button', { type: 'button', class: 'especialistas__fila is-fuera', onclick: () => abrirCromo(c.jugador) },
          PlacaEspecial(c.especiales[0], { tamano: 'md' }),
          h('span', {}, h('strong', {}, c.nombre, h('small', {}, ` · ${c.pos}${c.veterano ? ' · de semanas anteriores' : ''}`)),
            h('small', {}, c.especiales.map((e) => e.nombre).join(' · '))))))),
        h('p', { class: 'texto-suave especialistas__nota' }, 'Solo cuentan en el partido si juegan: ponlos en el campo o en el banquillo tocando un sitio.')] : null,
      h('p', { class: 'texto-suave especialistas__nota' }, 'Cada habilidad hace algo pequeño en el partido mientras él está en el campo; la segunda, a la mitad. Toca uno para ver qué hace.'));
  }

  // ── Balón parado (4 dic): quién tira las faltas y los penaltis ──
  function BalonParado() {
    const bp = d.equipo.balonParado;
    if (!bp || !bp.opciones.length) return null;
    const id = bp.elegido || bp.auto;
    const j = bp.opciones.find((o) => o.id === id) || bp.opciones[0];
    // Habilidades especiales (5 dic): sugerencia de lanzador, siempre que haya un especialista (en el once o en la plantilla)
    const especialistaP = bp.opciones.find((o) => o.id === bp.autoPenalti && o.penalti);
    const especialistaF = bp.opciones.find((o) => o.id === bp.autoFalta && o.falta);
    const fueraP = (bp.fuera || []).filter((x) => x.penalti); const fueraF = (bp.fuera || []).filter((x) => x.falta);
    const Recomendado = () => {
      const lineas = [];
      if (especialistaP) lineas.push(h('li', {}, icon('circle-dot', { size: 14 }), h('span', {}, 'Penaltis: ', h('strong', {}, especialistaP.nombre), ' ✦')));
      else if (fueraP.length) lineas.push(h('li', { class: 'is-fuera' }, icon('circle-dot', { size: 14 }), h('span', {}, 'Penaltis: alinea a ', h('strong', {}, fueraP.map((x) => x.nombre).join(' o ')), ', especialista, que no juega')));
      if (especialistaF) lineas.push(h('li', {}, icon('flag', { size: 14 }), h('span', {}, 'Faltas: ', h('strong', {}, especialistaF.nombre), ' ✦')));
      else if (fueraF.length) lineas.push(h('li', { class: 'is-fuera' }, icon('flag', { size: 14 }), h('span', {}, 'Faltas: alinea a ', h('strong', {}, fueraF.map((x) => x.nombre).join(' o ')), ', especialista, que no juega')));
      if (!lineas.length) return h('p', { class: 'lanzador__recomendado is-vacio' }, icon('sparkles', { size: 16 }), 'No tienes especialistas en faltas ni penaltis esta semana: el automático elige al mejor a balón parado.');
      return h('div', { class: 'lanzador__recomendado' },
        h('p', {}, icon('sparkles', { size: 16 }), h('strong', {}, 'Recomendado')),
        especialistaP || especialistaF ? h('p', { class: 'lanzador__consejo' }, 'Déjalo en «Automático» y cada especialista tira lo suyo.') : null,
        h('ul', {}, lineas),
        bp.elegido && (especialistaP || especialistaF) ? h('p', { class: 'lanzador__aviso' }, `Ahora lo tira todo ${bp.opciones.find((o) => o.id === bp.elegido)?.nombre || 'tu elegido'}: con un lanzador elegido, tus especialistas no tiran.`) : null);
    };
    const abrir = () => abrirHoja({
      titulo: 'Lanzador de faltas y penaltis',
      clase: 'hoja--lanzador',
      contenido: ({ cerrar }) => h('div', { class: 'lanzador' },
        h('p', { class: 'texto-suave' }, 'Tira los penaltis y las faltas directas. Cuenta su balón parado: 60 % creación y 40 % ataque. Un buen lanzador mete más penaltis (del 65 al 90 %) y más faltas (del 5 al 15 %). Los especialistas (✦) tiran mejor lo suyo y, en automático, los penaltis los tira el especialista en penaltis y las faltas el de faltas. Los córners los remata quien mejor va de cabeza: defensas, delanteros y los de juego aéreo.'),
        Recomendado(),
        h('ul', { class: 'lanzador__lista' },
          h('li', {}, h('button', { class: ['lanzador__opcion', !bp.elegido && 'is-activa'], type: 'button', onclick: () => { cerrar(); guardar(d.equipo.formacion, alineacion(), { lanzador: null }); } },
            icon('sparkle', { size: 18 }), h('span', {}, h('strong', {}, 'Automático'), h('small', {}, especialistaP || especialistaF ? 'Cada uno lo suyo: los especialistas tiran lo suyo' : 'El mejor a balón parado del once')))),
          bp.opciones.map((o) => h('li', {}, h('button', { class: ['lanzador__opcion', bp.elegido === o.id && 'is-activa'], type: 'button',
            onclick: async () => { cerrar(); if (await guardar(d.equipo.formacion, alineacion(), { lanzador: o.id })) Toast(`${o.nombre} tirará las faltas y los penaltis.`); } },
          h('b', { class: 'lanzador__valor' }, String(o.valor)), h('span', {}, h('strong', {}, o.nombre), h('small', {}, `${o.pos}${o.id === bp.auto ? ' · el mejor' : ''}${o.especial ? ` · ✦ ${o.especial}` : ''}`))))))),
    });
    const nombreDe = (x) => bp.opciones.find((o) => o.id === x)?.nombre;
    const separados = !bp.elegido && bp.autoPenalti && bp.autoFalta && bp.autoPenalti !== bp.autoFalta;
    return h('section', { class: 'balon-parado' },
      h('h3', { class: 'seccion-titulo' }, 'Balón parado'),
      // En automático con dos especialistas distintos, la fila dice quién tira cada cosa (antes ponía «faltas y penaltis» con
      // el nombre de uno solo y una nota encima decía otra cosa)
      h('button', { class: 'balon-parado__boton', type: 'button', onclick: abrir },
        icon('circle-dot', { size: 22 }),
        separados
          ? h('span', {}, h('strong', {}, 'Automático: cada uno lo suyo'), h('small', {}, `Penaltis: ${nombreDe(bp.autoPenalti)} ✦ · faltas: ${nombreDe(bp.autoFalta)} ✦`))
          : h('span', {}, h('strong', {}, j.nombre), h('small', {}, `Faltas y penaltis · balón parado ${j.valor}${j.especial ? ` · ✦ ${j.especial}` : ''}${bp.elegido ? '' : ' · automático'}`)),
        icon('chevron-right', { size: 20 })));
  }

  // Los cambios son hombre por hombre (30 dic): se avisa de la posición que se queda sin recambio (la del portero casi no cuenta)
  function avisoLineas(banca) {
    const NOMBRE = { DEF: 'defensas', MC: 'medios', DEL: 'delanteros' };
    const sin = Object.keys(NOMBRE).filter((l) => !banca.some((b) => (b?.cromo || b?.elegido) && b.pos === l)).map((l) => NOMBRE[l]);
    return sin.length ? h('strong', {}, `Sin recambio para tus ${sin.join(' ni tus ')}. `) : null;
  }
  function Banquillo() {
    const banca = d.equipo.banquillo || Array(4).fill(null);
    const sitio = (b, i) => h('button', { class: ['banquillo__sitio', b && 'is-ocupado'], type: 'button', onclick: () => (b?.cromo ? abrirJugador(b, { suplente: i }) : elegirSuplente(i)),
      'aria-label': b ? `Suplente ${i + 1}. ${describe(b)}. ${b.cromo ? 'Ver' : 'Elegir a otro'}` : `Suplente ${i + 1}: vacío. Elegir` },
    b ? FichaJugador(b, { cantera: b.cromo ? null : retratoCantera(b, i + 2, d.entrenador?.creado ? d.entrenador.colores : null) }) : h('span', { class: 'fj fj--vacia', 'aria-hidden': 'true' }, h('span', { class: 'fj__circulo' }, icon('plus', { size: 24 })), h('span', { class: 'fj__nombre' }, 'Elegir')));
    return h('section', { class: 'banquillo' },
      h('h3', { class: 'seccion-titulo' }, 'Banquillo'),
      h('div', { class: 'banquillo__sitios' }, banca.map(sitio)),
      h('p', { class: 'banquillo__nota' }, d.equipo.banquilloAuto
        ? 'Elegidos solos: el mejor defensa, medio, delantero y portero que no juegan. '
        : '', banca.some((b) => b && !b.cromo) ? 'Donde te falta un cromo se sienta un canterano (tócalo para elegir su posición): entra si alguien se lesiona o si mejora al que está jugando. ' : '', avisoLineas(banca), 'No suman a la puntuación. En el partido entran solos, por alguien de su misma posición, si está cansado o baja de rendimiento; de otra posición, solo si lo pide tu plan B o por una lesión. También juegan desde el principio si un titular está sancionado.'));
  }
  async function elegirSuplente(i) {
    const banca = suplentesActuales();
    let lista;
    try { lista = await api.candidatos(d.equipo.formacion, alineacion(), null, { banquillo: i, suplentes: banca, liga: ligaActual()?.id }); } catch { Toast('No se han podido cargar tus cromos.', { tipo: 'error' }); return; }
    abrirElegirJugador({
      titulo: `Suplente ${i + 1}`, lista: conBajas(lista, bajasDe(d, ligaActual()?.id)), sale: d.equipo.banquillo?.[i]?.cromo ? d.equipo.banquillo[i] : null, canterano: d.equipo.banquillo?.[i] || null,
      caraCantera: (pos) => retratoCantera({ pos }, i + 2, d.entrenador?.creado ? d.entrenador.colores : null), mediaCanterano: d.mediaCanterano, equipo: d.equipo, maxVeteranos: d.equipo.maxVeteranos,
      alElegir: (id) => {
        const nueva = [...banca]; const otro = posCantera(id) ? -1 : nueva.indexOf(id); // canteranos de una misma posición puede haber varios
        if (otro >= 0) nueva[otro] = nueva[i];
        nueva[i] = id; guardar(d.equipo.formacion, alineacion(), { suplentes: nueva });
      },
    });
  }

  // ── Alineaciones favoritas (4 dic; varias con nombre desde el 20 dic): guardar el equipo tal cual y recuperarlo ──
  const favoritas = () => d.favoritas || [];
  const cerrado = () => Boolean(d.semana?.cerrada);
  const maxFavoritas = () => d.maxFavoritas || 5;
  const igualQue = (f) => {
    const e = d.equipo;
    if (!f) return false;
    const mismo = (a = [], b = []) => a.length === b.length && a.every((x, i) => (x || null) === (b[i] || null));
    return f.formacion === e.formacion && mismo(f.alineacion, alineacion()) && mismo(f.suplentes || [], suplentesActuales().slice(0, (f.suplentes || []).length)) // una favorita de antes del 20 dic guarda 2 suplentes, y una de antes del 30, 3: el resto se pone solo
      && (f.capitan || null) === (e.capitan || null) && f.tactica === e.tactica;
  };
  const favoritaActual = () => favoritas().find(igualQue) || null;
  const resumenFavorita = (f) => [f.nombre === f.formacion ? null : f.formacion, tacticaDe(f.tactica)?.nombre, f.guardada ? `guardada el ${new Date(f.guardada).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' })}` : null].filter(Boolean).join(' · ');
  async function guardarFavorita(id = null) {
    try {
      const r = await api.guardarFavorita(id, ligaActual()?.id);
      d.favoritas = r.favoritas; pintar();
      const f = r.favoritas.find((x) => x.id === r.id);
      Toast(id ? `Favorita «${f?.nombre}» actualizada.` : `Guardada como favorita «${f?.nombre}».`);
      return true;
    } catch (e) { Toast(e?.message || 'No se ha podido guardar.', { tipo: 'error' }); return false; }
  }
  async function recuperarFavorita(f) {
    if (guardando) return;
    guardando = true;
    try {
      const r = await api.recuperarFavorita(f.id, ligaActual()?.id);
      ponerEquipo(r.equipo); pintar();
      Toast(r.faltan ? `«${f.nombre}» puesta. ${r.faltan === 1 ? 'Un jugador ya no está' : `${r.faltan} jugadores ya no están`} esta semana: en su sitio va la alineación automática.` : `Alineación «${f.nombre}» puesta.`);
    } catch (e) { Toast(e?.message || 'No se ha podido recuperar.', { tipo: 'error' }); } finally { guardando = false; }
  }
  function abrirFavoritas() {
    const caja = h('div', { class: 'favoritas-hoja' });
    let editando = null; let borrando = null; let sustituyendo = null;
    const hoja = abrirHoja({ titulo: 'Tus alineaciones favoritas', clase: 'hoja--favoritas', contenido: caja });
    const repintar = () => render(caja, Contenido());
    const accion = async (fn) => { try { d.favoritas = (await fn()).favoritas; pintar(); } catch (e) { Toast(e?.message || 'No se ha podido guardar.', { tipo: 'error' }); } editando = borrando = sustituyendo = null; repintar(); };
    function Fila(f) {
      const enCampo = igualQue(f);
      if (editando === f.id) {
        const input = h('input', { class: 'campo-texto', type: 'text', value: f.nombre, maxlength: 24, autocomplete: 'off', 'aria-label': 'Nombre de la favorita',
          onkeydown: (e) => { if (e.key === 'Enter') ok(); if (e.key === 'Escape') { editando = null; repintar(); } } });
        const ok = () => accion(() => api.renombrarFavorita(f.id, input.value));
        setTimeout(() => { input.focus(); input.select(); }, 0);
        return h('li', { class: 'favorita-fila is-editando' }, input,
          h('div', { class: 'favorita-fila__botones' },
            h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: ok }, 'Guardar nombre'),
            h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => { editando = null; repintar(); } }, 'Cancelar')));
      }
      const confirmar = borrando === f.id || sustituyendo === f.id;
      return h('li', { class: ['favorita-fila', enCampo && 'is-actual'] },
        h('div', { class: 'favorita-fila__cabeza' },
          icon('star', { size: 18 }),
          h('span', { class: 'favorita-fila__datos' }, h('strong', {}, f.nombre), h('span', {}, resumenFavorita(f))),
          enCampo ? h('span', { class: 'favorita-fila__chapa' }, 'En el campo') : null),
        confirmar
          ? h('div', { class: 'favorita-fila__confirmar' },
            h('p', {}, borrando === f.id ? `¿Borrar «${f.nombre}»?` : `«${f.nombre}» se sustituye por la alineación que tienes ahora (formación, once, banquillo, capitán y táctica).`),
            h('div', { class: 'favorita-fila__botones' },
              borrando === f.id
                ? h('button', { class: 'btn btn--peligro btn--compacto', type: 'button', onclick: () => accion(() => api.borrarFavorita(f.id)) }, icon('trash-2', { size: 16 }), 'Borrar')
                : h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: async () => { await guardarFavorita(f.id); sustituyendo = null; repintar(); } }, icon('star', { size: 16 }), 'Sustituir'),
              h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => { borrando = sustituyendo = null; repintar(); } }, 'Mejor no')))
          : h('div', { class: 'favorita-fila__botones' },
            !enCampo && !cerrado() ? h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: async () => { hoja.cerrar(); await recuperarFavorita(f); } }, icon('rotate-ccw', { size: 16 }), 'Ponerla') : null,
            !enCampo && !cerrado() ? h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => { sustituyendo = f.id; borrando = null; repintar(); } }, 'Guardar la actual aquí') : null,
            h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', 'aria-label': `Cambiar el nombre de ${f.nombre}`, onclick: () => { editando = f.id; repintar(); } }, icon('pencil', { size: 16 }), 'Nombre'),
            h('button', { class: 'btn btn--secundario btn--compacto btn--icono', type: 'button', 'aria-label': `Borrar ${f.nombre}`, onclick: () => { borrando = f.id; sustituyendo = null; repintar(); } }, icon('trash-2', { size: 16 }))));
    }
    function Contenido() {
      const lista = favoritas();
      const puedeNueva = lista.length < maxFavoritas() && !favoritaActual() && !cerrado();
      return h('div', {},
        h('p', { class: 'texto-suave' }, `Guarda hasta ${maxFavoritas()} alineaciones (formación, once, banquillo, capitán y táctica) y ponlas con un toque. Si un jugador ya no está esa semana, entra el de la alineación automática.`),
        lista.length ? h('ul', { class: 'favoritas-lista' }, lista.map(Fila)) : h('p', {}, 'Todavía no tienes ninguna.'),
        puedeNueva ? h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => { if (await guardarFavorita()) repintar(); } }, icon('plus', { size: 18 }), 'Guardar la actual como nueva') : null,
        lista.length >= maxFavoritas() && !favoritaActual() ? h('p', { class: 'texto-suave' }, `Ya tienes ${maxFavoritas()}: para guardar otra, sustituye o borra una.`) : null);
    }
    repintar();
  }
  function Favorita() {
    const lista = favoritas();
    if (!lista.length) {
      return h('div', { class: 'favorita' },
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => guardarFavorita() }, icon('star', { size: 18 }), 'Guardar como favorita'));
    }
    const actual = favoritaActual();
    return h('div', { class: 'favoritas' },
      h('div', { class: 'favoritas__fichas', role: 'list', 'aria-label': 'Alineaciones favoritas' },
        lista.map((f) => (f === actual
          ? h('span', { class: 'favorita-ficha is-actual', role: 'listitem', title: 'Es la alineación que tienes ahora' }, icon('star', { size: 14 }), f.nombre)
          : h('button', { class: 'favorita-ficha', type: 'button', role: 'listitem', title: `Poner ${f.nombre}`, onclick: () => recuperarFavorita(f) }, icon('rotate-ccw', { size: 14 }), f.nombre))),
        !actual && lista.length < maxFavoritas() ? h('button', { class: 'favorita-ficha favorita-ficha--nueva', type: 'button', onclick: () => guardarFavorita() }, icon('plus', { size: 14 }), 'Guardar') : null),
      h('button', { class: 'favoritas__gestionar', type: 'button', onclick: abrirFavoritas, 'aria-label': 'Gestionar las favoritas' }, icon('settings', { size: 18 })));
  }

  // ── Césped (4 dic): el local lo prepara cada semana; solo cuenta en tus partidos en casa ──
  function Cesped() {
    const c = d.equipo.cesped || { altura: 'normal', riego: 'normal' };
    const enCasa = (d.rivales || []).filter((r) => r.rival && r.enCasa);
    const fuera = (d.rivales || []).filter((r) => r.rival && !r.enCasa);
    const t = d.equipo.tactica;
    const lt = ligaActual();
    const extra = Math.round((factorCondiciones(t, { estadio: d.entrenador?.estadio, cesped: c, clima: 'despejado' }) - 1) * 100);
    const ICONO = { altura: 'sprout', riego: 'droplet' };
    const fila = (titulo, opciones, clave) => h('div', { class: 'cesped__fila' },
      h('span', { class: ['cesped__icono', `is-${clave}`], 'aria-hidden': 'true' }, icon(ICONO[clave], { size: 24 })),
      h('span', { class: 'cesped__etiqueta' }, titulo),
      h('div', { class: 'segmentado', role: 'radiogroup', 'aria-label': titulo }, opciones.map((o) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(c[clave] === o.id), class: ['segmentado__opcion', c[clave] === o.id && 'is-activa'],
        onclick: () => { if (c[clave] !== o.id) guardar(d.equipo.formacion, alineacion(), { cesped: { ...c, [clave]: o.id }, comun: true }); },
      }, o.nombre))));
    return h('section', { class: 'cesped' },
      h('h3', { class: 'seccion-titulo' }, 'Césped'),
      h('div', { class: 'cesped__filas' }, fila('Altura', ALTURAS, 'altura'), fila('Riego', RIEGOS, 'riego')),
      h('div', { class: 'cesped__consejo' }, Ilustrado('lightbulb', 40),
        h('ul', {}, h('li', {}, h('strong', {}, 'Corto y regado: '), 'el balón corre y ayuda a la posesión y al contraataque.'),
          h('li', {}, h('strong', {}, 'Alto y seco: '), 'el partido se frena y ayuda a la presión alta y al autobús.'))),
      h('p', { class: 'texto-suave cesped__nota' },
        d.entrenador?.creado ? `Tu estadio es ${estadioDe(d.entrenador.estadio).nombre.toLowerCase()}. ` : '',
        extra ? h('strong', {}, `Con ${tacticaDe(t).nombre}${lt ? ` (la de ${lt.nombre})` : ''}, tu campo te da un ${extra} % más de ocasiones en casa.`) : `Con ${tacticaDe(t).nombre}, este campo no te da ventaja.`),
      h('p', { class: 'cesped__cuando' }, icon('calendar-days', { size: 14 }),
        enCasa.length ? ` Este domingo juegas en casa en ${enCasa.map((r) => r.liga).join(', ')}.` : ' Este domingo no juegas en casa: el césped lo prepara tu rival y no lo verás hasta el partido.',
        enCasa.length && fuera.length ? ` En ${fuera.map((r) => r.liga).join(', ')} juegas fuera.` : ''));
  }

  function Cerrado() {
    const e = d.equipo;
    return [
      CabeceraEquipo(dc, actualizarClub),
      h('section', { class: 'cerrado' },
        IconoPartido('cerrado', { clase: 'cerrado__icono', perezoso: false }),
        h('h2', {}, d.semana.jugada ? 'Equipo cerrado' : 'Alineaciones cerradas'),
        h('p', {}, d.semana.jugada ? 'Los partidos de la jornada ya se han simulado y la clasificación está actualizada.'
          : `Desde las ${HORA_LIMITE} ya no se puede tocar el equipo. La jornada empieza a las ${CIERRE_HORA}:00 y se juega en directo en tus ligas. Mientras, en cada liga tienes la previa del partido.`)),
      d.jugadorSemana ? TarjetaJugadorSemana({ ...d.jugadorSemana.ultimo, pendientes: d.jugadorSemana.pendientes }, { onClick: () => onRuta('jugador-semana') }) : null,
      ChipsLiga(),
      h('section', { class: 'resumen-semana' },
        h('h3', {}, ligaActual() ? `Resumen de la semana · ${ligaActual().nombre}` : 'Resumen de la semana'),
        h('dl', {},
          h('div', {}, h('dt', {}, 'Puntuación del equipo'), h('dd', {}, String(e.puntuacion))),
          h('div', {}, h('dt', {}, 'Química'), h('dd', {}, `${e.quimica >= 0 ? '+' : ''}${e.quimica}`)),
          h('div', {}, h('dt', {}, 'Táctica'), h('dd', {}, tacticaDe(e.tactica).nombre)),
          h('div', {}, h('dt', {}, 'Cromos de la semana'), h('dd', {}, String(d.cromosSemana))))),
      h('section', { class: 'nueva-semana' }, Ilustrado('calendar-days', 26),
        h('p', {}, h('strong', {}, '¡Nueva semana!'), h('br'), 'El lunes se abre un nuevo Equipo de la Semana. Consigue nuevos cromos en los retos diarios y vuelve a formar tu equipo.')),
      h('button', { class: 'btn btn--primario', type: 'button', onclick: () => onRuta('ligas') }, icon('trophy', { size: 20 }), 'Ver la jornada en mis ligas')];
  }

  // ── Pestaña Equipo: quién juega y dónde ──
  function SeccionEquipo() {
    if (d.semana.cerrada) return Cerrado();
    const e = d.equipo;
    const bajas = bajasDe(d, ligaActual()?.id);
    conBajas(e.casillas, bajas); conBajas(e.banquillo, bajas);
    // Aviso de pocos cromos (14 dic, a petición del usuario): solo mientras el reto de hoy está por jugar; si ya lo
    // has jugado no queda nada que hacer hoy y el límite de veteranos ya se ve al elegir jugador.
    const pocos = d.cromosSemana < 7 && !retoHecho;
    const dias = Math.ceil(d.semana.segundosParaCierre / 86400);
    return [
      CabeceraEquipo(dc, actualizarClub),
      ChipsLiga(),
      NotaLiga(),
      pocos ? h('p', { class: 'aviso-equipo', role: 'status' }, icon('info', { size: 20 }),
        `${d.cromosSemana ? `Esta semana tienes ${d.cromosSemana} ${d.cromosSemana === 1 ? 'cromo' : 'cromos'}.` : 'Esta semana aún no tienes cromos.'} `
        + (e.veteranosDisponibles ? `Puedes alinear hasta ${e.maxVeteranos} de semanas anteriores (llevas ${e.veteranos || 0}); el resto de huecos, canteranos.` : 'Los huecos los cubren canteranos: juega los retos diarios para reforzar tu equipo.')) : null,
      e.descanso ? h('p', { class: 'aviso-equipo aviso-equipo--descanso', role: 'status' }, icon('repeat', { size: 20 }),
        `El domingo descansaste${ligaActual() ? ` en ${ligaActual().nombre}` : ''}: esta semana puedes alinear hasta ${e.maxVeteranos} cromos de semanas anteriores (en vez de ${MAX_VETERANOS}), para aprovechar los que no llegaste a usar.`) : null,
      d.jugadorSemana ? TarjetaJugadorSemana({ ...d.jugadorSemana.ultimo, pendientes: d.jugadorSemana.pendientes }, { onClick: () => onRuta('jugador-semana') }) : null,
      BotonPizarra(e),
      Favorita(),
      // Las cifras van pegadas al campo y se quedan arriba al bajar, para verlas mientras cambias jugadores (29 dic)
      h('div', { class: 'zona-campo' },
        Marcador(e, cambioCifras(e)),
        Campo(e, { onCasilla: tocarSitio, club: d.entrenador?.creado ? d.entrenador.colores : null, escudo: d.entrenador?.creado ? escudoPropio(d.entrenador) : null }),
        Banquillo(),
        LeyendaQuimica(e),
        LeyendaFicha(e, d.entrenador?.habilidades),
        CopiarDe('la alineación', copiarAlineacion)),
      h('div', { class: 'equipo__acciones' },
        pocos ? h('button', { class: 'btn btn--primario', type: 'button', onclick: () => onRuta('reto') }, 'Jugar reto del día') : null),
      pocos ? h('p', { class: 'texto-suave texto-centro' }, icon('calendar-days', { size: 16 }), ` Quedan ${dias} ${dias === 1 ? 'día' : 'días'} (hasta el domingo)`) : null,
      BalonParado(),
      Especialistas(),
      Cierre(),
    ];
  }
  const Cierre = () => (d.semana.cerrada ? null
    : h('p', { class: 'cierre' }, Ilustrado('timer', 22, { clase: 'cierre__img' }), h('span', {}, h('strong', {}, `Se cierra en ${duracionCorta(d.semana.segundosParaCierre)}`), ` · alineaciones hasta las ${HORA_LIMITE}; la jornada, a las ${CIERRE_HORA}:00`)));

  const irAHabilidades = () => contenedor.querySelector('#habilidades')?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  // ── Pestaña Entrenador: el míster, cómo juega y cómo entrena; puntos y habilidades ──
  function SeccionEntrenador() {
    if (!dc?.creado) return [SinClub(dc || d.entrenador, actualizarClub), d.semana.cerrada ? null : [DecisionesLiga(), Entrenamiento()]];
    return [
      CabeceraEntrenador(dc, actualizarClub, irAHabilidades),
      d.semana.cerrada ? null : [DecisionesLiga(), Entrenamiento(), Cierre()],
      PuntosYHabilidades(dc, actualizarClub, contenedor),
    ];
  }

  // ── Pestaña Estadio: nombre y medidas (del club) y el césped de la semana ──
  function SeccionEstadio() {
    return [
      dc?.creado ? EstadioClub(dc, actualizarClub)
        : SinClub(dc || d.entrenador, actualizarClub, 'Crea tu club para ponerle nombre a tu estadio y elegir sus medidas (ancho, normal o estrecho). El césped sí puedes prepararlo ya.'),
      d.semana.cerrada ? null : [Cesped(), Cierre()],
    ];
  }

  // Con 2 o más ligas, la elegida va primero (cabecera, rival, calendario y vestuario) y debajo siguen las demás, para
  // que no se quede ninguna quiniela ni charla sin ver.
  const primeroLaElegida = (lista, idDe) => {
    const id = ligaActual()?.id;
    return id ? [...lista].sort((a, b) => (String(idDe(b)) === id) - (String(idDe(a)) === id)) : lista;
  };
  /** Cabecera de la pestaña Liga (29 dic): el trofeo, el nombre de la liga y cómo vas en su clasificación. */
  function CabeceraLiga() {
    const r = primeroLaElegida(d.rivales || [], (x) => x.ligaId)[0];
    const p = r?.puesto;
    return [
      CabeceraSeccion({ imagen: 'liga', nombre: r?.liga || 'Tu liga' }),
      p ? h('div', { class: 'metricas' },
        metrica('Puesto', p.pj ? `${p.n}.º` : '–', 'metrica--oro', p.pj ? `de ${p.de} equipos` : 'sin jugar aún'),
        metrica('Puntos', String(p.pts), '', `${p.pj} ${p.pj === 1 ? 'partido' : 'partidos'}`),
        metrica('Goles', `${p.gf}-${p.gc}`, '', `diferencia ${p.dg > 0 ? '+' : ''}${p.dg}`)) : null,
      ChipsLiga(),
    ];
  }

  // ── Pestaña Liga: el domingo en cada liga (rival, clima, sancionados, quiniela) y el vestuario ──
  function SeccionLiga() {
    const rivales = d.semana.jugada ? null : Rivales(); // de 19:00 a 20:00 se ven, sin poder tocar la quiniela
    const vestuario = Vestuario();
    const calendario = MiCalendario();
    const amistoso = TarjetaAmistoso(d.amistoso, { club: dc, equipo: (d.equipos && d.equipos[d.amistoso?.liga?.id]) || d.equipo, ligas: ligasSemana(), onRuta, onCambio: (a) => { d.amistoso = a; pintar(); } });
    return [
      CabeceraLiga(),
      rivales,
      amistoso,
      calendario,
      vestuario,
      !rivales && !vestuario && !amistoso ? h('section', { class: 'club-vacio' },
        h('h2', {}, d.semana.cerrada ? 'Jornada jugada' : 'Sin partido este domingo'),
        h('p', {}, d.semana.cerrada ? 'Mira cómo ha ido en tus ligas.' : 'Cuando juegues una liga con la temporada en juego, aquí verás tu rival del domingo, la quiniela y el vestuario.')) : null,
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => onRuta('ligas') }, icon('trophy', { size: 20 }), 'Clasificación y jornadas'),
      rivales && !d.semana.cerrada ? Cierre() : null,
    ];
  }

  const CONTENIDO = { equipo: SeccionEquipo, entrenador: SeccionEntrenador, estadio: SeccionEstadio, liga: SeccionLiga };
  function cambiarSeccion(s) {
    if (s === seccion) return;
    seccion = s;
    try { window.history.replaceState(null, '', `#/equipo${s === 'equipo' ? '' : `/${s}`}`); } catch { /* sin historial */ }
    pintar();
    window.scrollTo({ top: 0 });
  }
  // Puntos por gastar en la pestaña Entrenador (como el globo de la barra)
  const avisoPestana = (id) => (id === 'entrenador' && dc?.creado && dc.puntos?.disponibles > 0
    ? h('span', { class: 'tab__aviso', 'aria-label': `${dc.puntos.disponibles} puntos por gastar` }, String(dc.puntos.disponibles)) : null);

  function pintar() {
    render(contenedor, h('div', { class: ['pantalla', 'pantalla--equipo', `pantalla--equipo-${seccion}`] },
      TopBar({ titulo: 'Mi equipo', onVolver: onInicio }),
      h('div', { class: 'tabs tabs--4', role: 'tablist', 'aria-label': 'Mi equipo' }, SECCIONES_EQUIPO.map((s) => h('button', {
        class: ['tab', s.id === seccion && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': String(s.id === seccion),
        onclick: () => cambiarSeccion(s.id),
      }, s.nombre, avisoPestana(s.id)))),
      CONTENIDO[seccion]()));
  }

  // Cambios del club (crear, editar, mejorar habilidad, estadio): se mezclan y se recarga el equipo (habilidades,
  // estadio y club cuentan en el encaje, la forma y el campo)
  async function actualizarClub(parcial) {
    dc = { ...(dc || {}), ...parcial };
    pintar();
    try { const [e, c] = await Promise.all([api.equipo(), api.entrenador()]); recibir(e); dc = c; pintar(); } catch { /* se queda lo pintado */ }
  }

  /** Chips para elegir la liga (con 2 o más): en Equipo, en Entrenador y en Liga. */
  function ChipsLiga() {
    const ls = ligasSemana();
    if (!ls) return null;
    const l = ligaActual();
    const escudo = (x) => (x.escudo ? h('img', { class: 'liga-chip__escudo', src: x.escudo, alt: '', loading: 'lazy' }) : Ilustrado('users', 26, { clase: 'liga-chip__escudo' }));
    return h('div', { class: 'liga-chips', role: 'tablist', 'aria-label': 'Liga' }, ls.map((x) => h('button', {
      type: 'button', role: 'tab', 'aria-selected': String(x.id === l.id), class: ['liga-chip', x.id === l.id && 'is-activa'],
      onclick: () => { if (x.id !== l.id) elegirLiga(x.id); },
    }, escudo(x), h('span', { class: 'liga-chip__nombre' }, x.nombre))));
  }
  /** Si la liga aún usa las decisiones de otra, se dice: al tocar algo pasa a tener las suyas. */
  function NotaLiga() {
    const l = ligaActual();
    if (!l) return null;
    const de = ligasSemana().find((x) => x.id === d.equipo.sigue);
    const siguen = ligasSemana().filter((x) => d.equipos[x.id].sigue === l.id).map((x) => x.nombre);
    return h('p', { class: 'nota-liga' }, icon(de ? 'copy' : 'shirt', { size: 16 }),
      h('span', {}, de ? [`Igual que en ${de.nombre}. `, h('strong', {}, `Cambia algo y ${l.nombre} tendrá su propio equipo.`)] : [h('strong', {}, `Equipo de ${l.nombre}. `), siguen.length ? `También se usa en ${siguen.join(' y en ')} mientras no cambies nada allí.` : 'Lo que cambies aquí no toca tus otras ligas.']));
  }
  /** Botones «Copiar … de <otra liga>»; `copiar(otra)` hace el cambio en la liga elegida. */
  function CopiarDe(que, copiar) {
    const l = ligaActual();
    if (!l) return null;
    return ligasSemana().filter((o) => o.id !== l.id && d.equipo.sigue !== o.id).map((o) => h('button', { class: 'decisiones-liga__copiar', type: 'button', onclick: () => copiar(o) },
      icon('copy', { size: 16 }), `Copiar ${que} de ${o.nombre}`));
  }
  async function copiarAlineacion(o) {
    if (guardando) return;
    guardando = true;
    const l = ligaActual();
    try {
      const r = await api.copiarAlineacion(o.id, l.id);
      ponerEquipo(r.equipo); pintar();
      Toast(r.faltan ? `Copiada de ${o.nombre}. ${r.faltan === 1 ? 'Un jugador no puede' : `${r.faltan} jugadores no pueden`} jugar en ${l.nombre}: en su sitio va la alineación automática.` : `Alineación copiada de ${o.nombre} a ${l.nombre}`, { icono: 'circle-check' });
    } catch (e) { Toast(e?.message || 'No se ha podido copiar.', { tipo: 'error' }); } finally { guardando = false; }
  }

  /** Táctica, plan B y marcaje; con 2 o más ligas, los de la liga elegida arriba. */
  function DecisionesLiga() {
    const l = ligaActual();
    if (!l) return [Tacticas(), PlanB(), Marcaje()];
    const copiar = async (o) => {
      const src = d.equipos[o.id];
      const guardado = await guardar(d.equipo.formacion, alineacion(), { tactica: src.tactica, planB: src.planB || null, marcaje: src.marcaje || null });
      if (guardado) Toast(`Copiado de ${o.nombre} a ${l.nombre}`, { icono: 'circle-check' });
    };
    return h('div', { class: 'decisiones-liga' },
      ChipsLiga(),
      NotaLiga(),
      h('div', { class: 'decisiones-liga__caja' },
        h('span', { class: 'decisiones-liga__etiqueta' }, `Solo para ${l.nombre}`),
        Tacticas(), PlanB(), Marcaje(),
        CopiarDe('la táctica', copiar)));
  }

  function Tacticas() {
    const x = dec();
    const actual = x.tactica;
    const encajes = x.encajes || null;
    const nivel = (v) => (v >= 70 ? 'alto' : v < 40 ? 'bajo' : 'medio');
    const enc = encajes?.[actual];
    const libreta = (e) => extraLibreta(nivelHabilidad(d.entrenador?.habilidades, 'libreta'), e?.familiaridad); // Libreta táctica (22 dic)
    return h('section', { class: 'tacticas' },
      h('h3', { class: 'seccion-titulo seccion-titulo--icono' }, IconoPartido('pizarra', { clase: 'seccion-titulo__img' }), 'Táctica de la semana'),
      h('div', { class: 'tacticas__lista', role: 'radiogroup', 'aria-label': 'Táctica de la semana' }, d.tacticas.map((t) => {
        const e = encajes?.[t.id];
        return h('button', {
          type: 'button', role: 'radio', 'aria-checked': String(t.id === actual), class: ['tactica', t.id === actual && 'is-activa', !t.gana && 'tactica--neutral'],
          onclick: () => { if (t.id !== actual) guardarDec({ tactica: t.id }); },
        }, IconoTactica(t, 28), h('strong', {}, t.nombre), h('span', {}, t.gana ? `Gana a ${tacticaDe(t.gana).nombre}` : t.id === 'directo' ? 'Bien contra presión, mal contra autobús' : 'No gana ni pierde contra nadie'),
        e ? h('span', { class: ['tactica__encaje', `is-${nivel(e.valor)}`], 'aria-label': `Encaje con tu once: ${e.valor} %` },
          h('span', { class: 'tactica__barra' }, h('span', { style: { width: `${e.valor}%` } })), h('b', {}, `${e.valor} %`)) : null,
        e?.familiaridad > FAMILIARIDAD.base ? h('span', { class: 'tactica__familiaridad', title: 'Familiaridad: sube cada domingo que la juegas' },
          icon('repeat', { size: 12 }), `Familiaridad ${e.familiaridad} %${e.extra ? ` · +${e.extra}` : ''}`) : null,
        libreta(e) ? h('span', { class: 'tactica__familiaridad', title: 'Libreta táctica: ocasiones de más con esta táctica' },
          icon('book-open', { size: 12 }), `Libreta · +${libreta(e)} % de ocasiones`) : null);
      })),
      h('p', { class: 'texto-suave' }, tacticaDe(actual).descripcion),
      enc ? h('p', { class: ['tacticas__encaje', `is-${nivel(enc.valor)}`] }, icon(enc.valor >= 40 ? 'circle-check' : 'triangle-alert', { size: 18, className: 'tacticas__encaje-icono' }),
        h('strong', {}, `Encaje ${enc.valor} %`), ` · ${enc.motivo}${enc.extra ? ` · +${enc.extra} por familiaridad` : ''}.${libreta(enc) ? ` Tu Libreta táctica da un ${libreta(enc)} % más de ocasiones.` : ''}`,
        enc.valor < 40 ? ' Con tan poco encaje, la táctica puede salirte mal aunque ganes la pizarra.' : '') : null,
      encajes ? h('p', { class: 'texto-suave tacticas__nota' }, 'El encaje sale de tu once (forma, atributos, química, defensas) y, en la presión alta, de la moral',
        x.liga ? ` (la de ${x.liga.nombre}).` : '.',
        ' La familiaridad empieza en 40 en todas (+5 de encaje), sube cada domingo que juegas una táctica (hasta +12 en 3 domingos) y baja si no la usas, sin pasar de 40. Ojo: tus rivales ven la táctica de tu última jornada.') : null);
  }

  // ── Plan B (6 dic): si en el 61' o el 76' vas perdiendo, empatando o ganando, pasas a otra táctica ──
  // 13 dic (diseño de Mi equipo): en la pestaña solo el resumen y «Cambiar»; la regla se edita en una hoja.
  function ReglaPlanB(alCambiar) {
    const actual = dec().tactica;
    const plan = dec().planB;
    const encajes = dec().encajes || {};
    const otras = d.tacticas.filter((t) => t.id !== actual);
    const elegir = async (cambio) => { await guardarDec({ planB: cambio === null ? null : { ...plan, ...cambio } }); alCambiar(); };
    const enc = encajes[plan.tactica];
    const opciones = (lista, valor, clave, texto) => h('div', { class: 'plan-b__opciones', role: 'radiogroup' }, lista.map((x) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(x.id === valor), class: ['entreno__tactica', x.id === valor && 'is-activa'],
      onclick: () => { if (x.id !== valor) elegir({ [clave]: x.id }); },
    }, texto(x))));
    return h('div', { class: 'plan-b' },
      h('p', { class: 'texto-suave' }, 'Una regla por si el partido se tuerce (o se pone de cara): si se cumple, tu equipo cambia de táctica para lo que queda. Tu rival no la ve hasta que pasa.'),
      h('div', { class: 'plan-b__regla' },
        h('span', { class: 'plan-b__paso' }, 'Si en el minuto'),
        opciones(PLAN_B_MINUTOS.map((m) => ({ id: m })), plan.minuto, 'minuto', (x) => `${x.id}'`),
        h('span', { class: 'plan-b__paso' }, 'voy'),
        opciones(PLAN_B_CUANDO, plan.cuando, 'cuando', (x) => x.nombre),
        h('span', { class: 'plan-b__paso' }, 'paso a'),
        opciones(otras, plan.tactica, 'tactica', (t) => [IconoTactica(t, 22), h('span', {}, t.nombre),
          encajes[t.id] ? h('small', {}, `${encajes[t.id].valor} %`) : null])),
      h('p', { class: 'entreno__resumen' }, IconoTactica(tacticaDe(plan.tactica), 22),
        h('span', {}, `Si en el ${plan.minuto}' vas ${plan.cuando}, pasas a `, h('strong', {}, tacticaDe(plan.tactica).nombre),
          enc ? ` · encaje ${enc.valor} %` : '', '. ',
          enc && enc.valor < 40 ? 'Con tan poco encaje puede salirte mal: entrénala para que suba. ' : '',
          'Desde ahí, la pizarra se juega con ella contra la táctica de tu rival.')),
      h('p', { class: 'texto-suave' }, LINEA_PLAN_B[plan.tactica]
        ? `Tu míster la acompaña con un cambio: mete a un ${{ DEF: 'defensa', MC: 'medio', DEL: 'delantero' }[LINEA_PLAN_B[plan.tactica]]} del banquillo si no baja mucho el nivel ni va contra el marcador. El resto de cambios son hombre por hombre.`
        : 'Con esta táctica no cambia el dibujo: los cambios son hombre por hombre.'),
      h('button', { class: 'btn btn--secundario btn--compacto plan-b__quitar', type: 'button', onclick: () => elegir(null) }, icon('x', { size: 14 }), 'Quitar plan B'));
  }
  function abrirPlanB() {
    const cuerpo = h('div');
    let hoja = null;
    const repintar = () => { if (!dec().planB) { hoja?.cerrar?.(); return; } cuerpo.replaceChildren(ReglaPlanB(repintar)); };
    repintar();
    const l = dec().liga;
    hoja = abrirHoja({ titulo: l ? `Plan B · ${l.nombre}` : 'Plan B', contenido: cuerpo });
  }
  function PlanB() {
    const actual = dec().tactica;
    const plan = dec().planB;
    const porDefecto = () => ({ tactica: actual === 'contra' ? 'presion' : 'contra', cuando: 'perdiendo', minuto: PLAN_B_MINUTOS[0] });
    const anadir = async () => { await guardarDec({ planB: porDefecto() }); if (dec().planB) abrirPlanB(); };
    return h('section', { class: 'plan-b-fila' },
      h('h3', { class: 'seccion-titulo seccion-titulo--icono' }, IconoPartido('pizarra', { clase: 'seccion-titulo__img' }), 'Plan B'),
      h('div', { class: 'plan-b-fila__cuerpo' },
        plan ? h('p', {}, `Si vas ${plan.cuando} en el ${plan.minuto}' `, icon('arrow-right', { size: 14 }), ' ', h('strong', {}, tacticaDe(plan.tactica).nombre))
          : h('p', { class: 'texto-suave' }, 'Sin plan B: tu equipo juega todo el partido igual.'),
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: plan ? abrirPlanB : anadir }, plan ? 'Cambiar' : 'Añadir')));
  }

  // ── Marcaje al hombre (6 dic): uno de tus titulares de campo se pega al mejor jugador de campo del rival ──
  // Selector visual (a petición del usuario): botón con el marcador elegido y hoja con «Sin marcaje» y los titulares
  // de campo con su cromo, sus características y cómo marcaría.
  const opcionesMarcaje = () => d.equipo.casillas.filter((c) => c.cromo && c.pos !== 'POR').map((c) => {
    const a = c.cromo.atributos || {};
    const ef = eficaciaMarcaje({ atributos: a });
    return { c, id: c.cromo.jugador, cromo: c.cromo, pos: c.pos, a, ef,
      nivel: ef >= 0.9 ? { id: 'alta', texto: 'Marca muy bien' } : ef >= 0.5 ? { id: 'media', texto: 'Marca regular' } : { id: 'baja', texto: 'Apenas molesta' } };
  }).sort((x, y) => (y.a.defensa ?? 0) - (x.a.defensa ?? 0));
  function abrirMarcaje() {
    const lista = opcionesMarcaje();
    const elegido = dec().marcaje || null;
    const l = dec().liga;
    abrirHoja({
      titulo: l ? `Marcaje · ${l.nombre}` : 'Marcaje al hombre',
      clase: 'hoja--elegir',
      contenido: ({ cerrar }) => {
        const elegir = (id) => { cerrar(); if (id !== elegido) guardarDec({ marcaje: id }); };
        const barra = (nombre, v, destacada = false) => h('span', { class: ['marcador__atributo', destacada && 'is-destacado'] },
          h('small', {}, nombre), h('span', { class: 'marcador__barra', 'aria-hidden': 'true' }, h('i', { style: { width: `${Math.max(0, Math.min(99, v ?? 0))}%` } })), h('b', {}, String(v ?? '–')));
        const fila = (o) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(o.id === elegido), class: ['candidato', 'marcador', o.id === elegido && 'is-elegido'], onclick: () => elegir(o.id) },
          FichaJugador(o.c, { pie: false }),
          h('span', { class: 'candidato__datos' },
            h('strong', {}, o.cromo.nombre),
            h('span', {}, `${o.pos} · Media ${o.c.media}${o.c.forma ? ` · forma ${o.c.forma > 0 ? '+' : ''}${o.c.forma}` : ''}`),
            o.cromo.especiales?.length ? h('span', { class: 'candidato__especial' }, `✦ ${o.cromo.especiales.map((e) => e.efectoNombre).join(' · ')}`) : null,
            h('span', { class: 'marcador__atributos' }, barra('Defensa', o.a.defensa, true), barra('Ataque', o.a.ataque), barra('Creación', o.a.creacion)),
            h('span', { class: ['marcador__eficacia', `is-${o.nivel.id}`] }, icon('crosshair', { size: 12 }), `${o.nivel.texto} (${Math.round(o.ef * 100)}\u00a0%)`,
              o.pos !== 'DEF' ? ` · deja de atacar` : '')),
          h('span', { class: 'candidato__marca', 'aria-hidden': 'true' }));
        return h('div', { class: 'elegir' },
          h('p', { class: 'elegir__nota' }, 'Tu marcador se pega al mejor jugador de campo del rival, sea quien sea, si es una estrella clara (saca 3 de media al segundo o tiene habilidad especial); si no, juega libre. Cuanta más defensa, mejor marca. Lo que cuesta: apenas ataca, hace más faltas (ojo con el árbitro tarjetero) y se cansa antes.'),
          h('div', { class: 'candidatos', role: 'radiogroup', 'aria-label': 'Marcador' },
            h('button', { type: 'button', role: 'radio', 'aria-checked': String(!elegido), class: ['candidato', 'marcador', 'marcador--nadie', !elegido && 'is-elegido'], onclick: () => elegir(null) },
              h('span', { class: 'marcador__icono', 'aria-hidden': 'true' }, Ilustrado('shield', 26)),
              h('span', { class: 'candidato__datos' }, h('strong', {}, 'Sin marcaje'), h('span', {}, 'Todos juegan a lo suyo: nadie persigue a su estrella.')),
              h('span', { class: 'candidato__marca', 'aria-hidden': 'true' })),
            lista.map(fila)));
      },
    });
  }
  function Marcaje() {
    const o = opcionesMarcaje().find((x) => x.id === dec().marcaje) || null;
    const l = dec().liga;
    const pistas = (d.rivales || []).filter((r) => r.ultimaEstrella && (!l || String(r.ligaId) === l.id));
    return h('section', { class: 'marcaje' },
      h('h3', { class: 'seccion-titulo seccion-titulo--icono' }, IconoPartido('marcaje', { clase: 'seccion-titulo__img' }), 'Marcaje al hombre'),
      h('p', { class: 'texto-suave' }, 'Elige quién se pega a la estrella del rival. No sabrás su once hasta el domingo: si no tiene una estrella clara, tu marcador juega libre y no pierdes nada.'),
      h('button', { class: ['marcaje-boton', o && 'is-activo'], type: 'button', onclick: abrirMarcaje, 'aria-label': o ? `Marcador: ${o.cromo.nombre}. Cambiar` : 'Sin marcaje. Elegir marcador' },
        o ? FichaJugador(o.c, { pie: false }) : h('span', { class: 'marcador__icono', 'aria-hidden': 'true' }, IconoPartido('marcaje', { clase: 'marcador__img' })),
        h('span', { class: 'marcaje-boton__texto' },
          h('small', {}, 'Marcador'),
          h('strong', {}, o ? o.cromo.nombre : 'Sin marcaje'),
          o ? h('span', { class: ['marcador__eficacia', `is-${o.nivel.id}`] }, icon('crosshair', { size: 12 }), `${o.pos} · Defensa ${o.a.defensa ?? '–'} · ${o.nivel.texto.toLowerCase()}`)
            : h('span', {}, 'Toca para elegir a uno de tus titulares')),
        icon('chevron-right', { size: 22 })),
      pistas.length ? h('ul', { class: 'marcaje__pistas' }, pistas.map((r) => h('li', {}, icon('star', { size: 14 }),
        h('span', {}, `${r.rival}: la última jornada su mejor jugador fue `, h('strong', {}, r.ultimaEstrella.nombre), ` (${r.ultimaEstrella.media})`)))) : null);
  }

  // ── Entrenamiento de la semana (4 dic): táctica que se entrena e intensidad ──
  function Entrenamiento() {
    const ent = d.equipo.entrenamiento;
    if (!ent) return null;
    const previa = d.equipo.familiaridadPrevia || {};
    const int = intensidadDe(ent.intensidad);
    const vestuario = d.entrenador?.habilidades?.vestuario || 0;
    const elegir = (cambio) => guardar(d.equipo.formacion, alineacion(), { entrenamiento: { ...ent, ...cambio }, comun: true });
    // 29 dic: cada opción enseña lo suyo sin tener que elegirla (lo que cuesta cada intensidad y lo que gana cada táctica)
    const efectos = (x) => {
      const forma = formaEntrenamiento({ ...ent, intensidad: x.id }, vestuario);
      const lista = [forma ? `${forma > 0 ? '+' : '−'}${Math.abs(forma)} de forma` : null, x.cansancio ? 'Se cansan antes' : null].filter(Boolean);
      return lista.length ? lista : ['Sin coste'];
    };
    const enJuego = new Set(d.equipo.porLiga ? Object.values(d.equipo.porLiga).map((x) => x.tactica) : [d.equipo.tactica]);
    return h('section', { class: 'entreno' },
      h('h3', { class: 'seccion-titulo' }, 'Entrenamiento de la semana'),
      h('p', { class: 'texto-suave' }, 'Entrena una táctica (no tiene por qué ser la que juegas): gana familiaridad ya para este domingo y se le queda.'),
      h('h4', { class: 'entreno__sub' }, 'Cuánto aprietas'),
      h('div', { class: 'entreno__intensidades', role: 'radiogroup', 'aria-label': 'Intensidad' }, INTENSIDADES.map((x) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(x.id === ent.intensidad), class: ['entreno__intensidad', `is-${x.id}`, x.id === ent.intensidad && 'is-activa'],
        onclick: () => { if (x.id !== ent.intensidad) elegir({ intensidad: x.id }); },
      }, h('strong', {}, x.nombre), h('small', {}, `+${x.familiaridad} familiaridad`), efectos(x).map((t) => h('small', { class: 'entreno__efecto' }, t))))),
      h('h4', { class: 'entreno__sub' }, 'Qué táctica entrenas'),
      h('div', { class: 'tacticas__lista', role: 'radiogroup', 'aria-label': 'Táctica que entrenas' }, d.tacticas.map((t) => {
        const antes = previa[t.id] ?? FAMILIARIDAD.base;
        const despues = Math.min(100, antes + int.familiaridad);
        const encaje = extraFamiliaridad(despues) - extraFamiliaridad(antes);
        return h('button', {
          type: 'button', role: 'radio', 'aria-checked': String(t.id === ent.tactica), class: ['tactica', 'tactica--entreno', t.id === ent.tactica && 'is-activa'],
          onclick: () => { if (t.id !== ent.tactica) elegir({ tactica: t.id }); },
        }, IconoTactica(t, 28), h('strong', {}, t.nombre), h('span', {}, enJuego.has(t.id) ? 'La juegas' : 'No la juegas'),
        h('span', { class: 'entreno__familiaridad' }, h('span', {}, 'Familiaridad'),
          h('b', {}, despues > antes ? [`${antes} → `, h('em', {}, despues)] : `${antes}`)),
        h('span', { class: 'tactica__barra entreno__barra', 'aria-hidden': 'true' },
          h('span', { style: { width: `${antes}%` } }), h('span', { class: 'entreno__gana', style: { width: `${despues - antes}%` } })),
        h('span', { class: ['tactica__familiaridad', despues === antes && 'entreno__tope'] }, despues === antes ? 'Ya está al máximo' : encaje ? `+${encaje} de encaje` : 'Casi al máximo'));
      })),
      h('p', { class: 'texto-suave entreno__nota' }, `La que ni juegas ni entrenas pierde ${FAMILIARIDAD.baja} cada semana, sin bajar de ${FAMILIARIDAD.base}.`),
      d.equipo.entrenamientoElegido ? null : h('p', { class: 'texto-suave entreno__nota' }, 'Si no eliges, se entrena en normal la táctica que tengas puesta.'));
  }

  // 13 dic (diseño de Mi equipo): tarjeta dorada con los dos escudos y tres fichas (táctica, tiempo, árbitro) que abren su detalle
  function Rivales() {
    const lista = primeroLaElegida((d.rivales || []).filter((r) => r.rival || r.descansa), (r) => r.ligaId);
    if (!lista.length) return null;
    const tocados = lesionadosAmistoso(d.amistoso); const conPartido = lista.find((r) => !r.descansa && (!d.amistoso?.liga || String(r.ligaId) === d.amistoso.liga.id)); // en la liga con cuya alineación se jugó
    const miEscudo = () => (dc?.creado ? Escudo(escudoPropio(dc), { tamano: 'lg' }) : EscudoEquipo(dc?.club || 'Tu equipo', { tamano: 'lg' }));
    const miNombre = dc?.creado ? dc.club : 'Tu equipo';
    const ficha = (dibujo, titulo, texto, detalle, clase = '') => h('button', { type: 'button', class: ['rival-ficha', clase], onclick: () => abrirHoja({ titulo, contenido: h('div', { class: 'confirmar rival-detalle' }, detalle) }) },
      dibujo, h('span', {}, h('small', {}, `${titulo}:`), h('strong', {}, texto)));
    return h('section', { class: 'rivales' }, lista.map((r) => {
      const cal = (r.calendario || []).find((c) => c.numero === r.jornada) || null;
      const cabecera = h('p', { class: 'rival-card__cab' }, `${r.liga} · Jornada ${r.jornada || '–'} · Domingo ${r.hora || `${CIERRE_HORA}:00`}`);
      if (r.descansa) {
        return [h('article', { class: 'rival-card is-descansa' }, h('h3', { class: 'rival-card__titulo' }, 'Rival del domingo'), cabecera,
          h('p', { class: 'rival-card__descansa' }, 'Esta jornada descansas'),
          r.clima ? h('p', { class: 'texto-suave texto-centro' }, `Pronóstico: ${r.clima.nombre.toLowerCase()}.`) : null),
        r.quiniela?.partidos?.length ? Quiniela(r) : null];
      }
      const e = r.arbitro ? estiloArbitro(r.arbitro.estilo) : null;
      const tactica = r.ultimaTactica ? tacticaDe(r.ultimaTactica) : null;
      return [h('article', { class: 'rival-card' },
        h('h3', { class: 'rival-card__titulo' }, 'Rival del domingo'), cabecera,
        h('div', { class: 'rival-card__duelo' },
          h('span', { class: 'rival-card__equipo' }, r.enCasa ? miEscudo() : (cal?.escudo ? Escudo(cal.escudo, { tamano: 'lg' }) : EscudoEquipo(r.rival, { tamano: 'lg' })), h('strong', {}, r.enCasa ? miNombre : r.rival)),
          h('b', { class: 'rival-card__vs' }, 'VS'),
          h('span', { class: 'rival-card__equipo' }, r.enCasa ? (cal?.escudo ? Escudo(cal.escudo, { tamano: 'lg' }) : EscudoEquipo(r.rival, { tamano: 'lg' })) : miEscudo(), h('strong', {}, r.enCasa ? r.rival : miNombre))),
        h('span', { class: ['rival-card__sede', !r.enCasa && 'is-fuera'] }, r.enCasa ? 'En casa' : 'Fuera'),
        r.moral ? h('span', { class: ['rival__moral', `is-${r.moral.estado.id}`] }, `Tu moral: ${r.moral.estado.nombre.toLowerCase()} · ${r.moral.valor}`) : null,
        h('div', { class: 'rival-card__fichas' },
          ficha(tactica ? IconoTactica(tactica, 30) : IconoPartido('pizarra', { clase: 'rival-ficha__img' }), 'Táctica', tactica ? tactica.nombre : 'no se sabe',
            [h('p', {}, tactica ? `La última jornada jugó con ${tactica.nombre}. ¿La repetirá?` : 'Aún no sabemos cómo juega: es su primera jornada.'),
              r.ultimaEstrella ? h('p', {}, `Su mejor jugador fue ${r.ultimaEstrella.nombre} (${r.ultimaEstrella.media}). ¿Volverá a jugar?`) : null]),
          r.clima ? ficha(h('span', { class: 'rival-ficha__clima' }, icon(r.clima.icono, { size: 28 })), 'Tiempo', r.clima.nombre.toLowerCase(),
            [h('p', {}, r.clima.texto), h('p', { class: 'texto-suave' }, `${r.enCasa ? 'En casa' : 'Fuera'}: ${r.estadioNombre || (r.enCasa ? 'tu estadio' : 'su estadio')}, campo ${estadioDe(r.estadio).nombre.toLowerCase()}.`)]) : null,
          r.arbitro ? ficha(IconoPartido('tarjetas', { clase: 'rival-ficha__img' }), 'Árbitro', r.arbitro.nombre, Arbitro(r.arbitro), `is-${e.id}`) : null),
        r.ultimaEstrella ? h('p', { class: 'rival-card__nota' }, icon('crosshair', { size: 14 }), ` Su mejor jugador fue ${r.ultimaEstrella.nombre} (${r.ultimaEstrella.media}).`) : null,
        (r.sancionados || []).length ? h('p', { class: 'rival__sancion' }, h('span', { class: 'tarjeta tarjeta--roja', 'aria-hidden': 'true' }),
          `${r.sancionados.join(' y ')} ${r.sancionados.length === 1 ? 'está sancionado' : 'están sancionados'} en esta liga: si ${r.sancionados.length === 1 ? 'es titular' : 'son titulares'}, juega un suplente.`) : null,
        r === conPartido && tocados.length ? h('p', { class: 'rival__sancion' }, IconoPartido('lesion', { clase: 'amistoso__img' }),
          `${tocados.join(' y ')} ${tocados.length === 1 ? 'se lesionó' : 'se lesionaron'} en el amistoso y no ${tocados.length === 1 ? 'juega' : 'juegan'} este domingo.`) : null),
      r.quiniela ? Quiniela(r) : null];
    }));
  }

  // ── Tu calendario (7 dic, a petición del usuario): por liga, los 2 últimos resultados y las 4 próximas jornadas ──
  function MiCalendario() {
    const ligas = primeroLaElegida((d.rivales || []).filter((r) => (r.calendario || []).length), (r) => r.ligaId);
    if (!ligas.length) return null;
    const fecha = (f) => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }).replace('.', '');
    const fila = (c, actual) => h('li', { class: ['mi-cal__fila', c.jugada && 'is-jugada', actual && 'is-actual'] },
      c.descansa ? h('span', { class: 'mi-cal__escudo is-descansa', 'aria-hidden': 'true' }, icon('coffee', { size: 18 }))
        : h('span', { class: 'mi-cal__escudo' }, c.escudo ? Escudo(c.escudo, { tamano: 'sm' }) : EscudoEquipo(c.rival, { tamano: 'sm' })),
      h('span', { class: 'mi-cal__datos' },
        h('strong', {}, `Jornada ${c.numero} · ${fecha(c.fecha)}`),
        h('small', {}, c.descansa ? 'Descansas' : `${c.enCasa ? 'vs' : 'en'} ${c.rival}`)),
      c.jugada && !c.descansa ? h('span', { class: ['mi-cal__res', `is-${c.letra}`] }, `${c.mios}-${c.suyos}`, h('b', {}, c.letra))
        : h('span', { class: ['mi-cal__sede', !c.enCasa && 'is-fuera'] }, actual && !c.jugada ? h('small', {}, 'Este domingo') : null, c.descansa ? '' : c.enCasa ? 'En casa' : 'Fuera'));
    return h('section', { class: 'mi-cal' },
      h('h3', { class: 'seccion-titulo seccion-titulo--icono' }, Ilustrado('calendar-days', 26, { clase: 'seccion-titulo__img' }), 'Tu calendario'),
      ...ligas.map((r) => {
        const jugadas = r.calendario.filter((c) => c.jugada);
        const faltan = r.calendario.filter((c) => !c.jugada);
        const vista = [...jugadas.slice(-2), ...faltan.slice(0, 4)];
        return h('div', { class: 'mi-cal__liga' },
          ligas.length > 1 ? h('p', { class: 'mi-cal__nombre' }, r.liga) : null,
          h('ol', { class: 'mi-cal__lista' }, vista.map((c) => fila(c, c.numero === r.jornada))),
          h('a', { class: 'mi-cal__todo', href: `#/liga/${encodeURIComponent(r.ligaId)}/jornadas` },
            `Toda la temporada (${jugadas.length} de ${r.calendario.length} jugadas)`, icon('chevron-right', { size: 16 })));
      }));
  }

  // ── Árbitro designado (7 dic, a petición del usuario): quién pita y cómo, para decidir táctica, marcaje y amonestados ──
  function Arbitro(a) {
    const e = estiloArbitro(a.estilo);
    const media = a.pitados ? (a.amarillas / a.pitados).toLocaleString('es-ES', { maximumFractionDigits: 1 }) : null;
    const historial = a.pitados
      ? `En esta liga: ${a.pitados} ${a.pitados === 1 ? 'partido' : 'partidos'}, ${media} amarillas por partido${a.rojas ? ` y ${a.rojas} ${a.rojas === 1 ? 'roja' : 'rojas'}` : ''}.`
      : 'Aún no ha pitado en esta liga.';
    return h('span', { class: ['rival__arbitro', `is-${e.id}`] }, IconoPartido('tarjetas', { clase: 'rival__arbitro-img' }),
      h('span', {}, h('strong', {}, `Árbitro: ${a.nombre}`), ' ', h('span', { class: 'rival__arbitro-estilo' }, e.nombre),
        h('br'), h('small', {}, e.texto), h('br'), h('small', { class: 'rival__arbitro-hist' }, historial)));
  }

  // ── Quiniela del domingo (4 dic): tu pronóstico del partido; signo = +1 punto de habilidad, exacto = sobre.
  // Si descansas (26 dic), eliges otro partido de tu liga y «1» y «2» son el local y el visitante ──
  function Quiniela(r) {
    const q = r.quiniela;
    const p = q.pronostico;
    const clave = r.descansa ? q.elegido || p?.partido || null : null; // partido ajeno elegido
    const ajeno = clave ? q.partidos.find((x) => x.clave === clave) : null;
    const SIGNO = r.descansa ? { G: `Gana ${ajeno?.local.nombre || 'el local'}`, E: 'Empate', P: `Gana ${ajeno?.visitante.nombre || 'el visitante'}` } : { G: 'Gano', E: 'Empato', P: 'Pierdo' };
    if (q.cerrada) {
      return h('div', { class: 'quiniela is-cerrada' }, icon('ticket', { size: 16 }),
        h('span', {}, p ? [ajeno ? `Tu quiniela de ${ajeno.local.nombre} - ${ajeno.visitante.nombre}: ` : 'Tu quiniela: ', h('strong', {}, SIGNO[p.signo]), p.mios != null ? ` (${p.mios}-${p.suyos})` : '', ' · cerrada'] : `Sin quiniela esta jornada: se cerró a las ${HORA_LIMITE}.`));
    }
    const guardarQ = async (signo, mios = null, suyos = null) => {
      try { r.quiniela = await api.guardarQuiniela(r.ligaId, signo, mios, suyos, clave); pintar(); } catch (e) { Toast(e.message || 'No se ha podido guardar', { tipo: 'error' }); }
    };
    let mios = p?.mios ?? (p?.signo === 'P' ? 0 : 1); let suyos = p?.suyos ?? (p?.signo === 'G' ? 0 : p?.signo === 'P' ? 1 : mios);
    const cuadra = () => (p ? (p.signo === 'G' ? mios > suyos : p.signo === 'E' ? mios === suyos : mios < suyos) : false);
    const marcador = h('span', { class: 'quiniela__marcador' });
    const pintarMarcador = () => {
      const paso = (cual, d) => h('button', { type: 'button', class: 'quiniela__paso', 'aria-label': `${d > 0 ? 'Más' : 'Menos'} goles ${ajeno ? `de ${cual === 'mios' ? ajeno.local.nombre : ajeno.visitante.nombre}` : cual === 'mios' ? 'tuyos' : 'del rival'}`,
        onclick: () => { if (cual === 'mios') mios = Math.max(0, Math.min(9, mios + d)); else suyos = Math.max(0, Math.min(9, suyos + d)); pintarMarcador(); } }, d > 0 ? '+' : '−');
      marcador.replaceChildren(
        h('span', { class: 'quiniela__goles' }, paso('mios', -1), h('b', {}, String(mios)), paso('mios', 1)),
        h('span', {}, '-'),
        h('span', { class: 'quiniela__goles' }, paso('suyos', -1), h('b', {}, String(suyos)), paso('suyos', 1)),
        h('button', { type: 'button', class: 'btn btn--secundario btn--compacto', disabled: !cuadra(), onclick: () => guardarQ(p.signo, mios, suyos) },
          p?.mios != null && p.mios === mios && p.suyos === suyos ? 'Apostado' : cuadra() ? 'Apostar marcador' : `No cuadra con «${SIGNO[p.signo]}»`));
    };
    const puesto = p && (!r.descansa || p.partido === clave) ? p : null; // al cambiar de partido, el pronóstico guardado es del otro
    if (puesto) pintarMarcador();
    return h('div', { class: 'quiniela' },
      h('h3', { class: 'quiniela__titulo seccion-titulo--icono' }, IconoPartido('quiniela', { clase: 'seccion-titulo__img' }), h('span', {}, h('strong', {}, 'Tu quiniela'), h('small', {}, 'Acierta el signo: +1 punto · el marcador exacto: un sobre'))),
      r.descansa ? h('p', { class: 'texto-suave quiniela__elige' }, 'Como descansas, elige un partido de tu liga:') : null,
      r.descansa ? h('div', { class: 'quiniela__partidos', role: 'radiogroup', 'aria-label': 'Partido' }, q.partidos.map((x) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(x.clave === clave), class: ['quiniela__partido', x.clave === clave && 'is-activa'],
        onclick: () => { if (x.clave !== clave) { q.elegido = x.clave; pintar(); } },
      }, x.local.escudo ? Escudo(x.local.escudo, { tamano: 'sm' }) : EscudoEquipo(x.local.nombre, { tamano: 'sm' }), h('span', {}, x.local.nombre), h('b', {}, '-'), h('span', {}, x.visitante.nombre),
        x.visitante.escudo ? Escudo(x.visitante.escudo, { tamano: 'sm' }) : EscudoEquipo(x.visitante.nombre, { tamano: 'sm' })))) : null,
      r.descansa && !ajeno ? null : h('div', { class: 'quiniela__signos', role: 'radiogroup', 'aria-label': 'Pronóstico' }, Object.entries(SIGNO).map(([k, t]) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(puesto?.signo === k), class: ['quiniela__signo', `is-${k}`, puesto?.signo === k && 'is-activa'],
        onclick: () => { if (puesto?.signo !== k) guardarQ(k); },
      }, h('b', {}, { G: '1', E: 'X', P: '2' }[k]), h('span', {}, ajeno ? { G: ajeno.local.nombre, E: 'Empate', P: ajeno.visitante.nombre }[k] : { G: 'Gano', E: 'Empate', P: 'Pierdo' }[k])))),
      puesto ? h('div', { class: 'quiniela__exacto' }, h('small', {}, ajeno ? `¿Te atreves con el marcador? (${ajeno.local.nombre} - ${ajeno.visitante.nombre})` : `¿Te atreves con el marcador? (tus goles - los de ${r.rival})`), marcador) : null);
  }

  async function cargar() {
    render(contenedor, LoadingState('Preparando la alineación…'));
    try {
      let estados = null;
      let e = null;
      [e, dc, estados] = await Promise.all([api.equipo(), api.entrenador().catch(() => null), api.estadosDeHoy().catch(() => null)]);
      retoHecho = Object.values(estados || {}).some((x) => x && x.estado && x.estado !== 'jugando');
      recibir(e);
      pintar();
      if (foco === 'habilidades' && seccion === 'entrenador') requestAnimationFrame(() => contenedor.querySelector('#habilidades')?.scrollIntoView({ block: 'start' }));
    } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio })); }
  }
  cargar();
}

// Posiciones por formación (mismo orden que src/logica/equipo.js), para recolocar al cambiar.
const FORMACIONES_POS = {
  '2-3-1': ['POR', 'DEF', 'DEF', 'MC', 'MC', 'MC', 'DEL'],
  '3-2-1': ['POR', 'DEF', 'DEF', 'DEF', 'MC', 'MC', 'DEL'],
  '2-2-2': ['POR', 'DEF', 'DEF', 'MC', 'MC', 'DEL', 'DEL'],
  '2-1-3': ['POR', 'DEF', 'DEF', 'MC', 'DEL', 'DEL', 'DEL'],
  '3-1-2': ['POR', 'DEF', 'DEF', 'DEF', 'MC', 'DEL', 'DEL'],
};
