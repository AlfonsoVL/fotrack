// Jugador de la semana (4 dic): tarjeta para el inicio y Mi equipo, explicación de la nota y notas de un partido.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { Marca } from './Sello.js';
import { notasPartido, textoNota, GOL_POR_POS, PLUS_RAREZA, NOTA, NOTA_BASE } from '../logica/notas.js';

const num = (x) => textoNota(x);
const signo = (x) => (x > 0 ? `+${num(x)}` : `−${num(-x)}`);

/** Tarjeta corta: «<nombre>, tu jugador de la semana · nota 10,2» (y «Abre tu sobre» si está pendiente). */
export function TarjetaJugadorSemana({ nombre, nota, pendientes = 0 }, { onClick } = {}) {
  return h('button', { class: ['tarjeta-jsemana', pendientes && 'is-pendiente'], type: 'button', onclick: onClick },
    Marca('galon', { clase: 'galon--grande' }),
    h('span', {}, h('strong', {}, `${nombre}, tu jugador de la semana`),
      h('small', {}, pendientes ? (pendientes === 1 ? 'Tienes un sobre de regalo por abrir' : `Tienes ${pendientes} sobres de regalo por abrir`) : 'Mira por qué y tus galones')),
    h('span', { class: 'nota', 'aria-label': `nota ${num(nota)}` }, num(nota)));
}

/** Cómo se elige el jugador de la semana (para las reglas de la liga y su pantalla). */
export function ComoSeEligeJugadorSemana() {
  const filas = [
    ['Para empezar', `${NOTA_BASE}`],
    ['Gol de delantero', signo(GOL_POR_POS.DEL)],
    ['Gol de centrocampista', signo(GOL_POR_POS.MC)],
    ['Gol de defensa', signo(GOL_POR_POS.DEF)],
    ['Gol de portero', signo(GOL_POR_POS.POR)],
    ['MVP del partido (la mejor nota del ganador; en un empate, de los dos)', signo(NOTA.mvp)],
    ['Portería a cero (porteros y defensas)', signo(NOTA.porteriaACero)],
    ['Cada parada (portero)', signo(NOTA.parada)],
    ['Parar un penalti (portero)', signo(NOTA.paradaPenalti)],
    ['Victoria', signo(NOTA.victoria)],
    ['Anular al rival que marcas al hombre (sin gol y como mucho un tiro)', signo(NOTA.marcaje)],
    ['Cromo de bronce que destaca (gol, MVP o portería a cero)', signo(PLUS_RAREZA.bronce)],
    ['Cromo de plata que destaca', signo(PLUS_RAREZA.plata)],
    ['Fallar un penalti', signo(NOTA.penaltiFallado)],
    ['Amarilla', signo(NOTA.amarilla)],
    ['Expulsión', signo(NOTA.roja)],
  ];
  return h('div', { class: 'como-quimica' },
    h('table', { class: 'tabla-quimica' },
      h('thead', {}, h('tr', {}, h('th', {}, 'En el partido'), h('th', {}, 'Nota'))),
      h('tbody', {}, filas.map(([a, b]) => h('tr', { class: b.startsWith('−') ? 'is-resta' : null }, h('td', {}, a), h('td', { class: 'tabla-quimica__puntos' }, b))))),
    h('ul', { class: 'como-quimica__notas' },
      h('li', {}, 'Cuenta tu mejor nota del domingo: si juegas varias ligas, la del partido en que mejor estuvo.'),
      h('li', {}, 'A igual nota gana el cromo más modesto: lo que no se espera vale más.'),
      h('li', {}, 'El galón es un recuerdo en la carta: no suma media. Y el sobre de regalo es como el de un reto Normal (sello +2).'),
      h('li', {}, 'La semana siguiente llega crecido: +2 de forma si lo alineas.'),
      h('li', {}, 'Los canteranos no tienen nota: no son cromos tuyos.')));
}

/** Las mejores notas de cada equipo en la ficha de un partido (solo partidos desde el 3 dic, con ids). */
export function NotasPartido(p) {
  const lados = (p.mio === 'visitante' ? ['visitante', 'local'] : ['local', 'visitante'])
    .map((lado) => ({ lado, notas: notasPartido(p, lado).slice(0, 3) })).filter((x) => x.notas.length);
  if (!lados.length) return null;
  return h('section', { class: 'partido-seccion' },
    h('h3', {}, icon('medal', { size: 18 }), 'Mejores notas'),
    h('div', { class: 'notas-partido' }, lados.map(({ lado, notas }) => h('div', { class: 'notas-partido__equipo' },
      h('h4', {}, p.equipos[lado].nombre),
      h('ol', {}, notas.map((n) => h('li', {},
        h('strong', {}, n.nombre), h('span', { class: 'nota' }, num(n.nota)),
        n.motivo.length ? h('small', {}, n.motivo.join(' · ')) : null)))))));
}
