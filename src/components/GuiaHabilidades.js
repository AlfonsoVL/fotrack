// Guía de las habilidades del míster (22 dic, a petición del usuario: «un pop-up con la explicación y beneficios de cada
// mejora»): qué hace, en qué se nota, a quién le interesa y lo que da cada nivel. La abren la ficha de cada habilidad y
// el botón «¿Qué hace cada una?» de Mi equipo › Entrenador (MiClubScreen). Los efectos están en manager.js, liga.js,
// moral.js y equipo.js: si cambia un número allí, cambiarlo también aquí y en `efectoNivel`.
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { LIBRETA, FISICO, BALON_MISTER, QUIMICA_MISTER, FORMA_VESTUARIO, costeNivel, efectoMaestria } from '../logica/manager.js';

const pct = (x) => `${Math.round(100 * x)} %`;
/** Cuándo cuenta una mejora (24 dic): el servidor lee las habilidades al jugar el partido, no en el cierre de las alineaciones. */
export const CUANDO_CUENTA = 'Las mejoras son inmediatas: cuentan desde tu próximo partido, sin volver a guardar el equipo. Llegas a tiempo si mejoras antes de las 20:00 del domingo en la liga y antes de las 19:00 del miércoles en la copa. Los partidos ya jugados no cambian.';
/** El mismo aviso, en una línea con icono. */
export const NotaInmediata = () => h('p', { class: 'nota-inmediata' }, icon('zap', { size: 18 }), h('span', {}, CUANDO_CUENTA));

const num = (x) => String(Math.round(10 * x) / 10).replace('.', ',');

/** `filas`: [qué se mide, valor en el nivel n]. */
export const GUIA_HABILIDADES = {
  vestuario: {
    resumen: 'Tus jugadores llevan mejor las malas semanas y las charlas te salen mejor.',
    beneficios: ['Desde el nivel 2 sube la forma de todos tus jugadores.', 'Cada nivel suaviza un punto la mala forma, aunque un bajón se queda como poco en −1 (a eso se le suma la forma que ganan todos).',
      'Las charlas arriesgadas salen bien más veces, suben más la moral y, si salen mal, la bajan menos. Cuenta para las charlas que des después de mejorar.',
      'Desde el nivel 3, el entrenamiento intenso ya no te quita forma.'],
    ideal: 'Te interesa si das charlas arriesgadas, entrenas fuerte o rotas poco.',
    filas: [['Forma de más para todos', (n) => `+${FORMA_VESTUARIO[n]}`], ['Peor forma de la semana', (n) => { const f = FORMA_VESTUARIO[n] - Math.max(1, 4 - n); return f > 0 ? `+${f}` : f < 0 ? `−${-f}` : '0'; }], ['Charla arriesgada que sale bien', (n) => `+${6 * n} %`]],
  },
  quimica: {
    resumen: 'La química entre tus jugadores vale más.',
    beneficios: ['Sube la puntuación del equipo en todos los partidos, aunque más despacio que la química.', 'También sube el encaje de la posesión, que depende de la química.'],
    ideal: 'Te interesa si alineas compañeros de verdad o de la misma selección. Con poca química apenas se nota.',
    filas: [['Química de más', (n) => `+${pct(QUIMICA_MISTER * n)}`]],
  },
  ataque: {
    resumen: 'Tu equipo crea más ocasiones de gol.',
    beneficios: ['Funciona siempre: con cualquier táctica, rival y alineación.'],
    ideal: 'Es una apuesta segura para cualquier equipo.',
    filas: [['Ocasiones de gol', (n) => `+${5 * n} %`]],
  },
  defensa: {
    resumen: 'El rival crea menos ocasiones contra ti.',
    beneficios: ['Funciona siempre: con cualquier táctica, rival y alineación.', 'Te ayuda a dejar la portería a cero.'],
    ideal: 'Te interesa si prefieres partidos cerrados o tu defensa es floja.',
    filas: [['Ocasiones del rival', (n) => `−${5 * n} %`]],
  },
  contra: {
    resumen: 'Castigas más a los rivales que juegan con presión alta o posesión.',
    beneficios: ['Creas más ocasiones contra esas dos tácticas, juegues tú con la que juegues.', 'Contra ellas rinde más que Ataque; contra las demás no hace nada.'],
    ideal: 'Te interesa si en tu liga se juega mucho con posesión o presión.',
    filas: [['Ocasiones contra presión o posesión', (n) => `+${6 * n} %`]],
  },
  cantera: {
    resumen: 'Los canteranos que tapan huecos juegan mejor.',
    beneficios: ['Sube la media de cada canterano, en el once y en el banquillo, que de serie es 60.'],
    ideal: 'Te interesa si sueles tener huecos sin cromo. Con el once y el banquillo completos no hace nada.',
    filas: [['Media de cada canterano', (n) => String(60 + 2 * n)]],
  },
  libreta: {
    resumen: 'Creas más ocasiones con una táctica que tu equipo domina.',
    beneficios: ['Cuanta más familiaridad tenga la táctica, más da: con el 40 % inicial nada, con el 70 % la mitad y con el 100 % todo.',
      'También cuenta para la táctica de tu plan B.', 'Entrenar y repetir una táctica tiene más premio.'],
    ideal: 'Te interesa si juegas casi siempre con la misma táctica. Si cambias cada semana, casi no se nota.',
    filas: [['Ocasiones con familiaridad 70 %', (n) => `+${num((100 * LIBRETA * n) / 2)} %`], ['Ocasiones con familiaridad 100 %', (n) => `+${pct(LIBRETA * n)}`]],
  },
  fisico: {
    resumen: 'Tus jugadores llegan más frescos al final del partido.',
    beneficios: ['Desde el descanso pierden menos nivel, y un equipo más fresco que el rival le concede menos.',
      'Baja un poco el riesgo de lesión muscular.', 'Con niveles altos compensa el cansancio del entrenamiento intenso.'],
    ideal: 'Te interesa si entrenas fuerte, juegas con presión alta o tienes poco banquillo.',
    filas: [['Cansancio de cada jugador por cuarto de hora', (n) => `−${num(FISICO * n)}`]],
  },
  balon: {
    resumen: 'Más peligro en tus faltas y córners, y menos en los del rival.',
    beneficios: ['Llegan más ocasiones de falta directa y más goles de córner.', 'Defiendes mejor los del rival.', 'Los penaltis no cambian.'],
    ideal: 'Te interesa si tienes un buen lanzador de faltas o cabeceadores.',
    filas: [['Tus faltas y córners', (n) => `+${pct(BALON_MISTER.propio * n)}`], ['Los del rival', (n) => `−${pct(BALON_MISTER.rival * n)}`]],
  },
};

