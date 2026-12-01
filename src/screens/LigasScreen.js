// Ligas de amigos (diseños: Mis ligas, Clasificación, Jornada del domingo).
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { EscudoEquipo } from '../components/EscudoEquipo.js';
import { Escudo } from '../components/Escudo.js';
import { tactica as tacticaDe } from '../logica/manager.js';
import { abrirHoja } from '../components/Hoja.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';
import { compartir } from '../lib/share.js';

function enlaceInvitacion(codigo) {
  let origen = 'https://fotrack.vercel.app';
  try { if (window.location.origin.startsWith('http')) origen = window.location.origin; } catch { /* sin ventana */ }
  return `${origen}/#/unirse/${codigo}`;
}

function TarjetaCodigo(liga) {
  return h('section', { class: 'codigo-liga' },
    h('p', { class: 'codigo-liga__titulo' }, 'Código de invitación'),
    h('button', { class: 'codigo-liga__codigo', type: 'button', 'aria-label': `Copiar el código ${liga.codigo}`, onclick: async () => {
      try { await navigator.clipboard.writeText(liga.codigo); Toast('Código copiado.'); } catch { Toast(`El código es ${liga.codigo}`); }
    } }, liga.codigo, icon('copy', { size: 20 })),
    h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: async () => {
      const r = await compartir(`¡Únete a mi liga «${liga.nombre}» en FUTRACK! Código: ${liga.codigo}\n${enlaceInvitacion(liga.codigo)}`);
      if (r === 'copiado') Toast('Invitación copiada. ¡Pásasela a tus amigos!');
    } }, icon('share-2', { size: 18 }), 'Compartir invitación'));
}

function formulario({ titulo, campos, boton, onEnviar }) {
  return abrirHoja({
    titulo,
    contenido: ({ cerrar }) => {
      const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
      const inputs = campos.map((c) => h('input', { class: 'campo-texto', name: c.nombre, placeholder: c.placeholder, value: c.valor || '', maxlength: c.max || 30,
        autocomplete: 'off', autocapitalize: c.mayusculas ? 'characters' : 'words', required: true, 'aria-label': c.etiqueta }));
      return h('form', { class: 'form', onsubmit: async (e) => {
        e.preventDefault();
        const datos = Object.fromEntries(inputs.map((i) => [i.name, i.value.trim()]));
        aviso.textContent = '';
        try { await onEnviar(datos, cerrar); } catch (err) { aviso.textContent = err?.message || 'No se ha podido completar.'; }
      } },
      campos.map((c, i) => h('label', { class: 'form__campo' }, h('span', {}, c.etiqueta), inputs[i])),
      aviso,
      h('button', { class: 'btn btn--primario', type: 'submit' }, boton));
    },
  });
}

export async function abrirUnirse(codigo = '', onHecho) {
  const club = await api.entrenador().then((e) => e?.club || '').catch(() => '');
  formulario({
    titulo: 'Unirse con código',
    campos: [
      { nombre: 'codigo', etiqueta: 'Código de la liga', placeholder: 'A7F3KD', valor: codigo, max: 6, mayusculas: true },
      { nombre: 'equipo', etiqueta: 'Nombre de tu equipo', placeholder: 'Rayo de mi pueblo', valor: club, max: 24 },
    ],
    boton: 'Unirme a la liga',
    onEnviar: async ({ codigo: c, equipo }, cerrar) => {
      const liga = await api.unirseLiga(c, equipo);
      cerrar(); Toast(`Ya estás en «${liga.nombre}».`); onHecho?.(liga);
    },
  });
}

