// Amistoso del viernes (24 dic 2026): tarjeta de Mi equipo › Liga con todo su recorrido (retar, contestar, esperar,
// ver el partido y qué ha dejado) y la hoja para elegir rival. Las reglas, en src/logica/amistosos.js.
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { abrirHoja } from './Hoja.js';
import { Escudo } from './Escudo.js';
import { EscudoEquipo } from './EscudoEquipo.js';
import { Ilustrado, IconoPartido, IconoTactica } from './IconoPartido.js';
import { Toast } from './Toast.js';
import { escudoPropio } from '../screens/MiClubScreen.js';
import { jornadaVista, marcarVista } from '../screens/DirectoScreen.js';
import { leerCronica, textoDe, parrafosDe, Escribiendo } from './Cronica.js';
import { HORA_LIMITE } from '../logica/equipo.js';
import { TACTICAS, tactica as tacticaDe, FAMILIARIDAD } from '../logica/manager.js';
import { PARTIDO_PREPARADO } from '../logica/liga.js';

const VISTA = 'amistoso'; // clave en `futrack.jornadasVistas`, la misma que usa DirectoScreen
const dibujo = (e, nombre, tamano) => (e ? Escudo(e, { tamano }) : EscudoEquipo(nombre, { tamano }));
const NIVEL = { flojo: 'flojo', igualado: 'de tu nivel', fuerte: 'fuerte' };
const VENTAJA = `${Math.round(PARTIDO_PREPARADO * 100)} %`;
const lista = (xs) => (xs.length < 2 ? xs[0] || '' : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);

/** Lesionados del amistoso que se pierden el domingo; vacío mientras el resultado esté sin ver. */
export const lesionadosAmistoso = (a) => (a?.estado === 'jugado' && jornadaVista(VISTA, a.semana) ? a.lesionados || [] : []);
/** Lo mismo, con sus ids: [{ id, nombre }]. */
export const bajasAmistoso = (a) => lesionadosAmistoso(a).map((nombre, i) => ({ id: a.lesionadosIds?.[i], nombre })).filter((x) => x.id);

/** Qué se gana y qué se arriesga. */
export function abrirAyudaAmistoso() {
  abrirHoja({
    titulo: 'Amistoso del viernes',
    contenido: h('div', { class: 'forma-info' },
      h('p', {}, 'Un ensayo por semana, solo si quieres: el viernes a las 20:00, contra otro míster o contra la IA.'),
      h('ul', { class: 'forma-info__lista' },
        h('li', {}, icon('clipboard-list', { size: 16 }), h('span', {}, h('strong', {}, 'Partido preparado'), `: si tu rival del domingo sale con la táctica contra la que has ensayado, tienes un ${VENTAJA} más de ocasiones mientras juegue así. Si cambia, no ganas nada.`)),
        h('li', {}, icon('trending-up', { size: 16 }), h('span', {}, h('strong', {}, 'Familiaridad'), `: +${FAMILIARIDAD.ensayo} con la táctica que juegues tú. Va bien para aprender una segunda táctica o tu plan B.`)),
        h('li', {}, icon('newspaper', { size: 16 }), h('span', {}, h('strong', {}, 'Informe del segundo entrenador'), ': qué ha funcionado y qué no. Solo lo ves tú.')),
        h('li', { class: 'is-mala' }, icon('plus', { size: 16 }), h('span', {}, h('strong', {}, 'Qué arriesgas'), ': quien se lesione se pierde la jornada de ese domingo en la liga de la alineación con la que juegues. Le pasa a 1 de cada 13 equipos.')),
        h('li', {}, icon('shirt', { size: 16 }), h('span', {}, h('strong', {}, 'Tu equipo'), `: el que tengas puesto el viernes a las ${HORA_LIMITE}. Si juegas en varias ligas, eliges con la alineación de cuál. La táctica puedes elegirla solo para el amistoso, sin tocar la del domingo.`)),
        h('li', {}, icon('zap', { size: 16 }), h('span', {}, h('strong', {}, 'Contra la IA'), ': eliges su táctica y su nivel, o juegas contra una copia de tu rival del domingo, con la alineación y la táctica de su último partido.')),
        h('li', {}, icon('users', { size: 16 }), h('span', {}, h('strong', {}, 'Contra otro míster'), ': cualquiera con una liga en juego, menos tu rival del domingo. Tiene que aceptar; si no contesta a tiempo, juegas contra la IA.'))),
      h('p', { class: 'texto-suave' }, 'No da puntos ni sobres, y no gasta partidos de veterano.')),
  });
}

