// Modo carrera (7 dic, a petición del usuario). Desde el 28 dic, dos zonas con tres pestañas cada una, para no mezclar lo
// del jugador con lo del club: «Mi jugador» (#/carrera/partido|entrenar|trayectoria) y «El club»
// (#/carrera/equipo|liga|plantilla). #/carrera abre la que toca (`vistaInicial`), #/carrera/directo es el partido en juego
// y #/carrera/unirse/<CODIGO>, la invitación. Lógica en logica/carrera.js y en las acciones `carrera*` de servicio.js.
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { Medalla, abrirMedalla } from '../components/Medalla.js';
import { TopBar } from '../components/TopBar.js';
import { Escudo } from '../components/Escudo.js';
import { abrirHoja } from '../components/Hoja.js';
import { Toast } from '../components/Toast.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { IconoNivel } from '../components/Sello.js';
import { RetratoMister, abrirEditorAvatar } from '../components/AvatarEntrenador.js';
import { SubirEscudo } from '../components/SubirEscudo.js';
import { compartir } from '../lib/share.js';
import { prepararAudio } from '../lib/sonidos.js';
import { prepararNarrador, narrar, narrarGol, jugadaMarcador, ocasionDe, ocasionPrincipal, narrarOcasion, narrarIntro, finalApretado, narrarUltimo } from '../lib/narrador.js';
import { COLORES_CLUB, PATRONES_CLUB, siglasDe } from '../logica/manager.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { AvisosPush } from '../components/AvisosPush.js';
import { abrirAjustes } from '../components/Ajustes.js';
import { abrirPartido, eventosDe, filaHecho, estadioYClima } from '../components/Partido.js';
import { PLAN_B_CUANDO, PLAN_B_MINUTOS } from '../logica/manager.js';
import { TACTICAS_CARRERA as TACTICAS } from '../logica/carreraLiga.js';
import {
  POSICIONES, NOMBRE_POSICION, PIES, NOMBRE_PIE, ATRIBUTOS, NOMBRE_ATRIBUTO, TEXTO_ATRIBUTO, PESOS, MAX_PLANTILLA,
  ROPA_FUTBOLISTA, avatarFutbolistaPorDefecto, SECUNDARIAS, LINEA, SEGUNDA, mediaEnSitio,
} from '../logica/carrera.js';
import { primeraFecha, inicioJornada, FORMACIONES_11, ROLES_11, JORNADAS, NIVELES_RIVAL, DIA_PARTIDO_NOMBRE, ESPECIAL_DE, UMBRAL_ESPECIAL, REFUERZO_RIVAL } from '../logica/carreraLiga.js';
import { EFECTOS } from '../logica/especiales.js';
import { conLimite, esperaSondeo, alVolver } from '../lib/sondeo.js';
import { PlacaEspecial } from '../components/PlacaEspecial.js';
import { HUECOS, PESO_PREMIO } from '../logica/carreraHabilidades.js';
import { factorProgreso, costeSubir, atributosDe as atributosFutbolista, mediaDe as mediaFutbolista, costeReparto, gastoReparto, repartoAuto, PUNTOS_REPARTO, MAX_REPARTO } from '../logica/carrera.js';
import { TIPOS as TIPOS_MOMENTO, tiposDe, CICLO_AMARILLAS } from '../logica/carreraMomentos.js';
import { PAISES, NIVELES_SELECCION, VENTANAS, JORNADAS_EVALUADAS, MIN_PARTIDOS, FACTOR_ENTRENO, EXPERIENCIA_ESPECIALIDAD, DESCUENTO_ESPECIALIDAD, BONO_DIVISION } from '../logica/carreraSeleccion.js';

const NOMBRE_PATRON = { liso: 'Liso', rayas: 'Rayas', mitad: 'Mitad', banda: 'Banda', franja: 'Franja' };
const enlaceInvitacion = (codigo) => `${window.location.origin}/#/carrera/unirse/${codigo}`;
const fechaCorta = (f) => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }).replace('.', '');
// Iconos ilustrados de los atributos (8 dic, hoja del usuario): blancos con transparencia, pintados del color del texto con una máscara
const iconoAtributo = (a, tam = 22) => h('span', { class: 'icono-atributo', 'aria-hidden': 'true', style: { width: `${tam}px`, height: `${tam}px`, '--img': `url(/iconos/atributos/${a}.webp)` } });
const chipPos = (p) => h('span', { class: ['pos-chip', `is-${(LINEA[p] || 'MC').toLowerCase()}`] }, p);
const fechaPartido = (f) => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }).replace(/\./g, '');
// Hora de una jornada (casi siempre las 21:00; alguna se ha cambiado a mano)
const horaJornada = (fecha, numero) => new Date(inicioJornada(fecha, numero)).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
const tacticaNombre = (id) => TACTICAS.find((t) => t.id === id)?.nombre || 'Equilibrada';
const retrato = (f, escudo, tamano = 'md') => RetratoMister(f.avatar || avatarFutbolistaPorDefecto(f.nombre, escudo?.colores), { escudo, nombre: f.nombre, tamano, etiqueta: `Cara de ${f.nombre}` });

// Forma de la semana (17 dic): colores de rojo a verde y un nombre para cada valor
const signo = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const claseForma = (n) => (n <= -2 ? 'muy-mala' : n === -1 ? 'mala' : n === 0 ? 'normal' : n === 1 ? 'buena' : n === 2 ? 'muy-buena' : 'top');
const NOMBRE_FORMA = { 'muy-mala': 'Muy mala', mala: 'Mala', normal: 'Normal', buena: 'Buena', 'muy-buena': 'Muy buena', top: 'En racha' };
function ChapaForma(n, { corta = false, grande = false } = {}) {
  const c = claseForma(n);
  return h('span', { class: ['chapa-forma', `forma--${c}`, grande && 'chapa-forma--grande'], title: `Forma de la semana: ${signo(n)} (${NOMBRE_FORMA[c].toLowerCase()})` },
    h('b', {}, signo(n)), corta ? null : h('span', {}, NOMBRE_FORMA[c]));
}

// Las dos zonas y sus pestañas (28 dic, diseño del usuario)
const ZONAS = {
  jugador: [['partido', 'Partido'], ['entrenar', 'Entrenar'], ['trayectoria', 'Trayectoria']],
  club: [['equipo', 'Equipo'], ['liga', 'Liga'], ['plantilla', 'Plantilla']],
};
const VISTAS = Object.values(ZONAS).flat().map(([id]) => id);
const zonaDe = (vista) => (ZONAS.club.some(([id]) => id === vista) ? 'club' : 'jugador');
const VISTA_ANTIGUA = { futbolista: 'entrenar' }; // enlaces de antes del 28 dic
const diaMadrid = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });

