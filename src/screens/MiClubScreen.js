// Club del entrenador (modo mánager): escudo y nombre del club, el míster, sus habilidades y el estadio. Desde el 4 dic
// no es una pantalla: son piezas de las pestañas «Entrenador» y «Estadio» de Mi equipo (EquipoScreen). Los puntos de
// habilidad se ganan con aciertos, rachas, jornadas de liga y quinielas y se quedan fijos al gastarlos; cada nivel cuesta
// su número. La lógica está en src/logica/manager.js y servicio.js; aquí solo se pinta.
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { Escudo } from '../components/Escudo.js';
import { abrirHoja } from '../components/Hoja.js';
import { Toast } from '../components/Toast.js';
import { SubirEscudo } from '../components/SubirEscudo.js';
import { NotaInmediata, ExplicacionHabilidad, CajaMaestria, GUIA_HABILIDADES } from '../components/GuiaHabilidades.js';
import { RetratoMister, abrirEditorAvatar, escudoDeEntrenador } from '../components/AvatarEntrenador.js';
import { COLORES_CLUB, PATRONES_CLUB, siglasDe, efectoNivel, JORNADAS_POR_PUNTO } from '../logica/manager.js';

const NOMBRE_COLOR = {
  '#d6202a': 'rojo', '#1d4fa3': 'azul', '#0f8a3c': 'verde', '#f2c200': 'amarillo', '#111111': 'negro',
  '#ffffff': 'blanco', '#6a2c91': 'morado', '#f07a12': 'naranja', '#7ec8f2': 'celeste', '#7a1630': 'granate',
};
const NOMBRE_PATRON = { liso: 'Liso', rayas: 'Rayas', mitad: 'Mitad', banda: 'Banda', franja: 'Franja' };

// `escudoUrl` (5 dic): imagen subida por el jugador; si no hay o no carga, el escudo dibujado con sus colores
export const escudoPropio = (e) => ({ siglas: siglasDe(e.club), colores: e.colores || ['#d6202a', '#ffffff'], patron: e.patron || 'liso', nombre: e.club, url: e.escudoUrl || null });

/** Formulario para crear o editar el club (nombre del míster, del club, colores y patrón del escudo). */
export function abrirFormClub(ent, onGuardado) {
  const datos = { nombre: ent?.nombre || '', club: ent?.club || '', colores: [...(ent?.colores || ['#d6202a', '#ffffff'])], patron: ent?.patron || 'liso' };
  let imagen; // undefined = sin cambios · null = quitarla · data URL = nueva
  abrirHoja({
    titulo: ent?.creado ? (ent.nombre ? 'Editar mi club' : 'Tu club') : 'Crea tu club',
    clase: 'hoja--club',
    contenido: ({ cerrar }) => {
      const vista = h('div', { class: 'form-club__escudo' });
      const pintarEscudo = () => vista.replaceChildren(Escudo(escudoPropio({ ...datos, club: datos.club || 'Mi club', escudoUrl: imagen === undefined ? ent?.escudoUrl : imagen }), { tamano: 'xl' }));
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
        try { let r = await api.guardarEntrenador(datos); if (imagen !== undefined) r = await api.escudoClub(imagen); cerrar(); Toast(ent?.creado ? 'Club actualizado.' : `¡Bienvenido al banquillo, míster ${r.nombre}!`); onGuardado?.(r); } catch (err) { aviso.textContent = err?.message || 'No se ha podido guardar.'; }
      } },
      vista,
      ent?.creado && !ent.nombre ? h('p', { class: 'texto-suave' }, 'Tu club ya juega en tus ligas con este nombre. Solo falta el nombre de tu míster; si quieres, cambia también los colores o sube tu escudo.') : null,
      texto('nombre', 'Nombre del entrenador', 'Cómo te llamarán en el banquillo'),
      texto('club', 'Nombre del club', 'Rayo de mi pueblo'),
      h('div', { class: 'form__campo' }, h('span', {}, 'Color principal'), muestras(0)),
      h('div', { class: 'form__campo' }, h('span', {}, 'Color secundario'), muestras(1)),
      h('div', { class: 'form__campo' }, h('span', {}, 'Diseño'), patrones),
      h('div', { class: 'form__campo' }, h('span', {}, 'O sube tu propio escudo'),
        SubirEscudo({ actual: ent?.escudoUrl || null, onCambio: (v) => { imagen = v; pintarEscudo(); } }),
        h('small', { class: 'texto-suave' }, 'Con imagen, los colores de arriba siguen siendo los de tu camiseta y del escudo de reserva.')),
      aviso,
      h('button', { class: 'btn btn--primario', type: 'submit' }, ent?.creado ? 'Guardar cambios' : 'Fundar el club'));
    },
  });
}

