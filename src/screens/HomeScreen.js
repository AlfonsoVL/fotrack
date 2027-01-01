// Inicio (29 dic, diseño del usuario; antes, una lista larga de tarjetas iguales). De arriba abajo: cabecera con el estadio, el
// logo y la racha; lo que se está jugando ahora; el reto de hoy, protagonista (los cuatro niveles o, hecho, tu cromo y la
// cuenta atrás); tu próximo partido; lo pendiente (sobres, propuestas…); el progreso del míster y los accesos.
import { TarjetaPuntos } from '../components/PuntosEntrenador.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Logo } from '../components/Logo.js';
import { NivelCard } from '../components/NivelCard.js';
import { Countdown } from '../components/Countdown.js';
import { TarjetaApoyo } from '../components/Apoyo.js';
import { Ajustes } from '../components/Ajustes.js';
import { Cromo } from '../components/Cromo.js';
import { Escudo } from '../components/Escudo.js';
import { puedeInstalar, instalar, tarjetaCerrada, cerrarTarjeta } from '../lib/instalar.js';
import { novedadesSinVer } from './NovedadesScreen.js';
import { abrirConLiga } from './EquipoScreen.js';
import { jornadaVista } from './DirectoScreen.js';
import { NIVELES } from '../api/index.js';
import { abrirHoja } from '../components/Hoja.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { leer } from '../lib/storage.js';
import { IconoNivel } from '../components/Sello.js';
import { Ilustrado } from '../components/IconoPartido.js';
import { textoNota } from '../logica/notas.js';
import { enlaceInvitarApp } from '../lib/share.js';
import { abrirComoFuncionaRetos } from '../components/ComoFuncionaRetos.js';

// El color del cromo es la calidad del futbolista (no del nivel); el nivel da el sello y los sobres.
const QUE_VES = {
  facil: 'Ves el escudo, el nombre del club y los años. Te llevas solo el cromo del futbolista.',
  normal: 'Ves el escudo y los años. Cromo con sello +2 de media y un sobre de regalo.',
  dificil: 'Solo ves los escudos. Cromo con sello +4 y un sobre de regalo de plata para arriba.',
  leyenda: 'Leyendas del fútbol, casi todas retiradas; cada fallo destapa otro escudo y las pistas llegan desde el 4.º fallo (o antes, si ya no quedan escudos). Cromo leyenda con sello +8 y hasta dos sobres de plata para arriba, según lo rápido que aciertes.',
};

/** Confirmación antes de gastar el reto del día en un nivel. */
function confirmarNivel(nivel, onSi) {
  abrirHoja({
    titulo: `¿Juegas ${NOMBRE_NIVEL[nivel]}?`,
    clase: 'hoja--nivel',
    contenido: ({ cerrar }) => h('div', { class: ['confirmar', `nivel-${nivel}`] },
      h('p', { class: 'confirmar__nivel' }, IconoNivel(nivel, { tamano: 34 }), QUE_VES[nivel]),
      h('p', { class: 'aviso-equipo' }, icon('lock', { size: 18 }), 'Hoy solo puedes jugar un reto. Al empezar, los otros niveles se cierran hasta mañana.'),
      h('button', { class: 'btn btn--primario', type: 'button', onclick: () => { cerrar(); onSi(); } }, `Jugar ${NOMBRE_NIVEL[nivel]}`),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Elegir otro nivel')),
  });
}

const hora = (ms) => new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
const diaDe = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
/** «Hoy 20:00», «Mañana 21:00», «Domingo 20:12» o, a más de seis días, «Domingo 10 ene 20:00». */
function cuando(ms, conHora = true) {
  const dias = Math.round((Date.parse(diaDe(ms)) - Date.parse(diaDe(Date.now()))) / 864e5);
  const fecha = (o) => new Date(ms).toLocaleDateString('es-ES', { ...o, timeZone: 'Europe/Madrid' }).replace(/[.,]/g, '');
  const dia = dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : fecha(dias > 6 || dias < 0 ? { weekday: 'long', day: 'numeric', month: 'short' } : { weekday: 'long' });
  return `${dia[0].toUpperCase()}${dia.slice(1)}${conHora ? ` ${hora(ms)}` : ''}`;
}
const plural = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);