export function CarreraScreen({ contenedor, vista = null, codigo = null, onVolver, onRuta }) {
  let d = null;
  let vivo = null; // directo del partido del club
  let sondeo = null;
  const ultimaVista = {}; // última pestaña abierta de cada zona
  const abiertos = new Set(); // bloques plegables que el jugador ha abierto (se conserva entre repintados)
  let pestanaLiga = null; // pestaña de la liga (Clasificación · Jornada · Calendario)
  let jornadaVista = null; // jornada elegida en la pestaña Jornada (null = la actual)
  let sondeoLiga = null;
  let pidiendoLiga = false;
  const narrados = new Set(); // partidos (por su inicio) en los que ya habló el narrador
  let enVivo = null; // inicio del partido que se está viendo en directo
  const finalizados = new Set(); // partidos en los que ya sonó el final (solo si se estaba viendo en directo)
  const golesVistos = new Map(); // inicio del partido → goles ya vistos (el narrador canta solo los nuevos)
  const ocasionesVistas = new Map(); // inicio del partido → paradas y palos ya vistos (14 dic)
  const ultimos = new Set(); // inicio del partido → frase de los últimos minutos ya dicha (21 dic)
  // Cuenta atrás de la liga (17 dic): el directo abre 2 min antes; un reloj por segundo y la intro del narrador a falta de 12 s
  const PREVIA_DIRECTO_MS = 2 * 60000;
  const INTRO_ANTES = 12000;
  let tic = null;
  let aDirecto = null; // temporizador de «Tu partido» → directo al empezar la cuenta atrás
  const introducidos = new Set();

  async function cargar() {
    if (!d) render(contenedor, h('div', { class: 'pantalla' }, TopBar({ titulo: 'Modo carrera', onVolver }), LoadingState('Abriendo el vestuario…')));
    try {
      d = await api.carrera();
      pintar();
      if (vista === 'directo' && d.club) { prepararAudio(); prepararNarrador(); alVolver(cargarDirecto, enDirectoC); cargarDirecto(); }
      if (vista === 'partido' && d.club) programarDirecto();
      // Invitación: si aún no juegas en ningún club, abre directamente «Unirme» con el código
      if (codigo && !d.club) { const c = codigo; codigo = null; window.history.replaceState(null, '', '#/carrera'); abrirUnirse(c); }
      else if (codigo && d.club) { codigo = null; pintar(); Toast('Ya juegas en un club de la carrera: solo se puede estar en uno.'); }
    } catch (error) {
      render(contenedor, h('div', { class: 'pantalla' }, TopBar({ titulo: 'Modo carrera', onVolver }), ErrorState({ error, onReintentar: cargar })));
    }
  }

  // ── Formulario del futbolista (crear, unirse y editar) ──
  function CamposFutbolista(f, { ocupadas = null, posicionFija = false, paisFijo = false, escudo, reparto = true, mejorasBase = {} }) {
    const vistaCara = h('div', { class: 'carrera-form__cara' });
    const pintarCara = () => vistaCara.replaceChildren(retrato({ nombre: f.nombre || 'Tu futbolista', avatar: f.avatar }, escudo, 'lg'));
    pintarCara();
    // Segunda posición (7 dic): solo las afines a la principal; rinde 2 de media menos
    const secundaria = h('div', { class: 'form__campo' });
    function pintarSecundaria() {
      const lista = SECUNDARIAS[f.posicion] || [];
      secundaria.replaceChildren(h('span', {}, 'Segunda posición ', h('small', { class: 'texto-suave' }, `(rindes ${SEGUNDA} menos)`)),
        !lista.length ? h('p', { class: 'texto-suave' }, 'El portero no tiene segunda posición.')
          : h('div', { class: 'opciones carrera-form__opciones', role: 'radiogroup', 'aria-label': 'Segunda posición' },
            [null, ...lista].map((x) => h('button', { type: 'button', class: ['opcion', (f.secundaria || null) === x && 'is-activa'], role: 'radio', 'aria-checked': String((f.secundaria || null) === x),
              disabled: posicionFija && (f.secundaria || null) !== x,
              onclick: () => { f.secundaria = x; pintarSecundaria(); } }, h('span', {}, x ? NOMBRE_POSICION[x] : 'Ninguna')))));
    }
    pintarSecundaria();
    // Reparto inicial (8 dic): PUNTOS_REPARTO puntos para tus atributos; el atributo estrella de la posición cuesta más
    const cajaReparto = h('div', { class: 'form__campo carrera-reparto' });
    if (reparto && !f.reparto) f.reparto = repartoAuto(f.posicion);
    function pintarReparto() {
      if (!reparto) return;
      const r = f.reparto || {};
      const quedan = PUNTOS_REPARTO - gastoReparto(f.posicion, r);
      const mejoras = { ...mejorasBase }; for (const [a, n] of Object.entries(r)) mejoras[a] = (mejoras[a] || 0) + n;
      const at = atributosFutbolista(f.posicion, mejoras);
      const pesos = PESOS[f.posicion] || {};
      const lista = ATRIBUTOS.filter((a) => a !== 'porteria' || f.posicion === 'POR');
      const cuentan = lista.filter((a) => pesos[a]).sort((a, b) => pesos[b] - pesos[a]);
      const otros = lista.filter((a) => !pesos[a]);
      const cambiar = (a, d) => { const n = (r[a] || 0) + d; const c = costeReparto(f.posicion, a);
        if (n < 0 || n > MAX_REPARTO || (d > 0 && c > quedan)) return; f.reparto = { ...r, [a]: n }; if (!n) delete f.reparto[a]; pintarReparto(); };
      const fila = (a) => { const n = r[a] || 0; const c = costeReparto(f.posicion, a);
        return h('li', { class: ['carrera-reparto__fila', n && 'is-con'] },
          h('span', { class: 'carrera-reparto__nombre' }, iconoAtributo(a, 20), NOMBRE_ATRIBUTO[a], c > 1 ? h('small', {}, ` ×${c}`) : null),
          h('button', { type: 'button', class: 'carrera-reparto__btn', 'aria-label': `Quitar a ${NOMBRE_ATRIBUTO[a]}`, disabled: !n, onclick: () => cambiar(a, -1) }, '−'),
          h('strong', { class: 'carrera-reparto__valor' }, String(at[a]), n ? h('small', {}, ` +${n}`) : null),
          h('button', { type: 'button', class: 'carrera-reparto__btn', 'aria-label': `Sumar a ${NOMBRE_ATRIBUTO[a]}`, disabled: n >= MAX_REPARTO || c > quedan, onclick: () => cambiar(a, 1) }, '+')); };
      cajaReparto.replaceChildren(
        h('span', { class: 'carrera-reparto__titulo' }, 'Reparte tus puntos'),
        h('div', { class: 'carrera-reparto__resumen' },
          h('span', { class: ['carrera-reparto__quedan', quedan === 0 && 'is-cero'] }, h('strong', {}, String(quedan)), h('small', {}, `de ${PUNTOS_REPARTO} por repartir`)),
          h('span', { class: 'carrera-reparto__media' }, h('small', {}, 'Media'), h('strong', {}, String(mediaFutbolista(f.posicion, at))))),
        h('small', { class: 'texto-suave' }, `Así tu futbolista no sale igual que los demás. Como mucho +${MAX_REPARTO} en cada atributo; el más importante de tu posición cuesta más (×2 o ×3). Luego se mejora con los puntos de los retos.`),
        h('div', { class: 'carrera-reparto__atajos' },
          h('button', { type: 'button', class: 'btn btn--primario btn--compacto', onclick: () => { f.reparto = repartoAuto(f.posicion); pintarReparto(); } }, icon('scale', { size: 16 }), 'Equilibrado'),
          h('button', { type: 'button', class: 'btn btn--secundario btn--compacto', onclick: () => { f.reparto = {}; pintarReparto(); } }, icon('rotate-ccw', { size: 16 }), 'Empezar de cero')),
        h('h5', {}, 'Cuentan en tu media'), h('ul', { class: 'carrera-reparto__lista' }, cuentan.map(fila)),
        otros.length ? h('h5', {}, 'No cuentan en tu media (sí en momentos clave y en otra posición)') : null,
        otros.length ? h('ul', { class: 'carrera-reparto__lista' }, otros.map(fila)) : null);
    }
    pintarReparto();
    const grupoBotones = (lista, actual, nombre, etiqueta, alElegir, extra = () => null) => h('div', { class: 'opciones carrera-form__opciones', role: 'radiogroup', 'aria-label': etiqueta },
      lista.map((x) => h('button', { type: 'button', class: ['opcion', actual() === x && 'is-activa'], role: 'radio', 'aria-checked': String(actual() === x), disabled: posicionFija && nombre === 'posicion' && actual() !== x,
        onclick: (e) => { alElegir(x); e.currentTarget.parentNode.querySelectorAll('.opcion').forEach((b) => { const on = b === e.currentTarget; b.classList.toggle('is-activa', on); b.setAttribute('aria-checked', String(on)); }); } },
      h('span', {}, nombre === 'posicion' ? NOMBRE_POSICION[x] : NOMBRE_PIE[x]), extra(x))));
    return h('div', { class: 'carrera-form__futbolista' },
      h('div', { class: 'carrera-form__cabeza' }, vistaCara,
        h('div', { class: 'carrera-form__cabeza-datos' },
        h('label', { class: 'form__campo carrera-form__nombre' }, h('span', {}, 'Nombre'),
          h('span', { class: 'carrera-form__nombre-caja' },
            h('input', { class: 'campo-texto', maxlength: 22, value: f.nombre || '', placeholder: 'Como te llamen en el vestuario', autocomplete: 'off',
              oninput: (e) => { f.nombre = e.target.value; } }), icon('pencil', { size: 16 }))),
        h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: () => abrirEditorAvatar(
          { nombre: f.nombre || 'Futbolista', club: escudo?.nombre || '', colores: escudo?.colores, avatar: f.avatar },
          (_, a) => { f.avatar = a; pintarCara(); },
          { titulo: 'La cara de tu futbolista', textoBoton: 'Usar esta cara', aviso: '¡Listo!', guardar: async (a) => a, ropas: ROPA_FUTBOLISTA,
            inicial: avatarFutbolistaPorDefecto(f.nombre, escudo?.colores) },
        ) }, icon('user', { size: 16 }), f.avatar ? 'Cambiar la cara' : 'Ponle cara'))),
      h('div', { class: 'form__campo carrera-form__posiciones' }, h('span', {}, posicionFija ? 'Posición (se cambia entre temporadas)' : 'Posición'),
        grupoBotones(POSICIONES, () => f.posicion, 'posicion', 'Posición', (x) => { f.posicion = x; if (!SECUNDARIAS[x].includes(f.secundaria)) f.secundaria = null; pintarSecundaria(); if (reparto) { f.reparto = repartoAuto(x); pintarReparto(); } },
          (x) => (ocupadas ? h('small', { class: 'carrera-form__ocupadas' }, ocupadas[x] ? `${ocupadas[x]} en el club` : 'libre') : null))),
      secundaria,
      h('div', { class: 'form__campo' }, h('span', {}, 'Pie bueno'), grupoBotones(PIES, () => f.pie, 'pie', 'Pie bueno', (x) => { f.pie = x; })),
      CampoPais(f, { fijo: paisFijo }),
      reparto ? cajaReparto : null);
  }
  // País (7 dic): decide su selección y lo difícil que es ir convocado
  function CampoPais(f, { fijo = false } = {}) {
    const nota = h('span', { class: 'carrera-form__pais-nota' });
    const pintarNota = () => { const p = PAISES.find((x) => x.id === f.pais) || PAISES[0]; const n = NIVELES_SELECCION[p.nivel];
      nota.replaceChildren(h('small', {}, 'Ir convocado:'), h('strong', { class: `is-${p.nivel}` }, n.nombre)); nota.title = `Hace falta ${n.umbral} de puntuación`; };
    pintarNota();
    return h('label', { class: 'form__campo carrera-form__pais-campo' }, h('span', {}, fijo ? 'País · se cambia entre temporadas' : 'País · tu selección'),
      h('span', { class: 'carrera-form__pais-fila' },
        h('select', { class: 'campo-texto carrera-form__pais', disabled: fijo, onchange: (e) => { f.pais = e.target.value; pintarNota(); } },
          Object.entries(NIVELES_SELECCION).map(([nivel, n]) => h('optgroup', { label: `${n.nombre} de ir convocado` },
            PAISES.filter((x) => x.nivel === nivel).map((x) => h('option', { value: x.id, selected: x.id === (f.pais || 'es') }, `${x.bandera} ${x.nombre}`))))),
        nota));
  }

  // ── Crear club ──
  function abrirCrear() {
    const club = { nombre: '', colores: ['#d6202a', '#ffffff'], patron: 'liso' };
    const f = { nombre: '', posicion: 'MC', secundaria: 'MCO', pie: 'diestro', avatar: null, pais: 'es' };
    abrirHoja({
      titulo: 'Crea tu club',
      clase: 'hoja--carrera',
      contenido: ({ cerrar }) => {
        const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
        const escudoVista = h('div', { class: 'carrera-form__escudo' });
        const escudoDe = () => ({ siglas: siglasDe(club.nombre || 'FC'), colores: club.colores, patron: club.patron, nombre: club.nombre });
        const pintarEscudo = () => escudoVista.replaceChildren(Escudo(escudoDe(), { tamano: 'xl' }));
        pintarEscudo();
        const futbolista = h('div', {});
        const pintarFutbolista = () => futbolista.replaceChildren(CamposFutbolista(f, { escudo: escudoDe() }));
        pintarFutbolista();
        const muestras = (i) => h('div', { class: 'muestras', role: 'radiogroup', 'aria-label': i ? 'Color secundario' : 'Color principal' },
          COLORES_CLUB.map((c) => h('button', { type: 'button', class: ['muestra', club.colores[i] === c && 'is-activa'], style: { '--c': c }, 'aria-label': c,
            onclick: (e) => { if (club.colores[1 - i] === c) return; club.colores[i] = c; e.currentTarget.parentNode.querySelectorAll('.muestra').forEach((b) => b.classList.toggle('is-activa', b === e.currentTarget)); pintarEscudo(); pintarFutbolista(); } })));
        // Diseño del usuario (tablero 4): dos pasos plegables; «Siguiente» abre el del futbolista
        let paso = 1;
        let imagenEscudo = null;
        const pasos = [];
        const abrirPaso = (n) => { paso = n; pasos.forEach((x, k) => x.classList.toggle('is-abierto', k + 1 === n)); boton.replaceChildren(...(n === 1 ? ['Siguiente'] : [icon('check', { size: 18 }), 'Fundar el club'])); };
        const cabeza = (n, t) => h('button', { type: 'button', class: 'carrera-paso__cabeza', onclick: () => abrirPaso(n) }, h('span', { class: 'carrera-form__num' }, String(n)), h('span', {}, t), icon('chevron-down', { size: 20 }));
        const boton = h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
          if (paso === 1) { abrirPaso(2); return; }
          const b = ev.currentTarget; b.disabled = true; aviso.textContent = '';
          try {
            d = await api.crearCarrera(club, f);
            if (imagenEscudo) { try { d = await api.escudoCarrera(imagenEscudo); } catch (e) { Toast(`Club fundado, pero el escudo no se ha podido guardar: ${e?.message || 'inténtalo desde «Club»'}`, { tipo: 'error' }); } }
            cerrar(); pintar(); Toast('¡Club fundado! Comparte el código con tus amigos.');
          } catch (e) { aviso.textContent = e?.message || 'No se ha podido crear.'; b.disabled = false; }
        } }, 'Siguiente');
        const paso1 = h('section', { class: 'carrera-form__paso carrera-paso-plegable is-abierto' }, cabeza(1, 'Tu club'), h('div', { class: 'carrera-paso__cuerpo' },
            h('div', { class: 'carrera-form__club is-vertical' }, escudoVista,
              h('label', { class: 'form__campo' }, h('span', {}, 'Nombre del club'),
                h('input', { class: 'campo-texto', maxlength: 28, placeholder: 'Atlético de los Martes', autocomplete: 'off', oninput: (e) => { club.nombre = e.target.value; pintarEscudo(); } }))),
            h('div', { class: 'form__campo' }, h('span', {}, 'Color principal'), muestras(0)),
            h('div', { class: 'form__campo' }, h('span', {}, 'Color secundario'), muestras(1)),
            h('div', { class: 'form__campo' }, h('span', {}, 'Diseño del escudo'), h('div', { class: 'carrera-patrones' }, PATRONES_CLUB.map((p) => h('button', {
              type: 'button', class: ['carrera-patron', club.patron === p && 'is-activa'], 'aria-label': NOMBRE_PATRON[p], title: NOMBRE_PATRON[p],
              onclick: (e) => { club.patron = p; e.currentTarget.parentNode.querySelectorAll('.carrera-patron').forEach((b) => b.classList.toggle('is-activa', b === e.currentTarget)); pintarEscudo(); } },
              Escudo({ siglas: siglasDe(club.nombre || 'FC'), colores: club.colores, patron: p }, { tamano: 'md' }))))),
            // 8 dic, a petición del usuario: también se puede subir una imagen como escudo al fundar el club
            h('div', { class: 'form__campo carrera-form__subir' }, h('span', {}, 'O sube tu escudo'),
              SubirEscudo({ actual: null, onCambio: (v) => { imagenEscudo = v || null; } }))));
        const paso2 = h('section', { class: 'carrera-form__paso carrera-paso-plegable' }, cabeza(2, 'Tu futbolista'), h('div', { class: 'carrera-paso__cuerpo' }, futbolista,
          h('p', { class: 'texto-suave' }, `Serás el capitán: decides la táctica y la alineación. Comparte el código para que entren tus amigos (hasta ${MAX_PLANTILLA}).`)));
        pasos.push(paso1, paso2);
        return h('div', { class: 'carrera-form' }, paso1, paso2, aviso, boton);
      },
    });
  }

  // ── Unirse con código ──
  function abrirUnirse(codigoInicial = '') {
    const f = { nombre: '', posicion: 'MC', secundaria: 'MCO', pie: 'diestro', avatar: null, pais: 'es' };
    let club = null;
    abrirHoja({
      titulo: 'Únete a un club',
      clase: 'hoja--carrera',
      contenido: ({ cerrar }) => {
        const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
        const resto = h('div', {});
        const input = h('input', { class: 'campo-texto campo-codigo', maxlength: 6, value: codigoInicial, placeholder: 'ABC123', autocapitalize: 'characters', autocomplete: 'off' });
        async function buscar() {
          aviso.textContent = '';
          try {
            club = await api.carreraInvitacion(input.value);
            resto.replaceChildren(
              h('div', { class: 'carrera-invitacion' }, Escudo(club.escudo, { tamano: 'xl' }),
                h('span', {}, h('strong', {}, club.nombre), h('small', {}, `${club.division || 'Regional'} · ${club.plazas} de ${club.max} jugadores`))),
              ...(club.plazas >= club.max ? [h('p', { class: 'form__aviso' }, 'Este club ya está completo.')] : [
                h('section', { class: 'carrera-form__paso' }, h('h3', {}, 'Tu futbolista'), CamposFutbolista(f, { ocupadas: club.ocupadas, escudo: club.escudo })),
                h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
                  const b = ev.currentTarget; b.disabled = true; aviso.textContent = '';
                  try { d = await api.unirseCarrera(club.codigo, f); cerrar(); pintar(); Toast(`¡Bienvenido a ${club.nombre}!`); } catch (e) { aviso.textContent = e?.message || 'No se ha podido entrar.'; b.disabled = false; }
                } }, icon('users', { size: 20 }), 'Unirme')]));
          } catch (e) { club = null; resto.replaceChildren(); aviso.textContent = e?.message || 'No hay ningún club con ese código.'; }
        }
        if (codigoInicial) setTimeout(buscar, 0);
        // Diseño del usuario (tablero 4): seis casillas grandes encima del campo de texto
        const casillas = h('span', { class: 'carrera-codigo__casillas', 'aria-hidden': 'true' });
        const pintarCasillas = () => { const v = input.value.toUpperCase(); casillas.replaceChildren(...Array.from({ length: 6 }, (_, k) => h('span', { class: ['carrera-codigo__casilla', v[k] && 'is-llena', k === v.length && 'is-actual'] }, v[k] || ''))); };
        input.addEventListener('input', () => { input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); pintarCasillas(); if (input.value.length === 6) buscar(); });
        pintarCasillas(); setTimeout(() => input.focus(), 50);
        return h('div', { class: 'carrera-form' },
          h('p', { class: 'carrera-hoja__lema' }, 'Pide el código a quien fundó el club.'),
          h('label', { class: 'carrera-codigo' }, h('span', { class: 'sr-only' }, 'Código del club'), input, casillas),
          aviso, resto);
      },
    });
  }

  // ── Editar futbolista ──
  function abrirEditar() {
    const y = d.yo;
    const repartoAbierto = d.club.estado === 'inscripcion';
        const f = { nombre: y.nombre, posicion: y.posicion, secundaria: y.secundaria || null, pie: y.pie, avatar: y.avatar, pais: y.pais, ...(repartoAbierto ? { reparto: { ...(y.reparto || {}) } } : {}) };
        // Lo mejorado con puntos (sin el reparto) se ve debajo del reparto
        const mejorasBase = { ...(y.mejoras || {}) }; for (const [a, n] of Object.entries(y.reparto || {})) mejorasBase[a] = Math.max(0, (mejorasBase[a] || 0) - n);
    abrirHoja({
      titulo: 'Tu futbolista',
      clase: 'hoja--carrera',
      contenido: ({ cerrar }) => {
        const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
        return h('div', { class: 'carrera-form' },
          CamposFutbolista(f, { escudo: d.club.escudo, posicionFija: d.club.estado === 'jugando', paisFijo: d.club.estado === 'jugando' && y.paisElegido, reparto: repartoAbierto, mejorasBase }),
          f.posicion !== y.posicion ? null : h('p', { class: 'texto-suave' }, 'Si cambias de posición conservas todo lo que has mejorado, pero tu media se calcula con los pesos de la nueva.'),
          aviso,
          h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
            const b = ev.currentTarget; b.disabled = true; aviso.textContent = '';
            try { d = await api.guardarFutbolistaCarrera(f); cerrar(); pintar(); Toast('Guardado.'); } catch (e) { aviso.textContent = e?.message || 'No se ha podido guardar.'; b.disabled = false; }
          } }, icon('check', { size: 18 }), 'Guardar'));
      },
    });
  }

  function ayuda() {
    abrirHoja({ titulo: '¿Cómo funciona el modo carrera?', clase: 'hoja--carrera', contenido: () => h('div', { class: 'carrera-ayuda' },
      h('p', {}, 'Cada uno de vosotros es un futbolista del mismo club. Lo mejoráis con los retos diarios de siempre.'),
      h('ul', {},
        h('li', {}, h('strong', {}, 'Puntos: '), 'cada reto acertado desde el lunes de la semana en que entras en el club suma 7 menos los intentos, más 1 en Normal, 2 en Difícil y 3 en Leyenda. Fallar no suma. Es el mismo reto que juegas cada día: no hay que jugar dos veces.'),
        h('li', {}, h('strong', {}, 'Mejoras: '), `gastas los puntos en tus 10 atributos (tiro, regate, velocidad, pase, visión, cabeza, entrada, colocación, portería y físico). Subir uno cuesta más cuanto más alto está: ${costeSubir(65)} puntos en 65, ${costeSubir(70)} en 70, ${costeSubir(75)} en 75, ${costeSubir(80)} en 80, ${costeSubir(85)} en 85, ${costeSubir(90)} en 90 y ${costeSubir(95)} en 95. Así se mejora siempre, pero llegar a crack lleva temporadas. Desde ${UMBRAL_ESPECIAL} desbloqueas habilidades especiales (hasta 3: la primera con un atributo de ${UMBRAL_ESPECIAL}, las otras con trofeos de temporada), y en los momentos clave cada opción usa el suyo (regatear, el regate y la velocidad; el pase filtrado, la visión…).`),
        h('li', {}, h('strong', {}, 'Tu media '), 'depende de tu posición: al delantero le cuenta sobre todo el tiro, al extremo el regate y la velocidad, al mediapunta la visión, al central la entrada y la colocación, al portero la portería. El físico cuenta a casi todos y te protege de las lesiones.'),
        h('li', {}, h('strong', {}, 'Dos posiciones: '), `eliges una principal y, si quieres, una segunda afín (lateral y extremo, mediapunta y delantero…). En la segunda rindes ${SEGUNDA} menos; fuera de las dos, bastante menos. Así el capitán puede cambiar de formación sin dejar a nadie fuera.`),
        h('li', {}, h('strong', {}, 'El club: '), `hasta ${MAX_PLANTILLA} jugadores. Manda el capitán (quien lo fundó). Solo se puede estar en un club.`),
        h('li', {}, h('strong', {}, 'La liga: '), `fútbol 11 contra 9 equipos automáticos, a ida y vuelta (${JORNADAS} jornadas), un partido por semana, los ${DIA_PARTIDO_NOMBRE} a las 21:00, para que os dé tiempo a mejorar entre partido y partido. En Regional los fuertes tienen media ${NIVELES_RIVAL.fuerte.base}, los medios ${NIVELES_RIVAL.medio.base} y los flojos ${NIVELES_RIVAL.flojo.base} (suben un poco durante la temporada); cada categoría de arriba suma ${REFUERZO_RIVAL}. Los compañeros automáticos van algo por debajo del rival medio: lo que hace subir al club es lo que mejoráis vosotros.`),
        h('li', {}, h('strong', {}, 'Alineación: '), 'el capitán elige formación, táctica y quién juega en cada sitio; lo que no toque se rellena solo con el mejor en su posición. Los huecos sin nadie del club los cubre un compañero automático que también mejora con la temporada. Se cierra una hora antes del partido.'),
        h('li', {}, h('strong', {}, 'Momentos clave: '), 'en cada partido tienes 2 jugadas tuyas, una por parte, según tu posición. Cada posición tiene 2 o 3 situaciones que se van alternando: el lateral encara, dobla al extremo o defiende al suyo; el central corta, saca el balón o sube a los córners (y entonces le cubre el mediocentro defensivo); el delantero remata, va de cabeza o juega de espaldas… Las decides antes o en el directo de las 21:00, hasta su minuto; si no, decide tu estilo. Sale mejor cuanto mejor es tu atributo frente al rival. Si en el descanso estáis mirando el directo 5 o menos de la plantilla, algunos de los que están en el campo reciben un momento extra en la segunda parte (con 1, 2 o 3 conectados, uno cada uno; con 4, dos; con 5, uno; con más, ninguno, para no cortar el partido). Los que no están no pierden nada.'),
        h('li', {}, h('strong', {}, 'Antes del partido: '), 'tu estilo, tu energía (dosificar, normal o a tope) y tu entrenamiento (suave, normal o forzar). A tope y forzando rindes más, pero haces más faltas y te lesionas con más facilidad. Se cierran una hora antes.'),
        h('li', {}, h('strong', {}, 'El capitán '), 'elige además quién tira penaltis y faltas y el plan B, y en el directo da órdenes en el descanso y en el minuto 75: cambiar de táctica o hacer un cambio.'),
        h('li', {}, h('strong', {}, 'Entrenamiento específico: '), 'cada semana eliges un atributo y una intensidad (ligera, media, alta o máxima). Más intensidad, más mejora y más riesgo: lesionarte (te pierdes el partido de esa semana) o acabar tocado (juegas, rindes 2 menos y sales en el 61\' si hay cambio). Con el cuerpo fresco casi nunca pasa a la primera, pero encadenar semanas fuertes sube mucho el riesgo; una semana ligera lo baja. El físico alto también protege.'),
        h('li', {}, h('strong', {}, 'Categorías: '), 'todos empezáis en Regional; luego vienen Tercera, Segunda y Primera. Suben los 2 primeros y bajan los 2 últimos. Cada categoría tiene rivales bastante más fuertes: para subir hay que mejorar. Las mejoras de tu futbolista se quedan de una temporada a otra.'),
        h('li', {}, h('strong', {}, 'Selecciones: '), `tu país decide lo difícil que es ir convocado (de Andorra a España). Hay dos parones por temporada (jornada ${VENTANAS[0].desde} y jornadas ${VENTANAS[1].desde}-${VENTANAS[1].desde + 1}): va quien haya destacado en las ${JORNADAS_EVALUADAS} jornadas anteriores por su posición o por su especialidad. El convocado no juega con el club, pero esa semana su entrenamiento cuenta el doble y gana +${EXPERIENCIA_ESPECIALIDAD} en su especialidad por partido.`),
        h('li', {}, h('strong', {}, 'Premios: '), 'al acabar cada temporada, pichichi de la liga, mejor jugador del club (mejor nota media) y máximo asistente. Los títulos, ascensos y premios quedan en el palmarés del club y en tus trofeos.'),
        h('li', {}, h('strong', {}, 'Bajas: '), `una roja, una lesión o la ${CICLO_AMARILLAS}.ª amarilla (10.ª, 15.ª…) te dejan fuera del partido siguiente. Solo uno, aunque coincidan dos motivos.`))) });
  }

  // ── Pantallas ──
  function Barra(titulo) {
    return TopBar({ titulo, onVolver, derecha: h('button', { class: 'topbar__info', type: 'button', 'aria-label': '¿Cómo funciona?', title: '¿Cómo funciona?', onclick: ayuda }, h('span', { 'aria-hidden': 'true' }, '?')) });
  }

  /** Pestaña con la que se abre #/carrera: el partido si hay uno a la vista; si no, lo que toca hacer en el club. */
  function vistaInicial() {
    if (d.decisiones) return 'partido';
    return d.club.estado === 'terminada' ? 'liga' : 'equipo';
  }
  /** Cambia de pestaña sin recargar la pantalla. */
  function irA(v) {
    vista = v;
    pintar();
    window.scrollTo(0, 0);
    if (vista === 'partido') programarDirecto(); else clearTimeout(aDirecto);
  }
  /** Atributos de un enlace a otra pestaña: cambia sin recargar, pero se puede abrir aparte como cualquier enlace. */
  const enlaceA = (v) => ({ href: `#/carrera/${v}`, onclick: (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); irA(v); } });
  const momentosPendientes = (dec) => (dec && !dec.baja ? dec.momentos.filter((m) => !m.opcion && !m.cerrado).length : 0);
  const sinEntreno = (dec) => !!dec && !dec.preferenciasCerradas && !!dec.entreno && !dec.entreno.elegido?.atributo;

  /** Selector «Mi jugador / El club» y las tres pestañas de la zona. El punto rojo avisa de lo que queda por decidir. */
  function Cabecera() {
    const zona = zonaDe(vista); const dec = d.decisiones;
    const punto = { partido: momentosPendientes(dec) > 0, entrenar: sinEntreno(dec) };
    const aviso = (texto) => h('i', { class: 'carrera-punto', role: 'img', 'aria-label': texto });
    const mitad = (z, dibujo, texto) => h('button', { type: 'button', class: ['carrera-zona', `carrera-zona--${z}`, zona === z && 'is-activa'], 'aria-pressed': String(zona === z),
      onclick: () => { if (zona !== z) irA(ultimaVista[z] || ZONAS[z][0][0]); } },
      h('span', { class: 'carrera-zona__dibujo', 'aria-hidden': 'true' }, dibujo), h('span', {}, texto),
      z === 'jugador' && zona === 'club' && (punto.partido || punto.entrenar) ? aviso('Tienes algo por decidir') : null);
    return h('nav', { class: 'carrera-cabecera', 'aria-label': 'Modo carrera' },
      h('div', { class: 'carrera-zonas-selector' },
        mitad('jugador', retrato(d.yo, d.club.escudo, 'sm'), 'Mi jugador'), mitad('club', Escudo(d.club.escudo, { tamano: 'sm' }), 'El club')),
      h('div', { class: 'carrera-subtabs', role: 'tablist', 'aria-label': zona === 'club' ? 'El club' : 'Mi jugador' }, ZONAS[zona].map(([id, texto]) => h('button', {
        type: 'button', role: 'tab', 'aria-selected': String(vista === id), class: ['carrera-subtab', vista === id && 'is-activa'], onclick: () => { if (vista !== id) irA(id); } },
        h('span', {}, texto), punto[id] ? aviso('Por decidir') : null))));
  }
  const Titulo = (texto, extra = null) => h('h3', { class: 'carrera-titulo' }, h('span', {}, texto), extra);

  /** Partido de liga o amistoso en juego: se ve en las seis pestañas. */
  function AvisoVivo() {
    const l = d.liga;
    if (l?.enJuego) return h('a', { class: 'carrera-caja carrera-vivo', href: '#/carrera/directo' }, h('span', { class: 'chip-vivo' }, 'EN DIRECTO'),
      h('p', {}, `Jornada ${l.enJuego.numero}: se está jugando. Entra para decidir tus momentos clave.`));
    return AmistosoVivo();
  }

  /** Tira dorada del partido que viene: rival, cuándo es y un dato a la derecha (cuánto falta, o quién es el capitán). */
  function TiraPartido({ numero, fecha, rival, casa, conJornada = false }, dato = null) {
    const inicio = inicioJornada(fecha, numero);
    const dias = Math.round((Date.parse(diaMadrid(inicio)) - Date.parse(diaMadrid(Date.now()))) / 86400000);
    const dia = dias > 6 ? fechaPartido(fecha) : new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-ES', { weekday: 'long', timeZone: 'Europe/Madrid' });
    return h('section', { class: 'carrera-tira' },
      Escudo(eq(rival).escudo, { tamano: 'md' }),
      h('div', { class: 'carrera-tira__texto' },
        h('strong', {}, `${dia} ${horaJornada(fecha, numero)}`, conJornada ? ` · Jornada ${numero}` : null),
        h('span', {}, `vs ${eq(rival).nombre} (${casa ? 'en casa' : 'fuera'})`)),
      dato || h('span', { class: 'carrera-tira__dato' }, Date.now() >= inicio ? 'En juego' : dias <= 0 ? 'Es hoy' : dias === 1 ? 'Es mañana' : `Faltan ${dias} días`));
  }

  function SinClub() {
    return h('div', { class: 'carrera' },
      // Diseño del usuario (8 dic, tablero 4): vestuario ilustrado, tres pasos y dos botones
      h('section', { class: 'carrera-hero carrera-portada' },
        h('img', { class: 'carrera-portada__img', src: '/iconos/vestuario-carrera.webp', alt: '', width: 458, height: 246 }),
        h('p', { class: 'carrera-portada__lema' }, 'Crea tu futbolista, juega con tus amigos y sube de Regional a Primera.'),
        h('ol', { class: 'carrera-portada__pasos' },
          ...[['users', 'Funda o únete a un club'], ['trending-up', 'Entrena entre semana'], ['play', `Juega el ${DIA_PARTIDO_NOMBRE} en directo`]].map(([ic, t], i) => h('li', {},
            icon(ic, { size: 24 }), h('b', {}, String(i + 1)), h('strong', {}, t)))),
        h('div', { class: 'carrera-hero__botones' },
          h('button', { class: 'btn btn--primario', type: 'button', onclick: abrirCrear }, icon('flag', { size: 20 }), 'Fundar un club'),
          h('button', { class: 'btn btn--secundario carrera-btn-borde', type: 'button', onclick: () => abrirUnirse() }, icon('users', { size: 20 }), 'Unirme con un código')),
        h('button', { class: 'carrera-enlace', type: 'button', onclick: ayuda }, icon('circle-help', { size: 16 }), '¿Cómo funciona?')));
  }

  // ── El club › Plantilla ──
  async function invitar() {
    const c = d.club;
    const r = await compartir(`¡Ficha por ${c.nombre} en el modo carrera de FUTRACK! Cada uno es un futbolista y lo mejoramos con los retos. Código ${c.codigo}: ${enlaceInvitacion(c.codigo)}`);
    if (r === 'copiado') Toast('Invitación copiada: pégala en vuestro chat.');
  }
  function Plantilla() {
    const c = d.club;
    const lista = [...d.plantilla].sort((a, b) => POSICIONES.indexOf(a.posicion) - POSICIONES.indexOf(b.posicion) || b.media - a.media);
    return h('div', { class: 'carrera' },
      h('section', { class: 'carrera-caja carrera-elclub' },
        Escudo(c.escudo, { tamano: 'lg' }),
        h('div', { class: 'carrera-elclub__datos' }, h('h2', {}, c.nombre), h('p', {}, `${c.plazas} de ${c.max} jugadores`)),
        h('button', { class: 'btn btn--primario btn--compacto', type: 'button', onclick: invitar }, icon('users', { size: 18 }), 'Invitar'),
        h('button', { class: 'btn btn--secundario btn--compacto carrera-elclub__ajustes', type: 'button', onclick: abrirGestion, 'aria-label': 'Escudo, capitanía y ajustes del club', title: 'Ajustes del club' }, icon('settings', { size: 20 }))),
      LosMejores(),
      Titulo('Jugadores'),
      h('ul', { class: 'carrera-jugadores' }, lista.map((f) => h('li', {}, h('button', { type: 'button', class: ['carrera-fila-jugador', f.soyYo && 'is-yo'], 'aria-label': `Ver la ficha de ${f.nombre}`, onclick: () => abrirJugador(f) },
        caraRedonda(f),
        h('span', { class: 'carrera-fila-jugador__nombre' }, h('strong', {}, f.nombre),
          f.bandera && !f.soyYo ? h('span', { title: 'Su selección' }, f.bandera) : null,
          f.soyYo ? h('em', { class: 'carrera-tu' }, 'Tú') : null, f.capitan ? h('span', { class: 'carrera-capitan', title: 'Capitán' }, 'C') : null),
        h('span', { class: 'carrera-fila-jugador__pos' }, chipPos(f.posicion), f.secundaria ? h('small', {}, f.secundaria) : null),
        f.formaSemana ? ChapaForma(f.formaSemana.total, { corta: true }) : h('span', {}),
        h('b', { class: 'carrera-fila-jugador__media' }, String(f.media)))))),
      Estadisticas(),
      Palmares());
  }

  // Ficha de un compañero (8 dic, a petición del usuario): todo lo útil para alinearlo
  function abrirJugador(f) {
    const a = d.alineacion;
    const casilla = a?.casillas.find((c) => c.humano?.ref === f.ref);
    const banquillo = a?.banquillo?.some((x) => x.ref === f.ref);
    const baja = a?.bajas?.find((x) => x.nombre === f.nombre);
    const est = d.estadisticas?.jugadores?.find((x) => (x.ref && x.ref === f.ref) || x.nombre === f.nombre);
    const pesos = PESOS[f.posicion] || {};
    const orden = [...ATRIBUTOS].sort((x, y) => (pesos[y] || 0) - (pesos[x] || 0) || f.atributos[y] - f.atributos[x]);
    const ahora = baja ? `De baja: ${MOTIVO_BAJA[baja.motivo] || baja.motivo}` : casilla ? `Ahora juega de ${NOMBRE_POSICION[casilla.d].toLowerCase()} (${casilla.encaje === 'principal' ? 'su puesto' : casilla.encaje === 'secundaria' ? 'su secundaria' : 'fuera de su posición'})`
      : banquillo ? 'Ahora en el banquillo' : 'Ahora no está convocado';
    abrirHoja({ titulo: f.nombre, clase: 'hoja--carrera', contenido: () => h('div', { class: 'carrera-form carrera-ficha-jugador' },
      h('div', { class: 'carrera-ficha-jugador__cabeza' },
        h('span', { class: 'carrera-cara is-grande' }, retrato(f, d.club.escudo, 'lg')),
        h('div', {},
          h('p', {}, chipPos(f.posicion), h('strong', {}, NOMBRE_POSICION[f.posicion]), f.capitan ? h('span', { class: 'carrera-capitan' }, 'C') : null),
          f.secundaria ? h('p', { class: 'texto-suave' }, `También ${NOMBRE_POSICION[f.secundaria].toLowerCase()} (rinde ${SEGUNDA} menos)`) : h('p', { class: 'texto-suave' }, 'Sin segunda posición'),
          h('p', { class: 'texto-suave' }, `${f.bandera || ''} ${PAISES.find((x) => x.id === f.pais)?.nombre || ''} · ${NOMBRE_PIE[f.pie] || f.pie}`)),
        h('span', { class: 'carrera-ficha-jugador__media' }, h('b', {}, String(f.media)), h('small', {}, 'media'))),
      h('p', { class: ['carrera-ficha-jugador__ahora', baja && 'is-baja'] }, icon(baja ? 'triangle-alert' : 'shirt', { size: 18 }), ahora),
      f.formaSemana ? h('p', { class: 'carrera-ficha-jugador__forma' }, 'Forma esta semana ', ChapaForma(f.formaSemana.total),
        h('small', { class: 'texto-suave' }, ' · se suma a su media en el partido')) : null,
      h('div', { class: 'form__campo' }, h('span', {}, 'Cuánto rinde en cada puesto'),
        h('ul', { class: 'carrera-rinde' }, POSICIONES.map((p) => {
          const e = p === f.posicion ? 'principal' : p === f.secundaria ? 'secundaria' : 'fuera';
          return h('li', { class: `is-${e}` }, chipPos(p), h('b', {}, String(mediaEnSitio(f, p))));
        }))),
      h('div', { class: 'form__campo' }, h('span', {}, 'Habilidades especiales'),
        f.habilidades?.length ? h('ul', { class: 'carrera-ficha-jugador__esp' }, f.habilidades.map((e) => h('li', { title: EFECTOS[e]?.texto || '' }, placa(e),
          h('span', {}, h('strong', {}, EFECTOS[e]?.nombre || e), h('small', {}, EFECTOS[e]?.texto || '')))))
          : h('p', { class: 'texto-suave' }, 'Todavía no tiene ninguna.')),
      h('div', { class: 'form__campo' }, h('span', {}, 'Atributos'),
        h('ul', { class: 'carrera-ficha-jugador__atr' }, orden.map((x) => h('li', { class: (pesos[x] || 0) > 0 ? 'is-cuenta' : null },
          iconoAtributo(x, 20), h('span', {}, NOMBRE_ATRIBUTO[x], pesos[x] ? h('small', {}, ` ${Math.round(pesos[x] * 100)} %`) : null),
          h('span', { class: 'carrera-ficha-jugador__barra' }, h('span', { style: { width: `${Math.min(100, f.atributos[x])}%` } })),
          h('b', {}, String(f.atributos[x])))))),
      est ? h('div', { class: 'form__campo' }, h('span', {}, 'Esta temporada'),
        h('div', { class: 'carrera-ficha-jugador__est' },
          ...[['PJ', est.pj], ['Goles', est.goles], ['Asist.', est.asistencias], ['Nota', est.nota != null ? String(est.nota).replace('.', ',') : '—'], ['Tarjetas', (est.amarillas || 0) + (est.rojas || 0)]]
            .map(([t, v]) => h('span', {}, h('b', {}, String(v ?? 0)), h('small', {}, t))))) : null,
      d.club.soyCapitan && casilla === undefined && !baja ? h('p', { class: 'texto-suave' }, 'Para ponerlo en el once, arrástralo en la pizarra o toca un sitio y elígelo.') : null) });
  }

  // ── Fase 3: decisiones del partido ──
  const MOTIVO_BAJA = { roja: 'sancionado por la roja', lesion: 'lesionado', amarillas: `sancionado por ciclo de ${CICLO_AMARILLAS} amarillas`, entreno: 'lesionado en el entrenamiento', seleccion: 'convocado con su selección' };
  async function decidir(numero, momento, opcion) {
    try { d = await api.decidirCarrera(numero, momento, opcion); if (vista === 'directo') await cargarDirecto(); else pintar(); Toast('Decisión guardada.'); }
    catch (e) { Toast(e?.message || 'No se ha podido guardar.', { tipo: 'error' }); }
  }
  async function preferir(cambios, aviso) {
    try { d = await api.preferenciasCarrera(cambios); pintar(); if (aviso) Toast(aviso); }
    catch (e) { Toast(e?.message || 'No se ha podido guardar.', { tipo: 'error' }); }
  }
  const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  /** Atributos con los que se resuelve una opción y lo que tienes en ellos (null si no depende de ninguno). */
  function usaOpcion(o, t) {
    const at = Object.keys(o.p).length ? [].concat(o.atributo || t.atributo || []) : [];
    if (!at.length) return null;
    return { at, valor: Math.round(at.reduce((s, a) => s + (d.yo.atributos[a] || 0), 0) / at.length), nombre: at.map((a) => NOMBRE_ATRIBUTO[a].toLowerCase()).join(' y '),
      deOtro: o.remata ? `${o.remata.map((a) => NOMBRE_ATRIBUTO[a].toLowerCase()).join(' y ')} del ${o.remata.includes('cabeza') ? 'rematador' : 'delantero'}` : '' };
  }
  /** Un momento en la pestaña Partido (28 dic, diseño del usuario): las opciones, en columnas con el icono de su atributo. */
  function MomentoColumnas(m, dec) {
    const t = TIPOS_MOMENTO[m.tipo];
    const estilo = t.opciones.find((o) => o.id === dec.estilos?.[m.tipo]) || t.opciones[0];
    return h('section', { class: ['carrera-mom', m.cerrado && 'is-cerrado'] },
      h('h4', {}, h('b', {}, m.minuto != null ? `Minuto ${m.minuto}` : `${m.parte}.ª parte`), ` · ${t.nombre}`),
      h('p', {}, t.texto),
      m.cerrado ? h('p', { class: 'carrera-momento__hecho' }, `Decidido: ${(t.opciones.find((o) => o.id === m.opcion) || estilo).nombre}${m.opcion ? '' : ' (tu estilo)'}`)
        : h('div', { class: 'carrera-mom__opciones' }, t.opciones.map((o) => {
          const usa = usaOpcion(o, t); const activa = m.opcion === o.id;
          return h('button', { type: 'button', class: ['carrera-mom__opcion', activa && 'is-activa'], 'aria-pressed': String(activa), title: o.texto, onclick: () => decidir(dec.numero, m.id, o.id) },
            usa ? iconoAtributo(usa.at[0], 34) : h('span', { class: 'carrera-mom__icono' }, icon(t.icono, { size: 30 })),
            h('strong', {}, o.nombre), h('small', {}, usa ? `${usa.nombre} ${usa.valor}` : o.texto), usa?.deOtro ? h('small', {}, `+ ${usa.deOtro}`) : null,
            activa ? h('i', { class: 'carrera-hecho', 'aria-hidden': 'true' }, icon('check', { size: 14 })) : null);
        })),
      !m.cerrado && !m.opcion ? h('small', { class: 'texto-suave' }, `Si no eliges, tu estilo: ${estilo.nombre}.`) : null);
  }
  function TarjetaMomento(m, dec, { enDirecto = false, segundos = null } = {}) {
    const t = TIPOS_MOMENTO[m.tipo];
    const estilo = t.opciones.find((o) => o.id === dec.estilos?.[m.tipo]) || t.opciones[0];
    return h('div', { class: ['carrera-momento', m.cerrado && 'is-cerrado', enDirecto && 'is-directo'] },
      // Momento extra (15 dic): premio por estar mirando el directo con pocos compañeros conectados
      m.extra ? h('p', { class: 'carrera-momento__extra' }, icon('sparkles', { size: 14 }), 'Momento extra por estar conectado') : null,
      enDirecto ? h('p', { class: 'carrera-momento__cabeza is-directo' }, icon(t.icono, { size: 20 }),
        h('strong', {}, `¡Tu momento! · ${m.minuto}'`), segundos != null ? h('b', { class: 'carrera-reloj' }, icon('clock', { size: 16 }), h('span', { 'data-minuto': m.minuto }, reloj(segundos))) : null)
        : h('p', { class: 'carrera-momento__cabeza' }, icon(t.icono, { size: 18 }),
          h('strong', {}, t.nombre), h('small', {}, m.minuto != null ? `minuto ${m.minuto}` : `${m.parte}.ª parte`),
          segundos != null ? h('b', { class: 'carrera-momento__reloj' }, `${segundos} s`) : null),
      h('p', { class: 'texto-suave carrera-momento__texto' }, t.texto),
      m.cerrado ? h('p', { class: 'carrera-momento__hecho' }, `Decidido: ${(t.opciones.find((o) => o.id === m.opcion) || estilo).nombre}${m.opcion ? '' : ' (tu estilo)'}`)
        : h('div', { class: 'carrera-momento__opciones' }, t.opciones.map((o) => {
          // Sin nada que ganar ni perder (calmar el juego, quedarse atrás) no hay atributo que valga: se enseña su texto
          const u = usaOpcion(o, t);
          const usa = u ? `Usa tu ${u.nombre} (${u.valor})${u.deOtro ? ` y ${u.deOtro}` : ''}` : '';
          return h('button', { type: 'button', class: ['carrera-rol', m.opcion === o.id && 'is-activa'], title: o.texto,
            onclick: () => decidir(dec.numero, m.id, o.id) }, h('strong', {}, o.nombre), h('small', {}, usa || o.texto), m.opcion === o.id ? icon('check', { size: 22 }) : null);
        })),
      !m.cerrado && !m.opcion ? h('small', { class: 'texto-suave' }, `Si no eliges, tu estilo: ${estilo.nombre}.`) : null);
  }
  // Dos minutos antes del partido, la pestaña Partido salta sola al directo, que abre con la cuenta atrás (17 dic)
  function programarDirecto() {
    clearTimeout(aDirecto);
    const dec = d.decisiones;
    if (!dec || dec.enJuego || !dec.inicio) return;
    const falta = dec.inicio - PREVIA_DIRECTO_MS - Date.now() + 1500; // margen por si el reloj del móvil va algo adelantado
    if (dec.inicio - Date.now() <= 0 || falta > 2 * 3600000) return;
    aDirecto = setTimeout(() => {
      if (document.body.contains(contenedor) && window.location.hash.startsWith('#/carrera/partido')) window.location.hash = '#/carrera/directo';
    }, Math.max(0, falta));
  }
  // Invitación por WhatsApp al partido (17 dic, a petición del usuario): datos del partido y «Te esperamos»
  function textoInvitacion({ numero, fecha, local, visitante, division }) {
    const url = `${window.location.origin}/#/carrera/directo`;
    return `⚽ ¡Partido de ${d.club.nombre}!\n${local} - ${visitante}\nJornada ${numero} de ${JORNADAS}${division ? ` · ${division}` : ''}\n📅 ${fechaPartido(fecha)} · ${horaJornada(fecha, numero)}\nEntra al directo, decide tus jugadas y anima al equipo: ${url}\n¡Te esperamos!`;
  }
  function BotonWhatsApp(datos) {
    return h('a', { class: 'btn btn--secundario carrera-whatsapp', href: `https://wa.me/?text=${encodeURIComponent(textoInvitacion(datos))}`, target: '_blank', rel: 'noopener' },
      icon('share-2', { size: 20 }), 'Compartir en WhatsApp');
  }
  // Forma de la semana (17 dic, a petición del usuario): número y color, para elegir el entrenamiento según cómo llegas
  function FormaSemana(dec) {
    const { base, total } = dec.forma;
    const pct = (v) => `${((Math.max(-2, Math.min(2, v)) + 2) / 4) * 100}%`;
    return h('div', { class: 'form__campo carrera-forma' },
      
      h('div', { class: 'carrera-forma__fila' }, ChapaForma(base, { grande: true }),
        h('div', { class: 'carrera-forma__barra', role: 'img', 'aria-label': `Forma ${signo(base)} en una escala de −2 a +2` },
          h('span', { class: ['carrera-forma__marca', `forma--${claseForma(base)}`], style: `left:${pct(base)}` }),
          h('span', { class: 'carrera-forma__escala' }, h('small', {}, '−2'), h('small', {}, '0'), h('small', {}, '+2')))),
      h('small', { class: 'texto-suave' }, total === base ? 'Se suma a tu media en el partido. El entrenamiento con el equipo la cambia.'
        : `Con tu entrenamiento llegas con ${signo(total)}. Se suma a tu media en el partido.`),
      total < 0 ? h('p', { class: 'form__aviso carrera-forma__aviso' }, 'Con la forma en negativo, el riesgo de lesión sube un 30 %.') : null);
  }

  /** Botones en fila de una sola elección (energía, entrenamiento con el equipo). */
  function Opciones(lista, actual, alElegir, cerrado, { clase = '', extra = null } = {}) {
    return h('div', { class: ['carrera-opciones', clase], style: { '--n': lista.length } }, lista.map((o) => h('button', { type: 'button', class: ['carrera-opcion', actual === o.id && 'is-activa'], 'aria-pressed': String(actual === o.id),
      disabled: cerrado && actual !== o.id, onclick: () => { if (actual !== o.id) alElegir(o.id); } },
      h('strong', {}, o.nombre), extra ? extra(o) : null, actual === o.id ? h('i', { class: 'carrera-hecho', 'aria-hidden': 'true' }, icon('check', { size: 14 })) : null)));
  }
  const textoDe = (lista, actual) => h('p', { class: 'texto-suave carrera-ayudita' }, (lista.find((o) => o.id === actual) || lista[0]).texto);

  // ── Mi jugador › Partido ──
  function abrirForma(dec) {
    abrirHoja({ titulo: 'Tu forma esta semana', clase: 'hoja--carrera', contenido: ({ cerrar }) => h('div', { class: 'carrera-form' }, FormaSemana(dec),
      dec.preferenciasCerradas ? null : h('button', { class: 'btn btn--primario', type: 'button', onclick: () => { cerrar(); irA('entrenar'); } }, 'Ir a entrenar')) });
  }
  function ComoLlegas(dec) {
    const a = d.alineacion;
    const sitio = a?.casillas.find((c) => c.humano?.yo || (c.humano && c.humano.ref === d.yo.ref));
    const suplente = a?.banquillo.some((x) => x.ref === d.yo.ref);
    const forma = dec.forma ? dec.forma.total : null;
    return h('div', { class: 'carrera-llegas' },
      h('div', { class: ['carrera-llegas__dato', dec.baja && 'is-mal'] }, Ilustrado('shirt', 34),
        h('strong', {}, dec.baja ? 'No juegas' : sitio ? `Titular · ${sitio.d}` : suplente ? 'Suplente' : 'Sin sitio')),
      forma != null ? h('button', { type: 'button', class: 'carrera-llegas__dato', onclick: () => abrirForma(dec), 'aria-label': `Forma ${signo(forma)}. Ver qué es` },
        icon('chart-column', { size: 30 }), h('strong', {}, `Forma ${signo(forma)}`), h('span', { class: ['chapa-forma', `forma--${claseForma(forma)}`] }, NOMBRE_FORMA[claseForma(forma)])) : null,
      h('div', { class: 'carrera-llegas__dato', title: `Con la ${dec.ciclo}.ª te pierdes un partido` }, h('img', { src: '/iconos/tarjeta-amarilla.webp', alt: '', width: 34, height: 34 }),
        h('strong', {}, `${dec.amarillas} de ${dec.ciclo}`), h('small', {}, 'amarillas')));
  }
  function Partido() {
    const dec = d.decisiones;
    if (!dec) {
      const fin = d.club.estado === 'terminada';
      return h('div', { class: 'carrera' },
        h('section', { class: 'carrera-caja carrera-sinpartido' }, Ilustrado('calendar-days', 56), h('h3', { class: 'carrera-caja__titulo' }, fin ? 'Temporada terminada' : 'Aún no hay partido'),
          h('p', {}, d.club.soyCapitan ? 'Arranca la liga desde El club › Equipo cuando estéis listos. Aquí decidirás tus jugadas de cada partido.' : 'Cuando el capitán arranque la liga, aquí decidirás tus jugadas de cada partido.'),
          h('a', { class: 'btn btn--secundario', ...enlaceA('equipo') }, 'Ir al equipo')),
        h('section', { class: 'carrera-caja' }, TuPosicion()),
        AvisosPush({ abrir: () => abrirAjustes({ seccion: 'avisos' }) }));
    }
    const cal = d.liga?.calendario?.find((j) => j.numero === dec.numero);
    const pj = cal?.partidos.find((x) => x.local === 'club' || x.visitante === 'club');
    const pend = momentosPendientes(dec); const total = dec.momentos.length;
    const cerradas = dec.preferenciasCerradas;
    return h('div', { class: 'carrera' },
      pj ? TiraPartido({ numero: dec.numero, fecha: cal.fecha, casa: pj.local === 'club', rival: pj.local === 'club' ? pj.visitante : pj.local, conJornada: true }) : null,
      dec.baja === 'seleccion' ? h('p', { class: 'carrera-convocado' }, h('span', { 'aria-hidden': 'true' }, d.seleccion?.bandera || '🏳️'),
        h('span', {}, h('strong', {}, `${dec.enJuego ? 'Estás' : 'Si sigue así, estarás'} con ${d.seleccion?.nombre || 'tu selección'}`),
          h('small', {}, `No juegas este partido. A cambio, tu entrenamiento de esta semana cuenta el doble y ganas +${EXPERIENCIA_ESPECIALIDAD} en tu especialidad.`)))
        : dec.baja ? h('p', { class: 'form__aviso' }, `No juegas este partido: ${MOTIVO_BAJA[dec.baja]}. Vuelves en el siguiente.`) : null,
      Titulo('Cómo llegas'), ComoLlegas(dec),
      Titulo(total === 1 ? 'Tu momento' : `Tus ${total} momentos`, h('small', { class: ['carrera-titulo__dato', !dec.baja && pend && 'is-pendiente'] }, dec.baja ? 'No juegas' : `${total - pend} de ${total} decididos`)),
      h('p', { class: 'texto-suave carrera-ayudita' }, 'Decídelos ya o en el directo, hasta su minuto.'),
      ...dec.momentos.map((m) => MomentoColumnas(m, dec)),
      Titulo('Energía'),
      Opciones(d.opciones.energias, dec.energia, (x) => preferir({ energia: x }, 'Energía guardada.'), cerradas), textoDe(d.opciones.energias, dec.energia),
      // Tu estilo (25 dic: uno por situación; se van alternando, así que se eligen todas aunque hoy no toquen)
      dec.estilos ? Plegable('estilo', 'settings', 'Si no decido: mi estilo', null,
        h('p', { class: 'texto-suave' }, 'Lo que hace tu futbolista si no contestas. Las situaciones de tu posición se van alternando de un partido a otro.'),
        ...tiposDe(d.yo.posicion).map((id) => { const t = TIPOS_MOMENTO[id]; return h('div', { class: 'form__campo' }, h('span', {}, t.nombre),
          Opciones(t.opciones, dec.estilos[id], (x) => preferir({ estilo: { tipo: id, opcion: x } }, 'Estilo guardado.'), cerradas, { clase: 'carrera-opciones--texto' })); })) : null,
      cerradas ? h('p', { class: 'texto-suave carrera-ayudita' }, 'Estilo, energía y entrenamiento quedan fijos desde una hora antes hasta que acaba el partido.') : null,
      cal && pj ? BotonWhatsApp({ numero: dec.numero, fecha: cal.fecha, local: eq(pj.local).nombre, visitante: eq(pj.visitante).nombre, division: d.liga?.division?.nombre }) : null,
      dec.enJuego ? null : h('p', { class: 'texto-suave carrera-ayudita' }, 'Dos minutos antes del partido, esta pantalla salta sola al directo con la cuenta atrás.'),
      AvisosPush({ abrir: () => abrirAjustes({ seccion: 'avisos' }) }));
  }

  // ── Gestión del club (7 dic) ──
  function abrirGestion() {
    const c = d.club; const otros = d.plantilla.filter((f) => !f.soyYo);
    abrirHoja({ titulo: 'El club', clase: 'hoja--carrera', contenido: ({ cerrar }) => {
      const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
      let escudo;
      const hacer = async (fn, ok) => { try { d = await fn(); cerrar(); pintar(); Toast(ok); } catch (e) { aviso.textContent = e?.message || 'No se ha podido.'; } };
      const confirmar = (texto, fn, ok) => abrirHoja({ titulo: '¿Seguro?', clase: 'hoja--carrera', contenido: ({ cerrar: cerrar2 }) => h('div', { class: 'confirmar' }, h('p', {}, texto),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => { cerrar2(); await hacer(fn, ok); } }, 'Sí'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: cerrar2 }, 'Cancelar')) });
      return h('div', { class: 'carrera-form' },
        h('div', { class: 'carrera-gestion__cabeza' }, Escudo(c.escudo, { tamano: 'lg' }), h('span', {}, h('strong', {}, c.nombre), h('small', {}, `${c.plazas} de ${c.max} jugadores`))),
        h('div', { class: 'carrera-codigo-caja' }, h('small', {}, icon('users', { size: 18 }), 'Código del club'), h('b', {}, c.codigo),
          h('div', { class: 'carrera-codigo-caja__botones' },
            h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(c.codigo); Toast('Código copiado.'); } catch { Toast(c.codigo); } } }, icon('copy', { size: 16 }), 'Copiar'),
            h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: async () => {
              const r = await compartir(`¡Ficha por ${c.nombre} en el modo carrera de FUTRACK! Código ${c.codigo}: ${enlaceInvitacion(c.codigo)}`);
              if (r === 'copiado') Toast('Invitación copiada: pégala en vuestro chat.');
            } }, icon('share-2', { size: 16 }), 'Compartir'))),
        h('section', { class: 'carrera-form__paso' }, h('h3', {}, `Plantilla · ${c.plazas} de ${c.max}`),
          h('ul', { class: 'carrera-gestion__plantilla' }, d.plantilla.map((f) => h('li', {}, caraRedonda(f),
            h('span', {}, h('strong', {}, f.nombre, f.soyYo ? h('small', {}, ' (tú)') : null)), h('em', {}, f.posicion),
            f.capitan ? h('span', { class: 'carrera-capitan' }, 'C') : !(c.soyCapitan && !f.soyYo) ? h('span', {}) : null,
            c.soyCapitan && !f.soyYo ? h('button', { class: 'btn btn--compacto carrera-quitar', type: 'button', onclick: () => confirmar(`${f.nombre} saldrá del club. Lo que ha mejorado se pierde con él; puede volver a entrar con el código.`, () => api.echarCarrera(f.ref), `${f.nombre} ya no está en el club.`) }, 'Expulsar') : null)))),
        c.soyCapitan ? h('section', { class: 'carrera-form__paso' }, h('h3', {}, 'Escudo del club'),
          SubirEscudo({ actual: c.escudo?.url || null, onCambio: (v) => { escudo = v; } }),
          h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => {
            if (escudo === undefined) { aviso.textContent = 'Sube una imagen o quita la que hay.'; return; }
            hacer(() => api.escudoCarrera(escudo), escudo ? 'Escudo guardado.' : 'Escudo quitado.');
          } }, 'Guardar escudo')) : null,
        c.soyCapitan && otros.length ? h('section', { class: 'carrera-form__paso' }, h('h3', {}, 'Pasar la capitanía'),
          h('small', { class: 'texto-suave' }, 'El capitán decide la alineación, la táctica, los amistosos y las órdenes del partido. Si vas a estar fuera, pásasela a otro.'),
          h('select', { class: 'selector', onchange: (e) => { if (e.target.value) confirmar(`${otros.find((f) => f.ref === e.target.value).nombre} pasará a ser el capitán.`, () => api.capitanCarrera(e.target.value), 'Capitanía pasada.'); } },
            h('option', { value: '' }, 'Elige a quién…'), otros.map((f) => h('option', { value: f.ref }, `${f.nombre} (${f.posicion})`)))) : null,
        h('section', { class: 'carrera-form__paso' }, h('h3', {}, 'Salir del club'),
          h('small', { class: 'texto-suave' }, c.soyCapitan && otros.length ? 'Como capitán, antes de salir tienes que pasar la capitanía.'
            : c.soyCapitan ? 'Eres el único: si sales, el club se borra.' : 'Si sales, tu futbolista y lo que has mejorado se pierden.'),
          h('button', { class: 'btn btn--secundario carrera-btn-rojo', type: 'button', disabled: c.soyCapitan && otros.length > 0,
            onclick: () => confirmar(c.soyCapitan ? 'El club se borrará con su temporada.' : 'Tu futbolista se pierde con todo lo mejorado.', () => api.salirCarrera(), 'Has salido del club.') }, icon('log-in', { size: 18 }), 'Salir del club')),
        aviso);
    } });
  }

  // ── Estadísticas (7 dic) ──
  function LosMejores() {
    const e = d.estadisticas; if (!e || !e.jugados) return null;
    const lid = e.lideres;
    const tarjeta = (titulo, x, dibujo) => h('div', { class: 'carrera-mejor' }, x ? caraDe(x, 'sm') : null,
      h('small', {}, dibujo, titulo), h('strong', {}, x ? x.nombre.split(' ')[0] : '—'), x ? h('b', {}, String(x.valor).replace('.', ',')) : null);
    return h('div', { class: 'carrera-bloque' }, Titulo('Los mejores', h('small', { class: 'carrera-titulo__dato' }, `${e.jugados} ${e.jugados === 1 ? 'partido' : 'partidos'}`)),
      h('div', { class: 'carrera-mejores' }, tarjeta('Goles', lid.goles, Ilustrado('goal', 16)), tarjeta('Asist.', lid.asistencias, h('img', { src: '/iconos/bota.webp', alt: '', width: 16, height: 16 })),
        tarjeta('Nota', lid.nota, Ilustrado('star', 16)), tarjeta('MVP', lid.mvp, Ilustrado('trophy', 16))));
  }
  function Estadisticas() {
    const e = d.estadisticas; if (!e || !e.jugados) return null;
    return Plegable('estadisticas', 'chart-column', 'Estadísticas completas', null,
      h('table', { class: 'carrera-tabla carrera-tabla--est' },
        h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, 'Jugador'), h('th', { title: 'Partidos' }, 'PJ'), h('th', { title: 'Goles' }, 'G'), h('th', { title: 'Asistencias' }, 'A'), h('th', { title: 'Nota media' }, 'Nota'), h('th', { title: 'Tarjetas' }, 'T'))),
        h('tbody', {}, e.jugadores.map((x, i) => h('tr', { class: x.yo ? 'is-yo' : null },
          h('td', {}, String(i + 1)),
          h('td', {}, h('span', { class: 'carrera-tabla__equipo' }, caraDe(x, 'sm') || chipPos(x.posicion), h('span', {}, x.nombre))),
          h('td', {}, String(x.pj)), h('td', {}, String(x.goles)), h('td', {}, String(x.asistencias)),
          h('td', {}, x.nota != null ? h('strong', {}, String(x.nota).replace('.', ',')) : '—'),
          h('td', {}, h('span', { class: 'carrera-tarjetas' }, x.amarillas ? h('span', {}, h('span', { class: 'tarjeta tarjeta--amarilla' }), String(x.amarillas)) : null,
            x.rojas ? h('span', {}, h('span', { class: 'tarjeta tarjeta--roja' }), String(x.rojas)) : null, !x.amarillas && !x.rojas ? '—' : null)))))));
  }
  // ── Habilidades especiales desbloqueables (7 dic) ──
  const placa = (efecto) => PlacaEspecial({ efecto, nombre: EFECTOS[efecto]?.nombre || efecto, efectoNombre: EFECTOS[efecto]?.nombre || efecto, principal: true }, { tamano: 'md' });
  const NOMBRE_TROFEO_FICHA = { campeon: 'campeón de liga', ascenso: 'ascenso', pichichi: 'pichichi', mejor: 'mejor jugador del club', asistente: 'máximo asistente', seleccion: 'internacional' };
  function Habilidades() {
    const hb = d.habilidades; if (!hb) return null;
    const elegidas = hb.activas.map((x) => x.efecto);
    const guardar = async (lista, cerrar) => {
      try { d = await api.habilidadesCarrera(lista); cerrar?.(); pintar(); Toast('Habilidades guardadas.'); } catch (e) { Toast(e?.message || 'No se ha podido guardar.'); }
    };
    const huecos = Array.from({ length: HUECOS }, (_, i) => {
      const act = hb.activas[i];
      const abierto = i < hb.abiertos;
      const puedeCambiar = !(hb.cerradas && !hb.auto);
      if (act) {
        return h('li', { class: ['carrera-hueco', 'is-lleno', act.tipo === 'premio' && 'is-premio'] },
          h('button', { type: 'button', class: 'carrera-hueco__boton', disabled: !puedeCambiar, onclick: () => elegirHueco(i), title: EFECTOS[act.efecto]?.texto || '' },
            placa(act.efecto),
            h('strong', {}, EFECTOS[act.efecto]?.nombre || act.efecto),
            h('small', {}, act.tipo === 'premio' ? 'De premio' : `De ${(NOMBRE_ATRIBUTO[act.atributo] || act.atributo).toLowerCase()} (${act.valor})`)));
      }
      if (abierto) return h('li', { class: 'carrera-hueco is-libre' }, h('button', { type: 'button', class: 'carrera-hueco__boton', onclick: () => elegirHueco(i) },
        h('span', { class: 'carrera-hueco__vacio' }, icon('plus', { size: 26 })), h('strong', {}, 'Elegir'), h('small', {}, 'Hueco libre')));
      const texto = i === 0 && !hb.huecoAtributo && hb.proximoAtributo
        ? `Llega a ${UMBRAL_ESPECIAL} en ${NOMBRE_ATRIBUTO[hb.proximoAtributo.atributo].toLowerCase()} (te faltan ${hb.proximoAtributo.falta})`
        : 'Gana un trofeo de temporada';
      return h('li', { class: 'carrera-hueco is-cerrado' }, h('span', { class: 'carrera-hueco__boton' },
        h('span', { class: 'carrera-hueco__vacio' }, icon('lock', { size: 26 })), h('small', {}, texto)));
    });
    function elegirHueco(i) {
      const actual = hb.activas[i]?.efecto || null;
      const otras = elegidas.filter((e) => e !== actual);
      const premiosUsados = hb.activas.filter((x, k) => k !== i && x.tipo === 'premio').length;
      const puedePremio = premiosUsados < hb.huecosPremio;
      // Diseño del usuario (tablero 6): una lista con placa, nombre y qué hace; se marca una y «Elegir».
      // Las que aún no se pueden van al final, en gris y con candado y lo que falta.
      let marcada = actual;
      const atrs = d.yo?.atributos || {};
      const posibles = [...hb.opciones.atributo, ...(puedePremio ? hb.opciones.premio : [])];
      const bloqueadas = [
        ...Object.entries(ESPECIAL_DE).filter(([atr, ef]) => (atrs[atr] || 0) < UMBRAL_ESPECIAL && !posibles.some((o) => o.efecto === ef) && EFECTOS[ef])
          .sort((x, y) => (atrs[y[0]] || 0) - (atrs[x[0]] || 0)).slice(0, 3)
          .map(([atr, ef]) => ({ efecto: ef, motivo: `${NOMBRE_ATRIBUTO[atr]} ${UMBRAL_ESPECIAL} para desbloquear (tienes ${Math.floor(atrs[atr] || 0)})` })),
        ...(!puedePremio ? hb.opciones.premio.slice(0, 2).map((o) => ({ efecto: o.efecto, motivo: 'Gana un trofeo de temporada' })) : []),
      ];
      abrirHoja({ titulo: 'Elige una habilidad', clase: 'hoja--carrera', contenido: ({ cerrar }) => {
        const libres = HUECOS - hb.activas.length;
        const boton = h('button', { class: 'btn btn--primario', type: 'button', disabled: !marcada || marcada === actual, onclick: () => {
          const lista = [...otras]; lista.splice(i, 0, marcada); guardar(lista, cerrar);
        } }, icon('check', { size: 20 }), 'Elegir');
        const tarjeta = (o) => {
          const usada = otras.includes(o.efecto);
          return h('button', { type: 'button', class: ['carrera-hab-opcion', o.efecto === marcada && 'is-activa'], disabled: usada,
            onclick: (e) => { marcada = o.efecto; e.currentTarget.closest('.carrera-hab-hoja').querySelectorAll('.carrera-hab-opcion').forEach((b) => b.classList.toggle('is-activa', b === e.currentTarget)); boton.disabled = marcada === actual; } },
            placa(o.efecto),
            h('span', {}, h('strong', {}, EFECTOS[o.efecto]?.nombre || o.efecto),
              h('small', {}, EFECTOS[o.efecto]?.texto || ''),
              h('small', { class: 'carrera-hab-opcion__fuerza' }, o.tipo === 'premio' ? `De premio · fuerza ${Math.round(PESO_PREMIO * 100)} %` : `Tu ${NOMBRE_ATRIBUTO[o.atributo]}: ${o.valor} · fuerza ${Math.round(o.peso * 100)} %`)),
            usada ? h('small', { class: 'carrera-hab-opcion__nota' }, 'Ya la tienes') : h('span', { class: 'carrera-hab-opcion__marca', 'aria-hidden': 'true' }, icon('check', { size: 18 })));
        };
        return h('div', { class: 'carrera-hab-hoja' },
          h('p', { class: 'carrera-hoja__lema' }, actual ? 'Cambia la habilidad de este hueco.' : `Te ${libres === 1 ? 'queda' : 'quedan'} ${libres} de ${HUECOS} huecos.`),
          hb.cerradas ? h('p', { class: 'form__aviso' }, 'Con la liga en juego solo puedes llenar huecos libres; las elegidas se cambian entre temporadas.') : null,
          h('div', { class: 'carrera-hab-lista' }, posibles.map(tarjeta),
            bloqueadas.map((b) => h('div', { class: 'carrera-hab-opcion is-bloqueada' }, placa(b.efecto),
              h('span', {}, h('strong', {}, EFECTOS[b.efecto]?.nombre || b.efecto), h('small', {}, b.motivo)), icon('lock', { size: 22 })))),
          !posibles.length ? h('p', { class: 'texto-suave' }, `Ningún atributo llega aún a ${UMBRAL_ESPECIAL}.`) : null,
          boton);
      } });
    }
    return h('section', { class: 'carrera-caja carrera-habilidades' },
      h('h3', { class: 'carrera-caja__titulo' }, 'Habilidades especiales', h('span', {}, `${hb.activas.length} de ${HUECOS}`)),
      h('ul', { class: 'carrera-huecos' }, huecos),
      hb.auto && hb.activas.length ? h('p', { class: 'texto-suave' }, 'Puesta sola con tu mejor atributo. Puedes cambiarla cuando quieras hasta que la elijas.') : null,
      hb.fichas ? h('p', { class: 'texto-suave' }, `Fichas de premio: ${hb.fichas} (abren ${hb.huecosPremio} ${hb.huecosPremio === 1 ? 'hueco' : 'huecos'}).`) : null,
      h('details', { class: 'carrera-seleccion__reglas' }, h('summary', {}, '¿Cómo funcionan?'),
        h('ul', {},
          h('li', {}, `Tienes hasta ${HUECOS} huecos. El primero se abre al llegar a ${UMBRAL_ESPECIAL} en un atributo: eliges la habilidad de uno de tus atributos de ${UMBRAL_ESPECIAL} o más. Cuanto más alto el atributo, más fuerte (al máximo desde 96).`),
          h('li', {}, `Los otros dos se ganan con trofeos de temporada (${Object.values(NOMBRE_TROFEO_FICHA).join(', ')}): cada trofeo es una ficha. En ellos puedes poner otra de atributo o una de premio (liderazgo, gol decisivo, penaltis, faltas…), que no depende de ningún atributo y tiene fuerza ${Math.round(PESO_PREMIO * 100)} %.`),
          h('li', {}, 'Con la liga en juego solo se llenan huecos libres; cambiar las elegidas, entre temporadas.'))));
  }

  // ── Selección (7 dic) ──
  function TuSeleccion() {
    const sel = d.seleccion; if (!sel) return null;
    const p = sel.previsto;
    const NOMBRE_ATR = { tiro: 'tiro', regate: 'regate', velocidad: 'velocidad', pase: 'pase', vision: 'visión', cabeza: 'cabeza', entrada: 'entrada', colocacion: 'colocación', porteria: 'portería', fisico: 'físico' };
    const llega = p && p.puntuacion >= sel.umbral && p.suficientes;
    const barra = p ? Math.max(0, Math.min(100, Math.round((p.puntuacion / sel.umbral) * 100))) : 0;
    const estado = sel.convocadoAhora ? `¡Convocado! Esta semana estás con ${sel.nombre}.`
      : !sel.ventana ? 'Esta temporada ya no quedan parones de selecciones.'
        : p?.enCurso ? `El seleccionador ya ha dado la lista del ${sel.ventana.nombre.toLowerCase()}.`
          : llega ? 'Si sigues así, vas convocado.' : !p?.suficientes ? `Juega al menos ${sel.minPartidos} de las jornadas ${p.desde} a ${p.hasta} para que el seleccionador te tenga en cuenta (llevas ${p.pj}).`
            : `Te faltan ${Math.ceil((sel.umbral - p.puntuacion) * 10) / 10} puntos para ir convocado.`;
    return h('section', { class: ['carrera-caja', 'carrera-seleccion', sel.convocadoAhora || llega ? 'is-convocado' : null] },
      h('h3', { class: 'carrera-caja__titulo' }, 'Tu selección', h('span', {}, sel.internacional ? `${sel.internacional} ${sel.internacional === 1 ? 'partido' : 'partidos'}` : 'Sin debutar')),
      h('div', { class: 'carrera-seleccion__fila' },
        h('span', { class: 'carrera-seleccion__bandera', 'aria-hidden': 'true' }, sel.bandera),
        h('div', {}, h('strong', {}, `${sel.nombre} `, h('small', {}, `· ${sel.nivelNombre}`)), p ? h('div', { class: 'barra' }, h('span', { style: `width:${barra}%` })) : null),
        p ? h('span', { class: 'carrera-seleccion__nota' }, h('b', {}, String(p.puntuacion).replace('.', ',')), h('small', {}, `de ${sel.umbral}`)) : null),
      sel.ventana ? h('p', { class: 'carrera-seleccion__cuando' }, icon('calendar-days', { size: 16 }), `Próxima convocatoria: ${sel.ventana.partidos === 1 ? `jornada ${sel.ventana.desde}` : `jornadas ${sel.ventana.jornadas.join(' y ')}`}`) : null,
      h('p', { class: ['carrera-seleccion__estado', llega || sel.convocadoAhora ? 'is-ok' : null] }, estado),
      sel.historial.length ? h('p', { class: 'texto-suave' }, `Esta temporada: convocado en ${sel.historial.length === 1 ? 'la jornada' : 'las jornadas'} ${sel.historial.map((x) => x.numero).join(', ')}.`) : null,
      h('details', { class: 'carrera-seleccion__reglas' }, h('summary', {}, 'Cómo se calcula'),
        p ? h('p', { class: 'texto-suave' }, `El seleccionador mira las jornadas ${p.desde} a ${p.hasta}${p.jugadasEvaluadas ? ` (llevas ${p.jugadasEvaluadas} jugadas)` : ''}. ${p.via === 'posicion' ? `Por tu especialidad (${NOMBRE_ATR[p.especialidad]}) sacarías ${String(p.viaEspecialidad).replace('.', ',')}` : `Por tu posición sacarías ${String(p.viaPosicion).replace('.', ',')}`}.`) : null,
        p ? h('ul', { class: 'carrera-seleccion__desglose' },
          p.via === 'posicion' ? h('li', { class: 'is-via' }, h('span', {}, 'Por tu posición'), h('b', {}, `media ${p.media} `, icon('check', { size: 14 })))
            : h('li', { class: 'is-via' }, h('span', {}, `Por tu ${NOMBRE_ATR[p.especialidad]}`), h('b', {}, `${p.valorEspecialidad} − ${DESCUENTO_ESPECIALIDAD} `, icon('check', { size: 14 }))),
          h('li', { title: p.nota != null ? `Nota media ${String(p.nota).replace('.', ',')}` : '' }, h('span', {}, 'Forma'), h('b', {}, `${p.forma > 0 ? '+' : ''}${String(p.forma).replace('.', ',')}`)),
          h('li', {}, h('span', {}, 'Categoría'), h('b', {}, `+${p.bono}`))) : null,
        h('ul', {},
          h('li', {}, `Dos parones por temporada: ${VENTANAS.map((v) => `jornada ${v.desde}${v.partidos > 1 ? ` y ${v.desde + 1}` : ''}`).join(' y ')}. Como mucho te pierdes 3 partidos de liga.`),
          h('li', {}, `El seleccionador mira las ${JORNADAS_EVALUADAS} jornadas anteriores: tienes que haber jugado al menos ${MIN_PARTIDOS}. Cuenta lo mejor de dos vías: tu media en tu posición, o tu mejor atributo de los de tu posición menos ${DESCUENTO_ESPECIALIDAD}. Se suma tu forma (tu nota frente a la normal de tu posición) y la categoría del club (Tercera +${BONO_DIVISION[3]}, Segunda +${BONO_DIVISION[2]}, Primera +${BONO_DIVISION[1]}).`),
          h('li', {}, `Lo que hace falta según el país: ${Object.values(NIVELES_SELECCION).map((n) => `${n.nombre.toLowerCase()} ${n.umbral}`).join(' · ')}. De un mismo club va como mucho uno por país y posición.`),
          h('li', {}, `Convocado: no juegas con el club, pero tu entrenamiento específico de esa semana cuenta ×${FACTOR_ENTRENO} y ganas +${EXPERIENCIA_ESPECIALIDAD} en tu especialidad (${NOMBRE_ATR[sel.premio.atributo]}) por partido. Si estás lesionado, no vas.`))));
  }

  // ── Fin de temporada, palmarés y trofeos (fase 4, 7 dic) ──
  const ICONO_TROFEO = { campeon: 'trophy', ascenso: 'trending-up', pichichi: 'target', mejor: 'star', asistente: 'share-2', seleccion: 'flag' };
  function textoTemporada(u) {
    const div = u.divisionNombre ? ` de ${u.divisionNombre}` : '';
    const base = u.puesto === 1 ? `¡Campeones${div} con ${u.puntos} puntos!` : `Acabasteis en el puesto ${u.puesto}${div} con ${u.puntos} puntos. Campeón: ${u.campeon}.`;
    const mov = u.movimiento === 'asciende' ? ` ¡Ascenso a ${u.siguienteNombre}!` : u.movimiento === 'desciende' ? ` Toca bajar a ${u.siguienteNombre}.` : u.siguienteNombre ? ` Seguís en ${u.siguienteNombre}.` : '';
    return base + mov;
  }
  const delClub = (x) => (x ? d.plantilla.find((f) => (x.ref && f.ref === x.ref) || f.nombre === x.nombre) : null);
  const caraRedonda = (f) => h('span', { class: 'carrera-cara is-redonda' }, retrato(f, d.club.escudo, 'sm'));
  const caraDe = (x, tam = 'md') => { const f = delClub(x); return f ? h('span', { class: 'carrera-cara' }, retrato(f, d.club.escudo, tam)) : null; };
  function premiosLista(p) {
    if (!p) return null;
    const fila = (ic, titulo, quien, dato, x) => h('li', {}, h('span', { class: 'carrera-premios__icono' }, icon(ic, { size: 30 })),
      h('span', {}, h('small', {}, titulo), h('strong', {}, quien, h('b', {}, ` · ${dato}`))), caraDe(x));
    return h('ul', { class: 'carrera-premios' },
      p.pichichi ? fila('boot', 'Pichichi de la liga', `${p.pichichi.nombre}${p.pichichi.delClub ? '' : ` (${p.pichichi.equipoNombre})`}`, `${p.pichichi.goles} goles`, p.pichichi.delClub ? p.pichichi : null) : null,
      p.mejorJugador ? fila('trophy', 'Mejor jugador del club', p.mejorJugador.nombre, String(p.mejorJugador.nota).replace('.', ','), p.mejorJugador) : null,
      p.asistente ? fila('handshake', 'Máximo asistente', p.asistente.nombre, `${p.asistente.asistencias} asist.`, p.asistente) : null);
  }
  function FinTemporada(u) {
    return h('div', { class: ['carrera-findeliga', u.movimiento ? `is-${u.movimiento}` : null, u.puesto === 1 ? 'is-campeon' : null] },
      u.puesto === 1 || u.movimiento ? h('span', { class: 'carrera-findeliga__icono' }, icon(u.puesto === 1 ? 'trophy' : u.movimiento === 'asciende' ? 'trending-up' : 'trending-down', { size: 44 })) : null,
      u.puesto === 1 || u.movimiento ? h('h2', { class: 'carrera-findeliga__titular' },
        u.puesto === 1 ? '¡Campeones!' : u.movimiento === 'asciende' ? h('span', {}, '¡Ascenso a', h('br'), `${u.siguienteNombre}!`) : h('span', {}, 'Descenso a', h('br'), u.siguienteNombre)) : null,
      h('p', { class: 'carrera-findeliga__linea' }, `${u.puesto}.º de ${u.divisionNombre || 'liga'} con ${u.puntos} puntos`),
      h('p', { class: 'carrera-findeliga__texto' }, textoTemporada(u)),
      premiosLista(u.premios));
  }
  function Palmares() {
    const pal = d.liga?.palmares || [];
    if (!pal.length) return null;
    return Plegable('palmares', 'trophy', 'Palmarés', `${pal.length} ${pal.length === 1 ? 'temporada' : 'temporadas'}`,
      h('ul', { class: 'carrera-palmares' }, [...pal].reverse().map((u) => h('li', { class: u.puesto === 1 ? 'is-campeon' : null },
        h('span', { class: 'carrera-palmares__t' }, `T${u.temporada}`),
        h('span', { class: 'carrera-palmares__texto' }, h('strong', {}, `${u.puesto}.º${u.divisionNombre ? ` en ${u.divisionNombre}` : ''}`),
          h('small', {}, [`${u.puntos} pts`, u.premios?.pichichi?.delClub ? `pichichi: ${u.premios.pichichi.nombre}` : null, u.premios?.mejorJugador ? `mejor: ${u.premios.mejorJugador.nombre}` : null].filter(Boolean).join(' · ')),
          u.puesto === 1 || u.movimiento ? h('span', { class: 'carrera-palmares__chips' },
            u.puesto === 1 ? h('span', { class: 'carrera-palmares__chip is-campeon' }, icon('trophy', { size: 14 }), 'Campeón') : null,
            u.movimiento ? h('span', { class: ['carrera-palmares__chip', `is-${u.movimiento}`] }, icon(u.movimiento === 'asciende' ? 'trending-up' : 'trending-down', { size: 14 }), u.movimiento === 'asciende' ? 'Ascenso' : 'Descenso') : null) : null)))));
  }
  // Medallas del modo carrera (diseño del usuario, 8 dic): se piden aparte y se pintan cuando llegan
  let medallasCarrera = null;
  function TrofeosYMedallas() {
    const t = d.estadisticas?.trofeos || [];
    const pie = h('a', { class: 'carrera-fila-enlace', href: '#/logros' }, h('span', {}, 'Ver todas'), icon('chevron-right', { size: 20 }));
    const caja = h('section', { class: 'carrera-caja carrera-medallas' },
      h('h3', { class: 'carrera-caja__titulo' }, 'Tus trofeos y medallas'),
      t.length ? h('ul', { class: 'carrera-trofeos' }, t.map((x) => h('li', { class: `is-${x.tipo}` }, icon(ICONO_TROFEO[x.tipo] || 'award', { size: 20 }), h('span', {}, x.texto), h('small', {}, `T${x.temporada}`)))) : null,
      pie);
    const pintarMedallas = () => {
      const lista = (medallasCarrera || []).filter((l) => l.categoria === 'carrera')
        .sort((a, b) => (b.conseguido_at ? 1 : 0) - (a.conseguido_at ? 1 : 0) || (b.progreso / b.umbral) - (a.progreso / a.umbral)).slice(0, 4);
      if (lista.length) pie.before(h('div', { class: 'carrera-medallas__fila' }, lista.map((l) => Medalla(l, { onClick: () => abrirMedalla(l) }))));
    };
    if (medallasCarrera) pintarMedallas();
    else api.misLogros().then((l) => { medallasCarrera = l; pintarMedallas(); }).catch(() => {});
    return caja;
  }
  // ── Mi jugador › Trayectoria ──
  function Trayectoria() {
    return h('div', { class: 'carrera' }, TuTemporada(), TuSeleccion(), TrofeosYMedallas(),
      h('button', { type: 'button', class: 'carrera-fila-enlace carrera-fila-enlace--suelta', onclick: abrirEditar }, icon('pencil', { size: 20 }), h('span', {}, 'Editar mi futbolista'), icon('chevron-right', { size: 20 })));
  }
  function TuTemporada() {
    const e = d.estadisticas; if (!e) return null;
    const yo = e.jugadores.find((x) => x.yo); const filas = e.misPartidos;
    if (!yo || !yo.pj) return h('section', { class: 'carrera-caja' }, h('h3', { class: 'carrera-caja__titulo' }, 'Tu temporada'), h('p', { class: 'texto-suave' }, 'Aún no has jugado ningún partido de liga.'));
    const dato = (n, t) => h('div', {}, h('strong', {}, String(n).replace('.', ',')), h('small', {}, t));
    const fila = (f) => {
      const res = f.marcador[0] > f.marcador[1] ? 'V' : f.marcador[0] < f.marcador[1] ? 'D' : 'E';
      return h('li', {}, h('button', { type: 'button', onclick: () => verPartido(f.jornada), 'aria-label': `Jornada ${f.jornada}: ver el partido` },
        h('span', { class: 'carrera-calendario__rival' }, Escudo(f.escudo, { tamano: 'sm' }), h('span', {}, `${f.casa ? '' : '@ '}${f.rival}`,
          h('small', { class: 'carrera-mispartidos__detalle' }, [f.goles ? `${f.goles} ${f.goles === 1 ? 'gol' : 'goles'}` : null, f.asistencias ? `${f.asistencias} asist.` : null,
            f.mvp ? 'MVP' : null, f.lesion ? 'lesión' : null, f.roja ? 'roja' : null, f.titular ? null : 'suplente'].filter(Boolean).join(' · ')))),
        h('span', { class: ['carrera-nota', f.nota >= 7 ? 'is-alta' : f.nota >= 5.5 ? 'is-media' : 'is-baja'], title: 'Tu nota' }, String(f.nota).replace('.', ',')),
        h('strong', { class: ['carrera-calendario__res', `is-${res}`] }, `${f.marcador[0]}-${f.marcador[1]}`)));
    };
    return h('section', { class: 'carrera-caja' },
      h('h3', { class: 'carrera-caja__titulo' }, 'Tu temporada'),
      h('div', { class: 'carrera-puntos carrera-temporada' }, dato(yo.pj, yo.pj === 1 ? 'partido' : 'partidos'), dato(yo.goles, yo.goles === 1 ? 'gol' : 'goles'), dato(yo.asistencias, 'asist.'), dato(yo.nota ?? '—', 'nota')),
      h('p', { class: 'texto-suave' }, `Momentos clave: ${yo.ganados} bien, ${yo.perdidos} mal de ${yo.momentos}${yo.mvp ? ` · MVP ${yo.mvp} ${yo.mvp === 1 ? 'vez' : 'veces'}` : ''}${yo.lesiones ? ` · ${yo.lesiones} ${yo.lesiones === 1 ? 'lesión' : 'lesiones'}` : ''}`),
      h('ul', { class: 'carrera-calendario carrera-mispartidos' }, filas.slice(0, 5).map(fila)),
      filas.length > 5 ? h('details', { class: 'carrera-otros', open: abiertos.has('mispartidos'), ontoggle: (e) => { if (e.currentTarget.open) abiertos.add('mispartidos'); else abiertos.delete('mispartidos'); } },
        h('summary', { class: 'carrera-fila-enlace' }, h('span', {}, `Ver los ${filas.length - 5} anteriores`), icon('chevron-down', { size: 18 })),
        h('ul', { class: 'carrera-calendario carrera-mispartidos' }, filas.slice(5).map(fila))) : null);
  }

  // ── Entrenamiento específico (7 dic, a petición del usuario) ──
  const pct = (x) => `${(Math.round(x * 1000) / 10).toLocaleString('es-ES')} %`;
  const masUno = (x) => `+${x.toLocaleString('es-ES')}`;
  const RESULTADO_ENTRENO = { ok: 'Bien', tocado: 'Acabó tocado', lesion: 'Se lesionó' };
  function Entreno(dec) {
    const e = dec.entreno; if (!e) return null;
    const elegido = e.elegido || { atributo: null, intensidad: null };
    const cerrado = dec.preferenciasCerradas;
    const guardar = (cambio) => preferir({ entreno: cambio }, cambio ? 'Entrenamiento específico guardado.' : 'Sin entrenamiento específico.');
    const atributo = elegido.atributo;
    const tono = e.carga > 4 ? 'roja' : e.carga > 2 ? 'ambar' : 'verde';
    return h('section', { class: 'carrera-entreno' },
      h('div', { class: 'carrera-entreno__cabeza' }, h('h3', {}, 'Entrenamiento de la semana'),
        h('span', { class: ['carrera-entreno__carga', `is-${tono}`], title: `Carga ${e.carga}` }, icon('battery-full', { size: 16 }), `Cuerpo: ${e.estado.toLowerCase()}`)),
      // La lista es la del móvil: va invisible encima de la fila, que enseña lo elegido
      h('label', { class: ['carrera-trabajas', !atributo && 'is-vacio', cerrado && 'is-cerrado'] }, h('span', {}, 'Qué trabajas'),
        h('span', { class: 'carrera-trabajas__valor' }, atributo ? iconoAtributo(atributo, 22) : null, h('b', {}, atributo ? `${NOMBRE_ATRIBUTO[atributo]} ${d.yo.atributos[atributo]}` : 'Elige'), icon('chevron-down', { size: 18 })),
        h('select', { disabled: cerrado, onchange: (ev) => guardar(ev.target.value ? { atributo: ev.target.value, intensidad: elegido.intensidad || 'media' } : null) },
          h('option', { value: '' }, 'Sin entrenamiento específico'),
          ATRIBUTOS.filter((a) => a !== 'porteria' || d.yo.posicion === 'POR').map((a) => h('option', { value: a, selected: atributo === a }, `${NOMBRE_ATRIBUTO[a]} (${d.yo.atributos[a]})`)))),
      h('p', { class: 'carrera-entreno__sub' }, 'Cuánto aprietas'),
      Opciones(e.opciones, atributo ? elegido.intensidad : null, (x) => guardar({ atributo, intensidad: x }), cerrado || !atributo, { clase: 'carrera-opciones--intensidad', extra: (o) => [
        h('b', {}, masUno(Math.round(o.sube * factorProgreso(atributo ? d.yo.atributos[atributo] : 65) * 100) / 100)),
        h('small', {}, `Lesión ${pct(o.lesion)}`), h('small', {}, `Tocado ${pct(o.tocado)}`)] }),
      atributo ? null : h('p', { class: 'carrera-entreno__elige' }, 'Elige primero qué trabajas.'),
      e.estaSemana ? h('p', { class: ['carrera-entreno__resultado', `is-${e.estaSemana.estado}`] }, `Esta semana: ${NOMBRE_ATRIBUTO[e.estaSemana.atributo]} ${masUno(e.estaSemana.sube)} · ${RESULTADO_ENTRENO[e.estaSemana.estado]}`)
        : e.ultimo ? h('p', { class: ['carrera-entreno__resultado', `is-${e.ultimo.estado}`] }, `Jornada ${e.ultimo.numero}: ${NOMBRE_ATRIBUTO[e.ultimo.atributo]} ${masUno(e.ultimo.sube)} · ${RESULTADO_ENTRENO[e.ultimo.estado]}`) : null,
      h('details', { class: 'carrera-seleccion__reglas' }, h('summary', {}, '¿Qué riesgo tiene?'),
        h('ul', {}, h('li', {}, 'Cuanto más fuerte, más mejora y más riesgo: con una lesión no juegas; tocado, juegas pero rindes menos y sales en el 61\'.'),
          h('li', {}, 'El riesgo crece si encadenas semanas fuertes. Una semana ligera lo baja.'),
          h('li', {}, 'Cuanto más alto está el atributo, menos sube cada semana (el número de arriba ya lo cuenta). Lo que mejoras es para siempre.'))));
  }

  // ── Directo del partido del club ──
  let pidiendoDirecto = false; // un sondeo no pisa a otro si la red va lenta
  let otraVez = false; // se ha pedido mientras había otro en marcha (una decisión, volver a la app): se repite al acabar
  let sinRed = false; // para avisar del corte una vez, no en cada reintento
  let desfaseVivo = 0; // reloj del móvil − reloj del servidor, al llegar la última respuesta
  const enDirectoC = () => document.body.contains(contenedor) && window.location.hash.startsWith('#/carrera/directo');
  /**
   * Siguiente pregunta: justo al cambiar de minuto (cada 3,3 s), que es cuando puede pasar algo, así cada jugada sale en
   * su momento con las mismas preguntas (24 dic; antes, cada 3 s sin mirar el minuto). En la cuenta atrás, cada 3 s.
   */
  function programarSondeo(espera = null) {
    clearTimeout(sondeo);
    const dv = vivo?.directo;
    const ms = espera ?? (dv && !dv.antes && dv.minuto < 90
      ? Math.max(400, esperaSondeo(Date.now() - desfaseVivo, 3500, [dv.inicio + ((dv.minuto + 1) / 90) * dv.duracion], 150)) : 3000);
    sondeo = setTimeout(() => { if (enDirectoC()) cargarDirecto(); else pararSondeo(); }, ms);
  }
  async function cargarDirecto() {
    if (pidiendoDirecto) { otraVez = true; return; }
    clearTimeout(sondeo);
    pidiendoDirecto = true;
    try {
      // En segundo plano se sigue preguntando para que hable el narrador, pero no cuenta como conectado
      vivo = await conLimite(api.carreraDirecto({ oculta: document.hidden }));
      if (!enDirectoC()) { pararSondeo(); return; }
      sinRed = false;
      if (vivo.directo) desfaseVivo = Date.now() - vivo.directo.ahora;
      vozInicio(vivo.directo);
      relojCuentaAtras(vivo.directo);
      if (vivo.decisiones && !vivo.directo?.amistoso) d = { ...d, decisiones: vivo.decisiones };
      pintar();
      if (!vivo.directo) { pararSondeo(); return; }
      programarSondeo();
    } catch (e) {
      if (!sinRed) Toast(e?.message || 'Se ha cortado la conexión.', { tipo: 'error' });
      sinRed = true;
      if (enDirectoC()) programarSondeo(2000);
    } finally {
      pidiendoDirecto = false;
      if (otraVez) { otraVez = false; if (enDirectoC()) cargarDirecto(); }
    }
  }
  // Voz del narrador (13 dic): al arrancar, una vez por partido (su `inicio`) si se ve empezar (hasta el 2'), en cada gol nuevo y al final
  function vozInicio(dv) {
    if (!dv) { // el partido que se estaba viendo ya ha acabado (el servidor deja de mandar el directo al terminar)
      if (enVivo != null && !finalizados.has(enVivo)) { finalizados.add(enVivo); narrar('final'); }
      enVivo = null;
      return;
    }
    if (dv.antes) return;
    enVivo = dv.inicio;
    const goles = dv.partido?.goles?.length || 0;
    const antes = golesVistos.get(dv.inicio);
    golesVistos.set(dv.inicio, goles);
    if (antes != null && goles > antes) { // uno por sondeo aunque entren dos goles a la vez (cuenta el último)
      const lista = (dv.partido?.goles || []).slice().sort((a, b) => a.minuto - b.minuto);
      narrarGol(jugadaMarcador(lista, lista.length - 1));
    }
    // Paradas y palos nuevos (si no ha entrado un gol en este sondeo): una frase (`ocasionPrincipal`)
    const ocas = (dv.partido?.hechos || []).filter(ocasionDe).sort((a, b) => a.minuto - b.minuto);
    const ocAntes = ocasionesVistas.get(dv.inicio);
    ocasionesVistas.set(dv.inicio, ocas.length);
    if (ocAntes != null && ocas.length > ocAntes && !(antes != null && goles > antes)) narrarOcasion(ocasionDe(ocasionPrincipal(ocas.slice(ocAntes))));
    // Últimos minutos con el partido apretado: una vez, si en este sondeo no ha pasado nada más
    if (antes != null && goles === antes && ocas.length === ocAntes && !ultimos.has(dv.inicio)) {
      const frase = finalApretado(dv.minuto, dv.partido?.golesLocal, dv.partido?.golesVisitante);
      if (frase) { ultimos.add(dv.inicio); narrarUltimo(frase); }
    }
    if (dv.minuto >= 90 && antes != null && !finalizados.has(dv.inicio)) { finalizados.add(dv.inicio); narrar('final'); }
    if (dv.minuto > 2 || narrados.has(dv.inicio)) return;
    narrados.add(dv.inicio);
    narrar('inicio');
  }
  function pararSondeo() { clearTimeout(sondeo); sondeo = null; clearInterval(tic); tic = null; }
  // Lo que cuenta la intro (21 dic): el amistoso y un partido de liga sin nada especial llevan su frase propia
  function previaVoz(dv) {
    if (dv.amistoso) return { intro: { situacion: 'amistoso' }, condiciones: dv.partido?.condiciones };
    return dv.previa?.intro?.situacion === 'normal' ? { ...dv.previa, intro: { situacion: 'carrera' } } : dv.previa;
  }
  /** Entre preguntas, los segundos de tu momento o de la orden del capitán siguen corriendo en el móvil. */
  function relojesVivos() {
    const dv = vivo?.directo;
    if (!enDirectoC() || !dv) { clearInterval(tic); tic = null; return; }
    for (const el of contenedor.querySelectorAll('.carrera-reloj [data-minuto]')) el.textContent = reloj(segundosHasta(dv, Number(el.dataset.minuto)));
  }
  const segundosHasta = (dv, min) => Math.max(0, Math.ceil((dv.inicio + (min / 90) * dv.duracion - (Date.now() - desfaseVivo)) / 1000));
  // Cuenta atrás (liga y amistoso): el reloj corre cada segundo, la intro del narrador suena a falta de 12 s y al llegar
  // a cero se pide el directo sin esperar al sondeo
  function relojCuentaAtras(dv) {
    clearInterval(tic); tic = null;
    if (!dv) return;
    if (!dv.antes) { tic = setInterval(relojesVivos, 500); return; }
    const desfase = desfaseVivo;
    const paso = () => {
      if (!document.body.contains(contenedor) || !window.location.hash.startsWith('#/carrera/directo')) { clearInterval(tic); tic = null; return; }
      const ms = dv.inicio - (Date.now() - desfase);
      const el = contenedor.querySelector('.carrera-empieza');
      if (el) el.textContent = `Empieza en ${reloj(Math.max(0, Math.ceil(ms / 1000)))}`;
      if ((dv.previa || dv.amistoso) && !introducidos.has(dv.inicio) && ms <= INTRO_ANTES && ms > 3000) { introducidos.add(dv.inicio); narrarIntro(previaVoz(dv)); }
      if (ms <= 0) { clearInterval(tic); tic = null; setTimeout(cargarDirecto, 400); }
    };
    tic = setInterval(paso, 1000); paso();
  }
  function abrirOrden(o) {
    const dv = vivo.directo; const l = d.liga;
    const orden = { tactica: o.orden?.tactica || '', sale: o.orden?.cambio?.sale || '', entra: o.orden?.cambio?.entra || '' };
    abrirHoja({ titulo: o.tramo === 3 ? 'Orden del descanso' : `Orden del ${o.minuto}'`, clase: 'hoja--carrera', contenido: ({ cerrar }) => {
      const sel = (lista, valor, alCambiar, vacio) => h('select', { class: 'selector', onchange: (e) => alCambiar(e.target.value) },
        h('option', { value: '' }, vacio), lista.map(([v, t]) => h('option', { value: v, selected: v === valor }, t)));
      return h('div', { class: 'carrera-form' },
        h('p', { class: 'carrera-orden__cabeza' }, h('span', { class: 'chip-vivo' }, `EN DIRECTO ${dv.minuto}'`), h('small', {}, `Se aplica en el ${o.minuto}'`)),
        h('div', { class: 'form__campo' }, h('span', {}, 'Táctica'),
          h('div', { class: 'carrera-tacticas-rejilla' }, [{ id: '', nombre: `Seguir con ${tacticaNombre(d.alineacion?.tactica)}` }, ...TACTICAS.filter((t) => t.id !== d.alineacion?.tactica)].map((t) => h('button', {
            type: 'button', class: ['carrera-tactica', orden.tactica === t.id && 'is-activa'],
            onclick: (e) => { orden.tactica = t.id; e.currentTarget.parentNode.querySelectorAll('.carrera-tactica').forEach((b) => b.classList.toggle('is-activa', b === e.currentTarget)); } },
            h('i', { class: 'carrera-tactica__check', 'aria-hidden': 'true' }, icon('check', { size: 16 })),
            t.id ? IconoTactica(t, 34) : IconoTactica(TACTICAS.find((x) => x.id === d.alineacion?.tactica), 34), h('strong', {}, t.nombre))))),
        dv.cambiosQuedan ? h('div', { class: 'form__campo' }, h('span', {}, `Cambio · quedan ${dv.cambiosQuedan}`),
          (() => {
            // Dos tarjetas con la cara del que sale y del que entra; el desplegable va encima, transparente
            const tarjeta = (titulo, lista, k) => {
              const caja = h('span', { class: 'carrera-cambio__tarjeta' });
              const pintarT = () => { const f = d.plantilla.find((y) => y.nombre === orden[k]); caja.replaceChildren(f ? caraRedonda(f) : h('span', { class: 'carrera-candidato__auto' }, icon('user', { size: 18 })),
                h('span', {}, h('small', {}, `${titulo}:`), h('strong', {}, orden[k] ? `${orden[k]} · ${lista.find((x) => x.nombre === orden[k])?.pos || ''}` : 'nadie')), icon('chevron-down', { size: 18 })); };
              pintarT();
              return h('label', { class: 'carrera-cambio__opcion' }, caja, sel(lista.map((x) => [x.nombre, `${x.nombre} · ${x.pos}`]), orden[k], (v) => { orden[k] = v; pintarT(); }, 'Nadie'));
            };
            return h('div', { class: 'carrera-cambio' }, tarjeta('Sale', dv.campo, 'sale'), icon('arrow-right', { size: 20 }), tarjeta('Entra', dv.banquillo, 'entra'));
          })()) : h('p', { class: 'texto-suave' }, 'No quedan cambios.'),
        h('p', { class: 'texto-suave' }, `Se aplica al empezar el ${o.tramo === 3 ? 'segundo tiempo' : 'minuto 76'}. Si no das orden, el míster automático decide los cambios.`),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: async () => {
          try {
            d = await api.ordenCarrera({ numero: dv.numero, tramo: o.tramo, tactica: orden.tactica || null, cambio: orden.sale && orden.entra ? { sale: orden.sale, entra: orden.entra } : null });
            cerrar(); Toast('Orden dada.'); await cargarDirecto();
          } catch (e) { Toast(e?.message || 'No se ha podido dar la orden.', { tipo: 'error' }); }
        } }, icon('play', { size: 20 }), 'Dar la orden'),
        h('button', { class: 'carrera-enlace', type: 'button', onclick: cerrar }, 'Sin cambios'));
    } });
  }
  function Directo() {
    if (!vivo) return LoadingState('Saltando al campo…');
    const dv = vivo.directo;
    if (!dv) {
      const at = vivo.amistosoTerminado;
      if (at) {
        return h('div', { class: 'carrera' }, h('section', { class: 'carrera-caja carrera-amistoso-fin' }, h('h3', { class: 'carrera-caja__titulo' }, `Final del amistoso ${at.n}`),
          h('p', { class: 'carrera-amistoso-fin__marcador' }, h('strong', {}, d.club.nombre), h('b', {}, `${at.golesLocal} - ${at.golesVisitante}`), h('strong', {}, at.rival.nombre)),
          h('p', { class: 'texto-suave' }, 'No contaba para nada: era para practicar. El jueves a las 21:00, igual pero de verdad.'),
          h('button', { class: 'btn btn--primario', type: 'button', onclick: () => verAmistoso(at.n) }, 'Ver la ficha del partido'),
          h('a', { class: 'btn btn--secundario', href: '#/carrera' }, 'Volver al club')));
      }
      return h('div', { class: 'carrera' }, h('section', { class: 'carrera-caja' }, h('h3', { class: 'carrera-caja__titulo' }, 'Sin partido ahora'),
        h('p', {}, `Los partidos son los ${DIA_PARTIDO_NOMBRE} a las 21:00.`),
        vivo.ultimo ? h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => verPartido(vivo.ultimo) }, 'Ver el último partido') : null,
        h('a', { class: 'btn btn--primario', href: '#/carrera' }, 'Volver al club')));
    }
    const p = dv.partido; const dec = vivo.decisiones;
    const segHasta = (min) => segundosHasta(dv, min);
    // Momento a la vista: desde 5 minutos de partido antes (unos 17 s) hasta su minuto
    const proximos = dv.antes ? [] : (dec?.momentos || []).filter((m) => !m.cerrado && m.minuto != null && dv.minuto >= m.minuto - 5);
    const ordenes = dv.antes ? [] : (dec?.ordenes || []).filter((o) => !o.cerrado && dv.minuto >= o.minuto - 7);
    const faltan = Math.max(0, Math.ceil((dv.inicio - (Date.now() - desfaseVivo)) / 1000));
    const eventos = eventosDe(p).reverse();
    return h('div', { class: 'carrera carrera-directo' },
      h('section', { class: 'carrera-marcador' },
        h('div', { class: 'carrera-marcador__chips' },
          dv.amistoso ? h('span', { class: 'carrera-marcador__amistoso' }, 'Amistoso') : null,
          dv.antes ? h('span', { class: 'carrera-marcador__minuto carrera-empieza' }, `Empieza en ${reloj(faltan)}`)
            : dv.minuto >= 90 ? h('span', { class: 'carrera-marcador__final' }, 'Final') : h('span', { class: 'chip-vivo' }, 'EN DIRECTO'),
          !dv.antes && dv.minuto < 90 ? h('span', { class: 'carrera-marcador__minuto' }, `${dv.minuto}'`) : null,
          // Estadio y clima (12 dic, tablero de partidos del usuario)
          (() => { const ec = estadioYClima(p); return ec ? h('span', { class: 'carrera-marcador__estadio' }, icon(ec.icono, { size: 16 }), ec.texto) : null; })()),
        h('div', { class: 'carrera-marcador__cruce' },
          h('span', {}, Escudo(p.equipos.local.escudo, { tamano: 'lg' }), h('strong', {}, p.equipos.local.nombre)),
          h('b', { class: 'carrera-marcador__goles' }, `${p.golesLocal} - ${p.golesVisitante}`),
          h('span', {}, Escudo(p.equipos.visitante.escudo, { tamano: 'lg' }), h('strong', {}, p.equipos.visitante.nombre))),
        (() => { const gs = (lado) => p.goles.filter((g) => g.equipo === lado).map((g) => `${g.autor.split(' ').slice(-1)[0]} ${g.minuto}'`).join(', ');
          return p.goles.length ? h('div', { class: 'carrera-marcador__goleadores' }, h('span', {}, gs('local') ? [icon('goal', { size: 14 }), gs('local')] : ''), h('span', {}, gs('visitante') ? [icon('goal', { size: 14 }), gs('visitante')] : '')) : null; })(),
        h('div', { class: 'carrera-marcador__progreso' },
          h('div', { class: 'carrera-marcador__barra' }, h('span', { style: { width: `${(dv.minuto / 90) * 100}%` } }), h('i', { 'aria-hidden': 'true' }),
            ...p.goles.map((g) => h('em', { class: 'carrera-marcador__marca', style: { left: `${(g.minuto / 90) * 100}%` }, title: `${g.minuto}'` }))),
          h('b', {}, `${Math.round((Math.min(90, dv.minuto) / 90) * 100)} %`)),
        p.goles.length ? h('div', { class: 'carrera-marcador__minutos', 'aria-hidden': 'true' }, p.goles.map((g) => h('small', { style: { left: `${(g.minuto / 90) * 100}%` } }, `${g.minuto}'`))) : null),
      // Empezado el partido (19 dic, a petición del usuario): bajo el marcador, solo lo que pide una decisión ya (tu momento,
      // la orden del capitán) y «Lo que está pasando»; después tus momentos y las estadísticas, a la vista, y al final la ayuda y los conectados, plegados.
      ...(dv.antes ? [
        dv.previa ? PreviaLiga(dv) : null,
        TutorialDirecto(dv, dec),
        dec ? h('section', { class: 'carrera-caja' }, h('h3', { class: 'carrera-caja__titulo' }, 'Tus momentos'), ...dec.momentos.map((m) => TarjetaMomento(m, dec))) : null,
        Conectados(),
      ] : [
      ...proximos.map((m) => TarjetaMomento(m, dec, { enDirecto: true, segundos: segHasta(m.minuto) })),
      ...ordenes.map((o) => h('section', { class: 'carrera-caja carrera-orden is-orden' },
        h('h3', { class: 'carrera-orden__titulo' }, h('span', { class: 'carrera-capitan' }, 'C'), h('span', {}, o.tramo === 3 ? 'Orden del descanso' : `Orden del ${o.minuto}'`), h('b', { class: 'carrera-reloj' }, h('span', { 'data-minuto': o.minuto }, reloj(segHasta(o.minuto))))),
        h('p', { class: 'carrera-orden__fila' }, h('span', {}, 'Táctica:'), h('strong', {}, o.orden?.tactica ? tacticaNombre(o.orden.tactica) : `seguir con ${tacticaNombre(d.alineacion?.tactica)}`)),
        h('p', { class: 'carrera-orden__fila' }, h('span', {}, 'Cambio:'), h('strong', {}, o.orden?.cambio ? `entra ${o.orden.cambio.entra} por ${o.orden.cambio.sale}` : 'ninguno')),
        h('p', { class: 'texto-suave', hidden: !o.orden }, 'Orden dada: puedes cambiarla hasta su minuto.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => abrirOrden(o) }, o.orden ? 'Cambiar la orden' : 'Dar la orden'))),
      h('section', { class: 'carrera-caja carrera-pasando' }, h('h3', { class: 'carrera-caja__titulo' }, icon('radio', { size: 20 }), 'Lo que está pasando'),
        eventos.length ? h('ol', { class: 'cronologia cronologia--directo' }, eventos.map((x) => filaHecho(p, x))) : h('p', { class: 'texto-suave' }, 'Empieza el partido…')),
      dec?.momentos?.length ? h('section', { class: 'carrera-caja' }, h('h3', { class: 'carrera-caja__titulo' }, 'Tus momentos'), ...dec.momentos.map((m) => TarjetaMomento(m, dec))) : null,
      p.estadisticas ? h('section', { class: 'carrera-mini-est' }, [['Posesión', 'posesion', ' %'], ['Tiros', 'tiros', ''], ['Córners', 'corners', '']].filter(([, k]) => p.estadisticas[k]).map(([t, k, suf]) => {
        const [x, y] = p.estadisticas[k]; const tot = Math.max(1, x + y);
        return h('div', { class: 'carrera-mini-est__caja' }, h('span', {}, t), h('p', {}, h('b', {}, `${x}${suf}`), h('b', {}, `${y}${suf}`)),
          h('div', { class: 'carrera-mini-est__barra' }, h('i', { style: { width: `${(x / tot) * 100}%` } }), h('i', { style: { width: `${(y / tot) * 100}%` } })));
      })) : null,
      TutorialDirecto(dv, dec),
      Conectados(true),
      ]));
  }

  /** Bloque plegable del directo, cerrado hasta que el jugador lo abre; recuerda cómo lo dejó aunque la pantalla se repinte. */
  function Plegable(id, icono, titulo, dato, ...contenido) {
    return h('details', { class: 'carrera-caja carrera-plegable', open: abiertos.has(id),
      ontoggle: (e) => { if (e.currentTarget.open) abiertos.add(id); else abiertos.delete(id); } },
      h('summary', {}, icon(icono, { size: 20 }), h('span', {}, titulo), dato ? h('b', { class: 'carrera-plegable__dato' }, dato) : null,
        h('i', { class: 'carrera-plegable__flecha', 'aria-hidden': 'true' }, icon('chevron-down', { size: 20 }))),
      h('div', { class: 'carrera-plegable__cuerpo' }, ...contenido));
  }

  // Quién de la plantilla está mirando el directo ahora (13 dic, a petición del usuario): conectados primero
  function Conectados(plegado = false) {
    const on = new Set(vivo.conectados || []);
    const lista = [...d.plantilla].sort((a, b) => Number(on.has(b.ref)) - Number(on.has(a.ref)) || Number(!!b.soyYo) - Number(!!a.soyYo));
    const n = lista.filter((f) => on.has(f.ref)).length;
    const cuerpo = [
      h('ul', { class: 'carrera-conectados__lista' }, lista.map((f) => h('li', { class: ['carrera-conectados__jugador', on.has(f.ref) ? 'is-on' : 'is-off'], title: on.has(f.ref) ? 'Mirando el partido' : 'No está conectado' },
        h('span', { class: 'carrera-conectados__cara' }, caraRedonda(f), h('i', { 'aria-hidden': 'true' })),
        h('small', {}, h('span', { class: 'carrera-conectados__nombre' }, f.soyYo ? 'Tú' : f.nombre), f.capitan ? h('span', { class: 'carrera-capitan' }, 'C') : null)))),
      h('p', { class: 'texto-suave' }, n > 1 ? 'Los de color están viendo el partido contigo ahora mismo.' : 'Ahora mismo solo estás tú mirando el partido.')];
    // Con el partido en juego va abajo del todo y plegado (19 dic): antes del pitido, a la vista
    if (plegado) return Plegable('conectados', 'wifi', 'Conectados', `${n} de ${lista.length}`, ...cuerpo);
    return h('section', { class: 'carrera-caja carrera-conectados' },
      h('h3', { class: 'carrera-caja__titulo' }, icon('wifi', { size: 20 }), 'Conectados', h('b', { class: 'carrera-conectados__cuenta' }, `${n} de ${lista.length}`)),
      ...cuerpo);
  }

  // Cuenta atrás de la liga (17 dic): jornada, puestos y el botón para avisar por WhatsApp
  function PreviaLiga(dv) {
    const p = dv.partido; const pv = dv.previa;
    const linea = (e) => e.puesto ? `${e.puesto}.º · ${e.puntos} ${e.puntos === 1 ? 'punto' : 'puntos'}` : 'Se estrena';
    return h('section', { class: 'carrera-caja carrera-previa' },
      h('h3', { class: 'carrera-caja__titulo' }, icon('clock', { size: 20 }), `Jornada ${pv.jornada} de ${pv.total}`, h('span', {}, pv.division || '')),
      h('div', { class: 'carrera-previa__cruce' },
        h('span', {}, h('strong', {}, p.equipos.local.nombre), h('small', {}, linea(p.equipos.local))),
        h('b', {}, 'VS'),
        h('span', {}, h('strong', {}, p.equipos.visitante.nombre), h('small', {}, linea(p.equipos.visitante)))),
      h('p', { class: 'texto-suave' }, 'Quedan dos minutos: avisa al resto para que no se pierdan sus momentos clave. Puedes decidirlos ya, abajo.'),
      BotonWhatsApp({ numero: pv.jornada, fecha: dv.fecha, local: p.equipos.local.nombre, visitante: p.equipos.visitante.nombre, division: pv.division }));
  }
  // Amistoso en directo como tutorial (8 dic): qué va a pasar y cuándo, según el momento del partido
  function TutorialDirecto(dv, dec) {
    const mios = (dec?.momentos || []).filter((m) => m.minuto != null).map((m) => `${m.minuto}'`).join(' y ');
    const pasos = [
      ['clock', 'El partido dura 5 minutos', 'Cada minuto de juego son unos 3 segundos. Todos veis lo mismo a la vez.'],
      ['target', mios ? `Tus momentos clave: ${mios}` : 'Tus momentos clave', 'Unos 17 segundos antes sale «¡Tu momento!» con una cuenta atrás. Elige una opción; si no, decide tu estilo. También puedes decidirlos ya, abajo.'],
      dec?.ordenes ? ['clipboard-list', 'Eres el capitán', 'Antes del descanso y del minuto 75 sale la orden del capitán: cambia la táctica o haz un cambio.'] : ['users', 'El capitán manda', 'Antes del descanso y del 75\' él puede cambiar la táctica o hacer un cambio.'],
      dv.amistoso ? ['shield', 'Es de práctica', 'No cuenta para nada: ni puntos, ni tarjetas, ni lesiones. El jueves a las 21:00, igual pero de verdad.']
        : ['trophy', 'Es de liga', 'Cuenta para la clasificación, las tarjetas y las lesiones.'],
    ];
    const lista = h('ol', { class: 'carrera-tutorial__pasos' }, pasos.map(([ic, t, x]) => h('li', {}, icon(ic, { size: 22 }), h('span', {}, h('strong', {}, t), h('small', {}, x)))));
    if (!dv.antes) return Plegable('ayuda', 'circle-help', 'Así funciona el directo', null, lista); // en juego, plegado
    return h('details', { class: 'carrera-caja carrera-tutorial', open: true },
      h('summary', {}, icon('circle-help', { size: 20 }), 'Así funciona el directo'),
      lista);
  }
  // ── Amistosos de pretemporada (7 dic, a petición del usuario) ──
  const NOMBRE_NIVEL_RIVAL = { flojo: 'Flojo', medio: 'Medio', fuerte: 'Fuerte' };
  async function verAmistoso(n) {
    try { const p = await api.carreraAmistoso(n); abrirPartido(p, { carrera: true, titulo: 'Ficha del partido', subtitulo: `Amistoso ${n}${p.fecha ? ` · ${fechaPartido(p.fecha)}` : ''} · Final` }); }
    catch (e) { Toast(e?.message || 'No se ha podido abrir el partido.', { tipo: 'error' }); }
  }
  function AmistosoVivo() {
    const v = d.amistosos?.vivo; if (!v) return null;
    const enJuego = v.ahora >= v.inicio;
    const hora = new Date(v.inicio).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
    return h('a', { class: 'carrera-amistoso-vivo', href: '#/carrera/directo' },
      enJuego ? h('span', { class: 'chip-vivo' }, 'EN DIRECTO') : h('span', { class: 'carrera-marcador__amistoso' }, `A las ${hora}`),
      Escudo(v.rival.escudo, { tamano: 'sm' }), h('span', {}, h('strong', {}, `Amistoso contra ${v.rival.nombre}`), h('small', {}, enJuego ? 'Se está jugando: entra ya' : 'Entrad todos y decidid vuestros momentos')),
      icon('chevron-right', { size: 20 }));
  }
  function Amistosos() {
    const am = d.amistosos; if (!am) return null;
    const quedan = am.max - am.hoy;
    return h('div', { class: 'carrera-amistosos' },
      h('h3', { class: 'carrera-caja__titulo' }, h('span', {}, 'Amistosos'), h('small', {}, `${am.hoy} de ${am.max} hoy`)),
      h('small', { class: 'texto-suave' }, 'Se juegan en directo igual que la liga: momentos clave con cuenta atrás y órdenes del capitán. Empiezan 2 minutos después de convocarlos, para que os dé tiempo a entrar. No cuentan para nada: ni tarjetas ni lesiones.'),
      d.club.soyCapitan && !am.vivo ? h('div', { class: 'carrera-amistosos__botones' }, am.niveles.map((nv) => h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', disabled: quedan <= 0,
        onclick: async (ev) => {
          const b = ev.currentTarget; b.disabled = true;
          try { d = await api.amistosoCarrera(nv); Toast('Amistoso convocado: empieza en 2 minutos. ¡Avisa al resto!'); window.location.hash = '#/carrera/directo'; }
          catch (e) { Toast(e?.message || 'No se ha podido convocar.', { tipo: 'error' }); b.disabled = false; }
        } }, icon('play', { size: 14 }), `Rival ${NOMBRE_NIVEL_RIVAL[nv].toLowerCase()}`))) : null,
      am.lista.length ? h('ul', { class: 'carrera-calendario' }, am.lista.map((a) => {
        const res = a.golesLocal > a.golesVisitante ? 'V' : a.golesLocal < a.golesVisitante ? 'D' : 'E';
        return h('li', {}, h('button', { type: 'button', onclick: () => verAmistoso(a.n) },
          h('span', { class: 'carrera-calendario__n' }, String(a.n)), h('span', { class: 'carrera-calendario__fecha' }, NOMBRE_NIVEL_RIVAL[a.nivel]),
          h('span', { class: 'carrera-calendario__rival' }, Escudo(a.rival.escudo, { tamano: 'sm' }), h('span', {}, a.rival.nombre)),
          h('strong', { class: ['carrera-calendario__res', `is-${res}`] }, `${a.golesLocal}-${a.golesVisitante}`)));
      })) : h('p', { class: 'texto-suave' }, d.club.soyCapitan ? 'Aún no habéis jugado ninguno.' : 'El capitán puede organizar amistosos antes de arrancar la liga.'));
  }

  // ── Antes de arrancar: posiciones (7 dic, a petición del usuario) ──
  function TuPosicion() {
    const y = d.yo;
    return h('div', { class: 'carrera-tupos' },
      h('span', {}, h('small', {}, 'Tu posición'), h('span', { class: 'carrera-tupos__pos' }, chipPos(y.posicion), NOMBRE_POSICION[y.posicion],
        y.secundaria ? h('small', {}, ` · también ${NOMBRE_POSICION[y.secundaria].toLowerCase()}`) : null)),
      h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: abrirEditar }, icon('pencil', { size: 16 }), 'Cambiar'),
      h('small', { class: 'texto-suave carrera-tupos__nota' }, 'Puedes cambiarla hasta que el capitán arranque la liga. Después, solo entre temporadas.'));
  }
  function RepartoPosiciones() {
    const cuenta = (p) => d.plantilla.filter((f) => f.posicion === p).length;
    const tambien = (p) => d.plantilla.filter((f) => f.secundaria === p).length;
    return h('div', { class: 'carrera-reparto' },
      h('small', { class: 'texto-suave' }, 'Cómo está el club (principal + los que también pueden jugar ahí)'),
      h('ul', {}, POSICIONES.map((p) => h('li', { class: cuenta(p) ? null : 'is-vacia' }, chipPos(p),
        h('strong', {}, String(cuenta(p))), tambien(p) ? h('small', {}, `+${tambien(p)}`) : null))));
  }
  function confirmarInicio(temporada) {
    // Diseño del usuario (tablero 5): categoría con el estadio, primer partido, caras y huecos, aviso y confirmación
    const fecha = primeraFecha(new Date());
    const libres = Math.max(0, 11 - d.plantilla.length);
    abrirHoja({ titulo: temporada > 1 ? `Temporada ${temporada}` : 'Arrancar la liga', clase: 'hoja--carrera', contenido: ({ cerrar }) => {
      const arrancar = h('button', { class: 'btn btn--primario', type: 'button', disabled: true, onclick: async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        try { d = await api.empezarCarrera(); cerrar(); pintar(); Toast(temporada > 1 ? '¡Nueva temporada!' : '¡Arranca la liga!'); }
        catch (e) { Toast(e?.message || 'No se ha podido empezar.', { tipo: 'error' }); b.disabled = false; }
      } }, icon('play', { size: 20 }), 'Arrancar');
      return h('div', { class: 'carrera-form' },
        h('div', { class: 'carrera-arranque' },
          h('p', {}, Ilustrado('trophy', 22), h('strong', {}, `${d.club.proximaDivisionNombre || 'Regional'} · 10 equipos · ${JORNADAS} jornadas`)),
          h('img', { src: '/iconos/estadio-carrera.webp', alt: '', width: 426, height: 134 })),
        h('div', { class: 'carrera-arranque__fila' }, Ilustrado('calendar-days', 26),
          h('span', {}, h('strong', {}, 'Primer partido:'), h('small', {}, `${fechaPartido(fecha)} · 21:00`))),
        h('div', { class: 'carrera-arranque__plantilla' }, h('p', {}, icon('users', { size: 20 }), `Estáis ${d.plantilla.length}`),
          h('div', { class: 'carrera-caras' }, d.plantilla.map((f) => caraRedonda(f)),
            Array.from({ length: libres }, () => h('span', { class: 'carrera-caras__libre' }, icon('user', { size: 22 }))))),
        libres ? h('p', { class: 'carrera-aviso-amarillo' }, Ilustrado('triangle-alert', 24), `Los ${libres} ${libres === 1 ? 'sitio libre lo juega un compañero automático' : 'sitios libres los juegan compañeros automáticos'}. Quien llegue después entra en su lugar.`) : null,
        h('details', { class: 'carrera-arranque__reparto' }, h('summary', {}, 'Cómo está el club por posiciones'), RepartoPosiciones()),
        h('label', { class: 'carrera-casilla' }, h('input', { type: 'checkbox', onchange: (e) => { arrancar.disabled = !e.target.checked; } }), h('span', { 'aria-hidden': 'true' }, icon('check', { size: 18 })),
          'Después no se puede deshacer: las posiciones quedan fijas hasta que acabe la temporada.'),
        arrancar);
    } });
  }

  // ── Liga (fase 2) ──
  const eq = (id) => d.liga.equipos[id] || { nombre: id, escudo: null };
  async function verPartido(numero, indice = null) {
    try { const p = await api.carreraPartido(numero, indice); abrirPartido(p, { carrera: true, jornada: numero, titulo: 'Ficha del partido', subtitulo: `Jornada ${numero} · ${fechaPartido(p.fecha)} · Final` }); }
    catch (e) { Toast(e?.message || 'No se ha podido abrir el partido.', { tipo: 'error' }); }
  }
  async function guardarPlan(cambios, aviso = 'Alineación guardada.') {
    const a = d.alineacion;
    try {
      d = await api.planCarrera({ formacion: a.formacion, tactica: a.tactica, puestos: a.casillas.map((c) => (c.elegido ? c.humano?.ref : null) || null),
        roles: a.casillas.map((c) => c.rol), ...cambios });
      pintar(); if (aviso) Toast(aviso);
    } catch (e) { Toast(e?.message || 'No se ha podido guardar.', { tipo: 'error' }); }
  }
  const ICONO_ROL = { central: 'shield', lateral: 'trending-up', pivote: 'shield', mixto: 'refresh-cw', llegador: 'target', referencia: 'target', falso9: 'eye', portero: 'shield' };
  function abrirSitio(c) {
    // Diseño del usuario (tablero 5): minicampo con el sitio, lista con radio, chapa de encaje, rol en botones y «Guardar»
    const a = d.alineacion;
    const todos = [...a.casillas.filter((x) => x.humano).map((x) => ({ ...x.humano, sitioActual: x })), ...a.banquillo, ...a.noConvocados];
    const encaje = (x) => (x.posicion === c.d ? 'principal' : x.secundaria === c.d ? 'secundaria' : 'fuera');
    const orden = { principal: 0, secundaria: 1, fuera: 2 };
    // La alineación no trae la media de cada uno: sale de la plantilla, en este sitio (la misma que se ve en el campo)
    const mediaAqui = (x) => { const f = d.plantilla.find((y) => y.ref === x.ref); return f ? mediaEnSitio(f, c.d) : 0; };
    const lista = todos.sort((x, y) => orden[encaje(x)] - orden[encaje(y)] || mediaAqui(y) - mediaAqui(x) || String(x.nombre).localeCompare(String(y.nombre)));
    const roles = ROLES_11[c.d] || [];
    let elegido = c.elegido ? c.humano?.ref || null : null;
    let rol = c.rol;
    abrirHoja({ titulo: `${NOMBRE_POSICION[c.d]} · sitio ${c.sitio + 1}`, clase: 'hoja--carrera', contenido: ({ cerrar }) => {
      const marcar = (cont, sel, el) => cont.querySelectorAll(sel).forEach((b) => b.classList.toggle('is-activa', b === el));
      const fila = (ref, cara, nombre, sub, media, chapa, clase, pos) => h('li', {}, h('button', { type: 'button', class: ['carrera-candidato', elegido === ref && 'is-activa', clase],
        onclick: (e) => { elegido = ref; marcar(e.currentTarget.closest('ul'), '.carrera-candidato', e.currentTarget); } },
        h('span', { class: 'carrera-candidato__radio', 'aria-hidden': 'true' }), cara,
        h('span', {}, h('strong', {}, nombre), sub ? h('small', {}, sub) : null),
        h('em', {}, pos || ''), h('b', { class: 'carrera-candidato__media' }, media != null ? String(media) : ''), chapa || h('span', {})));
      return h('div', { class: 'carrera-sitio' },
        h('div', { class: 'carrera-minicampo', 'aria-hidden': 'true' }, a.casillas.map((x) => h('span', { class: ['carrera-minicampo__punto', x.sitio === c.sitio && 'is-activo'], style: { left: `${100 - x.y}%`, top: `${x.x}%` } }, x.sitio === c.sitio ? String(c.sitio + 1) : ''))),
        h('h4', { class: 'carrera-sitio__titulo' }, icon('users', { size: 20 }), 'Elige jugador para este puesto'),
        h('ul', { class: 'carrera-candidatos' },
          ...lista.map((x) => {
            const e = encaje(x); const f = d.plantilla.find((y) => y.ref === x.ref);
            return fila(x.ref, f ? caraRedonda(f) : chipPos(x.posicion), x.nombre, null,
              mediaAqui(x) || null,
              h('span', { class: ['carrera-encaje', `is-${e}`] }, e === 'principal' ? 'Su puesto' : e === 'secundaria' ? 'Secundaria' : 'Fuera de sitio'), `is-${e}`, x.posicion);
          }),
          fila(null, h('span', { class: 'carrera-candidato__auto' }, icon('user', { size: 20 })), 'Automático', 'El mejor para este sitio', null, null, 'is-auto')),
        roles.length > 1 ? h('div', { class: 'form__campo' }, h('span', {}, 'Rol'),
          h('div', { class: 'carrera-roles' }, roles.map((r) => h('button', { type: 'button', class: ['carrera-rol', rol === r.id && 'is-activa'], title: r.texto,
            onclick: (e) => { rol = r.id; marcar(e.currentTarget.parentNode, '.carrera-rol', e.currentTarget); texto.textContent = r.texto; } },
            icon(ICONO_ROL[r.id] || 'zap', { size: 24 }), h('strong', {}, r.nombre)))),
          (() => { texto = h('small', { class: 'texto-suave' }, roles.find((r) => r.id === rol)?.texto || ''); return texto; })()) : null,
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => {
          cerrar();
          const ps = a.casillas.map((y) => (y.elegido ? y.humano?.ref : null) || null);
          if (elegido) ps.forEach((r, i) => { if (r === elegido) ps[i] = null; });
          ps[c.sitio] = elegido;
          const rs = a.casillas.map((x) => x.rol); rs[c.sitio] = rol;
          guardarPlan({ puestos: ps, roles: rs }, 'Guardado.');
        } }, icon('check', { size: 20 }), 'Guardar'));
    } });
    let texto;
  }
  function abrirPizarra() {
    // Diseño del usuario (tablero 6): pizarra, la regla en filas, vista previa con el próximo rival, interruptor y «Guardar»
    const a = d.alineacion;
    const pb = { tactica: a.planB?.tactica || TACTICAS.find((t) => t.id !== a.tactica)?.id, cuando: a.planB?.cuando || 'perdiendo', minuto: a.planB?.minuto || 61 };
    let activo = !!a.planB?.tactica;
    const prox = d.liga?.proxima?.mio; const rivalId = prox ? (prox.local === 'club' ? prox.visitante : prox.local) : null;
    const rival = rivalId && d.liga?.equipos?.[rivalId] ? d.liga.equipos[rivalId] : { nombre: 'Rival', escudo: { siglas: '?', colores: ['#5d6977', '#d5dde6'], patron: 'liso' } };
    abrirHoja({ titulo: 'Plan B', clase: 'hoja--carrera', contenido: ({ cerrar }) => {
      const interruptor = h('input', { type: 'checkbox', checked: activo, onchange: (e) => { activo = e.target.checked; } });
      const vista = h('div', { class: 'carrera-planb__previa' });
      const pintarVista = () => {
        const marcador = pb.cuando === 'perdiendo' ? '0 - 1' : pb.cuando === 'ganando' ? '1 - 0' : '0 - 0';
        vista.replaceChildren(
          h('p', { class: 'carrera-planb__previa-titulo' }, icon('eye', { size: 18 }), 'Vista previa'),
          h('div', { class: 'carrera-planb__cruce' },
            h('span', {}, Escudo(d.club.escudo, { tamano: 'lg' }), h('strong', {}, d.club.nombre)),
            h('span', { class: 'carrera-planb__centro' }, h('b', {}, marcador), h('em', {}, `${pb.minuto}'`)),
            h('span', {}, Escudo(rival.escudo, { tamano: 'lg' }), h('strong', {}, rival.nombre))),
          h('p', { class: 'carrera-planb__pasa' }, icon('arrow-right', { size: 22 }), h('span', {}, IconoTactica(TACTICAS.find((t) => t.id === pb.tactica), 26), tacticaNombre(pb.tactica))));
      };
      pintarVista();
      const sel = (lista, k) => h('select', { class: 'selector', onchange: (e) => { pb[k] = k === 'minuto' ? Number(e.target.value) : e.target.value; activo = true; interruptor.checked = true; pintarVista(); } },
        lista.map(([v, t]) => h('option', { value: v, selected: String(v) === String(pb[k]) }, t)));
      return h('div', { class: 'carrera-form carrera-planb-hoja' },
        h('div', { class: 'carrera-planb__icono', 'aria-hidden': 'true' }, Ilustrado('clipboard-list', 84, { dibujo: 'pizarra' })),
        h('p', { class: 'carrera-hoja__lema' }, 'Si el partido se tuerce, el equipo cambia solo.'),
        h('div', { class: 'carrera-planb__regla' },
          h('label', {}, h('span', {}, 'Si vamos'), sel(PLAN_B_CUANDO.map((c) => [c.id, c.nombre.toLowerCase()]), 'cuando')),
          h('label', {}, h('span', {}, 'en el minuto'), sel(PLAN_B_MINUTOS.map((m) => [m, String(m)]), 'minuto')),
          h('label', {}, h('span', {}, 'pasamos a'), sel(TACTICAS.filter((t) => t.id !== a.tactica).map((t) => [t.id, t.nombre]), 'tactica'))),
        vista,
        h('label', { class: 'carrera-interruptor' }, Ilustrado('zap', 22), h('span', { class: 'carrera-interruptor__texto' }, 'Plan B activado'), interruptor, h('span', { class: 'carrera-interruptor__pista', 'aria-hidden': 'true' })),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => { cerrar(); guardarPlan({ planB: activo ? pb : null }, activo ? 'Plan B guardado.' : 'Sin plan B.'); } }, icon('check', { size: 20 }), 'Guardar'));
    } });
  }
  // Sitio de cada uno al dibujarlo: las líneas algo más juntas arriba y el portero abajo, para que las fichas no se pisen
  const alturaCampo = (c) => (c.d === 'POR' ? 90 : 10 + (c.y - 14) * 0.945);
  function Campo11(a, editable) {
    return h('div', { class: 'carrera-campo', role: 'list', 'aria-label': `Alineación ${a.formacion}` },
      a.casillas.map((c) => {
        const x = c.humano;
        // La cara de cada uno en su ficha; los automáticos, silueta gris discontinua
        const f = x ? d.plantilla.find((y) => y.ref === x.ref || y.nombre === x.nombre) : null;
        const contenido = [
          h('span', { class: ['carrera-campo__ficha', !x && 'is-auto', x?.yo && 'is-yo', c.encaje && `is-${c.encaje}`, f && 'con-cara'] },
            f ? retrato(f, d.club.escudo, 'sm') : icon('user', { size: 24 })),
          x?.yo ? h('em', { class: 'carrera-tu carrera-campo__tu' }, 'Tú') : null,
          f?.capitan ? h('span', { class: 'carrera-capitan carrera-campo__capitan', title: 'Capitán' }, 'C') : null,
          h('span', { class: 'carrera-campo__caja' }, h('strong', {}, x ? x.nombre.split(' ')[0] : 'Auto'), h('small', {}, c.d, x ? h('b', {}, ` ${c.media}`) : null)),
          // 8 dic, a petición del usuario: sus posiciones (principal y secundaria) bajo el nombre
          x ? h('span', { class: 'carrera-campo__posiciones' }, x.secundaria ? `${x.posicion} · ${x.secundaria}` : x.posicion) : null,
        ];
        const estilo = { left: `${c.x}%`, top: `${alturaCampo(c)}%` };
        return editable
          ? h('button', { type: 'button', class: ['carrera-campo__sitio', x && 'is-movible'], style: estilo, role: 'listitem', 'data-sitio': String(c.sitio),
            onclick: (e) => { if (arrastre.hecho) { arrastre.hecho = false; e.preventDefault(); return; } abrirSitio(c); },
            onpointerdown: x ? (e) => empezarArrastre(e, c) : null,
            'aria-label': `${NOMBRE_POSICION[c.d]}: ${x ? `${x.nombre} (${x.posicion}${x.secundaria ? ` y ${x.secundaria}` : ''})` : 'automático'}. Toca para cambiar; arrastra para mover.` }, ...contenido)
          : h('div', { class: 'carrera-campo__sitio', style: estilo, role: 'listitem' }, ...contenido);
      }));
  }
  // Arrastrar jugadores en la pizarra (8 dic, a petición del usuario): suelta a uno sobre otro sitio y se cambian
  const arrastre = { hecho: false };
  function empezarArrastre(e, c) {
    if (e.button != null && e.button !== 0) return;
    const boton = e.currentTarget; const campo = boton.closest('.carrera-campo');
    const x0 = e.clientX; const y0 = e.clientY; let fantasma = null; let destino = null;
    const mover = (ev) => {
      if (!fantasma) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
        fantasma = boton.querySelector('.carrera-campo__ficha').cloneNode(true);
        fantasma.classList.add('carrera-campo__fantasma'); document.body.append(fantasma);
        boton.classList.add('is-arrastrado');
      }
      ev.preventDefault();
      fantasma.style.left = `${ev.clientX}px`; fantasma.style.top = `${ev.clientY}px`;
      const bajo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.carrera-campo__sitio');
      const nuevo = bajo && campo.contains(bajo) && bajo !== boton ? bajo : null;
      if (nuevo !== destino) { destino?.classList.remove('is-destino'); destino = nuevo; destino?.classList.add('is-destino'); }
    };
    const soltar = () => {
      window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); window.removeEventListener('pointercancel', soltar);
      if (!fantasma) return;
      fantasma.remove(); boton.classList.remove('is-arrastrado'); destino?.classList.remove('is-destino');
      arrastre.hecho = true; setTimeout(() => { arrastre.hecho = false; }, 400);
      if (!destino) return;
      const a = d.alineacion; const cd = a.casillas[Number(destino.dataset.sitio)]; const x = c.humano;
      const ps = a.casillas.map((y) => (y.elegido ? y.humano?.ref : null) || null);
      ps.forEach((r, i) => { if (r === x.ref || (cd.humano && r === cd.humano.ref)) ps[i] = null; });
      ps[cd.sitio] = x.ref; ps[c.sitio] = cd.humano ? cd.humano.ref : null;
      const encaje = x.posicion === cd.d ? 'en su puesto' : x.secundaria === cd.d ? `en su secundaria (−${SEGUNDA})` : 'fuera de su posición: rinde bastante menos';
      guardarPlan({ puestos: ps }, `${x.nombre} de ${cd.d}, ${encaje}.${cd.humano ? ` ${cd.humano.nombre} pasa a ${c.d}.` : ''}`);
    };
    window.addEventListener('pointermove', mover, { passive: false }); window.addEventListener('pointerup', soltar); window.addEventListener('pointercancel', soltar);
  }
  /** Táctica, penaltis o plan B: tarjeta con lo elegido; si se puede cambiar, la lista del móvil va invisible encima. */
  function Ajuste(dibujo, titulo, valor, control = null) {
    const dentro = [h('span', { class: 'carrera-ajuste__dibujo', 'aria-hidden': 'true' }, dibujo), h('span', { class: 'carrera-ajuste__texto' }, h('strong', {}, titulo), h('small', {}, valor))];
    if (typeof control === 'function') return h('button', { type: 'button', class: 'carrera-ajuste', onclick: control }, ...dentro);
    return control ? h('label', { class: 'carrera-ajuste' }, ...dentro, control) : h('div', { class: 'carrera-ajuste is-fijo' }, ...dentro);
  }
  function Pizarra(editable) {
    const c = d.club; const a = d.alineacion;
    const humanos = [...a.casillas.filter((x) => x.humano).map((x) => x.humano), ...a.banquillo];
    const nBajas = a.bajas?.length || 0;
    return h('div', { class: 'carrera-bloque' },
      editable ? h('div', { class: 'carrera-formaciones' }, Object.keys(FORMACIONES_11).map((f) => h('button', { type: 'button', class: ['carrera-formacion', a.formacion === f && 'is-activa'], 'aria-pressed': String(a.formacion === f),
        onclick: () => { if (f !== a.formacion) guardarPlan({ formacion: f, puestos: [], roles: [] }, `Formación ${f}: la alineación se rehace sola.`); } }, f)))
        : Titulo('Alineación', h('small', { class: 'carrera-titulo__dato' }, a.formacion)),
      Campo11(a, editable),
      a.fuera ? h('p', { class: 'form__aviso' }, `${a.fuera === 1 ? 'Hay 1 jugador' : `Hay ${a.fuera} jugadores`} fuera de su posición.`) : null,
      h('div', { class: 'carrera-ajustes' },
        Ajuste(IconoTactica(TACTICAS.find((t) => t.id === a.tactica) || TACTICAS[0], 34), 'Táctica', tacticaNombre(a.tactica), editable ? h('select', { onchange: (e) => guardarPlan({ tactica: e.target.value }, `Táctica: ${tacticaNombre(e.target.value)}`) },
          TACTICAS.map((t) => h('option', { value: t.id, selected: a.tactica === t.id }, t.nombre))) : null),
        Ajuste(Ilustrado('goal', 34), 'Penaltis', humanos.find((x) => x.ref === a.lanzador)?.nombre || 'Automático', editable ? h('select', { onchange: (e) => guardarPlan({ lanzador: e.target.value || null }, 'Lanzador guardado.') },
          h('option', { value: '' }, 'Automático'), humanos.map((x) => h('option', { value: x.ref, selected: a.lanzador === x.ref }, x.nombre))) : null),
        Ajuste(Ilustrado('clipboard-list', 34), 'Plan B', a.planB?.tactica ? `${tacticaNombre(a.planB.tactica)} · ${a.planB.cuando} ${a.planB.minuto}'` : 'Sin plan', editable ? abrirPizarra : null)),
      a.banquillo.length || nBajas ? Plegable('banquillo', 'users', 'Banquillo y bajas', String(a.banquillo.length + nBajas),
        a.banquillo.length ? h('p', { class: 'carrera-banquillo' }, h('strong', {}, 'Banquillo: '), a.banquillo.map((x) => `${x.nombre} (${x.posicion})`).join(' · ')) : null,
        nBajas ? h('p', { class: 'carrera-banquillo carrera-bajas' }, h('strong', {}, 'Bajas: '), a.bajas.map((x) => `${x.nombre} (${MOTIVO_BAJA[x.motivo]})`).join(' · ')) : null) : null,
      h('p', { class: 'texto-suave carrera-ayudita' }, editable ? 'Toca un sitio para cambiarlo o arrastra a un jugador. Se guarda solo.'
        : c.soyCapitan ? 'Alineación cerrada hasta que acabe el partido.' : 'La alineación la decide el capitán.'));
  }
  function BotonArrancar() {
    const c = d.club; const fin = c.estado === 'terminada';
    return c.soyCapitan ? h('button', { class: 'btn btn--primario', type: 'button', onclick: () => confirmarInicio(fin ? c.temporada + 1 : c.temporada || 1) }, icon('play', { size: 18 }), fin ? `Arrancar la temporada ${c.temporada + 1}` : 'Arrancar la liga')
      : h('p', { class: 'texto-suave carrera-ayudita' }, fin ? 'El capitán arrancará la próxima temporada cuando estéis listos.' : 'El capitán arrancará la liga cuando estéis listos.');
  }
  const mio = (p) => p && (p.local === 'club' ? { casa: true, rival: p.visitante } : { casa: false, rival: p.local });

  // ── El club › Equipo ──
  function Equipo() {
    const c = d.club; const l = d.liga; const jugando = c.estado === 'jugando' && l;
    const prox = jugando ? l.proxima : null; const m = mio(prox?.mio);
    const capitan = h('span', { class: ['carrera-tira__dato', c.soyCapitan ? 'is-capitan' : 'is-suave'] }, c.soyCapitan ? 'Eres el capitán' : 'Decide el capitán');
    const editable = c.soyCapitan && (!jugando || (!prox?.cerrada && !l.enJuego));
    return h('div', { class: 'carrera' },
      m ? TiraPartido({ numero: prox.numero, fecha: prox.fecha, rival: m.rival, casa: m.casa }, capitan) : null,
      jugando ? null : h('section', { class: 'carrera-caja carrera-pretemporada' },
        h('h3', { class: 'carrera-caja__titulo' }, 'Pretemporada', capitan),
        h('p', { class: 'texto-suave' }, 'Probad la alineación en los amistosos. Cada uno puede cambiar su posición hasta que arranque la liga.'),
        RepartoPosiciones(), BotonArrancar()),
      Pizarra(editable),
      jugando ? null : h('section', { class: 'carrera-caja' }, Amistosos()));
  }

  // ── El club › Liga ──
  function TarjetaUltimo(u) {
    const m = mio(u); const mios = m.casa ? [u.golesLocal, u.golesVisitante] : [u.golesVisitante, u.golesLocal];
    const res = mios[0] > mios[1] ? ['Ganado', 'v'] : mios[0] < mios[1] ? ['Perdido', 'd'] : ['Empate', 'e'];
    return h('button', { type: 'button', class: 'carrera-cruce', onclick: () => verPartido(u.numero), 'aria-label': `Último partido: ${eq(u.local).nombre} ${u.golesLocal}, ${eq(u.visitante).nombre} ${u.golesVisitante}. Ver la ficha` },
      h('h4', {}, 'Último'),
      h('span', { class: 'carrera-cruce__escudos' }, Escudo(eq(u.local).escudo, { tamano: 'md' }), h('b', {}, `${u.golesLocal}-${u.golesVisitante}`), Escudo(eq(u.visitante).escudo, { tamano: 'md' })),
      h('span', { class: 'carrera-cruce__rival' }, eq(m.rival).nombre), h('span', { class: ['carrera-cruce__pie', `is-${res[1]}`] }, res[0]));
  }
  function TarjetaProximo(prox) {
    const p = prox.mio; const m = mio(p);
    return h('a', { class: 'carrera-cruce', ...enlaceA('partido'), 'aria-label': `Próximo partido contra ${eq(m.rival).nombre}. Preparar` },
      h('h4', {}, 'Próximo'),
      h('span', { class: 'carrera-cruce__escudos' }, Escudo(eq(p.local).escudo, { tamano: 'md' }), h('b', {}, 'vs'), Escudo(eq(p.visitante).escudo, { tamano: 'md' })),
      h('span', { class: 'carrera-cruce__rival' }, eq(m.rival).nombre), h('span', { class: 'carrera-cruce__pie' }, `${fechaPartido(prox.fecha)} · ${horaJornada(prox.fecha, prox.numero)}`));
  }
  function Liga() {
    const c = d.club; const l = d.liga;
    if (!l || c.estado === 'inscripcion') {
      return h('div', { class: 'carrera' }, h('section', { class: 'carrera-caja carrera-sinpartido' }, Ilustrado('trophy', 56),
        h('h3', { class: 'carrera-caja__titulo' }, `Liga de ${c.proximaDivisionNombre || 'Regional'}`),
        h('p', {}, `Fútbol 11 contra 9 equipos automáticos: ${JORNADAS} jornadas, una por semana, los ${DIA_PARTIDO_NOMBRE} a las 21:00. Los sitios sin nadie del club los cubre un compañero automático.`),
        BotonArrancar()));
    }
    const u = c.estado === 'terminada' ? l.palmares[l.palmares.length - 1] : null;
    return h('div', { class: 'carrera' },
      h('div', { class: 'carrera-progreso' }, h('p', {}, h('strong', {}, l.division?.nombre || 'Regional'), ` · Temporada ${c.temporada} · ${l.jugadas} de ${l.total} jornadas`),
        h('div', { class: 'barra' }, h('span', { style: `width:${Math.round((l.jugadas / l.total) * 100)}%` }))),
      u ? h('section', { class: 'carrera-caja carrera-fin' }, FinTemporada(u), BotonArrancar()) : null,
      !u && (l.ultimo || l.proxima?.mio) ? h('div', { class: 'carrera-cruces' }, l.ultimo ? TarjetaUltimo(l.ultimo) : null, l.proxima?.mio ? TarjetaProximo(l.proxima) : null) : null,
      PestanasLiga(l, l.proxima, l.clasificacion));
  }

  // Pestañas de la liga (17 dic, a petición del usuario: «le falta la pestaña Jornada con todos los partidos, y donde
  // poder seguir el nuestro»): Clasificación · Jornada · Calendario. La jornada en juego enseña los demás partidos
  // hasta el minuto en curso y el nuestro lleva a su directo; se recarga sola mientras dura.
  function PestanasLiga(l, prox, tabla) {
    if (!pestanaLiga) pestanaLiga = l.enJuego ? 'jornada' : 'clasificacion';
    vigilarJornada(l);
    const tab = (id, texto) => h('button', { class: ['tab', pestanaLiga === id && 'is-activa'], type: 'button', role: 'tab', 'aria-selected': String(pestanaLiga === id),
      onclick: () => { pestanaLiga = id; pintar(); } }, texto);
    const Clasificacion = () => h('section', { class: 'carrera-caja carrera-clasificacion' },
        h('table', { class: 'carrera-tabla' },
          h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, 'Equipo'), h('th', {}, 'PJ'), h('th', {}, 'DG'), h('th', {}, 'PTS'))),
          h('tbody', {}, tabla.map((x) => h('tr', { class: [x.soyYo ? 'is-yo' : null, x.zona ? `is-${x.zona}` : null] },
            h('td', {}, String(x.posicion)), h('td', {}, h('span', { class: 'carrera-tabla__equipo' }, Escudo(x.escudo, { tamano: 'sm' }), h('span', {}, x.equipo))),
            h('td', {}, String(x.pj)), h('td', {}, x.dg > 0 ? `+${x.dg}` : String(x.dg)), h('td', {}, h('strong', {}, String(x.pts))))))),
        l.division && (l.division.ascienden || l.division.descienden) ? h('p', { class: 'carrera-zonas' },
          l.division.ascienden ? h('span', { class: 'is-asciende' }, `Los ${l.division.ascienden} primeros suben`) : null,
          l.division.descienden ? h('span', { class: 'is-desciende' }, `Los ${l.division.descienden} últimos bajan`) : null) : null);
    const Calendario = () => h('section', { class: 'carrera-caja' },
        h('ul', { class: 'carrera-calendario' }, l.calendario.map((j) => {
          const p = j.partidos.find((x) => x.local === 'club' || x.visitante === 'club'); const mm = mio(p);
          const res = j.jugada ? (mm.casa ? [p.golesLocal, p.golesVisitante] : [p.golesVisitante, p.golesLocal]) : null;
          const letra = res ? (res[0] > res[1] ? 'V' : res[0] < res[1] ? 'D' : 'E') : null;
          const fila = [h('span', { class: 'carrera-calendario__n' }, String(j.numero)), h('span', { class: 'carrera-calendario__fecha' }, fechaPartido(j.fecha)),
            h('span', { class: 'carrera-calendario__rival' }, Escudo(eq(mm.rival).escudo, { tamano: 'sm' }), h('span', {}, `${mm.casa ? '' : '@ '}${eq(mm.rival).nombre}`)),
            res ? h('strong', { class: ['carrera-calendario__res', `is-${letra}`] }, `${res[0]}-${res[1]}`) : j.enJuego ? h('span', { class: 'chip-vivo' }, 'VIVO') : h('small', { class: 'texto-suave' }, horaJornada(j.fecha, j.numero))];
          return h('li', { class: prox?.numero === j.numero ? 'is-proxima' : null }, j.jugada ? h('button', { type: 'button', onclick: () => verPartido(j.numero) }, ...fila) : h('div', {}, ...fila));
        })));
    return h('div', { class: 'carrera-pestanas' },
      h('div', { class: 'tabs tabs--3 carrera-tabs', role: 'tablist', 'aria-label': 'Liga' }, tab('clasificacion', 'Clasificación'), tab('jornada', 'Jornada'), tab('calendario', 'Calendario')),
      pestanaLiga === 'jornada' ? JornadaLiga(l, prox) : pestanaLiga === 'calendario' ? Calendario() : Clasificacion());
  }
  /** La jornada que se abre: la que se juega, la última si fue hace menos de 3 días, o la próxima. */
  function jornadaPorDefecto(l, prox) {
    if (l.enJuego) return l.enJuego.numero;
    if (l.ultimo && Date.now() - Date.parse(`${l.ultimo.fecha}T23:00:00Z`) < 3 * 86400000) return l.ultimo.numero;
    return prox?.numero || l.ultimo?.numero || 1;
  }
  function JornadaLiga(l, prox) {
    const n = Math.min(l.total, Math.max(1, jornadaVista || jornadaPorDefecto(l, prox)));
    const j = l.calendario.find((x) => x.numero === n);
    if (!j) return h('p', { class: 'carrera-vacio' }, 'Sin jornada.');
    const ir = (k) => { jornadaVista = k; pintar(); };
    const esMio = (p) => p.local === 'club' || p.visitante === 'club';
    const partidos = [...j.partidos].sort((a, b) => Number(esMio(b)) - Number(esMio(a)));
    const lado = (id, cls) => h('span', { class: ['carrera-jornada__equipo', cls] }, Escudo(eq(id).escudo, { tamano: 'sm' }), h('span', {}, eq(id).nombre));
    const fila = (p) => {
      const mioP = esMio(p);
      let centro; let accion = null;
      if (j.jugada) {
        centro = h('strong', { class: 'carrera-jornada__marcador' }, `${p.golesLocal} - ${p.golesVisitante}`);
        accion = () => verPartido(j.numero, p.indice ?? null);
      } else if (j.enJuego && mioP) {
        centro = h('span', { class: 'carrera-jornada__vivo' }, h('span', { class: 'chip-vivo' }, 'EN DIRECTO'), h('small', {}, 'Seguir'));
      } else if (j.enJuego) {
        centro = h('span', { class: 'carrera-jornada__vivo' }, h('strong', { class: 'carrera-jornada__marcador' }, `${p.golesLocal ?? 0} - ${p.golesVisitante ?? 0}`),
          h('small', { class: 'carrera-jornada__minuto' }, `${l.enJuego?.minuto ?? 0}'`));
      } else centro = h('small', { class: 'carrera-jornada__hora' }, horaJornada(j.fecha, n));
      const hijos = [mioP ? h('span', { class: 'carrera-jornada__etiqueta' }, 'Nuestro partido') : null, lado(p.local, 'is-local'), centro, lado(p.visitante, 'is-visitante')];
      const cls = ['carrera-jornada__partido', mioP && 'is-mio'];
      if (j.enJuego && mioP) return h('li', {}, h('a', { class: cls, href: '#/carrera/directo' }, ...hijos));
      // Antes de empezar, el nuestro lleva a «Tu partido» (momentos clave, entrenamiento): el directo abre a las 21:00
      if (!j.jugada && mioP && prox?.numero === j.numero) return h('li', {}, h('a', { class: cls, ...enlaceA('partido') }, ...hijos));
      return h('li', {}, accion ? h('button', { class: cls, type: 'button', onclick: accion, 'aria-label': `Ver el partido ${eq(p.local).nombre} - ${eq(p.visitante).nombre}` }, ...hijos) : h('div', { class: cls }, ...hijos));
    };
    const estado = j.jugada ? 'Jugada' : j.enJuego ? `En juego · minuto ${l.enJuego?.minuto ?? 0}` : prox?.numero === j.numero ? 'Próxima' : 'Por jugar';
    return h('section', { class: 'carrera-caja carrera-jornada' },
      h('div', { class: 'carrera-jornada__cabecera' },
        h('button', { class: 'icono-btn', type: 'button', disabled: n <= 1, onclick: () => ir(n - 1), 'aria-label': 'Jornada anterior' }, icon('chevron-left', { size: 20 })),
        h('div', { class: 'carrera-jornada__titulo' }, h('strong', {}, `Jornada ${n}`), h('small', {}, `${fechaPartido(j.fecha)} · ${horaJornada(j.fecha, n)} · ${estado}`)),
        h('button', { class: 'icono-btn', type: 'button', disabled: n >= l.total, onclick: () => ir(n + 1), 'aria-label': 'Jornada siguiente' }, icon('chevron-right', { size: 20 }))),
      h('ul', { class: 'carrera-jornada__lista' }, partidos.map(fila)),
      j.enJuego ? h('a', { class: 'btn btn--primario carrera-jornada__seguir', href: '#/carrera/directo' }, icon('radio', { size: 18 }), 'Seguir nuestro partido')
        : j.jugada ? h('p', { class: 'texto-suave carrera-jornada__nota' }, 'Toca un partido para ver su ficha.')
          : prox?.numero === j.numero ? h('a', { class: 'btn btn--secundario carrera-jornada__seguir', ...enlaceA('partido') }, icon('target', { size: 18 }), 'Preparar nuestro partido')
            : h('p', { class: 'texto-suave carrera-jornada__nota' }, 'Todos los partidos de la jornada se juegan a la vez. Mientras dure, aquí verás cómo van.'),
      jornadaVista && jornadaVista !== jornadaPorDefecto(l, prox) ? h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => ir(null) }, 'Volver a la jornada actual') : null);
  }
  /** Mientras se juega la jornada y se mira la pestaña, recarga la liga cada 5 s (15 hasta el 24 dic; marcadores de los demás y el final). */
  function vigilarJornada(l) {
    const hace = vista === 'liga' && pestanaLiga === 'jornada' && l?.enJuego;
    if (!hace) { if (sondeoLiga) { clearInterval(sondeoLiga); sondeoLiga = null; } return; }
    if (sondeoLiga) return;
    sondeoLiga = setInterval(async () => {
      if (!document.body.contains(contenedor) || !window.location.hash.startsWith('#/carrera/liga')) { clearInterval(sondeoLiga); sondeoLiga = null; return; }
      if (document.hidden) return; // con la pestaña oculta no se pregunta
      if (pidiendoLiga) return;
      pidiendoLiga = true;
      try { d = await conLimite(api.carrera()); pintar(); } catch { /* el siguiente sondeo lo vuelve a intentar */ } finally { pidiendoLiga = false; }
    }, 5000);
  }

  // ── Mi jugador › Entrenar ──
  function Entrenar() {
    const c = d.club; const y = d.yo;
    const pesos = PESOS[y.posicion];
    const orden = [...ATRIBUTOS].sort((a, b) => (pesos[b] || 0) - (pesos[a] || 0));
    async function mejorar(atributo, boton) {
      boton.disabled = true;
      try {
        const antes = y.media;
        d = await api.mejorarCarrera(atributo, 1);
        pintar();
        Toast(d.yo.media > antes ? `¡${NOMBRE_ATRIBUTO[atributo]} +1! Tu media sube a ${d.yo.media}` : `${NOMBRE_ATRIBUTO[atributo]} +1`);
      } catch (e) { Toast(e?.message || 'No se ha podido mejorar.', { tipo: 'error' }); boton.disabled = false; }
    }
    // Diseño del usuario (8 dic): carta con la media en un escudo dorado, «Tienes n puntos» y filas compactas
    const fila = (a) => {
      const v = y.atributos[a]; const coste = y.siguiente[a];
      const puede = coste != null && y.puntos.disponibles >= coste;
      const activa = d.habilidades?.activas.some((x) => x.atributo === a);
      return h('li', { class: ['carrera-atributo', (pesos[a] || 0) >= 0.2 && 'is-principal'], title: TEXTO_ATRIBUTO[a] },
        h('span', { class: 'carrera-atributo__icono carrera-atr-escudo', 'aria-hidden': 'true' }, h('span', {}, iconoAtributo(a, 26))),
        h('span', { class: 'carrera-atributo__texto' },
          h('strong', {}, NOMBRE_ATRIBUTO[a], pesos[a] ? h('small', {}, ` ${Math.round(pesos[a] * 100)} %`) : null),
          h('span', { class: 'carrera-atributo__pista' }, h('span', { class: 'carrera-atributo__barra', style: { '--v': v / 99 } })),
          ESPECIAL_DE[a] && (activa || v >= UMBRAL_ESPECIAL || v >= UMBRAL_ESPECIAL - 6) ? h('small', { class: ['carrera-atributo__especial', v >= UMBRAL_ESPECIAL && 'is-activa'] },
            activa ? `✦ Habilidad activa: ${EFECTOS[ESPECIAL_DE[a]].nombre}`
              : v >= UMBRAL_ESPECIAL ? `✦ Puedes elegir: ${EFECTOS[ESPECIAL_DE[a]].nombre}` : `✦ En ${UMBRAL_ESPECIAL}: ${EFECTOS[ESPECIAL_DE[a]].nombre}`) : null),
        h('strong', { class: 'carrera-atributo__valor' }, String(v)),
        coste == null ? h('span', { class: 'carrera-atributo__max' }, 'Máx.')
          : h('button', { class: ['carrera-atributo__mas', puede && 'is-puede'], type: 'button', disabled: !puede, onclick: (e) => mejorar(a, e.currentTarget),
            'aria-label': `Subir ${NOMBRE_ATRIBUTO[a]} (cuesta ${coste})` }, `+1 · ${coste}`, icon('star', { size: 14 })));
    };
    const lista = orden.filter((a) => a !== 'porteria' || y.posicion === 'POR');
    const otros = lista.slice(4); const dec = d.decisiones; const n = y.puntos.disponibles;
    return h('div', { class: 'carrera' },
      h('section', { class: 'carrera-caja carrera-carnet' },
        h('span', { class: 'carrera-cara' }, retrato(y, c.escudo, 'lg')),
        h('div', { class: 'carrera-carnet__datos' }, h('strong', {}, `${y.nombre} · ${y.posicion}`),
          h('span', {}, y.bandera ? h('span', { class: 'carrera-ficha__bandera' }, y.bandera) : null,
            h('span', { class: 'carrera-ficha__media' }, h('b', {}, String(y.media))), y.secundaria ? h('small', {}, `también ${y.secundaria}`) : null)),
        h('div', { class: ['carrera-carnet__puntos', n && 'is-puede'] }, h('strong', {}, `${n} ${n === 1 ? 'punto' : 'puntos'}`), h('small', {}, 'para mejorar'))),
      dec ? Entreno(dec) : h('p', { class: 'texto-suave carrera-ayudita' }, 'El entrenamiento de la semana empieza cuando arranque la liga. Mejorar con tus puntos, ya.'),
      dec ? h('div', { class: 'carrera-bloque' }, Titulo('Con el equipo'),
        Opciones(d.opciones.entrenamientos, dec.entrenamiento, (x) => preferir({ entrenamiento: x }, 'Entrenamiento guardado.'), dec.preferenciasCerradas,
          { extra: (o) => (dec.forma ? h('small', {}, 'forma ', ChapaForma(dec.forma.base + (o.forma || 0), { corta: true })) : null) }),
        textoDe(d.opciones.entrenamientos, dec.entrenamiento),
        dec.forma?.total < 0 ? h('p', { class: 'form__aviso' }, 'Con la forma en negativo, el riesgo de lesión sube un 30 %.') : null,
        dec.preferenciasCerradas ? h('p', { class: 'texto-suave carrera-ayudita' }, 'El entrenamiento queda fijo desde una hora antes hasta que acaba el partido.') : null) : null,
      h('section', { class: 'carrera-caja carrera-atributos-caja' },
        h('h3', { class: 'carrera-caja__titulo' }, 'Mejora con tus puntos'),
        h('ul', { class: 'carrera-atributos' }, lista.slice(0, 4).map(fila)),
        h('details', { class: 'carrera-otros', open: abiertos.has('otros'), ontoggle: (e) => { if (e.currentTarget.open) abiertos.add('otros'); else abiertos.delete('otros'); } },
          h('summary', { class: 'carrera-fila-enlace' }, h('span', {}, `Ver los otros ${otros.length} atributos`), icon('chevron-down', { size: 20 })),
          h('ul', { class: 'carrera-atributos' }, otros.map(fila)))),
      Habilidades(),
      Plegable('puntos', 'star', 'De dónde salen tus puntos', null,
        h('p', { class: 'texto-suave' }, `${y.puntos.ganados} ganados y ${y.puntos.gastados} gastados. Cuentan los retos acertados desde el lunes de la semana en que entraste (${fechaCorta(d.desde)}). Acierto = 7 − intentos + bono del nivel.`),
        y.puntos.dias.length ? h('ul', { class: 'carrera-retos' }, y.puntos.dias.map((r) => h('li', { class: r.puntos ? null : 'is-fallo' },
          h('span', {}, fechaCorta(r.fecha)), h('span', { class: 'carrera-retos__nivel' }, IconoNivel(r.nivel, { tamano: 18 }), NOMBRE_NIVEL[r.nivel]),
          h('span', {}, r.estado === 'ganado' ? `${r.intentos}/6` : 'Fallado'), h('strong', {}, r.puntos ? `+${r.puntos}` : '0'))))
          : h('p', { class: 'carrera-vacio' }, 'Aún no has acertado ningún reto desde ese lunes. ¡El de hoy ya cuenta!'),
        h('a', { class: 'btn btn--primario', href: '#/' }, 'Jugar el reto de hoy')));
  }

  const PANTALLAS = { partido: Partido, entrenar: Entrenar, trayectoria: Trayectoria, equipo: Equipo, liga: Liga, plantilla: Plantilla };
  function pintar() {
    if (!d.club) { vigilarJornada(null); render(contenedor, h('div', { class: 'pantalla pantalla--carrera' }, Barra('Modo carrera'), SinClub())); return; }
    if (vista === 'directo') { render(contenedor, h('div', { class: 'pantalla pantalla--carrera' }, Barra('En directo'), Directo())); return; }
    vista = VISTA_ANTIGUA[vista] || vista;
    if (!VISTAS.includes(vista)) vista = vistaInicial();
    const zona = zonaDe(vista);
    ultimaVista[zona] = vista;
    // La dirección sigue a la pestaña, para compartirla o volver a ella al recargar
    const hash = `#/carrera/${vista}`;
    if (!codigo && window.location.hash !== hash && window.location.hash.startsWith('#/carrera')) window.history.replaceState(null, '', hash);
    if (vista !== 'liga') vigilarJornada(null);
    render(contenedor, h('div', { class: ['pantalla', 'pantalla--carrera', `zona-${zona}`] }, Barra('Carrera'), Cabecera(), AvisoVivo(), PANTALLAS[vista]()));
  }

  cargar();
}