/** Cabecera con el escudo propio y el míster (se usa también en el equipo de la semana). */
export function CabeceraClub(ent, { onEditar = null, onAbrir = null } = {}) {
  const cuerpo = [Escudo(escudoPropio(ent), { tamano: 'md' }),
    h('span', { class: 'cabecera-club__datos' }, h('strong', {}, ent.club), h('span', {}, ent.nombre ? `Míster ${ent.nombre}` : 'Ponle nombre a tu míster')),
    (ent.avatar || ent.avatarDefecto) && onAbrir ? RetratoMister(ent.avatar || ent.avatarDefecto, { escudo: escudoDeEntrenador(ent), nombre: ent.nombre, tamano: 'md', etiqueta: ent.nombre ? `Míster ${ent.nombre}` : 'Tu míster' }) : null, // en Entrenador ya sale en TarjetaMister
    ent.puntos?.disponibles ? h('span', { class: 'cabecera-club__puntos', title: 'Puntos de habilidad por gastar' }, icon('star', { size: 14, fill: true }), h('b', {}, String(ent.puntos.disponibles)), h('small', {}, ent.puntos.disponibles === 1 ? 'punto' : 'puntos')) : null];
  if (onAbrir) return h('a', { class: 'cabecera-club', href: '#/equipo/entrenador', onclick: (e) => { e.preventDefault(); onAbrir(); } }, cuerpo, icon('chevron-right', { size: 20 }));
  return h('div', { class: 'cabecera-club' }, cuerpo,
    onEditar ? h('button', { class: 'btn-icono', type: 'button', 'aria-label': 'Editar el club', onclick: onEditar }, icon('pencil', { size: 20 })) : null);
}

function Nivel(n, max) {
  return h('span', { class: 'nivel-hab', 'aria-label': `Nivel ${n} de ${max}` }, Array.from({ length: max }, (_, i) => h('span', { class: ['nivel-hab__punto', i < n && 'is-lleno'] })));
}

/**
 * Pestañas «Entrenador» y «Estadio» de Mi equipo (4 dic, a petición del usuario: antes era la pantalla «Mi club»).
 * `dc` = respuesta de api.entrenador(); `actualizar(parcial)` la mezcla y repinta (y recarga lo que dependa de ella).
 */
export function confirmarMejora(dc, hab, actualizar) {
  const actual = dc.habilidades[hab.id];
  const coste = actual + 1;
  abrirHoja({
    titulo: hab.nombre,
    contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
      h('p', {}, hab.descripcion),
      h('p', {}, `Pasa del nivel ${actual} al ${actual + 1}. Cuesta ${coste} ${coste === 1 ? 'punto' : 'puntos'} (cada nivel cuesta su número).`),
      coste === dc.max ? maestriaDeHab(dc, hab) : null,
      NotaInmediata(),
      h('p', { class: 'texto-suave' }, icon('lock', { size: 14 }), ' Los puntos gastados no se pueden recolocar: así cada míster tiene su estilo.'),
      h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
        try { const r = await api.mejorarHabilidad(hab.id); cerrar(); Toast(r.habilidades.maestria === hab.id && dc.habilidades.maestria !== hab.id ? `¡Maestría en ${hab.nombre}!` : `${hab.nombre}: nivel ${r.habilidades[hab.id]}`); actualizar(r); window.dispatchEvent(new Event('futrack:avisos')); } catch (e) { Toast(e?.message || 'No se ha podido mejorar.', { tipo: 'error' }); }
      } }, icon('plus', { size: 18 }), `Gastar ${coste} ${coste === 1 ? 'punto' : 'puntos'}`),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Mejor no')),
  });
}