/** Una línea que lleva a algún sitio. `tipo`: 'directo' (rojo, con el punto latiendo), 'previa' (dorado) o nada. */
const Linea = ({ tipo = null, clase = null, dibujo, titulo, texto = null, extra = null, ir }) => h('button', { class: ['inicio-linea', tipo && `is-${tipo}`, clase], type: 'button', onclick: ir },
  h('span', { class: 'inicio-linea__icono', 'aria-hidden': 'true' }, tipo === 'directo' ? h('span', { class: 'directo__punto' }) : dibujo),
  h('span', { class: 'inicio-linea__texto' }, h('strong', {}, titulo), texto ? h('small', {}, texto) : null),
  extra, icon('chevron-right', { size: 18 }));

/**
 * Lo que está pasando ahora: directos de liga, copa, amistoso y modo carrera. Las previas solo si el partido no sale ya en
 * «Tu próximo partido» (p. ej. si descansas o te han eliminado de la copa).
 */
function Ahora(a, partidos, onRuta) {
  if (!a) return [];
  const enTarjeta = (tipo, id) => (partidos || []).some((p) => p.tipo === tipo && p.cerrada && (!id || String(p.ligaId) === String(id)));
  const out = [];
  const ligas = (lista, tipo) => {
    if (!lista?.length) return;
    // Con la jornada en varias ligas, una sola línea que lleva a la página que las junta (28 dic)
    const varias = lista.length > 1;
    out.push(Linea({ tipo, dibujo: Ilustrado('newspaper', 24),
      titulo: tipo === 'directo' ? (varias ? `¡Tus ${lista.length} ligas juegan en directo!` : `¡${lista[0].nombre} juega en directo!`) : varias ? `Hoy juegan tus ${lista.length} ligas` : `${lista[0].nombre}: hoy hay partidos`,
      texto: `${varias ? `${lista.map((l) => l.nombre).join(' y ')}: ` : ''}${tipo === 'directo' ? 'entra a verlo' : 'la jornada empieza a las 20:00'}`,
      ir: () => onRuta(varias ? 'directo' : `directo/${encodeURIComponent(lista[0].id)}`) }));
  };
  ligas(a.directo, 'directo');
  if (!enTarjeta('liga')) ligas(a.previa, 'previa');
  for (const c of a.copa || []) {
    if (c.estado === 'sorteo' || (c.estado === 'previa' && enTarjeta('copa', c.id))) continue;
    const vivo = c.estado === 'directo';
    out.push(Linea({ tipo: vivo ? 'directo' : 'previa', dibujo: Ilustrado('trophy', 24), titulo: vivo ? `¡Copa de ${c.nombre} en directo!` : `Copa de ${c.nombre}: hoy hay partidos`,
      texto: `${c.ronda}${c.mio ? ` contra ${c.rival}` : ''}${vivo ? '' : ': empieza a las 20:00'}`,
      ir: () => onRuta(`directo/${encodeURIComponent(c.id)}/copa-vivo${c.local && c.mio ? `/${encodeURIComponent(c.local)}` : ''}`) }));
  }
  if (a.amistoso?.estado === 'directo' || (a.amistoso?.estado === 'previa' && !enTarjeta('amistoso'))) {
    const vivo = a.amistoso.estado === 'directo';
    out.push(Linea({ tipo: vivo ? 'directo' : 'previa', dibujo: Ilustrado('shirt', 24), titulo: vivo ? '¡Tu amistoso está en juego!' : 'Hoy tienes amistoso', texto: `Contra ${a.amistoso.rival}`, ir: () => onRuta('directo/amistoso/vivo') }));
  }
  const c = a.carrera;
  if (c?.amistoso) {
    out.push(Linea({ tipo: c.amistoso.enJuego ? 'directo' : 'previa', dibujo: Ilustrado('shirt', 24),
      titulo: c.amistoso.enJuego ? `¡${c.club} juega un amistoso en directo!` : `${c.club}: amistoso a las ${hora(c.amistoso.inicio)}`,
      texto: `Contra ${c.amistoso.rival}. Entra y decide tus momentos`, ir: () => onRuta('carrera/directo') }));
  } else if (c?.enJuego && c.estado === 'jugando') {
    out.push(Linea({ tipo: 'directo', titulo: `¡${c.club} juega en directo!`,
      texto: c.baja ? 'Esta jornada no juegas, pero puedes verlo' : c.momentosPendientes ? `Te ${c.momentosPendientes === 1 ? 'queda' : 'quedan'} ${plural(c.momentosPendientes, 'momento clave', 'momentos clave')} por decidir` : 'Entra a verlo', ir: () => onRuta('carrera/directo') }));
  }
  return out;
}

