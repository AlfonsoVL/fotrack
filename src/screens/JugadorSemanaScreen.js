// Jugador de la semana (4 dic, `#/jugador-semana`): el último, con su nota y por qué; el sobre de regalo por abrir
// (con la misma apertura que los sobres del reto) y el historial de galones.
import { h, render } from '../lib/dom.js';
import * as api from '../api/index.js';
import { icon } from '../lib/icons.js';
import { Marca } from '../components/Sello.js';
import { Ilustrado } from '../components/IconoPartido.js';
import { Escudo } from '../components/Escudo.js';
import { EscudoEquipo } from '../components/EscudoEquipo.js';
import { abrirHoja } from '../components/Hoja.js';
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
    ? h('button', { class: 'btn btn--primario jsemana__abrir', type: 'button', onclick: (e) => abrirSobre(e.currentTarget) },
      js.pendientes.length === 1 ? 'Abrir sobre' : `Abrir sobre (${js.pendientes.length})`)
    : null;

  // 7 dic: diseño del usuario (maqueta de ChatGPT). Icono de cada motivo de la nota.
  const iconoMotivo = (m) => {
    if (NEGATIVOS.has(m) || /amarilla|falló|fallados/.test(m)) return Ilustrado(null, 26, { dibujo: 'tarjetas' });
    if (/gol|falta directa/.test(m)) return Marca('balon');
    if (m === 'MVP') return Marca('estrella');
    if (/portería a cero/.test(m)) return Ilustrado(null, 26, { dibujo: 'candado' });
    if (/parada|penalti/.test(m)) return Ilustrado(null, 26, { dibujo: 'red' });
    if (/^anuló/.test(m)) return Ilustrado(null, 26, { dibujo: 'marcaje' });
    if (/^cromo de (\w+)/.test(m)) return Marca(`rareza-${m.split(' ')[2]}`);
    if (m === 'victoria') return h('span', { class: 'jsemana__check' }, icon('check', { size: 16 }));
    return icon('circle', { size: 18 });
  };
  const textoMotivo = (m) => (/^cromo de/.test(m) ? `${m.replace('cromo de', 'cromo modesto:')} ${m.endsWith('bronce') ? '+0,5' : '+0,25'}` : m);
  const escudo = (e) => (e.escudo ? Escudo(e.escudo, { tamano: 'lg' }) : EscudoEquipo(e.nombre || '?', { tamano: 'lg' }));

  function Partido() {
    const p = u.partido;
    if (!p) return u.liga ? h('section', { class: 'jsemana-caja' }, h('h3', { class: 'jsemana-caja__titulo' }, 'El partido'),
      h('p', { class: 'jsemana__partido' }, `${u.liga}${u.rival ? ` · contra ${u.rival}` : ''}${u.marcador ? ` · ${u.marcador}` : ''}`)) : null;
    const lado = (l) => h('div', { class: ['jsemana-marcador__equipo', p.mio === l && 'is-mio'] }, escudo(p[l]), h('strong', {}, p[l].nombre));
    return h('section', { class: 'jsemana-caja jsemana-caja--azul' },
      h('h3', { class: 'jsemana-caja__titulo' }, 'El partido'),
      h('div', { class: 'jsemana-marcador' }, lado('local'), h('span', { class: 'jsemana-marcador__goles' }, `${p.golesLocal} - ${p.golesVisitante}`), lado('visitante')),
      h('p', { class: 'jsemana-marcador__liga' }, `${p.jornada ? `Jornada ${p.jornada} · ` : ''}${u.liga}`));
  }

  function ayuda() {
    abrirHoja({ titulo: '¿Cómo se elige?', contenido: () => h('div', {},
      h('p', { class: 'texto-suave' }, 'Tras la jornada del domingo, cada jugador de tu equipo saca una nota. El de mejor nota se lleva un galón en su carta (no suma media), llega crecido a la semana siguiente (+2 de forma) y tú te llevas 1 sobre de regalo.'),
      ComoSeEligeJugadorSemana()) });
  }
  const barraJs = () => TopBar({ titulo: 'Jugador de la semana', onVolver,
    derecha: h('button', { class: 'topbar__info', type: 'button', 'aria-label': '¿Cómo se elige?', title: '¿Cómo se elige?', onclick: ayuda }, h('span', { 'aria-hidden': 'true' }, '?')) });

  const galones = js.historial.length;
  const susGalones = (u && js.galones?.[u.futbolista]) || 1; // los de este futbolista, como en la maqueta
  render(contenedor, h('div', { class: 'pantalla pantalla--jsemana' },
    barraJs(),
    u ? h('div', { class: 'jsemana' },
      h('section', { class: 'jsemana-hero' },
        h('div', { class: 'jsemana-hero__luz', 'aria-hidden': 'true' }),
        h('div', { class: 'jsemana-hero__carta' },
          cromo ? Cromo(cromo, { tamano: 'grande', onClick: () => abrirCromo(u.futbolista) }) : h('p', { class: 'jsemana__nombre' }, u.nombre),
          h('p', { class: 'jsemana-hero__cinta' }, `Domingo ${fechaDomingo(u.semana)}`)),
        h('div', { class: 'jsemana-hero__nota' }, h('strong', {}, textoNota(u.nota)), h('small', {}, 'Nota del partido'))),
      u.motivo.length ? h('section', { class: 'jsemana-caja' },
        h('h3', { class: 'jsemana-caja__titulo' }, 'Por qué'),
        h('ul', { class: 'jsemana-motivos' }, u.motivo.map((m) => h('li', { class: NEGATIVOS.has(m) || /amarillas?$|falló|fallados/.test(m) ? 'is-menos' : null },
          h('span', { class: 'jsemana-motivos__icono' }, iconoMotivo(m)), h('span', {}, textoMotivo(m)))))) : null,
      Partido(),
      botonSobre
        ? h('section', { class: 'jsemana-premio' },
          Ilustrado(null, 84, { dibujo: 'sobre', clase: 'jsemana-premio__img' }),
          h('div', {}, h('p', { class: 'jsemana-premio__texto' }, js.pendientes.length === 1 ? 'Premio: 1 sobre de regalo' : `Premio: ${js.pendientes.length} sobres de regalo`), botonSobre))
        : h('p', { class: 'jsemana__abierto' }, icon('check', { size: 14 }), ' Sobre de regalo abierto'),
      h('section', { class: 'jsemana-galones' },
        h('span', { class: 'jsemana-galones__titulo' }, 'Sus galones'),
        h('span', { class: 'jsemana-galones__fila' }, ...Array.from({ length: Math.min(susGalones, 5) }, () => Marca('galon', { clase: 'galon--medio' }))),
        h('strong', {}, `×${susGalones}`)),
      galones > 1 ? h('section', {},
        h('h2', { class: 'seccion-titulo' }, 'Semanas anteriores'),
        h('ol', { class: 'jsemana__historial' }, js.historial.slice(1).map((x) => h('li', {},
          Marca('galon', { clase: 'galon--medio' }),
          h('span', {}, h('strong', {}, x.nombre), h('small', {}, `Domingo ${fechaDomingo(x.semana)}${x.liga ? ` · ${x.liga}` : ''}`)),
          h('strong', { class: 'nota' }, textoNota(x.nota)))))) : null)
      : h('div', { class: 'jsemana' }, h('section', { class: 'jsemana__tarjeta' },
        Marca('galon', { clase: 'galon--grande' }),
        h('p', { class: 'jsemana__vacio' }, 'Aún no tienes jugador de la semana. Se decide cada domingo, cuando termina la jornada en directo de tus ligas.')),
      h('section', {}, h('h2', { class: 'seccion-titulo' }, '¿Cómo se elige?'), ComoSeEligeJugadorSemana()))));
}