/** Premio de maestría de una habilidad (24 dic). `actual` = la maestría que ya tiene el míster (o null). */
export function CajaMaestria(id, actual, nombreActual) {
  const efecto = efectoMaestria(id);
  if (!efecto) return null;
  const mia = actual === id;
  return h('div', { class: ['maestria', mia && 'is-mia', actual && !mia && 'is-otra'] }, icon('crown', { size: 20 }),
    h('span', {}, h('strong', {}, mia ? '¡Eres maestro!' : 'Maestría al llegar al nivel 5'), h('small', {}, `${efecto[0].toUpperCase()}${efecto.slice(1)}.`),
      h('small', {}, mia ? 'Es tu única maestría.' : actual ? `Tu maestría ya es ${nombreActual}: solo puedes tener una, así que aquí el nivel 5 no da este premio.` : 'Solo puedes tener una: la primera habilidad que lleves al 5.')));
}

/** Explicación completa de una habilidad, con lo que da cada nivel (el tuyo, resaltado). `maestria` = CajaMaestria. */
export function ExplicacionHabilidad(id, nivel, max, maestria = null) {
  const g = GUIA_HABILIDADES[id];
  const niveles = Array.from({ length: max }, (_, i) => i + 1);
  return h('div', { class: 'guia-hab' },
    h('p', { class: 'guia-hab__resumen' }, g.resumen),
    h('h4', {}, 'Beneficios'),
    h('ul', { class: 'guia-hab__beneficios' }, g.beneficios.map((b) => h('li', {}, icon('check', { size: 16 }), h('span', {}, b)))),
    h('p', { class: 'guia-hab__ideal' }, g.ideal),
    maestria,
    h('h4', {}, 'Lo que da cada nivel'),
    h('table', { class: 'guia-hab__niveles' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Nivel'), niveles.map((n) => h('th', { scope: 'col', class: n === nivel && 'is-actual', 'aria-label': n === nivel ? `${n}, tu nivel` : String(n) }, String(n))))),
      h('tbody', {},
        g.filas.map(([que, valor]) => h('tr', {}, h('th', { scope: 'row' }, que), niveles.map((n) => h('td', { class: n === nivel && 'is-actual' }, valor(n))))),
        h('tr', { class: 'guia-hab__coste' }, h('th', { scope: 'row' }, 'Puntos que cuesta'), niveles.map((n) => h('td', { class: n === nivel && 'is-actual' }, String(costeNivel(n))))))),
    NotaInmediata());
}