/** Lo que espera al jugador y no tiene hora: sobres, propuestas, retos y sorteos. */
function Pendiente(a, onRuta) {
  if (!a) return [];
  const sobres = (a.premios || 0) - (a.navidad ? 1 : 0); const js = a.jugadorSemana;
  return [
    a.navidad ? Linea({ clase: 'is-navidad', dibujo: Ilustrado(null, 34, { dibujo: 'sobre-navidad' }), titulo: '¡Feliz Navidad!', texto: 'Tienes un sobre de regalo: ¡ábrelo!', ir: () => onRuta('premios') }) : null,
    sobres > 0 ? Linea({ clase: 'is-premio', dibujo: Ilustrado('package', 28), titulo: sobres === 1 ? 'Tienes un sobre de premio' : `Tienes ${sobres} sobres de premio`, texto: sobres === 1 ? '¡Ábrelo!' : '¡Ábrelos!', ir: () => onRuta('premios') }) : null,
    js ? Linea({ clase: js.pendientes ? 'is-premio' : null, dibujo: Ilustrado('award', 28), titulo: `${js.nombre}, tu jugador de la semana`,
      texto: js.pendientes ? `Tienes ${plural(js.pendientes, 'sobre', 'sobres')} por abrir` : 'Mira por qué', extra: h('b', { class: 'inicio-linea__nota', 'aria-label': `nota ${textoNota(js.nota)}` }, textoNota(js.nota)), ir: () => onRuta('jugador-semana') }) : null,
    a.fichajes ? Linea({ dibujo: Ilustrado('handshake', 28), titulo: a.fichajes === 1 ? 'Tienes una propuesta de fichaje' : `Tienes ${a.fichajes} propuestas de fichaje`, texto: 'Contesta antes de que caduque', ir: () => onRuta('fichajes/propuestas') }) : null,
    a.interes && a.interes.clave !== leer('interes.visto', '') ? Linea({ dibujo: Ilustrado('handshake', 28), titulo: `${a.interes.n === 1 ? 'Un cromo tuyo interesa' : `${a.interes.n} cromos tuyos interesan`} a otros equipos`, texto: 'Pídeles algo a cambio', ir: () => onRuta('fichajes/propuestas') }) : null,
    a.amistoso?.estado === 'reto' ? Linea({ dibujo: Ilustrado('shirt', 28), titulo: a.amistoso.retos > 1 ? `Tienes ${a.amistoso.retos} retos para el viernes` : `${a.amistoso.rival} te reta a un amistoso`, texto: 'El viernes a las 20:00. Acepta o rechaza', ir: () => onRuta('equipo/liga') }) : null,
    ...(a.copa || []).filter((c) => c.estado === 'sorteo').map((c) => Linea({ dibujo: Ilustrado('trophy', 28), titulo: `Sorteo de la Copa de ${c.nombre}`,
      texto: c.mio ? `${c.ronda}: ${c.local === c.rival ? `en casa de ${c.rival}` : `recibes a ${c.rival}`}` : 'Mira los cruces', ir: () => onRuta(`liga/${encodeURIComponent(c.id)}/copa`) })),
  ].filter(Boolean);
}

