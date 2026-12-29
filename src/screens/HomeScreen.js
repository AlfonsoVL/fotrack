// Inicio (diseño 1): ajustes, logo, rachas, reto del día, los cuatro niveles, cuenta atrás y accesos.
import { TarjetaPuntos } from '../components/PuntosEntrenador.js';
import { TarjetaJugadorSemana } from '../components/JugadorSemana.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Logo } from '../components/Logo.js';
import { RachaCards } from '../components/RachaCards.js';
import { NivelCard } from '../components/NivelCard.js';
import { Countdown } from '../components/Countdown.js';
import { TarjetaApoyo } from '../components/Apoyo.js';
import { Ajustes } from '../components/Ajustes.js';
import { puedeInstalar, instalar, tarjetaCerrada, cerrarTarjeta } from '../lib/instalar.js';
import { novedadesSinVer } from './NovedadesScreen.js';
import { NIVELES } from '../api/index.js';
import { abrirHoja } from '../components/Hoja.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { IconoNivel } from '../components/Sello.js';
import { IconoPartido, Ilustrado } from '../components/IconoPartido.js';
import { enlaceInvitarApp } from '../lib/share.js';
import { abrirComoFuncionaRetos } from '../components/ComoFuncionaRetos.js';

// El color del cromo es la calidad del futbolista (un Messi siempre es oro); el nivel da el sello y los sobres.
const QUE_VES = {
  facil: 'Ves el escudo, el nombre del club y los años. Te llevas solo el cromo del futbolista.',
  normal: 'Ves el escudo y los años. Cromo con sello +2 de media y un sobre de regalo.',
  dificil: 'Solo ves los escudos. Cromo con sello +4 y un sobre de regalo de plata para arriba.',
  leyenda: 'Leyendas retiradas; cada fallo destapa otro escudo y las pistas llegan desde el 4.º fallo (o antes, si ya no quedan escudos). Cromo leyenda con sello +8 y hasta dos sobres de plata para arriba, según lo rápido que aciertes.',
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

/** Modo carrera (7 dic): el partido de hoy o en juego, y lo que falta por decidir (momentos, entrenamiento). */
function AvisoCarrera(c, onRuta) {
  if (c?.amistoso) {
    // Amistoso en directo (8 dic): se avisa a toda la plantilla desde que el capitán lo convoca
    const hora = new Date(c.amistoso.inicio).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
    return h('button', { class: ['aviso-fichajes', c.amistoso.enJuego ? 'aviso-directo' : 'aviso-previa', 'aviso-carrera'], type: 'button', onclick: () => onRuta('carrera/directo') },
      h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, c.amistoso.enJuego ? h('span', { class: 'directo__punto' }) : Ilustrado('shirt', 22)),
      h('span', {}, h('strong', {}, c.amistoso.enJuego ? `¡${c.club} juega un amistoso en directo!` : `${c.club}: amistoso a las ${hora}`),
        h('small', {}, `Contra ${c.amistoso.rival}. Entra y decide tus momentos.`)),
      icon('chevron-right', { size: 20 }));
  }
  if (!c || c.estado !== 'jugando' || !c.numero) return null;
  const pend = [c.momentosPendientes ? (c.momentosPendientes === 1 ? '1 momento clave' : `${c.momentosPendientes} momentos clave`) : null, c.sinEntreno ? 'tu entrenamiento' : null].filter(Boolean);
  if (!c.enJuego && !c.hoy && !pend.length && !c.baja) return null;
  const titulo = c.enJuego ? `¡${c.club} juega en directo!` : c.hoy ? `${c.club}: hoy hay partido a las ${new Date(c.inicio).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })}` : `${c.club}: te falta decidir`;
  const texto = c.baja === 'seleccion' ? 'Estás convocado con tu selección: esta jornada no juegas con el club' : c.baja ? 'Esta jornada estás de baja: no juegas'
    : pend.length ? `Por decidir: ${pend.join(' y ')}${c.enJuego ? '. ¡Corre, que se acaba el tiempo!' : ''}`
      : c.enJuego ? 'Entra a verlo y decide tus momentos' : 'Ya lo tienes todo decidido';
  return h('button', { class: ['aviso-fichajes', c.enJuego ? 'aviso-directo' : 'aviso-previa', 'aviso-carrera'], type: 'button', onclick: () => onRuta(c.enJuego ? 'carrera/directo' : 'carrera') },
    h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, c.enJuego ? h('span', { class: 'directo__punto' }) : Ilustrado('shirt', 22)),
    h('span', {}, h('strong', {}, titulo), h('small', {}, texto)),
    icon('chevron-right', { size: 20 }));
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

