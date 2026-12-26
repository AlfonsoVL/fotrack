// Vestuario (3 dic): moral del equipo en una liga y charla tras el partido.
// La moral sale de los resultados de la temporada y de las charlas (src/logica/moral.js). La charla se da una
// vez por partido, hasta el domingo siguiente a las 19:00 (HORA_LIMITE); lo que sale se sabe al elegir.
import { Ilustrado } from './IconoPartido.js';
import { HORA_LIMITE } from '../logica/equipo.js';
import { h } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { abrirHoja } from './Hoja.js';
import { Toast } from './Toast.js';

const RESULTADO = { V: 'Ganasteis', E: 'Empatasteis', D: 'Perdisteis' };
const signo = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '=');
const estadoDe = (m) => (m >= 80 ? 'nubes' : m >= 60 ? 'alta' : m >= 41 ? 'normal' : m >= 21 ? 'baja' : 'suelos');
const NOMBRE = { nubes: 'Por las nubes', alta: 'Alta', normal: 'Normal', baja: 'Baja', suelos: 'Por los suelos' };

/** Barra de moral 0-100 con su estado. `desde` anima la barra desde ese valor. */
export function BarraMoral(valor, { desde = null, compacta = false } = {}) {
  const e = estadoDe(valor);
  const relleno = h('span', { class: 'moral__relleno', style: { width: `${desde ?? valor}%` } });
  if (desde != null && desde !== valor) requestAnimationFrame(() => requestAnimationFrame(() => { relleno.style.width = `${valor}%`; }));
  return h('div', { class: ['moral', `is-${e}`, compacta && 'moral--compacta'] },
    h('div', { class: 'moral__fila' },
      h('span', { class: 'moral__etiqueta' }, 'Moral'),
      h('strong', { class: 'moral__estado' }, NOMBRE[e]),
      h('span', { class: 'moral__valor' }, String(valor))),
    h('span', { class: 'moral__barra', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(valor), 'aria-label': `Moral ${valor} de 100` }, relleno));
}

const plazo = (iso) => {
  const f = new Date(iso);
  const p = Object.fromEntries(new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'Europe/Madrid' })
    .formatToParts(f).map((x) => [x.type, x.value]));
  return `hasta el ${p.weekday} ${p.day}/${p.month} a las ${HORA_LIMITE}`;
};

/** Lo que pasó tras la charla elegida: frase, reacción del vestuario y efecto. */
function Elegida(c) {
  const e = c.elegida;
  return h('div', { class: ['charla-hecha', e.efecto > 0 ? 'is-bien' : e.efecto < 0 ? 'is-mal' : 'is-igual'] },
    h('p', { class: 'charla-hecha__frase' }, h('strong', {}, e.titulo || 'Charla'), ` · «${e.frase || ''}»`),
    h('p', { class: 'charla-hecha__reaccion' }, e.reaccion),
    h('span', { class: 'charla-hecha__efecto' }, `Moral ${signo(e.efecto)}`));
}

/** Hoja con las opciones de charla; al elegir, enseña lo que pasó con la moral. */
export function abrirCharla({ ligaId, charla, onHecha }) {
  abrirHoja({
    titulo: `Charla · jornada ${charla.numero}`,
    clase: 'hoja--charla',
    contenido: ({ cerrar }) => {
      const cuerpo = h('div', { class: 'charla' });
      const opciones = () => {
        cuerpo.replaceChildren(
          h('p', { class: 'charla__resultado' }, `${RESULTADO[charla.resultado]} ${charla.gf}-${charla.gc} contra ${charla.rival}.`),
          BarraMoral(charla.moral, { compacta: true }),
          h('p', { class: 'texto-suave' }, '¿Qué les dices en el vestuario? Solo puedes hablar una vez.'),
          h('div', { class: 'charla__opciones' }, charla.opciones.map((o) => h('button', {
            class: ['charla__opcion', o.riesgo && 'is-riesgo'], type: 'button',
            onclick: async (ev) => {
              cuerpo.querySelectorAll('button').forEach((b) => { b.disabled = true; });
              ev.currentTarget.classList.add('is-elegida');
              try {
                const r = await api.charla(ligaId, o.id);
                resultado(r);
                onHecha?.(r);
              } catch (e) {
                Toast(e?.message || 'No se ha podido hablar con el vestuario.', { tipo: 'error' });
                cuerpo.querySelectorAll('button').forEach((b) => { b.disabled = false; });
              }
            },
          },
          h('span', { class: 'charla__titulo' }, h('strong', {}, o.titulo), o.riesgo ? h('span', { class: 'charla__riesgo' }, icon('zap', { size: 13 }), 'Arriesgada') : null),
          h('span', { class: 'charla__frase' }, `«${o.frase}»`)))),
          h('p', { class: 'texto-suave charla__nota' }, 'Las arriesgadas pueden subir mucho la moral o bajarla. Con Gestión de vestuario salen mejor y, si salen mal, duelen menos.'));
      };
      const resultado = (r) => {
        const c = r.charla;
        cuerpo.replaceChildren(
          h('div', { class: 'charla__resultado-final' },
            Ilustrado('megaphone', 36),
            Elegida(c)),
          BarraMoral(c.despues, { desde: c.moral }),
          h('p', { class: 'texto-suave' }, 'La moral cuenta en el próximo partido de esta liga: más ocasiones cuanto más alta, y la presión alta la necesita.'),
          h('button', { class: 'btn btn--primario', type: 'button', onclick: cerrar }, 'Vale'));
      };
      opciones();
      return cuerpo;
    },
  });
}