/** Cómo está lo tuyo para ese partido: { texto, corto (para las filas), tono: 'ok'|'falta'|'neutro', ruta }. */
function estadoPartido(p, avisos) {
  if (p.tipo === 'carrera') {
    const c = avisos?.carrera;
    if (!c || c.numero !== p.jornada) return { ruta: 'carrera' };
    if (c.baja) return { texto: c.baja === 'seleccion' ? 'Convocado: no juegas' : 'Estás de baja', corto: 'No juegas', tono: 'falta', ruta: 'carrera/partido' };
    if (c.momentosPendientes) return { texto: `Te ${c.momentosPendientes === 1 ? 'falta' : 'faltan'} ${plural(c.momentosPendientes, 'momento', 'momentos')}`, corto: plural(c.momentosPendientes, 'momento', 'momentos'), tono: 'falta', ruta: 'carrera/partido' };
    if (c.sinEntreno && !p.cerrada) return { texto: 'Elige tu entrenamiento', corto: 'Entrena', tono: 'falta', ruta: 'carrera/entrenar' };
    return { texto: 'Todo listo', corto: 'Listo', tono: 'ok', ruta: 'carrera/partido' };
  }
  if (p.tipo === 'amistoso') return p.cerrada ? { texto: 'Ver la previa', corto: 'Previa', tono: 'neutro', ruta: 'directo/amistoso/vivo' } : { ruta: 'equipo/liga' };
  if (p.cerrada) return { texto: 'Ver la previa', corto: 'Previa', tono: 'neutro', ruta: `directo/${encodeURIComponent(p.ligaId)}${p.tipo === 'copa' ? '/copa-vivo' : ''}` };
  const e = p.equipo;
  if (!e) return { ruta: 'equipo' };
  // Los lesionados del amistoso no se cuentan hasta haber visto el partido
  const bajas = e.bajas + (e.bajasAmistoso && jornadaVista('amistoso', p.semana) ? e.bajasAmistoso : 0);
  if (bajas) return { texto: plural(bajas, 'titular de baja', 'titulares de baja'), corto: plural(bajas, 'baja', 'bajas'), tono: 'falta', ruta: 'equipo' };
  if (e.huecos) return { texto: `Te ${e.huecos === 1 ? 'falta' : 'faltan'} ${plural(e.huecos, 'titular', 'titulares')}`, corto: `${e.huecos === 1 ? 'Falta' : 'Faltan'} ${e.huecos}`, tono: 'falta', ruta: 'equipo' };
  return e.guardada ? { texto: 'Alineación lista', corto: 'Lista', tono: 'ok', ruta: 'equipo' } : { texto: 'Alineación automática', corto: 'Automática', tono: 'neutro', ruta: 'equipo' };
}
const Estado = (e) => (e.texto ? h('span', { class: ['partido-estado', `is-${e.tono}`] }, e.tono === 'ok' ? icon('check', { size: 18 }) : e.tono === 'falta' ? icon('triangle-alert', { size: 16 }) : null, e.texto) : null);

