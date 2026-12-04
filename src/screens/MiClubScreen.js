// Mi club (modo mánager): escudo y nombre del club, el míster y sus habilidades. Los puntos de
// habilidad se ganan con aciertos, rachas y victorias en liga (4 dic) y se quedan fijos al gastarlos; cada nivel cuesta su número. La lógica está en
// src/logica/manager.js y servicio.js; aquí solo se pinta.
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Escudo } from '../components/Escudo.js';
import { abrirHoja } from '../components/Hoja.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';
import { COLORES_CLUB, PATRONES_CLUB, TACTICAS, siglasDe, tactica, efectoNivel } from '../logica/manager.js';

const NOMBRE_COLOR = {
  '#d6202a': 'rojo', '#1d4fa3': 'azul', '#0f8a3c': 'verde', '#f2c200': 'amarillo', '#111111': 'negro',
  '#ffffff': 'blanco', '#6a2c91': 'morado', '#f07a12': 'naranja', '#7ec8f2': 'celeste', '#7a1630': 'granate',
};
const NOMBRE_PATRON = { liso: 'Liso', rayas: 'Rayas', mitad: 'Mitad', banda: 'Banda', franja: 'Franja' };

export const escudoPropio = (e) => ({ siglas: siglasDe(e.club), colores: e.colores || ['#d6202a', '#ffffff'], patron: e.patron || 'liso', nombre: e.club });

/** Formulario para crear o editar el club (nombre del míster, del club, colores y patrón del escudo). */
export function abrirFormClub(ent, onGuardado) {
  const datos = { nombre: ent?.nombre || '', club: ent?.club || '', colores: [...(ent?.colores || ['#d6202a', '#ffffff'])], patron: ent?.patron || 'liso' };
  abrirHoja({
    titulo: ent?.creado ? 'Editar mi club' : 'Crea tu club',
    clase: 'hoja--club',
    contenido: ({ cerrar }) => {
      const vista = h('div', { class: 'form-club__escudo' });
      const pintarEscudo = () => vista.replaceChildren(Escudo(escudoPropio({ ...datos, club: datos.club || 'Mi club' }), { tamano: 'xl' }));
      const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
      const texto = (campo, etiqueta, placeholder) => h('label', { class: 'form__campo' }, h('span', {}, etiqueta),
        h('input', { class: 'campo-texto', value: datos[campo], placeholder, maxlength: 24, autocomplete: 'off', autocapitalize: 'words', required: true,
          oninput: (e) => { datos[campo] = e.target.value; if (campo === 'club') pintarEscudo(); } }));
      const muestras = (i) => h('div', { class: 'muestras', role: 'radiogroup', 'aria-label': i ? 'Color secundario' : 'Color principal' },
        COLORES_CLUB.map((c) => h('button', {
          type: 'button', class: ['muestra', datos.colores[i] === c && 'is-activa'], style: { '--c': c }, role: 'radio',
          'aria-checked': String(datos.colores[i] === c), 'aria-label': NOMBRE_COLOR[c],
          onclick: (e) => {
            if (datos.colores[1 - i] === c) datos.colores[1 - i] = datos.colores[i];
            datos.colores[i] = c;
            e.currentTarget.closest('form').querySelectorAll('.muestras').forEach((g, k) => g.querySelectorAll('.muestra').forEach((b) => {
              const sel = datos.colores[k] === b.style.getPropertyValue('--c').trim();
              b.classList.toggle('is-activa', sel); b.setAttribute('aria-checked', String(sel));
            }));
            pintarEscudo();
          },
        })));
      const patrones = h('div', { class: 'opciones', role: 'radiogroup', 'aria-label': 'Diseño del escudo' }, PATRONES_CLUB.map((p) => h('button', {
        type: 'button', class: ['opcion', datos.patron === p && 'is-activa'], role: 'radio', 'aria-checked': String(datos.patron === p),
        onclick: (e) => {
          datos.patron = p;
          e.currentTarget.parentElement.querySelectorAll('.opcion').forEach((b) => { const s = b.textContent === NOMBRE_PATRON[p]; b.classList.toggle('is-activa', s); b.setAttribute('aria-checked', String(s)); });
          pintarEscudo();
        },
      }, NOMBRE_PATRON[p])));
      pintarEscudo();
      return h('form', { class: 'form form-club', onsubmit: async (e) => {
        e.preventDefault();
        aviso.textContent = '';
        try { const r = await api.guardarEntrenador(datos); cerrar(); Toast(ent?.creado ? 'Club actualizado.' : `¡Bienvenido al banquillo, míster ${r.nombre}!`); onGuardado?.(r); } catch (err) { aviso.textContent = err?.message || 'No se ha podido guardar.'; }
      } },
      vista,
      texto('nombre', 'Nombre del entrenador', 'Alfonso'),
      texto('club', 'Nombre del club', 'Atlético Sant Boi'),
      h('div', { class: 'form__campo' }, h('span', {}, 'Color principal'), muestras(0)),
      h('div', { class: 'form__campo' }, h('span', {}, 'Color secundario'), muestras(1)),
      h('div', { class: 'form__campo' }, h('span', {}, 'Diseño'), patrones),
      aviso,
      h('button', { class: 'btn btn--primario', type: 'submit' }, ent?.creado ? 'Guardar cambios' : 'Fundar el club'));
    },
  });
}