/** Sin club todavía: invitación a crearlo (`que` = lo que se desbloquea en esa pestaña). */
export function SinClub(dc, actualizar, que = 'Ponle nombre a tu club, diseña su escudo y elige cómo juegas cada semana. Ganas puntos de habilidad acertando retos, con las rachas y jugando jornadas de liga.') {
  return h('section', { class: 'club-vacio' },
    Ilustrado(null, 88, { dibujo: 'libreta', clase: 'vacio__img' }),
    h('h2', {}, 'Tú eres el entrenador'),
    h('p', {}, que),
    h('button', { class: 'btn btn--primario', type: 'button', onclick: () => abrirFormClub(dc, (r) => actualizar(r)) }, 'Crear mi club'));
}

/** Caja de la maestría de una habilidad con lo que ya tiene este míster. */
const maestriaDeHab = (dc, hab) => CajaMaestria(hab.id, dc.habilidades.maestria || null, dc.catalogo.find((x) => x.id === dc.habilidades.maestria)?.nombre);

/** Cabecera del club con editar (pestaña Entrenador). */
export function CabeceraEditable(dc, actualizar) {
  return CabeceraClub(dc, { onEditar: () => abrirFormClub(dc, (r) => actualizar(r)) });
}

/** Tu míster (5 dic): el avatar del entrenador y el botón para hacerlo o cambiarlo. */
export function TarjetaMister(dc, actualizar) {
  const editar = () => abrirEditorAvatar(dc, (r) => actualizar(r));
  return h('section', { class: ['tarjeta-mister', !dc.avatar && 'is-vacia'] },
    dc.avatar || dc.avatarDefecto ? RetratoMister(dc.avatar || dc.avatarDefecto, { escudo: escudoDeEntrenador(dc), nombre: dc.nombre, tamano: 'lg', etiqueta: dc.nombre ? `Míster ${dc.nombre}` : 'Tu míster' })
      : h('span', { class: 'tarjeta-mister__hueco', 'aria-hidden': 'true' }, icon('user', { size: 40 })),
    h('span', { class: 'tarjeta-mister__texto' },
      h('strong', {}, dc.avatar && dc.nombre ? `Míster ${dc.nombre}` : 'Ponle cara a tu míster'),
      h('small', {}, dc.avatar ? 'Así te ven en la clasificación de tus ligas.' : dc.avatarDefecto ? 'De momento llevas uno por defecto con tu escudo. Elige piel, cara, peinado, barba y ropa.' : 'Elige piel, cara, peinado, barba y la ropa con los colores que quieras.')),
    h('button', { class: ['btn', 'btn--compacto', dc.avatar ? 'btn--secundario' : 'btn--primario'], type: 'button', onclick: editar },
      icon(dc.avatar ? 'pencil' : 'plus', { size: 16 }), dc.avatar ? 'Cambiar' : 'Crear'));
}

const fechaLarga = (f) => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const NOMBRE_CORTO_HAB = { vestuario: 'Vestuario', quimica: 'Coordinación', contra: 'Contra', libreta: 'Libreta', fisico: 'Físico' };
// Dibujo de cada habilidad (13 dic, diseño de Mi equipo)
const IconoHabilidad = (hab, tam) => Ilustrado(null, tam, { dibujo: `hab-${hab.id}` });
const Estrellas = (n, max) => h('span', { class: 'estrellas-hab', 'aria-label': `Nivel ${n} de ${max}` },
  Array.from({ length: max }, (_, i) => h('span', { class: ['estrellas-hab__e', i < n && 'is-llena'] }, icon('star', { size: 11, fill: i < n }))));