/** «Tu próximo partido»: el más cercano, en grande; los demás de tus otras competiciones, en una fila cada uno. */
function ProximoPartido(d, avisos, onRuta) {
  if (!d) return null;
  const titulo = (texto) => h('h2', { class: 'inicio-partido__titulo' }, Ilustrado('calendar-days', 30), texto);
  if (!d.compite) {
    return h('section', { class: 'inicio-partido' }, titulo('Juega contra tus amigos'),
      h('p', { class: 'inicio-partido__texto' }, 'Con tus cromos montas un equipo y juegas una liga los domingos.'),
      h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => onRuta('ligas') }, 'Crear liga o unirme'));
  }
  const [p, ...resto] = d.partidos;
  if (!p) {
    return h('section', { class: 'inicio-partido' }, titulo('Tu próximo partido'), h('p', { class: 'inicio-partido__texto' }, 'Aún no hay partidos a la vista.'),
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => onRuta('ligas') }, 'Ver mis ligas'));
  }
  const e = estadoPartido(p, avisos);
  // Con varias ligas, Mi equipo se abre en la de ese partido
  const abrir = (x, ruta) => { if (ruta === 'equipo') abrirConLiga(x.ligaId); onRuta(ruta); };
  const lado = (x) => h('span', { class: 'inicio-partido__equipo' }, Escudo(x.escudo || {}, { tamano: 'lg' }), h('strong', {}, x.nombre));
  const locales = p.enCasa ? [p.yo, p.rival] : [p.rival, p.yo];
  const fila = (x) => {
    const ex = x.descansa ? {} : estadoPartido(x, avisos);
    return h('button', { class: 'inicio-partido__fila', type: 'button', onclick: () => abrir(x, x.descansa ? `liga/${encodeURIComponent(x.ligaId)}` : ex.ruta) },
      x.descansa ? icon('calendar-days', { size: 24 }) : Escudo(x.rival.escudo || {}, { tamano: 'sm' }),
      h('span', {}, h('strong', {}, x.descansa ? 'Descansas' : x.rival.nombre), h('small', {}, `${cuando(x.inicio, !x.descansa)} · ${x.titulo}`)), Estado({ ...ex, texto: ex.corto || ex.texto }), icon('chevron-right', { size: 16 }));
  };
  return h('section', { class: 'inicio-partido' }, titulo('Tu próximo partido'),
    p.descansa ? fila(p) : h('button', { class: 'inicio-partido__principal', type: 'button', onclick: () => abrir(p, e.ruta) },
      h('span', { class: 'inicio-partido__duelo' }, lado(locales[0]), h('span', { class: 'inicio-partido__vs' }, 'VS'), lado(locales[1])),
      h('span', { class: 'inicio-partido__cuando' }, h('b', {}, cuando(p.inicio)), h('small', {}, p.titulo)),
      Estado(e)),
    resto.length ? h('div', { class: 'inicio-partido__resto' }, resto.map(fila)) : null);
}

/** El reto de hoy: elegir nivel, seguir el que está a medias o, terminado, el cromo ganado y la cuenta atrás. */
function RetoDeHoy({ estados, cromo, retoLibre, onNivel, onRuta }) {
  const nivel = NIVELES.find((n) => estados?.[n]) || null;
  const e = nivel ? estados[nivel] : null;
  const hecho = e?.estado === 'ganado' || e?.estado === 'perdido';
  const ganado = e?.estado === 'ganado';
  return h('section', { class: ['inicio-reto', hecho && 'is-hecho'] },
    h('div', { class: 'inicio-reto__cab' }, Ilustrado('calendar-check', 58),
      h('div', {}, h('h2', {}, 'Reto diario'), h('p', {}, 'Adivina el futbolista por sus clubes.')),
      h('button', { class: 'inicio-reto__ayuda', type: 'button', 'aria-label': '¿Cómo funciona cada reto?', onclick: abrirComoFuncionaRetos }, icon('circle-help', { size: 24 }))),
    !nivel ? [
      h('p', { class: 'inicio-reto__cinta' }, h('span', {}, 'Elige un nivel')),
      h('div', { class: 'niveles' }, NIVELES.map((n) => NivelCard(n, (x) => confirmarNivel(x, () => onNivel(x))))),
    ] : !hecho ? h('button', { class: ['inicio-reto__seguir', `nivel-${nivel}`], type: 'button', onclick: () => onNivel(nivel) },
      IconoNivel(nivel, { tamano: 44 }),
      h('span', {}, h('strong', {}, `Seguir con ${NOMBRE_NIVEL[nivel]}`), h('small', {}, `${plural(e.intentos, 'intento gastado', 'intentos gastados')} de 6`)), icon('chevron-right', { size: 26 }))
      : [
        h('button', { class: ['inicio-reto__hecho', !ganado && 'is-fallado'], type: 'button', onclick: () => onNivel(nivel), 'aria-label': `${ganado ? 'Acertado' : 'Fallado'}: ver el resultado de hoy` },
          cromo ? Cromo(cromo, { tamano: 'mini' }) : IconoNivel(nivel, { tamano: 72 }),
          h('span', { class: 'inicio-reto__resultado' },
            h('strong', { class: 'inicio-reto__cinta' }, h('span', {}, ganado ? '¡Acertado!' : 'Fallado', icon(ganado ? 'circle-check' : 'circle-x', { size: 24 }))),
            h('span', { class: 'inicio-reto__nivel' }, IconoNivel(nivel, { tamano: 26 }), `${NOMBRE_NIVEL[nivel]}${ganado ? ` · ${plural(e.intentos, 'intento', 'intentos')}` : ''}`),
            h('small', {}, 'Ver el resultado', icon('chevron-right', { size: 16 })))),
        Countdown(),
      ],
    AvisoRetoLibre(retoLibre, onRuta));
}