/** Cabecera con el escudo propio y el míster (se usa también en el equipo de la semana). */
export function CabeceraClub(ent, { onEditar = null, onAbrir = null } = {}) {
  const cuerpo = [Escudo(escudoPropio(ent), { tamano: 'md' }),
    h('span', { class: 'cabecera-club__datos' }, h('strong', {}, ent.club), h('span', {}, `Míster ${ent.nombre}`)),
    ent.puntos.disponibles ? h('span', { class: 'cabecera-club__puntos', title: 'Puntos de habilidad por gastar' }, icon('sparkle', { size: 14 }), String(ent.puntos.disponibles)) : null];
  if (onAbrir) return h('a', { class: 'cabecera-club', href: '#/club', onclick: (e) => { e.preventDefault(); onAbrir(); } }, cuerpo, icon('chevron-right', { size: 20 }));
  return h('div', { class: 'cabecera-club' }, cuerpo,
    onEditar ? h('button', { class: 'btn-icono', type: 'button', 'aria-label': 'Editar el club', onclick: onEditar }, icon('pencil', { size: 20 })) : null);
}

function Nivel(n, max) {
  return h('span', { class: 'nivel-hab', 'aria-label': `Nivel ${n} de ${max}` }, Array.from({ length: max }, (_, i) => h('span', { class: ['nivel-hab__punto', i < n && 'is-lleno'] })));
}