export function LigasScreen({ contenedor, onInicio, onRuta }) {
  async function cargar() {
    render(contenedor, LoadingState());
    let ligas;
    let club = '';
    try { [ligas, club] = await Promise.all([api.ligas(), api.entrenador().then((e) => e?.club || '').catch(() => '')]); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio })); return; }
    const crear = () => formulario({
      titulo: 'Crear liga',
      campos: [
        { nombre: 'nombre', etiqueta: 'Nombre de la liga', placeholder: 'Liga de Amigos', max: 30 },
        { nombre: 'equipo', etiqueta: 'Nombre de tu equipo', placeholder: 'Rayo de mi pueblo', valor: club, max: 24 },
      ],
      boton: 'Crear liga',
      onEnviar: async ({ nombre, equipo }, cerrar) => {
        const liga = await api.crearLiga(nombre, equipo);
        cerrar(); onRuta(`liga/${liga.id}`);
      },
    });
    render(contenedor, h('div', { class: 'pantalla pantalla--ligas' },
      TopBar({ titulo: 'Mis ligas', onVolver: onInicio }),
      ligas.length ? h('ul', { class: 'ligas' }, ligas.map((l) => h('li', {},
        h('a', { class: 'liga-card', href: `#/liga/${l.id}` },
          h('span', { class: 'liga-card__icono' }, icon('users', { size: 26 })),
          h('span', { class: 'liga-card__datos' },
            h('strong', {}, l.nombre),
            h('span', {}, `${l.equipos} ${l.equipos === 1 ? 'equipo' : 'equipos'}`),
            h('span', { class: 'liga-card__puesto' }, icon('trophy', { size: 16, className: 'icono-oro' }), l.posicion ? `${l.posicion}.º` : '—', h('span', {}, `${l.puntos} pts`))),
          icon('chevron-right', { size: 22 }))))) : h('section', { class: 'ligas-vacio' },
        icon('users', { size: 48 }), h('p', {}, 'Todavía no estás en ninguna liga. Crea una y comparte el código con tus amigos, o únete a la suya.')),
      h('button', { class: 'btn btn--primario', type: 'button', onclick: crear }, 'Crear liga'),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => abrirUnirse('', (liga) => onRuta(`liga/${liga.id}`)) }, 'Unirse con código'),
      h('p', { class: 'texto-suave texto-centro' }, 'Cada domingo a las 20:00 se juega una jornada: tu equipo de la semana contra el de otro miembro de la liga.')));
  }
  cargar();
}

const escudoDe = (e, tamano) => (e.escudo ? Escudo(e.escudo, { tamano, etiqueta: `Escudo de ${e.nombre}` }) : EscudoEquipo(e.nombre, { tamano }));

function Partido(p, { grande = false } = {}) {
  const l = p.equipos.local; const v = p.equipos.visitante;
  const tl = p.tacticas?.local; const tv = p.tacticas?.visitante;
  return h('article', { class: ['partido', grande && 'partido--grande', p.mio && 'is-mio'] },
    h('div', { class: 'partido__marcador' },
      h('div', { class: 'partido__equipo' }, escudoDe(l, grande ? 'lg' : 'sm'), h('span', {}, p.mio === 'local' ? 'Mi equipo' : l.nombre)),
      h('strong', { class: 'partido__goles', 'aria-label': `${p.golesLocal} a ${p.golesVisitante}` }, `${p.golesLocal} - ${p.golesVisitante}`),
      h('div', { class: 'partido__equipo' }, escudoDe(v, grande ? 'lg' : 'sm'), h('span', {}, p.mio === 'visitante' ? 'Mi equipo' : v.nombre))),
    grande && (tl || tv) ? h('p', { class: 'partido__tacticas' },
      h('span', {}, icon(tacticaDe(tl).icono, { size: 16 }), tacticaDe(tl).nombre), h('span', { class: 'texto-suave' }, 'vs'),
      h('span', {}, icon(tacticaDe(tv).icono, { size: 16 }), tacticaDe(tv).nombre)) : null,
    grande ? h('section', { class: 'cronica' },
      h('h3', {}, icon('list-ordered', { size: 18 }), 'Crónica'),
      h('p', {}, p.resumen),
      p.goles.length ? h('ol', { class: 'cronica__goles' }, p.goles.map((g) => h('li', {},
        icon('goal', { size: 16 }), h('span', { class: 'cronica__minuto' }, `${g.minuto}'`), h('strong', {}, g.marcador),
        h('span', {}, `Gol de ${g.autor} (${g.equipo === 'local' ? l.nombre : v.nombre})`)))) : h('p', { class: 'texto-suave' }, 'Sin goles.')) : null,
    grande && p.mvp ? h('section', { class: 'mvp' }, h('h3', {}, 'MVP del partido'),
      h('p', {}, icon('star', { size: 18, fill: true, className: 'icono-oro' }), h('strong', {}, p.mvp.nombre), p.mvp.pos ? ` · ${p.mvp.pos}${p.mvp.media ? ` · Media ${p.mvp.media}` : ''}` : '')) : null);
}

