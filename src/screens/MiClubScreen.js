// Mi club (modo mánager): escudo y nombre del club, el míster y sus habilidades. Los puntos de
// habilidad se ganan con rachas de 7 días y se quedan fijos al gastarlos. La lógica está en
// src/logica/manager.js y servicio.js; aquí solo se pinta.
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Escudo } from '../components/Escudo.js';
import { abrirHoja } from '../components/Hoja.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast } from '../components/Toast.js';
import { COLORES_CLUB, PATRONES_CLUB, TACTICAS, siglasDe, tactica } from '../logica/manager.js';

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

export function MiClubScreen({ contenedor, onVolver, onRuta }) {
  let d = null;

  function confirmarMejora(hab) {
    const actual = d.habilidades[hab.id];
    abrirHoja({
      titulo: hab.nombre,
      contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
        h('p', {}, hab.descripcion),
        h('p', {}, `Pasa del nivel ${actual} al ${actual + 1}.`),
        h('p', { class: 'texto-suave' }, icon('lock', { size: 14 }), ' Los puntos gastados no se pueden recolocar: así cada míster tiene su estilo.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
          try { d = await api.mejorarHabilidad(hab.id); cerrar(); Toast(`${hab.nombre}: nivel ${d.habilidades[hab.id]}`); pintar(); } catch (e) { Toast(e?.message || 'No se ha podido mejorar.', { tipo: 'error' }); }
        } }, icon('plus', { size: 18 }), 'Gastar 1 punto'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Mejor no')),
    });
  }

  function pintar() {
    if (!d.creado) {
      render(contenedor, h('div', { class: 'pantalla pantalla--club' },
        TopBar({ titulo: 'Mi club', onVolver }),
        h('section', { class: 'club-vacio' },
          icon('shield', { size: 56 }),
          h('h2', {}, 'Tú eres el entrenador'),
          h('p', {}, 'Ponle nombre a tu club, diseña su escudo y elige cómo juegas cada semana. Con cada racha de 7 días ganas un punto de habilidad.'),
          h('button', { class: 'btn btn--primario', type: 'button', onclick: () => abrirFormClub(d, (r) => { d = { ...d, ...r }; pintar(); }) }, 'Crear mi club'))));
      return;
    }
    const p = d.puntos;
    const hecho = (7 - p.faltan) % 7;
    render(contenedor, h('div', { class: 'pantalla pantalla--club' },
      TopBar({ titulo: 'Mi club', onVolver }),
      CabeceraClub(d, { onEditar: () => abrirFormClub(d, (r) => { d = { ...d, ...r }; pintar(); }) }),
      h('section', { class: 'puntos-hab' },
        h('div', { class: 'puntos-hab__total' }, icon('sparkle', { size: 28 }),
          h('div', {}, h('strong', {}, String(p.disponibles)), h('span', {}, p.disponibles === 1 ? 'punto por gastar' : 'puntos por gastar'))),
        h('div', { class: 'puntos-hab__racha' },
          h('span', {}, icon('flame', { size: 16 }), ` Racha: ${p.racha} ${p.racha === 1 ? 'día' : 'días'}`),
          h('span', { class: 'barra-progreso', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '7', 'aria-valuenow': String(hecho) }, h('span', { style: { width: `${(hecho / 7) * 100}%` } })),
          h('span', { class: 'texto-suave' }, `Te ${p.faltan === 1 ? 'falta 1 día' : `faltan ${p.faltan} días`} de racha para el próximo punto · ${p.ganados} ${p.ganados === 1 ? 'ganado' : 'ganados'} en total`))),
      h('h3', { class: 'seccion-titulo' }, 'Habilidades del míster'),
      h('ul', { class: 'habilidades' }, d.catalogo.map((hab) => {
        const n = d.habilidades[hab.id];
        const puede = p.disponibles > 0 && n < d.max;
        return h('li', { class: 'habilidad' },
          h('span', { class: 'habilidad__icono' }, icon(hab.icono, { size: 24 })),
          h('span', { class: 'habilidad__datos' }, h('strong', {}, hab.nombre), h('span', {}, hab.descripcion), Nivel(n, d.max)),
          h('button', { class: 'btn-icono btn-icono--mas', type: 'button', disabled: !puede, 'aria-label': `Subir ${hab.nombre}`, onclick: () => confirmarMejora(hab) }, icon('plus', { size: 20 })));
      })),
      h('h3', { class: 'seccion-titulo' }, 'Tácticas'),
      h('ul', { class: 'circulo-tacticas' }, TACTICAS.map((t) => h('li', {}, icon(t.icono, { size: 18 }), h('strong', {}, t.nombre), h('span', {}, ` gana a ${tactica(t.gana).nombre}`)))),
      h('p', { class: 'texto-suave' }, 'Presión alta y Autobús se anulan entre sí, igual que Posesión y Contraataque. La táctica se elige cada semana en tu equipo.'),
      h('button', { class: 'btn btn--primario', type: 'button', onclick: () => onRuta('equipo') }, icon('shirt', { size: 20 }), 'Preparar el equipo de la semana')));
  }

  async function cargar() {
    render(contenedor, LoadingState('Abriendo el despacho…'));
    try { d = await api.entrenador(); pintar(); } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  cargar();
}