const soloUna = (lista) => (lista?.length === 1 ? lista : []);
function AvisoVariasLigas(avisos, onRuta) {
  const directo = avisos?.directo?.length > 1;
  const lista = directo ? avisos.directo : avisos?.previa || [];
  if (lista.length < 2) return null;
  return h('button', { class: ['aviso-fichajes', directo ? 'aviso-directo' : 'aviso-previa'], type: 'button', onclick: () => onRuta('directo') },
    h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, directo ? h('span', { class: 'directo__punto' }) : Ilustrado('newspaper', 22)),
    h('span', {}, h('strong', {}, directo ? `¡Tus ${lista.length} ligas juegan en directo!` : `Hoy juegan tus ${lista.length} ligas`),
      h('small', {}, `${lista.map((l) => l.nombre).join(' y ')}${directo ? ': síguelas a la vez' : ': la jornada empieza a las 20:00'}`)),
    icon('chevron-right', { size: 20 }));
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

export function HomeScreen({ stats, estados, album, avisos, onNivel, onRuta, onReiniciarDemo }) {
  const elegido = NIVELES.find((n) => estados?.[n]) || null;
  const pulsar = (n) => (elegido ? onNivel(n) : confirmarNivel(n, () => onNivel(n)));
  const sinVer = novedadesSinVer();
  const otrosSobres = (avisos?.premios || 0) - (avisos?.navidad ? 1 : 0);
  return h('div', { class: 'pantalla pantalla--inicio' },
    h('div', { class: 'inicio__barra' }, Ajustes({ onReiniciarDemo })),
    h('h1', { class: 'inicio__logo' }, Logo()),
    RachaCards(stats || {}),
    // Sobre de Navidad (23 dic): su propia tarjeta; los demás sobres por abrir, en la de siempre
    avisos?.navidad ? h('button', { class: 'tarjeta-jsemana tarjeta-navidad', type: 'button', onclick: () => onRuta('premios') },
      Ilustrado(null, 60, { dibujo: 'sobre-navidad' }),
      h('span', {}, h('strong', {}, '¡Feliz Navidad!'), h('small', {}, 'Tienes un sobre de regalo: ¡ábrelo!')),
      icon('chevron-right', { size: 20 })) : null,
    TarjetaInstalar(),
    avisos?.entrenador ? TarjetaPuntos(avisos.entrenador, { onClick: () => onRuta(avisos.entrenador.creado ? 'equipo/entrenador/habilidades' : 'equipo/entrenador') }) : null,
    // Con la jornada en varias ligas, un solo aviso que lleva a la página que las junta (28 dic)
    AvisoVariasLigas(avisos, onRuta),
    ...soloUna(avisos?.directo).map((l) => h('button', { class: 'aviso-fichajes aviso-directo', type: 'button', onclick: () => onRuta(`directo/${encodeURIComponent(l.id)}`) },
      h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, h('span', { class: 'directo__punto' })),
      h('span', {}, h('strong', {}, `¡${l.nombre} juega en directo!`), h('small', {}, 'La jornada se está jugando ahora: 5 minutos de partido')),
      icon('chevron-right', { size: 20 }))),
    ...soloUna(avisos?.previa).map((l) => h('button', { class: 'aviso-fichajes aviso-previa', type: 'button', onclick: () => onRuta(`directo/${encodeURIComponent(l.id)}`) },
      h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, Ilustrado('newspaper', 22)),
      h('span', {}, h('strong', {}, `${l.nombre}: hoy hay partido`), h('small', {}, 'Alineaciones cerradas. Mira la previa: empieza a las 20:00')),
      icon('chevron-right', { size: 20 }))),
    // Copa (6 dic): sorteo de la semana, previa y directo del miércoles
    ...(avisos?.copa || []).slice(0, 2).map((c) => h('button', { class: ['aviso-fichajes', c.estado === 'directo' ? 'aviso-directo' : 'aviso-previa', 'aviso-copa'], type: 'button',
      onclick: () => onRuta(c.estado === 'sorteo' ? `liga/${encodeURIComponent(c.id)}/copa` : `directo/${encodeURIComponent(c.id)}/copa-vivo${c.local && c.mio ? `/${encodeURIComponent(c.local)}` : ''}`) },
      h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, c.estado === 'directo' ? h('span', { class: 'directo__punto' }) : Ilustrado('trophy', 22)),
      h('span', {},
        h('strong', {}, c.estado === 'sorteo' ? `Sorteo de la Copa de ${c.nombre}` : c.estado === 'directo' ? `¡Copa de ${c.nombre} en directo!` : `Copa de ${c.nombre}: hoy hay partido`),
        h('small', {}, c.estado === 'sorteo'
          ? (c.mio ? `${c.ronda}: ${c.local === c.rival ? `en casa de ${c.rival}` : `recibes a ${c.rival}`}, el miércoles a las 20:00` : 'Ya está hecho el cuadro: mira los cruces')
          : c.mio ? `${c.ronda} contra ${c.rival}${c.estado === 'previa' ? '. Mira la previa: empieza a las 20:00' : ''}` : `${c.ronda}${c.estado === 'previa' ? ': empieza a las 20:00' : ': se está jugando ahora'}`)),
      icon('chevron-right', { size: 20 }))),
    // Amistoso del viernes (24 dic): te han retado, previa o directo
    avisos?.amistoso ? h('button', { class: ['aviso-fichajes', avisos.amistoso.estado === 'directo' ? 'aviso-directo' : 'aviso-previa'], type: 'button',
      onclick: () => onRuta(avisos.amistoso.estado === 'reto' ? 'equipo/liga' : 'directo/amistoso/vivo') },
      h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, avisos.amistoso.estado === 'directo' ? h('span', { class: 'directo__punto' }) : Ilustrado('shirt', 22)),
      h('span', {},
        h('strong', {}, avisos.amistoso.estado === 'reto' ? (avisos.amistoso.retos > 1 ? `Tienes ${avisos.amistoso.retos} retos para el viernes` : `${avisos.amistoso.rival} te reta a un amistoso`)
          : avisos.amistoso.estado === 'directo' ? '¡Tu amistoso está en juego!' : 'Hoy tienes amistoso'),
        h('small', {}, avisos.amistoso.estado === 'reto' ? 'El viernes a las 20:00. Acepta o rechaza' : `Contra ${avisos.amistoso.rival}${avisos.amistoso.estado === 'previa' ? '. Mira la previa: empieza a las 20:00' : ''}`)),
      icon('chevron-right', { size: 20 })) : null,
    AvisoCarrera(avisos?.carrera, onRuta),
    sinVer.length ? h('button', { class: 'aviso-fichajes aviso-novedades', type: 'button', onclick: () => onRuta('novedades') },
      h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, Ilustrado('newspaper', 22)),
      h('span', {}, h('strong', {}, sinVer.length === 1 ? `Novedad: ${sinVer[0].titulo}` : `${sinVer.length} novedades en Futrack`),
        h('small', {}, sinVer.length === 1 ? 'Toca para ver qué cambia' : `La última: ${sinVer[0].titulo}`)),
      icon('chevron-right', { size: 20 })) : null,
    avisos?.jugadorSemana ? TarjetaJugadorSemana(avisos.jugadorSemana, { onClick: () => onRuta('jugador-semana') }) : null,
    otrosSobres > 0 ? h('button', { class: 'tarjeta-jsemana is-pendiente tarjeta-premios', type: 'button', onclick: () => onRuta('premios') },
      h('span', { class: 'galon galon--grande', 'aria-hidden': 'true' }, icon('package', { size: 20 })),
      h('span', {}, h('strong', {}, otrosSobres === 1 ? 'Tienes un sobre de premio' : `Tienes ${otrosSobres} sobres de premio`),
        h('small', {}, 'Del duelo, la quiniela o el rescate: ¡ábrelos!')),
      icon('chevron-right', { size: 20 })) : null,
    avisos?.fichajes ? h('button', { class: 'aviso-fichajes', type: 'button', onclick: () => onRuta('fichajes/propuestas') },
      h('span', { class: 'aviso-fichajes__icono', 'aria-hidden': 'true' }, Ilustrado('handshake', 22)),
      h('span', {}, h('strong', {}, avisos.fichajes === 1 ? 'Tienes 1 propuesta de fichaje' : `Tienes ${avisos.fichajes} propuestas de fichaje`),
        h('small', {}, 'Acéptala o recházala antes de que caduque')),
      icon('chevron-right', { size: 20 })) : null,
    h('section', { class: 'reto-diario' },
      h('p', { class: 'reto-diario__titulo' }, icon('calendar-check', { size: 18 }), 'Reto diario'),
      h('p', { class: 'reto-diario__texto' }, 'El fútbol está en tu memoria.', h('br'), 'Demuéstralo.'),
      h('p', { class: 'reto-diario__pie' }, elegido ? `Hoy has elegido ${NOMBRE_NIVEL[elegido]} · mañana, otro reto` : 'Elige un nivel al día · 6 intentos'),
      AvisoRetoLibre(avisos?.retoLibre, onRuta),
      h('button', { class: 'reto-diario__como', type: 'button', onclick: abrirComoFuncionaRetos }, IconoPartido('ayuda', { clase: 'reto-diario__como-img', perezoso: false }), '¿Cómo funciona cada reto?')),
    h('div', { class: 'niveles' }, NIVELES.map((n) => NivelCard(n, estados?.[n], pulsar, { cerrado: !!elegido && n !== elegido }))),
    Countdown(),
    h('div', { class: 'inicio__modos' },
      h('button', { class: 'modo-btn', type: 'button', onclick: () => onRuta('equipo') }, Ilustrado('shirt', 26),
        h('span', {}, h('strong', {}, 'Mi equipo'), h('small', {}, 'Equipo de la semana'))),
      h('button', { class: 'modo-btn', type: 'button', onclick: () => onRuta('album') }, Ilustrado('layers-cromos', 26),
        h('span', {}, h('strong', {}, 'Álbum de cromos'), h('small', {}, album ? `Mi colección (${album.conseguidos}/${album.total})` : 'Mi colección')))),
    h('a', { class: 'btn btn--secundario inicio__whatsapp', href: enlaceInvitarApp(), target: '_blank', rel: 'noopener' },
      icon('whatsapp', { size: 22 }), 'Compartir Futrack en WhatsApp'),
    TarjetaApoyo(),
    h('div', { class: 'inicio__accesos' },
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => onRuta('estadisticas') }, icon('chart-column', { size: 18 }), 'Estadísticas'),
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => onRuta('logros') }, icon('trophy', { size: 18, className: 'icono-oro' }), 'Logros', stats?.medallas ? h('span', { class: 'btn__cuenta' }, String(stats.medallas)) : null),
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => onRuta('novedades') }, icon('newspaper', { size: 18 }), 'Novedades', sinVer.length ? h('span', { class: 'btn__cuenta btn__cuenta--nueva' }, String(sinVer.length)) : null)));
}