export function LigaScreen({ contenedor, id, onVolver }) {
  let pestana = 'clasificacion';
  let d = null;
  let jornadaVista = null;

  function Clasificacion() {
    return h('div', { class: 'tabla-scroll' }, h('table', { class: 'tabla' },
      h('thead', {}, h('tr', {}, ['#', 'Equipo', 'Pts', 'PJ', 'G', 'E', 'P', 'DG'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, d.clasificacion.map((x) => h('tr', { class: x.soyYo ? 'is-yo' : null },
        h('td', {}, String(x.posicion)),
        h('td', { class: 'tabla__equipo' }, EscudoEquipo(x.equipo, { tamano: 'sm' }), h('span', {}, x.soyYo ? `${x.equipo} (tú)` : x.equipo)),
        h('td', { class: 'tabla__pts' }, String(x.pts)), h('td', {}, String(x.pj)), h('td', {}, String(x.g)), h('td', {}, String(x.e)), h('td', {}, String(x.p)),
        h('td', {}, `${x.dg > 0 ? '+' : ''}${x.dg}`))))));
  }

  function Jornadas() {
    if (!d.jornadas.length) {
      return h('section', { class: 'sin-jornadas' }, icon('calendar-days', { size: 40 }),
        h('p', {}, 'La primera jornada se jugará el domingo a las 20:00. Monta tu equipo de la semana con los cromos que consigas en los retos.'));
    }
    const j = d.jornadas[jornadaVista];
    const mio = j.partidos.find((p) => p.mio);
    const resto = j.partidos.filter((p) => p !== mio);
    return h('div', { class: 'jornada' },
      h('div', { class: 'jornada__selector' },
        h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Jornada anterior', disabled: jornadaVista === 0, onclick: () => { jornadaVista -= 1; pintar(); } }, icon('chevron-left', { size: 22 })),
        h('span', {}, `Jornada ${j.numero} de ${d.jornadas[d.jornadas.length - 1].numero}`),
        h('button', { class: 'icono-btn', type: 'button', 'aria-label': 'Jornada siguiente', disabled: jornadaVista === d.jornadas.length - 1, onclick: () => { jornadaVista += 1; pintar(); } }, icon('chevron-right', { size: 22 }))),
      mio ? Partido(mio, { grande: true }) : h('p', { class: 'texto-suave texto-centro' }, j.descansa === d.miEquipo ? 'Esta jornada tu equipo descansó.' : 'Tu equipo no jugó esta jornada.'),
      resto.length ? h('h3', { class: 'jornada__titulo' }, 'Resto de la jornada') : null,
      resto.map((p) => Partido(p)),
      j.descansa && j.descansa !== d.miEquipo ? h('p', { class: 'texto-suave texto-centro' }, `Descansa: ${j.descansa}`) : null);
  }

  function pintar() {
    const tab = (clave, texto) => h('button', { class: ['tab', pestana === clave && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': pestana === clave ? 'true' : 'false', onclick: () => { pestana = clave; pintar(); } }, texto);
    render(contenedor, h('div', { class: 'pantalla pantalla--liga' },
      TopBar({ titulo: d.nombre, onVolver }),
      h('div', { class: 'tabs tabs--2', role: 'tablist' }, tab('clasificacion', 'Clasificación'), tab('jornadas', 'Jornadas')),
      pestana === 'clasificacion' ? Clasificacion() : Jornadas(),
      TarjetaCodigo(d)));
  }

  async function cargar() {
    render(contenedor, LoadingState());
    try {
      d = await api.liga(id);
      jornadaVista = Math.max(0, d.jornadas.length - 1);
      pintar();
    } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  cargar();
}