function abrirHabilidad(dc, hab, actualizar) {
  const n = dc.habilidades[hab.id]; const coste = n + 1; const p = dc.puntos;
  const puede = n < dc.max && p.disponibles >= coste;
  abrirHoja({
    titulo: hab.nombre,
    contenido: ({ cerrar }) => h('div', { class: 'confirmar habilidad-hoja' },
      h('div', { class: 'habilidad-hoja__cab' }, IconoHabilidad(hab, 56), h('span', {}, Nivel(n, dc.max), h('small', {}, `Nivel ${n} de ${dc.max}`))),
      ExplicacionHabilidad(hab.id, n, dc.max, maestriaDeHab(dc, hab)),
      puede ? h('button', { class: 'btn btn--primario', type: 'button', onclick: () => { cerrar(); confirmarMejora(dc, hab, actualizar); } }, icon('plus', { size: 18 }), `Mejorar · ${coste} ${coste === 1 ? 'punto' : 'puntos'}`)
        : n < dc.max ? h('p', { class: 'texto-suave' }, icon('lock', { size: 14 }), ` Te ${coste - p.disponibles === 1 ? 'falta 1 punto' : `faltan ${coste - p.disponibles} puntos`}.`) : null),
  });
}
/** Todas las habilidades con su resumen (22 dic); tocar una abre su explicación completa. */
function abrirGuia(dc, actualizar) {
  abrirHoja({
    titulo: '¿Qué hace cada habilidad?',
    contenido: ({ cerrar }) => h('div', { class: 'guia-lista' },
      h('p', { class: 'texto-suave' }, 'Cuentan en todos tus partidos de liga y de copa. Toca una para ver sus beneficios y lo que da cada nivel. La primera que lleves al nivel 5 será tu maestría y te dará un premio extra: solo puedes tener una.'),
      NotaInmediata(),
      h('ul', {}, dc.catalogo.map((hab) => h('li', {}, h('button', { type: 'button', onclick: () => { cerrar(); abrirHabilidad(dc, hab, actualizar); } },
        IconoHabilidad(hab, 34), h('span', {}, h('strong', {}, hab.nombre), h('small', {}, GUIA_HABILIDADES[hab.id].resumen)), icon('chevron-right', { size: 18 })))))),
  });
}
function abrirMejorar(dc, actualizar) {
  const p = dc.puntos;
  abrirHoja({
    titulo: 'Mejorar habilidades',
    contenido: ({ cerrar }) => h('div', { class: 'habilidades-mejorar' },
      h('p', { class: 'texto-suave' }, `Tienes ${p.disponibles} ${p.disponibles === 1 ? 'punto' : 'puntos'}. Cada nivel cuesta su número: el 1 cuesta 1 punto y el 5 cuesta 5.`),
      NotaInmediata(),
      h('ul', { class: 'habilidades' }, dc.catalogo.map((hab) => {
        const n = dc.habilidades[hab.id]; const coste = n + 1; const puede = n < dc.max && p.disponibles >= coste;
        return h('li', { class: ['habilidad', puede && 'is-puede'] },
          h('span', { class: 'habilidad__icono' }, IconoHabilidad(hab, 34)),
          h('span', { class: 'habilidad__datos' }, h('strong', {}, hab.nombre), Nivel(n, dc.max),
            n < dc.max ? h('small', { class: ['habilidad__siguiente', puede && 'is-puede'] }, h('b', {}, `Nivel ${coste}: `), efectoNivel(hab.id, coste),
              h('span', { class: 'habilidad__precio' }, ` · ${coste} ${coste === 1 ? 'punto' : 'puntos'}`)) : h('small', { class: 'habilidad__coste' }, 'Al máximo')),
          puede ? h('button', { class: 'btn btn--primario btn--mejorar', type: 'button', 'aria-label': `Mejorar ${hab.nombre}`, onclick: () => { cerrar(); confirmarMejora(dc, hab, actualizar); } }, icon('plus', { size: 16 }), 'Mejorar') : null);
      }))),
  });
}

