// Amistoso del viernes (24 dic 2026): tarjeta de Mi equipo › Liga con todo su recorrido (retar, contestar, esperar,
// ver el partido y qué ha dejado) y la hoja para elegir rival. Las reglas, en src/logica/amistosos.js.
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { abrirHoja } from './Hoja.js';
import { Escudo } from './Escudo.js';
import { EscudoEquipo } from './EscudoEquipo.js';
import { Ilustrado, IconoPartido } from './IconoPartido.js';
import { Toast } from './Toast.js';
import { escudoPropio } from '../screens/MiClubScreen.js';
import { jornadaVista, marcarVista } from '../screens/DirectoScreen.js';
import { HORA_LIMITE } from '../logica/equipo.js';

const VISTA = 'amistoso'; // clave en `futrack.jornadasVistas`, la misma que usa DirectoScreen
const dibujo = (e, nombre, tamano) => (e ? Escudo(e, { tamano }) : EscudoEquipo(nombre, { tamano }));
const signo = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;
const lista = (xs) => (xs.length < 2 ? xs[0] || '' : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);

/** Lesionados del amistoso que se pierden el domingo; vacío mientras el resultado esté sin ver. */
export const lesionadosAmistoso = (a) => (a?.estado === 'jugado' && jornadaVista(VISTA, a.semana) ? a.lesionados || [] : []);

/** Qué se gana y qué se arriesga. */
export function abrirAyudaAmistoso() {
  abrirHoja({
    titulo: 'Amistoso del viernes',
    contenido: h('div', { class: 'forma-info' },
      h('p', {}, 'Un partido de entrenamiento por semana, solo si quieres: el viernes a las 20:00, contra otro míster o contra un equipo de la IA de tu nivel.'),
      h('ul', { class: 'forma-info__lista' },
        h('li', {}, icon('trending-up', { size: 16 }), h('span', {}, h('strong', {}, 'Qué ganas'), ': quien juegue y venga en mala forma recupera hasta 2 puntos para el domingo, como mucho hasta 0. A quien ya está bien no le cambia nada.')),
        h('li', { class: 'is-mala' }, icon('plus', { size: 16 }), h('span', {}, h('strong', {}, 'Qué arriesgas'), ': quien se lesione se pierde la jornada de liga de ese domingo. Le pasa a 1 de cada 13 equipos.')),
        h('li', {}, icon('users', { size: 16 }), h('span', {}, h('strong', {}, 'Quién juega'), `: el equipo que tengas puesto el viernes a las ${HORA_LIMITE}, con tu táctica general. Después puedes cambiarlo para el domingo.`)),
        h('li', {}, icon('shirt', { size: 16 }), h('span', {}, h('strong', {}, 'A quién puedes retar'), ': a cualquier míster con una liga en juego, menos a tu rival del domingo. Tiene que aceptar; si no contesta a tiempo, juegas contra la IA.'))),
      h('p', { class: 'texto-suave' }, 'No da puntos ni sobres, no sube la familiaridad con la táctica y no gasta partidos de veterano.')),
  });
}

