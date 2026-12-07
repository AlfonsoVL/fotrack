// Premios (4 dic, `#/premios`): sobres ganados en el duelo de retos de tus ligas y por acertar el marcador exacto de
// la quiniela del domingo y, desde el 4 dic, el sobre de rescate (2 jornadas seguidas último). Se abren con la misma apertura de siempre.
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { h, render } from '../lib/dom.js';
import * as api from '../api/index.js';
import { icon } from '../lib/icons.js';
import { TopBar } from '../components/TopBar.js';
import { NuevoCromo } from '../components/NuevoCromo.js';
import { precargarSobre } from '../components/AbrirSobre.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';

const fecha = (lunes) => {
  if (!lunes) return '';
  const d = new Date(Date.parse(`${lunes}T12:00:00Z`) + 6 * 86400000);
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
};
const TITULO = { duelo: 'Duelo de retos', quiniela: 'Quiniela', rescate: 'Sobre de rescate', regalo: 'Sobre de regalo', copa: 'Campeón de copa' };
const ICONO = { duelo: 'swords', quiniela: 'ticket', rescate: 'flame', regalo: 'package', copa: 'trophy' };
const RAREZA = { bronce: 'bronce', plata: 'plata', oro: 'oro', leyenda: 'leyenda' };
const titulo = (p) => (p.liga ? `${TITULO[p.tipo] || 'Premio'} · ${p.liga}` : TITULO[p.tipo] || 'Premio');
const detalle = (p) => (p.tipo === 'duelo'
  ? `${p.empate ? 'Ganaste (empatado arriba)' : 'Ganaste'} la semana del ${fecha(p.semana)} con ${p.puntos} puntos.`
  : p.tipo === 'regalo'
    ? `${p.motivo || 'Un regalo de Futrack'}.${RAREZA[p.rareza] ? ` Cromo de ${RAREZA[p.rareza]} asegurado.` : ''}`
  : p.tipo === 'copa'
    ? 'Ganaste la copa de la liga. Cromo de oro asegurado.'
  : p.tipo === 'rescate'
    ? `Dos jornadas seguidas últimos (hasta la jornada ${p.numero}). Un refuerzo para remontar.`
    : `Acertaste el ${p.marcador} exacto del domingo ${fecha(p.semana)}.`);

export async function PremiosScreen({ contenedor, onVolver }) {
  const barra = () => TopBar({ titulo: 'Premios', onVolver });
  render(contenedor, h('div', { class: 'pantalla' }, barra(), LoadingState()));
  let d;
  try { d = await api.premios(); } catch (error) {
    render(contenedor, h('div', { class: 'pantalla' }, barra(), ErrorState({ error, onReintentar: () => PremiosScreen({ contenedor, onVolver }) })));
    return;
  }

  async function abrir(p, boton) {
    if (boton.classList.contains('is-cargando')) return;
    boton.classList.add('is-cargando'); boton.replaceChildren(h('span', { class: 'btn__rueda', 'aria-hidden': 'true' }), 'Preparando el sobre…');
    try {
      const r = await api.abrirPremio(p.tipo, p.clave);
      const cromo = await api.cromo(r.futbolista);
      await precargarSobre(cromo.rareza, 4000);
      window.dispatchEvent(new Event('futrack:avisos'));
      const el = NuevoCromo(cromo, { sobre: true, onSeguir: () => PremiosScreen({ contenedor, onVolver }) });
      render(contenedor, h('div', { class: 'pantalla pantalla--cromo' }, el));
      window.scrollTo({ top: 0 });
      el.enfocar?.();
    } catch (e) {
      Toast(e.message || 'No se ha podido abrir el sobre', { tipo: 'error' });
      PremiosScreen({ contenedor, onVolver });
    }
  }

  const Fila = (p, pendiente) => h('li', { class: ['premio', pendiente && 'is-pendiente'] },
    h('span', { class: 'premio__icono', 'aria-hidden': 'true' }, Ilustrado(ICONO[p.tipo] || 'package', 28)),
    h('span', { class: 'premio__texto' }, h('strong', {}, titulo(p)), h('small', {}, detalle(p))),
    pendiente ? h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: (e) => abrir(p, e.currentTarget) }, icon('package', { size: 16 }), 'Abrir')
      : h('span', { class: 'premio__hecho' }, icon('check', { size: 16 }), 'Abierto'));

  render(contenedor, h('div', { class: 'pantalla pantalla--premios' },
    barra(),
    h('div', { class: 'premios' },
      d.pendientes.length ? h('ul', { class: 'premios__lista' }, d.pendientes.map((p) => Fila(p, true)))
        : h('p', { class: 'premios__vacio' }, 'No tienes sobres de premio por abrir.'),
      h('section', { class: 'premios__como' },
        h('h2', { class: 'seccion-titulo' }, '¿Cómo se ganan?'),
        // Cada línea: icono + un solo bloque de texto (antes el título y el texto eran piezas sueltas de un flex que se partía)
        ...[
          ['swords', 'Duelo de retos', 'en cada liga, el que más puntos suma con el reto diario de lunes a domingo se lleva un sobre.'],
          ['ticket', 'Quiniela', 'si aciertas el marcador exacto de tu partido del domingo, un sobre (y el signo ya da +1 punto de habilidad).'],
          ['flame', 'Sobre de rescate', 'si tu equipo cierra 2 jornadas seguidas último de su liga, un sobre y el vestuario se conjura (+5 de moral).'],
        ].map(([ic, t, texto]) => h('p', {}, Ilustrado(ic, 20), h('span', {}, h('strong', {}, t), `: ${texto}`))),
        h('p', { class: 'texto-suave' }, Ilustrado('award', 20), h('span', {}, 'El sobre del jugador de la semana se abre en su pantalla, desde el inicio o «Mi equipo».'))),
      d.abiertos.length ? h('section', {}, h('h2', { class: 'seccion-titulo' }, 'Ya abiertos'), h('ul', { class: 'premios__lista' }, d.abiertos.map((p) => Fila(p, false)))) : null)));
}