/** Tarjeta «Vestuario» de una liga: moral, últimos resultados y la charla pendiente o la que diste. */
export function TarjetaVestuario({ ligaId, moral, charla, onCambio, soloCharla = false, titulo = 'Vestuario', quiniela = null }) {
  if (!moral && !charla) return null;
  const hecha = (r) => onCambio?.(r);
  const ultimos = moral?.ultimos?.length ? h('span', { class: 'vestuario__ultimos', 'aria-label': 'Últimos resultados' },
    moral.ultimos.map((u) => h('span', { class: ['vestuario__resultado', `is-${u.resultado}`], title: `Jornada ${u.numero}: moral ${signo(u.cambio)}` },
      u.resultado === 'V' ? 'G' : u.resultado === 'D' ? 'P' : 'E'))) : null;
  return h('section', { class: 'vestuario' },
    h('h3', { class: 'vestuario__titulo' }, Ilustrado('megaphone', 26), titulo, ultimos),
    !soloCharla && moral ? BarraMoral(moral.valor) : null,
    // Sobre de rescate (4 dic): tras 2 jornadas seguidas último, el vestuario se conjura (+5 de moral)
    !soloCharla && moral?.conjura ? h('p', { class: 'vestuario__quiniela is-acierto' }, icon('flame', { size: 16 }),
      h('span', {}, h('strong', {}, `El vestuario se conjura: +${moral.conjura} de moral.`), ' Dos jornadas seguidas últimos: esto se acaba aquí. Además tienes un sobre de rescate en «Premios».')) : null,
    charla && !charla.elegida ? h('div', { class: 'vestuario__charla' },
      h('p', {}, h('strong', {}, `${RESULTADO[charla.resultado]} ${charla.gf}-${charla.gc}`), ` contra ${charla.rival}. Habla con tus jugadores ${plazo(charla.hasta)}.`),
      h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => abrirCharla({ ligaId, charla, onHecha: hecha }) },
        icon('megaphone', { size: 18 }), 'Hablar con el vestuario')) : null,
    charla?.elegida ? h('div', { class: 'vestuario__charla' },
      h('small', { class: 'vestuario__cuando' }, `Tras la jornada ${charla.numero}`), Elegida(charla)) : null,
    // Cómo salió la quiniela del último partido (4 dic)
    quiniela ? h('p', { class: ['vestuario__quiniela', quiniela.signo && 'is-acierto'] }, icon('ticket', { size: 16 }),
      h('span', {}, `Quiniela${quiniela.partido ? ` de ${quiniela.partido.join(' - ')}` : ''}: dijiste «${(quiniela.partido ? { G: `gana ${quiniela.partido[0]}`, E: 'empate', P: `gana ${quiniela.partido[1]}` } : { G: 'gano', E: 'empato', P: 'pierdo' })[quiniela.pronostico.signo]}»${quiniela.pronostico.mios != null ? ` (${quiniela.pronostico.mios}-${quiniela.pronostico.suyos})` : ''} y quedó ${quiniela.resultado}. `,
        h('strong', {}, quiniela.exacto ? '¡Pleno! +1 punto de habilidad y un sobre.' : quiniela.signo ? '¡Acertaste! +1 punto de habilidad.' : 'Esta vez no.'))) : null);
}
