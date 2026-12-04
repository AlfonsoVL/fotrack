// Jugador de la semana (4 dic, `#/jugador-semana`): el último, con su nota y por qué; el sobre de regalo por abrir
// (con la misma apertura que los sobres del reto) y el historial de galones.
import { h, render } from '../lib/dom.js';
import * as api from '../api/index.js';
import { icon } from '../lib/icons.js';
import { TopBar } from '../components/TopBar.js';
import { Cromo } from '../components/Cromo.js';
import { NuevoCromo } from '../components/NuevoCromo.js';
import { precargarSobre } from '../components/AbrirSobre.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';
import { abrirCromo } from '../components/CromoDetalle.js';
import { ComoSeEligeJugadorSemana } from '../components/JugadorSemana.js';
import { textoNota } from '../logica/notas.js';

const fechaDomingo = (lunes) => {
  const d = new Date(Date.parse(`${lunes}T12:00:00Z`) + 6 * 86400000);
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
};
const NEGATIVOS = new Set(['amarilla', 'expulsado']);

export async function JugadorSemanaScreen({ contenedor, onVolver, onRuta }) {
  const barra = () => TopBar({ titulo: 'Jugador de la semana', onVolver });
  render(contenedor, h('div', { class: 'pantalla' }, barra(), LoadingState()));
  let js; let cromo = null;
  try {
    js = await api.jugadorSemana();
    if (js.ultimo) { try { cromo = await api.cromo(js.ultimo.futbolista); } catch { /* sin cromo (fichado): solo el nombre */ } }
  } catch (error) {
    render(contenedor, h('div', { class: 'pantalla' }, barra(), ErrorState({ error, onReintentar: () => JugadorSemanaScreen({ contenedor, onVolver, onRuta }) })));
    return;
  }

  async function abrirSobre(boton) {
    if (boton.classList.contains('is-cargando')) return;
    boton.classList.add('is-cargando'); boton.replaceChildren(h('span', { class: 'btn__rueda', 'aria-hidden': 'true' }), 'Preparando el sobre…');
    try {
      const r = await api.abrirSobreSemana(js.pendientes[0]);
      const d = await api.cromo(r.futbolista);
      await precargarSobre(d.rareza, 4000);
      window.dispatchEvent(new Event('futrack:avisos'));
      const el = NuevoCromo(d, { sobre: true, onSeguir: () => JugadorSemanaScreen({ contenedor, onVolver, onRuta }) });
      render(contenedor, h('div', { class: 'pantalla pantalla--cromo' }, el));
      window.scrollTo({ top: 0 });
      el.enfocar?.();
    } catch (e) {
      Toast(e.message || 'No se ha podido abrir el sobre', { tipo: 'error' });
      JugadorSemanaScreen({ contenedor, onVolver, onRuta });
    }
  }

  const u = js.ultimo;
  const botonSobre = js.pendientes.length
    ? h('button', { class: 'btn btn--primario', type: 'button', onclick: (e) => abrirSobre(e.currentTarget) },
      icon('package', { size: 20 }), js.pendientes.length === 1 ? 'Abrir sobre de regalo' : `Abrir sobre de regalo (${js.pendientes.length})`)
    : null;

  render(contenedor, h('div', { class: 'pantalla pantalla--jsemana' },
    barra(),
    h('div', { class: 'jsemana' },
      u ? h('section', { class: 'jsemana__tarjeta' },
        h('p', { class: 'jsemana__titulo' }, icon('medal', { size: 16 }), `Domingo ${fechaDomingo(u.semana)}`),
        cromo ? Cromo(cromo, { tamano: 'medio', onClick: () => abrirCromo(u.futbolista) }) : null,
        h('p', { class: 'jsemana__nombre' }, u.nombre),
        h('div', { class: 'jsemana__nota' }, h('strong', {}, textoNota(u.nota)), h('small', {}, 'Nota')),
        u.motivo.length ? h('ul', { class: 'jsemana__motivos' }, u.motivo.map((m) => h('li', { class: NEGATIVOS.has(m) || /amarillas$/.test(m) ? 'is-menos' : null }, m))) : null,
        u.liga ? h('p', { class: 'jsemana__partido' }, `${u.liga}${u.rival ? ` · contra ${u.rival}` : ''}${u.marcador ? ` · ${u.marcador}` : ''}`) : null,
        botonSobre || h('p', { class: 'jsemana__partido' }, icon('check', { size: 14 }), ' Sobre de regalo abierto'))
        : h('section', { class: 'jsemana__tarjeta' },
          h('span', { class: 'galon galon--grande', 'aria-hidden': 'true' }, icon('medal', { size: 20 })),
          h('p', { class: 'jsemana__vacio' }, 'Aún no tienes jugador de la semana. Se decide cada domingo, cuando termina la jornada en directo de tus ligas.')),
      js.historial.length > 1 ? h('section', {},
        h('h2', { class: 'seccion-titulo' }, 'Tus galones'),
        h('ol', { class: 'jsemana__historial' }, js.historial.map((x) => h('li', {},
          h('span', { class: 'galon', style: { width: '28px', height: '28px' }, 'aria-hidden': 'true' }, icon('medal', { size: 14 })),
          h('span', {}, h('strong', {}, x.nombre), h('small', {}, `Domingo ${fechaDomingo(x.semana)}${x.liga ? ` · ${x.liga}` : ''}`)),
          h('strong', { class: 'nota' }, textoNota(x.nota)))))) : null,
      h('section', {},
        h('h2', { class: 'seccion-titulo' }, '¿Cómo se elige?'),
        h('p', { class: 'texto-suave' }, 'Tras la jornada del domingo, cada jugador de tu equipo saca una nota. El de mejor nota se lleva un galón en su carta (no suma media), llega crecido a la semana siguiente (+2 de forma) y tú te llevas 1 sobre de regalo.'),
        ComoSeEligeJugadorSemana()))));
}