/** Botones para elegir una táctica (`valor` = la elegida); `extra(t)`, un dato pequeño de cada una. */
const Tacticas = (etiqueta, valor, elegir, extra = null) => h('div', { class: 'entreno__tacticas', role: 'radiogroup', 'aria-label': etiqueta }, TACTICAS.map((t) => h('button', {
  type: 'button', role: 'radio', 'aria-checked': String(t.id === valor), class: ['entreno__tactica', t.id === valor && 'is-activa'], onclick: () => elegir(t.id),
}, IconoTactica(t, 22), h('span', {}, t.nombre), extra?.(t) ? h('small', {}, extra(t)) : null)));
/** El encaje de tu equipo con cada táctica, si se sabe. */
const conEncaje = (encajes) => (t) => (encajes?.[t.id] ? `${encajes[t.id].valor} %` : null);

/** Hoja para jugar contra la IA: su equipo (copia de tu rival del domingo o a medida) y tu táctica. `jugar({ rival, tactica })` → true si sale bien. */
function abrirContraIA(ia, { tactica, encajes }, jugar) {
  const copias = ia?.domingo || [];
  let copia = copias[0]?.liga || null; let suya = 'equilibrada'; let nivel = 'igualado'; let mia = tactica;
  const cuerpo = h('div', { class: 'amistoso-ia' });
  const hoja = abrirHoja({ titulo: 'Contra la IA', contenido: cuerpo });
  const opcion = (activa, onclick, dibujoOpcion, titulo, texto) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(activa), class: ['amistoso-ia__opcion', activa && 'is-activa'], onclick },
    dibujoOpcion, h('span', {}, h('strong', {}, titulo), h('small', {}, texto)));
  function pintar() {
    render(cuerpo, h('div', {},
      h('h3', {}, 'Tu rival'),
      h('div', { class: 'amistoso-ia__opciones', role: 'radiogroup', 'aria-label': 'Tu rival' },
        copias.map((c) => opcion(copia === c.liga, () => { copia = c.liga; pintar(); }, dibujo(c.escudo, c.equipo, 'md'), `Como ${c.equipo}`,
          `Tu rival del domingo${copias.length > 1 ? ` en ${c.nombreLiga}` : ''}. La última vez: ${tacticaDe(c.tactica).nombre}`)),
        opcion(!copia, () => { copia = null; pintar(); }, IconoPartido('pizarra', { clase: 'amistoso-ia__img' }), 'A medida', 'Eliges su táctica y su nivel')),
      copia ? null : h('div', { class: 'amistoso-ia__medida' },
        h('h3', {}, 'Su táctica'), Tacticas('Su táctica', suya, (id) => { suya = id; pintar(); }),
        h('h3', {}, 'Su nivel'), h('div', { class: 'entreno__tacticas', role: 'radiogroup', 'aria-label': 'Su nivel' }, (ia?.niveles || []).map((n) => h('button', {
          type: 'button', role: 'radio', 'aria-checked': String(n.id === nivel), class: ['entreno__tactica', n.id === nivel && 'is-activa'], onclick: () => { nivel = n.id; pintar(); } }, n.nombre)))),
      h('h3', {}, 'Tu táctica, solo para el viernes'),
      Tacticas('Tu táctica', mia, (id) => { mia = id; pintar(); }, conEncaje(encajes)),
      h('p', { class: 'texto-suave' }, 'El porcentaje es lo que encaja cada una con tu equipo de ahora.'),
      h('button', { class: 'btn btn--primario', type: 'button', onclick: async (e) => {
        const b = e.currentTarget; b.disabled = true;
        if (await jugar({ rival: copia ? { domingo: copia } : { tactica: suya, nivel }, tactica: mia === tactica ? null : mia })) hoja.cerrar(); else b.disabled = false;
      } }, 'Confirmar el amistoso')));
  }
  pintar();
}

/** Hoja para cambiar tu táctica del viernes. */
function abrirMiTactica({ tactica, encajes }, elegida, guardar) {
  const hoja = abrirHoja({ titulo: 'Tu táctica del viernes', contenido: h('div', { class: 'amistoso-ia' },
    h('p', { class: 'texto-suave' }, 'Solo cuenta para el amistoso: la del domingo no cambia. El porcentaje es lo que encaja con tu equipo de ahora.'),
    Tacticas('Tu táctica', elegida, async (id) => { if (await guardar(id === tactica ? null : id)) hoja.cerrar(); }, conEncaje(encajes))) });
}