// «Instala Futrack»: solo cuando Chrome dice que se puede instalar (Android y escritorio). El aviso puede llegar
// después de pintar el inicio, así que la tarjeta se rellena sola con el evento `futrack:instalable`.
function TarjetaInstalar() {
  const caja = h('div', { class: 'instalar-caja' });
  const pintar = () => {
    if (!caja.isConnected && caja.dataset.pintada) { window.removeEventListener('futrack:instalable', pintar); return; }
    caja.dataset.pintada = '1';
    caja.replaceChildren(...(puedeInstalar() && !tarjetaCerrada() ? [h('div', { class: 'aviso-fichajes aviso-instalar' },
      h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, icon('download', { size: 22 })),
      h('span', {}, h('strong', {}, 'Instala Futrack en tu móvil'),
        h('small', {}, 'Ábrelo desde la pantalla de inicio, a pantalla completa y con avisos de tus partidos.')),
      h('span', { class: 'aviso-instalar__botones' },
        h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => instalar() }, 'Instalar'),
        h('button', { class: 'aviso-instalar__cerrar', type: 'button', 'aria-label': 'Ahora no', onclick: cerrarTarjeta }, icon('x', { size: 18 }))))] : []));
  };
  window.addEventListener('futrack:instalable', pintar);
  pintar();
  return caja;
}