/** Redistribución gratis (22 dic): devuelve todos los puntos gastados, una vez y hasta una fecha. */
function abrirRedistribuir(dc, actualizar) {
  const n = dc.puntos.gastados;
  abrirHoja({
    titulo: 'Redistribuir puntos',
    contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
      h('p', {}, `Todas tus habilidades vuelven a cero y recuperas ${n === 1 ? 'el punto gastado' : `los ${n} puntos gastados`} para repartirlos como quieras.`),
      h('p', { class: 'texto-suave' }, 'Es gratis, pero solo una vez. Acuérdate de volver a gastarlos antes del próximo partido: sin repartir no cuentan.'),
      h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        try { const r = await api.redistribuirHabilidades(); cerrar(); Toast(`Tienes ${r.puntos.disponibles} puntos para repartir`); actualizar(r); window.dispatchEvent(new Event('futrack:avisos')); } catch (e) { b.disabled = false; Toast(e?.message || 'No se ha podido redistribuir.', { tipo: 'error' }); }
      } }, icon('repeat', { size: 18 }), 'Recuperar mis puntos'),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Dejarlo como está')),
  });
}

/** Habilidades del míster (rejilla, 13 dic) y puntos de habilidad (cuántos, cómo se ganan). */
export function PuntosYHabilidades(dc, actualizar, contenedor) {
  const p = dc.puntos;
  const hecho = (7 - p.faltan) % 7;
  const aciertosHechos = (7 - p.faltanAciertos) % 7;
  const jornadasHechas = (p.jornadas || 0) % JORNADAS_POR_PUNTO;
  const de = p.desglose || {};
  const fila = (icono, texto, n) => h('li', {}, icon(icono, { size: 16 }), h('span', {}, texto), h('strong', {}, `+${n || 0}`));
  const mejorables = dc.catalogo.filter((hab) => dc.habilidades[hab.id] < dc.max && p.disponibles >= dc.habilidades[hab.id] + 1);
  return [
    h('h3', { class: 'seccion-titulo seccion-titulo--icono', id: 'habilidades' }, icon('star', { size: 22, fill: true, className: 'seccion-titulo__estrella' }), 'Habilidades del míster'),
    h('ul', { class: 'habilidades-rejilla' }, dc.catalogo.map((hab) => {
      const n = dc.habilidades[hab.id];
      return h('li', {}, h('button', { type: 'button', class: ['habilidad-ficha', mejorables.includes(hab) && 'is-puede', dc.habilidades.maestria === hab.id && 'is-maestria'], onclick: () => abrirHabilidad(dc, hab, actualizar), 'aria-label': `${hab.nombre}, nivel ${n} de ${dc.max}${dc.habilidades.maestria === hab.id ? ', tu maestría' : ''}` },
        dc.habilidades.maestria === hab.id ? h('span', { class: 'habilidad-ficha__corona', 'aria-hidden': 'true' }, icon('crown', { size: 14 }), 'Maestría') : null,
        IconoHabilidad(hab, 48), h('span', { class: 'habilidad-ficha__texto' }, h('strong', {}, NOMBRE_CORTO_HAB[hab.id] || hab.nombre), Estrellas(n, dc.max))));
    })),
    mejorables.length ? h('button', { class: 'btn btn--primario habilidades__mejorar', type: 'button', onclick: () => abrirMejorar(dc, actualizar) }, `Mejorar · ${p.disponibles} ${p.disponibles === 1 ? 'punto' : 'puntos'}`)
      : h('p', { class: 'texto-suave habilidades__nota' }, p.disponibles ? `Tienes ${p.disponibles} ${p.disponibles === 1 ? 'punto' : 'puntos'}, pero no llegan para el siguiente nivel de ninguna.` : 'Toca una habilidad para ver qué hace y cuánto cuesta subirla.'),
    h('button', { class: 'enlace habilidades__guia', type: 'button', onclick: () => abrirGuia(dc, actualizar) }, icon('circle-help', { size: 16 }), '¿Qué hace cada una?'),
    dc.redistribuir ? h('div', { class: 'redistribuir' },
      h('span', {}, h('strong', {}, '¿Quieres cambiar de camino?'), h('small', {}, `Puedes recuperar gratis tus puntos y repartirlos otra vez, por ejemplo para ir a por una maestría. Una sola vez, hasta el ${fechaLarga(dc.redistribuir.hasta)}.`)),
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => abrirRedistribuir(dc, actualizar) }, 'Redistribuir')) : null,
    h('h3', { class: 'seccion-titulo seccion-titulo--icono' }, Ilustrado('sparkle', 26, { clase: 'seccion-titulo__img' }), 'Puntos de habilidad'),
    h('section', { class: 'puntos-hab' },
      h('div', { class: ['puntos-hab__total', p.disponibles > 0 && 'is-disponibles'] }, Ilustrado('sparkle', 28),
        h('div', {}, h('strong', {}, String(p.disponibles)), h('span', {}, p.disponibles === 1 ? 'punto por gastar' : 'puntos por gastar'))),
      p.proximo ? h('p', { class: 'puntos-hab__proximo' }, icon(p.proximo.via === 'racha' ? 'flame' : 'target', { size: 16 }), p.proximo.texto, '.') : null,
      h('div', { class: 'puntos-hab__racha' },
        h('span', {}, icon('target', { size: 16 }), ` Aciertos: ${aciertosHechos} de 7 para el próximo punto`),
        h('span', { class: 'barra-progreso', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '7', 'aria-valuenow': String(aciertosHechos) }, h('span', { style: { width: `${(aciertosHechos / 7) * 100}%` } }))),
      h('div', { class: 'puntos-hab__racha' },
        h('span', {}, Ilustrado('flame', 16), ` Racha: ${p.racha} ${p.racha === 1 ? 'día' : 'días'} · +1 cada 7`),
        h('span', { class: 'barra-progreso', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '7', 'aria-valuenow': String(hecho) }, h('span', { style: { width: `${(hecho / 7) * 100}%` } }))),
      h('div', { class: 'puntos-hab__racha' },
        h('span', {}, icon('calendar-days', { size: 16 }), ` Jornadas de liga: ${jornadasHechas} de ${JORNADAS_POR_PUNTO} para otro punto`),
        h('span', { class: 'barra-progreso', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(JORNADAS_POR_PUNTO), 'aria-valuenow': String(jornadasHechas) }, h('span', { style: { width: `${(jornadasHechas / JORNADAS_POR_PUNTO) * 100}%` } }))),
      h('ul', { class: 'puntos-hab__desglose' },
        fila('target', 'Cada 7 aciertos (Leyenda cuenta doble)', de.aciertos),
        fila('flame', 'Rachas de 7 días', de.racha),
        fila('calendar-days', `Cada ${JORNADAS_POR_PUNTO} jornadas de liga, ganes o pierdas`, de.jornadas),
        de.victorias ? fila('trophy', 'Victorias en liga hasta el 20 de diciembre', de.victorias) : null,
        fila('crown', 'Ligas ganadas (3 cada una)', de.titulos),
        fila('ticket', 'Quinielas acertadas (signo)', de.quinielas || 0)),
      h('p', { class: 'texto-suave puntos-hab__nota' }, `${p.ganados} ${p.ganados === 1 ? 'ganado' : 'ganados'} · ${p.gastados} ${p.gastados === 1 ? 'gastado' : 'gastados'}. Las jornadas y las quinielas cuentan una vez por domingo aunque estés en varias ligas; la jornada en la que descansas también cuenta. Los puntos gastados no se recolocan.`)),
  ];
}