const TONO = { bien: 'check', mal: 'x', nota: 'info' };
/** Informe del segundo entrenador (acción `cronica`, ref `a|lunes`): el texto lo escribe la IA; los datos, y todo el informe si ella falla, salen del juego. */
export function abrirInforme(ref) {
  const cuerpo = h('div', { class: 'informe' }, h('p', { class: 'texto-suave texto-centro' }, 'Abriendo el informe…'));
  abrirHoja({ titulo: 'Informe del segundo', contenido: cuerpo });
  const pintar = (c, escribiendo) => render(cuerpo, h('div', {},
    c?.texto ? h('section', { class: 'informe__texto' }, h('h3', {}, c.titular), parrafosDe(c.texto.split('\n'))) : null,
    escribiendo ? Escribiendo('Tu segundo está escribiendo el informe…') : null,
    c?.vista?.puntos ? h('ul', { class: 'informe__puntos' }, c.vista.puntos.map((x) => h('li', { class: `is-${x.tono}` }, icon(TONO[x.tono], { size: 18 }), h('span', {}, x.texto))))
      : h('p', { class: 'texto-suave texto-centro' }, 'No se ha podido abrir el informe. Prueba otra vez.')));
  leerCronica(ref).then((ya) => {
    pintar(ya, !ya.texto && !!ya.porEscribir);
    if (!ya.texto && ya.porEscribir) textoDe(ref).then((c) => pintar({ ...ya, ...c }, false));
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
 * `equipo` = { tactica, encajes }: la táctica de la semana y su encaje, en la liga con cuya alineación se juega (`a.liga`).
 * `ligas`: las que juega esta semana, si son 2 o más. `onCambio(a)` recibe la vista nueva tras cada acción.
 */
export function TarjetaAmistoso(a, { club, equipo, ligas = null, onCambio, onRuta }) {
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
  const retar = (ref, nombre) => actuar(() => api.amistosoRetar({ ref }),
    (n) => (n?.estado === 'confirmado' ? `¡Hay partido contra ${nombre}!` : `Reto enviado a ${nombre}.`));
  const contraIA = (texto = 'Jugar contra la IA') => h('button', { class: 'btn btn--secundario', type: 'button',
    onclick: () => abrirContraIA(a.ia, equipo, (x) => actuar(() => api.amistosoRetar(x), (n) => `Jugarás contra ${n.rival.equipo}.`)) }, icon('zap', { size: 18 }), texto);
  const elegir = (clase) => h('button', { class: ['btn', clase], type: 'button', onclick: () => abrirRivales(retar) }, icon('users', { size: 18 }), 'Retar a un míster');
  const nota = (...xs) => h('p', { class: 'amistoso__nota' }, xs);

  const Duelo = (medio) => {
    const yo = h('span', { class: 'rival-card__equipo' }, Escudo(escudoPropio(club), { tamano: 'lg' }), h('strong', {}, club.club));
    const el = h('span', { class: 'rival-card__equipo' }, dibujo(a.rival.escudo, a.rival.equipo, 'lg'), h('strong', {}, a.rival.equipo),
      h('small', { class: 'texto-suave' }, a.rival.ia ? `Equipo de la IA${a.rival.nivel ? `, ${NIVEL[a.rival.nivel]}` : ''}` : a.rival.mister ? `Míster ${a.rival.mister}` : ''));
    return h('div', { class: 'rival-card__duelo' }, a.enCasa ? yo : el, h('b', { class: 'rival-card__vs' }, medio), a.enCasa ? el : yo);
  };
  /** Las tácticas del viernes: la tuya (se puede cambiar) y, contra la IA, la suya. */
  const Planes = () => h('ul', { class: 'amistoso__planes' },
    h('li', {}, IconoTactica(tacticaDe(a.tactica || equipo.tactica), 24), h('span', {}, h('small', {}, 'Tu táctica'), h('strong', {}, tacticaDe(a.tactica || equipo.tactica).nombre)),
      a.abierto ? h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', 'aria-label': 'Cambiar tu táctica del viernes',
        onclick: () => abrirMiTactica(equipo, a.tactica || equipo.tactica, (t) => actuar(() => api.amistosoTactica(t), 'Táctica del viernes cambiada.')) }, 'Cambiar') : null),
    a.rival.tactica ? h('li', {}, IconoTactica(tacticaDe(a.rival.tactica), 24), h('span', {}, h('small', {}, 'La suya'), h('strong', {}, tacticaDe(a.rival.tactica).nombre))) : null);
  /** Con 2 o más ligas, con la alineación de cuál se juega: su lesionado se pierde el domingo solo en ella. */
  const ConAlineacion = () => (a.liga && ligas ? h('div', { class: 'amistoso__liga' },
    h('small', {}, 'Juegas con la alineación de'),
    a.abierto ? h('div', { class: 'entreno__tacticas', role: 'radiogroup', 'aria-label': 'Juegas con la alineación de' }, ligas.map((l) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(l.id === a.liga.id), class: ['entreno__tactica', l.id === a.liga.id && 'is-activa'],
      onclick: () => { if (l.id !== a.liga.id) actuar(() => api.amistosoAlineacion(l.id), `Jugarás con la alineación de ${l.nombre}.`); },
    }, h('span', {}, l.nombre)))) : h('strong', {}, a.liga.nombre),
    a.abierto ? h('small', {}, `Quien se lesione se pierde el domingo solo en ${a.liga.nombre}.`) : null) : null);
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
        nota('Ensaya el viernes a las 20:00 contra la táctica que esperas el domingo. Si aciertas, llegas con ventaja; pero quien se lesione se lo pierde.'),
        Recibidos(),
        h('div', { class: 'amistoso__botones' }, elegir(retado ? 'btn--secundario' : 'btn--primario'), contraIA()),
      ];
    },
    enviado: () => [Recibidos(), Duelo('VS'), Planes(), ConAlineacion(),
      nota(`Esperando a que ${a.rival.equipo} acepte. Si no contesta antes del viernes a las ${HORA_LIMITE}, juegas contra la IA.`),
      h('div', { class: 'amistoso__botones' }, whatsapp(), boton('Retirar el reto', null, () => actuar(() => api.amistosoRetirar(), 'Reto retirado.')))],
    confirmado: () => [Duelo('VS'), Planes(), ConAlineacion(), nota(`Juega el equipo que tengas puesto el viernes a las ${HORA_LIMITE}. Después puedes cambiarlo para el domingo.`),
      h('div', { class: 'amistoso__botones' }, a.rival.ia ? contraIA('Cambiar el rival') : null, boton('No jugar el amistoso', null, () => actuar(() => api.amistosoRetirar(), 'Amistoso anulado.')))],
    previa: () => [Duelo('VS'), nota('Alineaciones cerradas para el amistoso. El equipo del domingo sí puedes cambiarlo.'), verPartido('Ver la previa')],
    directo: () => [Duelo('VS'), verPartido('Ver el partido en directo')],
    jugado: () => (jornadaVista(VISTA, a.semana) ? [
      Duelo(a.enCasa ? `${a.mios} - ${a.suyos}` : `${a.suyos} - ${a.mios}`),
      h('ul', { class: 'amistoso__saldo' },
        h('li', { class: 'is-bien' }, IconoTactica(tacticaDe(a.ensayada), 22), h('span', {}, h('strong', {}, `Preparado contra ${tacticaDe(a.ensayada).nombre}: `), `${VENTAJA} más de ocasiones si tu rival del domingo sale con ella.`)),
        h('li', { class: 'is-bien' }, icon('trending-up', { size: 18 }), h('span', {}, h('strong', {}, `+${a.familiaridad} de familiaridad`), ` con ${tacticaDe(a.jugada).nombre}.`)),
        a.lesionados.length
          ? h('li', { class: 'is-mal' }, IconoPartido('lesion', { clase: 'amistoso__img' }), h('span', {}, h('strong', {}, a.lesionados.length === 1 ? 'Se pierde el domingo: ' : 'Se pierden el domingo: '), lista(a.lesionados), a.liga ? ` (solo en ${a.liga.nombre}).` : '.'))
          : h('li', { class: 'is-bien' }, icon('check', { size: 18 }), h('span', {}, 'Sin lesionados.'))),
      h('div', { class: 'amistoso__botones' }, h('button', { class: 'btn btn--primario', type: 'button', onclick: () => abrirInforme(a.informe) }, icon('newspaper', { size: 18 }), 'Informe del segundo entrenador'),
        verPartido('Ver el partido', 'btn--secundario')),
    ] : [Duelo('VS'), nota('Tu amistoso ya se ha jugado: ¡míralo!'), verPartido('Ver el partido'),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => { marcarVista(VISTA, a.semana); onCambio(a); } }, 'Ver el resultado')]),
    cerrado: () => [nota('Esta semana no has jugado amistoso. El lunes puedes preparar el siguiente.')],
  };
  return h('section', { class: 'rival-card amistoso' },
    h('div', { class: 'amistoso__cab' }, h('h3', { class: 'rival-card__titulo' }, Ilustrado('shirt', 30), 'Amistoso del viernes'),
      h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Cómo funciona el amistoso', onclick: abrirAyudaAmistoso }, icon('circle-help', { size: 22 }))),
    ESTADOS[a.estado]?.());
}