/** Hoja para elegir rival: buscador, primero los de tus ligas y luego los demás. `retar(ref, nombre)` → true si ha salido bien. */
function abrirRivales(retar) {
  let rivales = null; let texto = ''; let fallo = null;
  const cuerpo = h('div', { class: 'amistoso-lista' });
  const hoja = abrirHoja({ titulo: 'Reta a un míster', contenido: h('div', {},
    h('label', { class: 'amistoso-buscar' }, icon('search', { size: 18 }),
      h('input', { type: 'search', placeholder: 'Busca un equipo, un míster o una liga', 'aria-label': 'Busca un equipo, un míster o una liga', oninput: (e) => { texto = e.target.value; pintar(); } })),
    cuerpo) });
  const clave = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fila = (r) => h('li', { class: ['amistoso-rival', !r.libre && 'is-ocupado'] },
    dibujo(r.escudo, r.equipo, 'md'),
    h('span', { class: 'amistoso-rival__texto' }, h('strong', {}, r.equipo), h('small', {}, [r.mister ? `Míster ${r.mister}` : null, r.liga].filter(Boolean).join(' · '))),
    r.libre
      ? h('button', { class: 'btn btn--primario btn--compacto', type: 'button', 'aria-label': `Retar a ${r.equipo}`, onclick: async (e) => {
        const b = e.currentTarget; b.disabled = true;
        if (await retar(r.ref, r.equipo)) hoja.cerrar(); else b.disabled = false;
      } }, 'Retar')
      : h('small', { class: 'amistoso-rival__motivo' }, r.motivo === 'domingo' ? 'Tu rival del domingo' : 'Ya tiene partido'));
  const grupo = (titulo, xs) => (xs.length ? [h('h3', {}, titulo), h('ul', {}, xs.map(fila))] : null);
  function pintar() {
    if (fallo) { render(cuerpo, h('p', { class: 'texto-suave texto-centro' }, fallo)); return; }
    if (!rivales) { render(cuerpo, h('p', { class: 'texto-suave texto-centro' }, 'Buscando rivales…')); return; }
    const q = clave(texto.trim());
    const xs = q ? rivales.filter((r) => clave(`${r.equipo} ${r.mister || ''} ${r.liga || ''}`).includes(q)) : rivales;
    render(cuerpo, h('div', {}, grupo('De tus ligas', xs.filter((r) => r.tuLiga)), grupo('De otras ligas', xs.filter((r) => !r.tuLiga)),
      xs.length ? null : h('p', { class: 'texto-suave texto-centro' }, q ? 'Ningún equipo con ese nombre.' : 'Todavía no hay otros místers a los que retar.')));
  }
  pintar();
  api.amistoso().then((a) => { rivales = a?.rivales || []; }).catch((e) => { fallo = e.message || 'No se han podido cargar los rivales.'; }).finally(pintar);
}

/**
 * Tarjeta «Amistoso del viernes». `a` = `amistoso` de la acción `equipo`; `club` = el tuyo (acción `entrenador`).
 * `onCambio(a)` recibe la vista nueva tras cada acción.
 */