export function MiClubScreen({ contenedor, onVolver, onRuta, foco = null }) {
  let d = null;

  function confirmarMejora(hab) {
    const actual = d.habilidades[hab.id];
    const coste = actual + 1;
    abrirHoja({
      titulo: hab.nombre,
      contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
        h('p', {}, hab.descripcion),
        h('p', {}, `Pasa del nivel ${actual} al ${actual + 1}. Cuesta ${coste} ${coste === 1 ? 'punto' : 'puntos'} (cada nivel cuesta su número).`),
        h('p', { class: 'texto-suave' }, icon('lock', { size: 14 }), ' Los puntos gastados no se pueden recolocar: así cada míster tiene su estilo.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
          try { d = await api.mejorarHabilidad(hab.id); cerrar(); Toast(`${hab.nombre}: nivel ${d.habilidades[hab.id]}`); pintar(); window.dispatchEvent(new Event('futrack:avisos')); } catch (e) { Toast(e?.message || 'No se ha podido mejorar.', { tipo: 'error' }); }
        } }, icon('plus', { size: 18 }), `Gastar ${coste} ${coste === 1 ? 'punto' : 'puntos'}`),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Mejor no')),
    });
  }

  // ── Estadio (4 dic): decisión del club; la primera vez cuando quieras, después solo entre temporadas ──
  function elegirEstadio(est) {
    if (est.id === d.estadio && d.estadioElegido) return;
    abrirHoja({
      titulo: `Estadio ${est.nombre.toLowerCase()}`,
      contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
        h('p', {}, est.texto),
        h('p', { class: 'texto-suave' }, icon('lock', { size: 14 }), ' Cuenta en todos tus partidos en casa, en todas tus ligas. Mientras alguna de tus ligas tenga la temporada en juego no podrás cambiarlo: un estadio no cambia de medidas a mitad de temporada.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
          try { d = { ...d, ...(await api.guardarEstadio(est.id)) }; cerrar(); Toast(`Tu estadio ahora es ${est.nombre.toLowerCase()}.`); pintar(); } catch (e) { Toast(e?.message || 'No se ha podido cambiar.', { tipo: 'error' }); }
        } }, icon('check', { size: 18 }), `Elegir campo ${est.nombre.toLowerCase()}`),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Mejor no')),
    });
  }
  function Estadio() {
    const bloqueado = d.estadioBloqueado;
    const campo = h('input', { class: 'campo-texto', type: 'text', maxlength: '40', value: d.estadioNombre || '', placeholder: `Estadio de ${d.club}`,
      'aria-label': 'Nombre del estadio', autocomplete: 'off' });
    const guardarNombre = async () => {
      try { d = { ...d, ...(await api.nombrarEstadio(campo.value)) }; Toast(d.estadioNombre ? `Tu estadio se llama ${d.estadioNombre}.` : 'Tu estadio vuelve a no tener nombre.'); pintar(); } catch (e) { Toast(e?.message || 'No se ha podido guardar el nombre.', { tipo: 'error' }); }
    };
    return h('section', { class: 'estadio' },
      h('h3', { class: 'seccion-titulo' }, 'Tu estadio'),
      h('form', { class: 'estadio__nombre', onsubmit: (ev) => { ev.preventDefault(); guardarNombre(); } },
        h('label', {}, h('span', {}, 'Nombre'), campo),
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'submit' }, icon('check', { size: 18 }), 'Guardar')),
      h('p', { class: 'texto-suave estadio__nota' }, 'Sale en la retransmisión del partido, en la ficha y en «Rival del domingo». Puedes cambiarlo cuando quieras.'),
      h('div', { class: 'estadio__opciones', role: 'radiogroup', 'aria-label': 'Medidas del estadio' }, (d.estadios || []).map((est) => {
        const activo = est.id === d.estadio;
        return h('button', {
          type: 'button', role: 'radio', 'aria-checked': String(activo), class: ['estadio__opcion', activo && 'is-activa'],
          disabled: !!bloqueado && !activo, onclick: () => elegirEstadio(est),
        }, icon(est.icono, { size: 22 }), h('strong', {}, est.nombre), h('span', {}, est.texto));
      })),
      h('p', { class: 'texto-suave estadio__nota' }, bloqueado
        ? [icon('lock', { size: 14 }), ` No puedes cambiarlo con la temporada en juego (${bloqueado.join(', ')}). Podrás cuando termine.`]
        : d.estadioElegido ? 'Puedes cambiarlo porque ninguna de tus ligas está en juego. Cuando empiece una temporada se queda fijo hasta que acabe.'
          : 'Elígelo cuando quieras. Cuando alguna de tus ligas tenga la temporada en juego se quedará fijo hasta que acabe. Mientras no lo elijas, es normal.'));
  }

  function pintar() {
    if (!d.creado) {
      render(contenedor, h('div', { class: 'pantalla pantalla--club' },
        TopBar({ titulo: 'Mi club', onVolver }),
        h('section', { class: 'club-vacio' },
          icon('shield', { size: 56 }),
          h('h2', {}, 'Tú eres el entrenador'),
          h('p', {}, 'Ponle nombre a tu club, diseña su escudo y elige cómo juegas cada semana. Ganas puntos de habilidad acertando retos, con las rachas y ganando partidos de liga.'),
          h('button', { class: 'btn btn--primario', type: 'button', onclick: () => abrirFormClub(d, (r) => { d = { ...d, ...r }; pintar(); }) }, 'Crear mi club'))));
      return;
    }
    const p = d.puntos;
    const hecho = (7 - p.faltan) % 7;
    const aciertosHechos = (7 - p.faltanAciertos) % 7;
    const de = p.desglose || {};
    const fila = (icono, texto, n) => h('li', {}, icon(icono, { size: 16 }), h('span', {}, texto), h('strong', {}, `+${n || 0}`));
    render(contenedor, h('div', { class: 'pantalla pantalla--club' },
      TopBar({ titulo: 'Mi club', onVolver }),
      CabeceraClub(d, { onEditar: () => abrirFormClub(d, (r) => { d = { ...d, ...r }; pintar(); }) }),
      h('section', { class: 'puntos-hab' },
        h('div', { class: ['puntos-hab__total', p.disponibles > 0 && 'is-disponibles'] }, icon('sparkle', { size: 28 }),
          h('div', {}, h('strong', {}, String(p.disponibles)), h('span', {}, p.disponibles === 1 ? 'punto por gastar' : 'puntos por gastar')),
          p.disponibles > 0
            ? h('a', { class: 'puntos-hab__ir', href: '#/club/habilidades', onclick: (ev) => { ev.preventDefault(); contenedor.querySelector('#habilidades')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 'Gastar', icon('chevron-down', { size: 16 }))
            : null),
        p.proximo ? h('p', { class: 'puntos-hab__proximo' }, icon(p.proximo.via === 'racha' ? 'flame' : 'target', { size: 16 }), p.proximo.texto, ' (o ganando un domingo en liga).') : null,
        h('div', { class: 'puntos-hab__racha' },
          h('span', {}, icon('target', { size: 16 }), ` Aciertos: ${aciertosHechos} de 7 para el próximo punto`),
          h('span', { class: 'barra-progreso', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '7', 'aria-valuenow': String(aciertosHechos) }, h('span', { style: { width: `${(aciertosHechos / 7) * 100}%` } }))),
        h('div', { class: 'puntos-hab__racha' },
          h('span', {}, icon('flame', { size: 16 }), ` Racha: ${p.racha} ${p.racha === 1 ? 'día' : 'días'} · +1 cada 7`),
          h('span', { class: 'barra-progreso', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '7', 'aria-valuenow': String(hecho) }, h('span', { style: { width: `${(hecho / 7) * 100}%` } }))),
        h('ul', { class: 'puntos-hab__desglose' },
          fila('target', 'Cada 7 aciertos', de.aciertos),
          fila('flame', 'Rachas de 7 días', de.racha),
          fila('trophy', 'Domingos con victoria en liga', de.victorias),
          fila('crown', 'Ligas ganadas (3 cada una)', de.titulos),
          fila('ticket', 'Quinielas acertadas (signo)', de.quinielas || 0)),
        h('p', { class: 'texto-suave puntos-hab__nota' }, `${p.ganados} ${p.ganados === 1 ? 'ganado' : 'ganados'} · ${p.gastados} ${p.gastados === 1 ? 'gastado' : 'gastados'}. Cada nivel cuesta su número: el 1 cuesta 1 punto y el 5 cuesta 5. Las victorias y las quinielas cuentan una vez por domingo aunque aciertes en varias ligas.`)),
      Estadio(),
      h('h3', { class: 'seccion-titulo', id: 'habilidades' }, 'Habilidades del míster'),
      p.disponibles > 0 ? h('p', { class: 'texto-suave' }, `Tienes ${p.disponibles} ${p.disponibles === 1 ? 'punto' : 'puntos'}: las que puedes mejorar ya van resaltadas.`) : null,
      h('ul', { class: 'habilidades' }, d.catalogo.map((hab) => {
        const n = d.habilidades[hab.id];
        const coste = n + 1;
        const puede = n < d.max && p.disponibles >= coste;
        const faltan = coste - p.disponibles;
        return h('li', { class: ['habilidad', puede && 'is-puede'] },
          h('span', { class: 'habilidad__icono' }, icon(hab.icono, { size: 24 })),
          h('span', { class: 'habilidad__datos' }, h('strong', {}, hab.nombre), h('span', {}, hab.descripcion), Nivel(n, d.max),
            n < d.max
              ? h('small', { class: ['habilidad__siguiente', puede && 'is-puede'] },
                h('b', {}, `Nivel ${coste}: `), efectoNivel(hab.id, coste),
                h('span', { class: 'habilidad__precio' }, ` · cuesta ${coste} ${coste === 1 ? 'punto' : 'puntos'}${puede ? '' : ` (te ${faltan === 1 ? 'falta 1' : `faltan ${faltan}`})`}`))
              : h('small', { class: 'habilidad__coste' }, 'Al máximo')),
          puede
            ? h('button', { class: 'btn btn--primario btn--mejorar', type: 'button', 'aria-label': `Mejorar ${hab.nombre}`, onclick: () => confirmarMejora(hab) }, icon('plus', { size: 16 }), 'Mejorar')
            : h('button', { class: 'btn-icono btn-icono--mas', type: 'button', disabled: true, 'aria-label': `Subir ${hab.nombre}` }, icon('plus', { size: 20 })));
      })),
      h('h3', { class: 'seccion-titulo' }, 'Tácticas'),
      h('ul', { class: 'circulo-tacticas' }, TACTICAS.map((t) => h('li', {}, icon(t.icono, { size: 18 }), h('strong', {}, t.nombre), h('span', {}, t.gana ? ` gana a ${tactica(t.gana).nombre}` : ': no gana ni pierde contra nadie')))),
      h('p', { class: 'texto-suave' }, 'Presión alta y Autobús se anulan entre sí, igual que Posesión y Contraataque; la Equilibrada es la opción segura. Cada domingo que juegas una táctica gana familiaridad (más encaje). La táctica se elige cada semana en tu equipo.'),
      h('button', { class: 'btn btn--primario', type: 'button', onclick: () => onRuta('equipo') }, icon('shirt', { size: 20 }), 'Preparar el equipo de la semana')));
  }

  async function cargar() {
    render(contenedor, LoadingState('Abriendo el despacho…'));
    try {
      d = await api.entrenador(); pintar();
      if (foco === 'habilidades' && d.creado) requestAnimationFrame(() => contenedor.querySelector('#habilidades')?.scrollIntoView({ block: 'start' }));
    } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  cargar();
}