/** Reto libre (28 dic): hasta los 7 días del primer cromo o de crear el club, los futbolistas del día no son los de los demás. */
function AvisoRetoLibre(libre, onRuta) {
  if (libre?.motivo === 'espera') {
    const dia = new Date(`${libre.desde}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    return h('p', { class: 'reto-diario__pie' }, `Eres nuevo en Futrack: juegas retos libres hasta el ${dia}. Ese día empiezas con los mismos que los demás.`);
  }
  if (libre?.motivo !== 'sin_club') return null;
  return h('p', { class: 'reto-diario__pie' }, 'Eres nuevo en Futrack: juegas un reto libre, distinto al de los demás. A los 7 días de ganar tu primer cromo o de ',
    h('button', { class: 'reto-diario__enlace', type: 'button', onclick: () => onRuta('equipo/entrenador') }, 'crear tu club'),
    ' tendrás el mismo.');
}

/** El resumen del año, los primeros días de enero (inicio.resumen). En grande hasta verlo; luego, una línea más de lo pendiente. */
const resumenVisto = (anio) => leer('resumen.visto', null) === anio;
function TarjetaResumen(anio, onRuta) {
  if (!anio || resumenVisto(anio)) return null;
  return h('button', { class: 'inicio-resumen', type: 'button', onclick: () => onRuta('resumen') },
    h('span', { class: 'inicio-resumen__anio', 'aria-hidden': 'true' }, String(anio)),
    h('span', { class: 'inicio-resumen__texto' }, h('small', {}, '¡Feliz año!'), h('strong', {}, `Tu ${anio} en Futrack`), h('span', {}, 'Tus retos, tus cracks y tu mejor goleada')),
    h('span', { class: 'inicio-resumen__ver' }, 'Verlo', icon('chevron-right', { size: 20 })));
}

export function HomeScreen({ stats, estados, inicio, avisos, onNivel, onRuta, onReiniciarDemo }) {
  const sinVer = novedadesSinVer().length;
  const ent = avisos?.entrenador;
  const racha = stats?.racha || 0;
  const lista = (clase, etiqueta, x) => (x.length ? h('section', { class: ['inicio-lista', clase], 'aria-label': etiqueta }, x) : null);
  const acceso = (dibujo, texto, props, cuenta = 0) => h(props.href ? 'a' : 'button', { class: 'inicio-acceso', ...(props.href ? { target: '_blank', rel: 'noopener' } : { type: 'button' }), ...props },
    dibujo, h('span', {}, texto), cuenta ? h('b', { class: 'inicio-acceso__cuenta', 'aria-label': `${cuenta} sin ver` }, cuenta > 9 ? '9+' : String(cuenta)) : null);
  return h('div', { class: 'pantalla pantalla--inicio' },
    h('header', { class: 'inicio-cabecera' },
      h('img', { class: 'inicio-cabecera__foto', src: '/iconos/estadio-hero.webp', alt: '', decoding: 'sync' }),
      h('div', { class: 'inicio-cabecera__ajustes' }, Ajustes({ onReiniciarDemo })),
      h('h1', {}, Logo({ lema: false })),
      h('button', { class: ['inicio-racha', !racha && 'is-cero'], type: 'button', onclick: () => onRuta('estadisticas'), 'aria-label': `Racha: ${plural(racha, 'día seguido', 'días seguidos')}. Ver estadísticas` },
        Ilustrado('flame', 26), racha ? plural(racha, 'día', 'días') : 'Empieza tu racha')),
    lista('inicio-lista--ahora', 'Ahora mismo', Ahora(avisos, inicio?.partidos, onRuta)),
    TarjetaResumen(inicio?.resumen, onRuta),
    RetoDeHoy({ estados, cromo: inicio?.cromo, retoLibre: avisos?.retoLibre, onNivel, onRuta }),
    ProximoPartido(inicio, avisos, onRuta),
    lista(null, 'Pendiente', [...(inicio?.resumen && resumenVisto(inicio.resumen) ? [Linea({ dibujo: Ilustrado('sparkles', 28), titulo: `Tu ${inicio.resumen} en Futrack`, texto: 'Vuelve a verlo o compártelo', ir: () => onRuta('resumen') })] : []), ...Pendiente(avisos, onRuta)]),
    TarjetaInstalar(),
    ent ? TarjetaPuntos(ent, { compacta: true, onClick: () => onRuta(ent.creado ? 'equipo/entrenador/habilidades' : 'equipo/entrenador') }) : null,
    h('div', { class: 'inicio-accesos' },
      acceso(Ilustrado('megaphone', 36), 'Novedades', { onclick: () => onRuta('novedades') }, sinVer),
      acceso(Ilustrado('award', 36), 'Logros', { onclick: () => onRuta('logros') }),
      acceso(h('span', { class: 'inicio-acceso__verde' }, icon('chart-column', { size: 32 })), 'Estadísticas', { onclick: () => onRuta('estadisticas') }),
      acceso(h('span', { class: 'inicio-acceso__wa' }, icon('whatsapp', { size: 24 })), 'Compartir en WhatsApp', { href: enlaceInvitarApp() })),
    TarjetaApoyo());
}