// ── Estadio (4 dic): decisión del club; la primera vez cuando quieras, después solo entre temporadas ──
function elegirEstadio(dc, est, actualizar) {
  if (est.id === dc.estadio && dc.estadioElegido) return;
  abrirHoja({
    titulo: `Estadio ${est.nombre.toLowerCase()}`,
    contenido: ({ cerrar }) => h('div', { class: 'confirmar' },
      h('p', {}, est.texto),
      h('p', { class: 'texto-suave' }, icon('lock', { size: 14 }), ' Cuenta en todos tus partidos en casa, en todas tus ligas. Mientras alguna de tus ligas tenga la temporada en juego no podrás cambiarlo: un estadio no cambia de medidas a mitad de temporada.'),
      h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
        try { actualizar(await api.guardarEstadio(est.id)); cerrar(); Toast(`Tu estadio ahora es ${est.nombre.toLowerCase()}.`); } catch (e) { Toast(e?.message || 'No se ha podido cambiar.', { tipo: 'error' }); }
      } }, icon('check', { size: 18 }), `Elegir campo ${est.nombre.toLowerCase()}`),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar }, 'Mejor no')),
  });
}
/** Nombre y medidas del estadio (pestaña Estadio; diseño del 13 dic: cabecera con el estadio y minicampos). */
function editarNombreEstadio(dc, actualizar) {
  abrirHoja({
    titulo: 'Nombre del estadio',
    contenido: ({ cerrar }) => {
      const campo = h('input', { class: 'campo-texto', type: 'text', maxlength: '40', value: dc.estadioNombre || '', placeholder: `Estadio de ${dc.club}`, 'aria-label': 'Nombre del estadio', autocomplete: 'off' });
      requestAnimationFrame(() => campo.focus());
      return h('form', { class: 'confirmar', onsubmit: async (ev) => {
        ev.preventDefault();
        try { const r = await api.nombrarEstadio(campo.value); cerrar(); actualizar(r); Toast(r.estadioNombre ? `Tu estadio se llama ${r.estadioNombre}.` : 'Tu estadio vuelve a no tener nombre.'); } catch (e) { Toast(e?.message || 'No se ha podido guardar el nombre.', { tipo: 'error' }); }
      } },
      h('p', { class: 'texto-suave' }, 'Sale en la retransmisión del partido, en la ficha y en «Rival del domingo». Puedes cambiarlo cuando quieras.'),
      campo,
      h('button', { class: 'btn btn--primario', type: 'submit' }, icon('check', { size: 18 }), 'Guardar'));
    },
  });
}
const CORTO_ESTADIO = { ancho: 'Ayuda a posesión y contraataque', normal: 'Sin efectos', estrecho: 'Ayuda a presión y autobús' };
export function EstadioClub(dc, actualizar) {
  const bloqueado = dc.estadioBloqueado;
  const nombre = dc.estadioNombre || `Estadio de ${dc.club}`;
  return h('section', { class: 'estadio' },
    h('div', { class: 'estadio__hero' },
      h('img', { class: 'estadio__hero-img', src: '/iconos/estadio-hero.webp', alt: '', loading: 'lazy', decoding: 'async' }),
      h('button', { class: 'estadio__rotulo', type: 'button', onclick: () => editarNombreEstadio(dc, actualizar), 'aria-label': `${nombre}. Cambiar el nombre` },
        h('strong', {}, nombre), h('span', { class: 'estadio__lapiz' }, icon('pencil', { size: 16 })))),
    h('p', { class: 'texto-suave estadio__nota estadio__nota--centro' }, 'Sale en el directo, en la ficha del partido y en el rival del domingo.'),
    h('h3', { class: 'seccion-titulo' }, 'Medidas del campo'),
    h('div', { class: 'estadio__opciones', role: 'radiogroup', 'aria-label': 'Medidas del estadio' }, (dc.estadios || []).map((est) => {
      const activo = est.id === dc.estadio;
      return h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(activo), class: ['estadio__opcion', activo && 'is-activa'], title: est.texto,
        disabled: !!bloqueado && !activo, onclick: () => elegirEstadio(dc, est, actualizar),
      }, activo ? h('span', { class: 'estadio__check', 'aria-hidden': 'true' }, icon('check', { size: 14 })) : null,
      h('span', { class: `minicampo minicampo--${est.id}`, 'aria-hidden': 'true' }, h('i', { class: 'minicampo__medio' }), h('i', { class: 'minicampo__area is-izq' }), h('i', { class: 'minicampo__area is-der' })),
      h('strong', {}, est.nombre), h('span', {}, CORTO_ESTADIO[est.id] || est.texto));
    })),
    h('p', { class: 'estadio__candado' }, icon('lock', { size: 16 }), h('span', {}, bloqueado
      ? `No puedes cambiar las medidas con la temporada en juego (${bloqueado.join(', ')}). Podrás cuando termine.`
      : dc.estadioElegido ? 'En temporada, las medidas quedan fijas hasta que acabe la liga. Ahora puedes cambiarlas.'
        : 'Elígelas cuando quieras: en temporada quedan fijas hasta que acabe la liga. Mientras no elijas, es normal.')));
}
