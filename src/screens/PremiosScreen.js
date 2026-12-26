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
import { Cromo } from '../components/Cromo.js';
import { abrirCromo } from '../components/CromoDetalle.js';
import { abrirHoja } from '../components/Hoja.js';
import { Marca } from '../components/Sello.js';

const fecha = (lunes) => {
  if (!lunes) return '';
  const d = new Date(Date.parse(`${lunes}T12:00:00Z`) + 6 * 86400000);
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
};
const RAREZA = { bronce: 'bronce', plata: 'plata', oro: 'oro', leyenda: 'leyenda' };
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

  // 7 dic: diseño del usuario (maqueta de ChatGPT). «Abrir todos» encadena las aperturas: al seguir, la siguiente.
  async function abrir(p, boton, { todos = false } = {}) {
    if (boton?.classList.contains('is-cargando')) return;
    if (boton) { boton.classList.add('is-cargando'); boton.replaceChildren(h('span', { class: 'btn__rueda', 'aria-hidden': 'true' }), 'Preparando…'); }
    try {
      const r = await api.abrirPremio(p.tipo, p.clave);
      const cromo = await api.cromo(r.futbolista);
      const papel = p.navidad ? 'navidad' : null;
      await precargarSobre(cromo.rareza, 4000, papel);
      window.dispatchEvent(new Event('futrack:avisos'));
      const resto = d.pendientes.filter((x) => x !== p);
      const siguiente = todos && resto.length ? resto[0] : null;
      d.pendientes = resto;
      const el = NuevoCromo(cromo, { sobre: true, papel, ...(p.navidad ? { titulo: '¡Feliz Navidad!', texto: 'Un regalo de Futrack: un cromo al azar para tu álbum' } : {}), onSeguir: () => (siguiente ? abrir(siguiente, null, { todos: true }) : PremiosScreen({ contenedor, onVolver })) });
      render(contenedor, h('div', { class: 'pantalla pantalla--cromo' }, el));
      window.scrollTo({ top: 0 });
      el.enfocar?.();
    } catch (e) {
      Toast(e.message || 'No se ha podido abrir el sobre', { tipo: 'error' });
      PremiosScreen({ contenedor, onVolver });
    }
  }

  // Icono ilustrado de cada tipo de premio
  const DIBUJO = { quiniela: 'quiniela', rescate: 'racha', regalo: 'regalo', duelo: 'copa', copa: 'copa' };
  const iconoTipo = (tipo, tam) => (DIBUJO[tipo] ? Ilustrado(null, tam, { dibujo: DIBUJO[tipo] }) : Marca('rareza-oro', { clase: 'premio__marca' }));
  const iconoPremio = (p, tam) => (p.navidad ? Ilustrado(null, tam, { dibujo: 'sobre-navidad' }) : iconoTipo(p.tipo, tam));
  const tituloPremio = (p) => (p.navidad ? 'Sobre de Navidad' : TITULO_CORTO[p.tipo] || 'Premio');
  const TITULO_CORTO = { duelo: 'Duelo de retos', quiniela: 'Quiniela: marcador exacto', rescate: 'Sobre de rescate', regalo: 'Regalo', copa: 'Campeón de copa' };
  const linea = (p) => [p.liga, p.semana ? `semana del ${new Date(Date.parse(`${p.semana}T12:00:00Z`)).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' })}` : null].filter(Boolean).join(' · ');
  const verDetalle = (p) => abrirHoja({ titulo: tituloPremio(p), contenido: () => h('p', {}, detalle(p)) });

  const FilaPendiente = (p) => h('li', { class: 'premio2' },
    h('span', { class: 'premio2__icono', 'aria-hidden': 'true' }, iconoPremio(p, 52)),
    h('button', { class: 'premio2__texto', type: 'button', onclick: () => verDetalle(p), 'aria-label': `${tituloPremio(p)}: ver por qué` },
      h('strong', {}, tituloPremio(p)), h('small', {}, linea(p) || detalle(p))),
    h('button', { class: 'btn btn--compacto premio2__abrir', type: 'button', onclick: (e) => abrir(p, e.currentTarget) }, 'Abrir'));

  const diaCorto = (iso) => (iso ? new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }) : '');
  const FilaAbierto = (p) => h('li', { class: 'abierto2' },
    p.cromo ? h('button', { class: 'abierto2__cromo', type: 'button', onclick: () => abrirCromo(p.cromo.jugador), 'aria-label': `Ver ${p.cromo.nombre}` }, Cromo(p.cromo, { tamano: 'mini' }))
      : h('span', { class: 'abierto2__icono' }, iconoPremio(p, 40)),
    h('strong', { class: 'abierto2__nombre' }, p.cromo?.nombre || tituloPremio(p)),
    h('span', { class: 'abierto2__motivo' }, h('span', {}, tituloPremio(p)), p.abierto ? h('small', {}, diaCorto(p.abierto)) : null));

  const n = d.pendientes.length;
  const COMO = [
    ['duelo', 'Duelo de retos', 'gana el duelo semanal de tu liga: el que más puntos suma con el reto diario de lunes a domingo.'],
    ['quiniela', 'Quiniela', 'acierta el marcador exacto de tu partido del domingo o, si descansas, del que elijas de tu liga (el signo ya da +1 punto de habilidad).'],
    ['rescate', 'Sobre de rescate', 'si tu equipo cierra 2 jornadas seguidas último, un sobre y el vestuario se conjura (+5 de moral).'],
    ['regalo', 'Regalo', 'sobres especiales que da Futrack de vez en cuando.'],
  ];
  const ayuda = () => abrirHoja({ titulo: '¿Cómo se ganan?', contenido: () => ComoSeGanan() });
  function ComoSeGanan() {
    return h('ul', { class: 'premios-como' },
      ...COMO.map(([tipo, t, texto]) => h('li', {}, h('span', { class: 'premios-como__icono' }, iconoTipo(tipo, 34)), h('span', {}, h('strong', {}, `${t}: `), texto))),
      h('li', { class: 'texto-suave' }, h('span', { class: 'premios-como__icono' }, Marca('galon')), h('span', {}, 'El sobre del jugador de la semana se abre en su pantalla, desde el inicio o «Mi equipo».')));
  }

  render(contenedor, h('div', { class: 'pantalla pantalla--premios' },
    TopBar({ titulo: 'Premios', onVolver, derecha: h('button', { class: 'topbar__info', type: 'button', 'aria-label': '¿Cómo se ganan?', title: '¿Cómo se ganan?', onclick: ayuda }, h('span', { 'aria-hidden': 'true' }, '?')) }),
    h('div', { class: 'premios' },
      h('section', { class: ['premios-hero', !n && 'is-vacio'] },
        h('div', { class: 'premios-hero__sobres', 'aria-hidden': 'true' }, ...Array.from({ length: Math.max(1, Math.min(n, 3)) }, (_, i) => Ilustrado(null, 80, { dibujo: d.pendientes[i]?.navidad ? 'sobre-navidad' : 'sobre' }))),
        h('div', { class: 'premios-hero__texto' },
          n ? h('p', {}, 'Tienes ', h('strong', {}, String(n)), n === 1 ? ' sobre' : ' sobres') : h('p', {}, 'Nada por abrir'),
          n > 1 ? h('button', { class: 'btn btn--primario premios-hero__btn', type: 'button', onclick: (e) => abrir(d.pendientes[0], e.currentTarget, { todos: true }) }, 'Abrir todos')
            : n === 1 ? h('button', { class: 'btn btn--primario premios-hero__btn', type: 'button', onclick: (e) => abrir(d.pendientes[0], e.currentTarget) }, 'Abrir')
              : h('small', {}, 'Gana el duelo, acierta la quiniela o levántate tras dos jornadas últimos.'))),
      n ? h('section', { class: 'premios-caja' }, h('h3', { class: 'premios-caja__titulo' }, 'Por abrir'), h('ul', { class: 'premios-lista' }, d.pendientes.map(FilaPendiente))) : null,
      d.abiertos.length ? h('section', { class: 'premios-caja premios-caja--azul' }, h('h3', { class: 'premios-caja__titulo' }, 'Ya abiertos'), h('ul', { class: 'premios-lista' }, d.abiertos.map(FilaAbierto))) : null,
      h('section', { class: 'premios-caja' }, h('h3', { class: 'premios-caja__titulo' }, '¿Cómo se ganan?'), ComoSeGanan()))));
}