export function TarjetaAmistoso(a, { club, onCambio, onRuta }) {
  if (!a || !club?.creado) return null;
  const actuar = async (accion, aviso) => {
    try {
      const n = await accion();
      if (aviso) Toast(typeof aviso === 'function' ? aviso(n) : aviso);
      onCambio(n);
      window.dispatchEvent(new CustomEvent('futrack:avisos'));
      return true;
    } catch (e) { Toast(e.message || 'No se ha podido hacer. Prueba otra vez.'); return false; }
  };
  const boton = (texto, nombre, onclick, clase = 'btn--secundario') => h('button', { class: ['btn', clase], type: 'button', onclick: async (e) => {
    const b = e.currentTarget; b.disabled = true;
    if (!(await onclick())) b.disabled = false;
  } }, nombre ? icon(nombre, { size: 18 }) : null, texto);
  const retar = (ref, nombre) => actuar(() => api.amistosoRetar(ref),
    (n) => (n?.estado === 'confirmado' ? (ref ? `¡Hay partido contra ${nombre}!` : `Jugarás contra ${n.rival.equipo}.`) : `Reto enviado a ${nombre}.`));
  const contraIA = () => boton('Jugar contra la IA', 'zap', () => retar(null));
  const elegir = (clase) => h('button', { class: ['btn', clase], type: 'button', onclick: () => abrirRivales(retar) }, icon('users', { size: 18 }), 'Retar a un míster');
  const nota = (...xs) => h('p', { class: 'amistoso__nota' }, xs);

  const Duelo = (medio) => {
    const yo = h('span', { class: 'rival-card__equipo' }, Escudo(escudoPropio(club), { tamano: 'lg' }), h('strong', {}, club.club));
    const el = h('span', { class: 'rival-card__equipo' }, dibujo(a.rival.escudo, a.rival.equipo, 'lg'), h('strong', {}, a.rival.equipo),
      h('small', { class: 'texto-suave' }, a.rival.ia ? 'Equipo de la IA' : a.rival.mister ? `Míster ${a.rival.mister}` : ''));
    return h('div', { class: 'rival-card__duelo' }, a.enCasa ? yo : el, h('b', { class: 'rival-card__vs' }, medio), a.enCasa ? el : yo);
  };
  const Recibidos = () => (a.recibidos || []).map((r) => h('div', { class: 'amistoso__reto' },
    dibujo(r.escudo, r.equipo, 'md'),
    h('span', {}, h('strong', {}, r.equipo), h('small', {}, r.mister ? `Míster ${r.mister} te reta` : 'Te reta')),
    h('div', { class: 'amistoso__reto-botones' },
      boton('Aceptar', null, () => actuar(() => api.amistosoResponder(r.id, true), `¡Hay partido contra ${r.equipo}!`), 'btn--primario btn--compacto'),
      boton('Rechazar', null, () => actuar(() => api.amistosoResponder(r.id, false), 'Reto rechazado.'), 'btn--secundario btn--compacto'))));

  function whatsapp() {
    const enlace = `${window.location.origin}/#/equipo/liga`;
    const t = `⚽ Te he retado a un amistoso en Futrack: ${club.club} contra ${a.rival.equipo}, el viernes a las 20:00. ¡Acéptalo antes de las ${HORA_LIMITE}!\n${enlace}`;
    return h('a', { class: 'btn btn--secundario', href: `https://wa.me/?text=${encodeURIComponent(t)}`, target: '_blank', rel: 'noopener' }, icon('whatsapp', { size: 18 }), 'Avisar por WhatsApp');
  }
  const verPartido = (texto, clase = 'btn--primario') => h('button', { class: ['btn', clase], type: 'button', onclick: () => onRuta('directo/amistoso/vivo') }, icon('play', { size: 18 }), texto);

  const ESTADOS = {
    libre: () => {
      const retado = (a.recibidos || []).length > 0;
      return [
        nota('Entrena con un partido el viernes a las 20:00: quien juegue en mala forma la recupera para el domingo, pero quien se lesione se lo pierde.'),
        Recibidos(),
        h('div', { class: 'amistoso__botones' }, elegir(retado ? 'btn--secundario' : 'btn--primario'), contraIA()),
      ];
    },
    enviado: () => [Recibidos(), Duelo('VS'),
      nota(`Esperando a que ${a.rival.equipo} acepte. Si no contesta antes del viernes a las ${HORA_LIMITE}, juegas contra un equipo de la IA.`),
      h('div', { class: 'amistoso__botones' }, whatsapp(), boton('Retirar el reto', null, () => actuar(() => api.amistosoRetirar(), 'Reto retirado.')))],
    confirmado: () => [Duelo('VS'), nota(`Juega el equipo que tengas puesto el viernes a las ${HORA_LIMITE}. Después puedes cambiarlo para el domingo.`),
      h('div', { class: 'amistoso__botones' }, boton('No jugar el amistoso', null, () => actuar(() => api.amistosoRetirar(), 'Amistoso anulado.')))],
    previa: () => [Duelo('VS'), nota('Alineaciones cerradas para el amistoso. El equipo del domingo sí puedes cambiarlo.'), verPartido('Ver la previa')],
    directo: () => [Duelo('VS'), verPartido('Ver el partido en directo')],
    jugado: () => (jornadaVista(VISTA, a.semana) ? [
      Duelo(a.enCasa ? `${a.mios} - ${a.suyos}` : `${a.suyos} - ${a.mios}`),
      h('ul', { class: 'amistoso__saldo' },
        a.recuperados.length
          ? h('li', { class: 'is-bien' }, icon('trending-up', { size: 18 }), h('span', {}, h('strong', {}, 'Recuperan forma: '), lista(a.recuperados.map((r) => `${r.nombre} (${signo(r.antes)} → ${signo(r.ahora)})`)), '.'))
          : h('li', {}, icon('trending-up', { size: 18 }), h('span', {}, 'Nadie de los que jugaron venía en mala forma.')),
        a.lesionados.length
          ? h('li', { class: 'is-mal' }, IconoPartido('lesion', { clase: 'amistoso__img' }), h('span', {}, h('strong', {}, a.lesionados.length === 1 ? 'Se pierde el domingo: ' : 'Se pierden el domingo: '), lista(a.lesionados), '.'))
          : h('li', { class: 'is-bien' }, icon('check', { size: 18 }), h('span', {}, 'Sin lesionados.'))),
      verPartido('Ver el partido', 'btn--secundario'),
    ] : [Duelo('VS'), nota('Tu amistoso ya se ha jugado: ¡míralo!'), verPartido('Ver el partido'),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => { marcarVista(VISTA, a.semana); onCambio(a); } }, 'Ver el resultado')]),
    cerrado: () => [nota('Esta semana no has jugado amistoso. El lunes puedes preparar el siguiente.')],
  };
  return h('section', { class: 'rival-card amistoso' },
    h('div', { class: 'amistoso__cab' }, h('h3', { class: 'rival-card__titulo' }, Ilustrado('shirt', 30), 'Amistoso del viernes'),
      h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Cómo funciona el amistoso', onclick: abrirAyudaAmistoso }, icon('circle-help', { size: 22 }))),
    ESTADOS[a.estado]?.());
}
