// Modo carrera (7 dic, a petición del usuario; rama `carrera`). Rutas: #/carrera (tu club o crear/unirse),
// #/carrera/futbolista (atributos y mejoras) y #/carrera/unirse/<CODIGO> (invitación). Lógica en logica/carrera.js
// y en las acciones `carrera*` de servicio.js. Fase 1: club, futbolista, puntos y mejoras (sin liga todavía).
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { Escudo } from '../components/Escudo.js';
import { abrirHoja } from '../components/Hoja.js';
import { Toast } from '../components/Toast.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Ilustrado } from '../components/IconoPartido.js';
import { IconoNivel } from '../components/Sello.js';
import { RetratoMister, abrirEditorAvatar } from '../components/AvatarEntrenador.js';
import { compartir } from '../lib/share.js';
import { COLORES_CLUB, PATRONES_CLUB, siglasDe } from '../logica/manager.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import {
  POSICIONES, NOMBRE_POSICION, PIES, NOMBRE_PIE, ATRIBUTOS, NOMBRE_ATRIBUTO, ICONO_ATRIBUTO, TEXTO_ATRIBUTO, PESOS, MAX_PLANTILLA,
  ROPA_FUTBOLISTA, avatarFutbolistaPorDefecto,
} from '../logica/carrera.js';

const NOMBRE_PATRON = { liso: 'Liso', rayas: 'Rayas', mitad: 'Mitad', banda: 'Banda', franja: 'Franja' };
const enlaceInvitacion = (codigo) => `${window.location.origin}/#/carrera/unirse/${codigo}`;
const fechaCorta = (f) => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }).replace('.', '');
const retrato = (f, escudo, tamano = 'md') => RetratoMister(f.avatar || avatarFutbolistaPorDefecto(f.nombre, escudo?.colores), { escudo, nombre: f.nombre, tamano, etiqueta: `Cara de ${f.nombre}` });

export function CarreraScreen({ contenedor, vista = 'club', codigo = null, onVolver, onRuta }) {
  let d = null;

  async function cargar() {
    if (!d) render(contenedor, h('div', { class: 'pantalla' }, TopBar({ titulo: 'Modo carrera', onVolver }), LoadingState('Abriendo el vestuario…')));
    try {
      d = await api.carrera();
      pintar();
      // Invitación: si aún no juegas en ningún club, abre directamente «Unirme» con el código
      if (codigo && !d.club) { const c = codigo; codigo = null; window.history.replaceState(null, '', '#/carrera'); abrirUnirse(c); }
      else if (codigo && d.club) { codigo = null; window.history.replaceState(null, '', '#/carrera'); Toast('Ya juegas en un club de la carrera: solo se puede estar en uno.'); }
    } catch (error) {
      render(contenedor, h('div', { class: 'pantalla' }, TopBar({ titulo: 'Modo carrera', onVolver }), ErrorState({ error, onReintentar: cargar })));
    }
  }

  // ── Formulario del futbolista (crear, unirse y editar) ──
  function CamposFutbolista(f, { ocupadas = null, posicionFija = false, escudo }) {
    const vistaCara = h('div', { class: 'carrera-form__cara' });
    const pintarCara = () => vistaCara.replaceChildren(retrato({ nombre: f.nombre || 'Tu futbolista', avatar: f.avatar }, escudo, 'lg'));
    pintarCara();
    const grupoBotones = (lista, actual, nombre, etiqueta, alElegir, extra = () => null) => h('div', { class: 'opciones carrera-form__opciones', role: 'radiogroup', 'aria-label': etiqueta },
      lista.map((x) => h('button', { type: 'button', class: ['opcion', actual() === x && 'is-activa'], role: 'radio', 'aria-checked': String(actual() === x), disabled: posicionFija && nombre === 'posicion' && actual() !== x,
        onclick: (e) => { alElegir(x); e.currentTarget.parentNode.querySelectorAll('.opcion').forEach((b) => { const on = b === e.currentTarget; b.classList.toggle('is-activa', on); b.setAttribute('aria-checked', String(on)); }); } },
      h('span', {}, nombre === 'posicion' ? NOMBRE_POSICION[x] : NOMBRE_PIE[x]), extra(x))));
    return h('div', { class: 'carrera-form__futbolista' },
      h('div', { class: 'carrera-form__cabeza' }, vistaCara,
        h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: () => abrirEditorAvatar(
          { nombre: f.nombre || 'Futbolista', club: escudo?.nombre || '', colores: escudo?.colores, avatar: f.avatar },
          (_, a) => { f.avatar = a; pintarCara(); },
          { titulo: 'La cara de tu futbolista', textoBoton: 'Usar esta cara', aviso: '¡Listo!', guardar: async (a) => a, ropas: ROPA_FUTBOLISTA,
            inicial: avatarFutbolistaPorDefecto(f.nombre, escudo?.colores) },
        ) }, icon('user', { size: 16 }), f.avatar ? 'Cambiar la cara' : 'Ponle cara')),
      h('label', { class: 'form__campo' }, h('span', {}, 'Nombre de tu futbolista'),
        h('input', { class: 'campo-texto', maxlength: 22, value: f.nombre || '', placeholder: 'Como te llamen en el vestuario', autocomplete: 'off',
          oninput: (e) => { f.nombre = e.target.value; } })),
      h('div', { class: 'form__campo' }, h('span', {}, posicionFija ? 'Posición (se cambia entre temporadas)' : 'Posición'),
        grupoBotones(POSICIONES, () => f.posicion, 'posicion', 'Posición', (x) => { f.posicion = x; },
          (x) => (ocupadas ? h('small', { class: 'carrera-form__ocupadas' }, ocupadas[x] ? `${ocupadas[x]} en el club` : 'libre') : null))),
      h('div', { class: 'form__campo' }, h('span', {}, 'Pie bueno'), grupoBotones(PIES, () => f.pie, 'pie', 'Pie bueno', (x) => { f.pie = x; })));
  }

  // ── Crear club ──
  function abrirCrear() {
    const club = { nombre: '', colores: ['#d6202a', '#ffffff'], patron: 'liso' };
    const f = { nombre: '', posicion: 'MC', pie: 'diestro', avatar: null };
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
        return h('div', { class: 'carrera-form' },
          h('section', { class: 'carrera-form__paso' }, h('h3', {}, h('span', { class: 'carrera-form__num' }, '1'), 'El club'),
            h('div', { class: 'carrera-form__club' }, escudoVista,
              h('label', { class: 'form__campo' }, h('span', {}, 'Nombre del club'),
                h('input', { class: 'campo-texto', maxlength: 28, placeholder: 'Atlético de los Martes', autocomplete: 'off', oninput: (e) => { club.nombre = e.target.value; pintarEscudo(); } }))),
            h('div', { class: 'form__campo' }, h('span', {}, 'Color principal'), muestras(0)),
            h('div', { class: 'form__campo' }, h('span', {}, 'Color secundario'), muestras(1)),
            h('div', { class: 'form__campo' }, h('span', {}, 'Diseño del escudo'), h('div', { class: 'opciones' }, PATRONES_CLUB.map((p) => h('button', {
              type: 'button', class: ['opcion', club.patron === p && 'is-activa'],
              onclick: (e) => { club.patron = p; e.currentTarget.parentNode.querySelectorAll('.opcion').forEach((b) => b.classList.toggle('is-activa', b === e.currentTarget)); pintarEscudo(); } }, NOMBRE_PATRON[p]))))),
          h('section', { class: 'carrera-form__paso' }, h('h3', {}, h('span', { class: 'carrera-form__num' }, '2'), 'Tu futbolista'), futbolista),
          h('p', { class: 'texto-suave' }, `Serás el capitán: decides la táctica y la alineación. Comparte el código para que entren tus amigos (hasta ${MAX_PLANTILLA}).`),
          aviso,
          h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
            const b = ev.currentTarget; b.disabled = true; aviso.textContent = '';
            try { d = await api.crearCarrera(club, f); cerrar(); pintar(); Toast('¡Club fundado! Comparte el código con tus amigos.'); } catch (e) { aviso.textContent = e?.message || 'No se ha podido crear.'; b.disabled = false; }
          } }, icon('check', { size: 18 }), 'Fundar el club'));
      },
    });
  }

  // ── Unirse con código ──
  function abrirUnirse(codigoInicial = '') {
    const f = { nombre: '', posicion: 'MC', pie: 'diestro', avatar: null };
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
              h('div', { class: 'carrera-invitacion' }, Escudo(club.escudo, { tamano: 'lg' }),
                h('span', {}, h('strong', {}, club.nombre), h('small', {}, `${club.plazas} de ${club.max} jugadores`))),
              ...(club.plazas >= club.max ? [h('p', { class: 'form__aviso' }, 'Este club ya está completo.')] : [
                h('section', { class: 'carrera-form__paso' }, h('h3', {}, 'Tu futbolista'), CamposFutbolista(f, { ocupadas: club.ocupadas, escudo: club.escudo })),
                h('button', { class: 'btn btn--primario', type: 'button', onclick: async (ev) => {
                  const b = ev.currentTarget; b.disabled = true; aviso.textContent = '';
                  try { d = await api.unirseCarrera(club.codigo, f); cerrar(); pintar(); Toast(`¡Bienvenido a ${club.nombre}!`); } catch (e) { aviso.textContent = e?.message || 'No se ha podido entrar.'; b.disabled = false; }
                } }, icon('check', { size: 18 }), 'Entrar en el club')]));
          } catch (e) { club = null; resto.replaceChildren(); aviso.textContent = e?.message || 'No hay ningún club con ese código.'; }
        }
        if (codigoInicial) setTimeout(buscar, 0);
        return h('div', { class: 'carrera-form' },
          h('div', { class: 'carrera-form__codigo' }, h('label', { class: 'form__campo' }, h('span', {}, 'Código del club'), input),
            h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: buscar }, 'Buscar')),
          aviso, resto);
      },
    });
  }

  // ── Editar futbolista ──
  function abrirEditar() {
    const y = d.yo;
    const f = { nombre: y.nombre, posicion: y.posicion, pie: y.pie, avatar: y.avatar };
    abrirHoja({
      titulo: 'Tu futbolista',
      clase: 'hoja--carrera',
      contenido: ({ cerrar }) => {
        const aviso = h('p', { class: 'form__aviso', 'aria-live': 'polite' });
        return h('div', { class: 'carrera-form' },
          CamposFutbolista(f, { escudo: d.club.escudo, posicionFija: d.club.estado === 'jugando' }),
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
    abrirHoja({ titulo: '¿Cómo funciona el modo carrera?', contenido: () => h('div', { class: 'carrera-ayuda' },
      h('p', {}, 'Cada uno de vosotros es un futbolista del mismo club. Lo mejoráis con los retos diarios de siempre.'),
      h('ul', {},
        h('li', {}, h('strong', {}, 'Puntos: '), 'cada reto acertado desde que entras en el club suma 7 menos los intentos, más 1 en Normal, 2 en Difícil y 3 en Leyenda. Fallar no suma. Es el mismo reto que juegas cada día: no hay que jugar dos veces.'),
        h('li', {}, h('strong', {}, 'Mejoras: '), 'gastas los puntos en tus atributos. Subir uno cuesta 1 punto hasta 70, 2 hasta 78, 3 hasta 86, 4 hasta 94 y 5 hasta 99.'),
        h('li', {}, h('strong', {}, 'Tu media '), 'depende de tu posición: al delantero le cuenta sobre todo el ataque, al medio la creación, al defensa la defensa y al portero la portería. El físico cuenta a todos.'),
        h('li', {}, h('strong', {}, 'El club: '), `hasta ${MAX_PLANTILLA} jugadores. Manda el capitán (quien lo fundó). Solo se puede estar en un club.`),
        h('li', {}, h('strong', {}, 'Próximamente: '), 'la liga contra 9 equipos automáticos, con dos partidos por semana. Lo que mejores ahora ya contará.'))) });
  }

  // ── Pantallas ──
  function Barra(titulo) {
    return TopBar({ titulo, onVolver, derecha: h('button', { class: 'topbar__info', type: 'button', 'aria-label': '¿Cómo funciona?', title: '¿Cómo funciona?', onclick: ayuda }, h('span', { 'aria-hidden': 'true' }, '?')) });
  }

  function SinClub() {
    return h('div', { class: 'carrera' },
      h('section', { class: 'carrera-hero' },
        Ilustrado(null, 96, { dibujo: 'trayectoria', clase: 'carrera-hero__img' }),
        h('h2', {}, 'Tu carrera empieza hoy'),
        h('p', {}, 'Funda un club con tus amigos. Cada uno es un futbolista y lo mejora con los puntos de sus retos diarios.'),
        h('div', { class: 'carrera-hero__botones' },
          h('button', { class: 'btn btn--primario', type: 'button', onclick: abrirCrear }, icon('plus', { size: 18 }), 'Fundar un club'),
          h('button', { class: 'btn btn--secundario', type: 'button', onclick: () => abrirUnirse() }, icon('log-in', { size: 18 }), 'Unirme con código'))),
      h('section', { class: 'carrera-pasos' },
        ...[['1', 'Funda o únete', `Un club de hasta ${MAX_PLANTILLA} amigos, con el código como en las ligas.`],
          ['2', 'Crea tu futbolista', 'Nombre, cara, posición y pie bueno. Empiezas con media 65.'],
          ['3', 'Gana puntos con los retos', 'Cada acierto suma puntos para subir tus atributos.'],
          ['4', 'Compite', 'Próximamente: una liga contra 9 equipos automáticos.']].map(([n, t, x]) => h('div', { class: 'carrera-paso' },
          h('span', { class: 'carrera-form__num' }, n), h('span', {}, h('strong', {}, t), h('small', {}, x))))));
  }

  function MiClub() {
    const c = d.club; const y = d.yo;
    const porLinea = POSICIONES.map((p) => [p, d.plantilla.filter((f) => f.posicion === p)]);
    return h('div', { class: 'carrera' },
      h('section', { class: 'carrera-club' },
        Escudo(c.escudo, { tamano: 'xl' }),
        h('div', { class: 'carrera-club__datos' },
          h('h2', {}, c.nombre),
          h('p', {}, `${c.plazas} de ${c.max} jugadores · ${c.estado === 'jugando' ? `Temporada ${c.temporada}` : 'Pretemporada'}`),
          h('div', { class: 'carrera-club__codigo' }, h('span', {}, 'Código ', h('strong', {}, c.codigo)),
            h('button', { class: 'btn btn--secundario btn--compacto', type: 'button', onclick: async () => {
              const r = await compartir(`¡Ficha por ${c.nombre} en el modo carrera de FUTRACK! Cada uno es un futbolista y lo mejoramos con los retos. Código ${c.codigo}: ${enlaceInvitacion(c.codigo)}`);
              if (r === 'copiado') Toast('Invitación copiada: pégala en vuestro chat.');
            } }, icon('share-2', { size: 16 }), 'Invitar')))),
      h('section', { class: 'carrera-yo' },
        h('div', { class: 'carrera-yo__retrato' }, retrato(y, c.escudo, 'lg')),
        h('div', { class: 'carrera-yo__datos' },
          h('span', { class: 'carrera-yo__pos' }, h('span', { class: ['pos-chip', `is-${y.posicion.toLowerCase()}`] }, y.posicion), NOMBRE_POSICION[y.posicion], y.capitan ? h('span', { class: 'carrera-capitan' }, 'C') : null),
          h('strong', { class: 'carrera-yo__nombre' }, y.nombre),
          h('span', { class: 'carrera-yo__media' }, h('b', {}, String(y.media)), h('small', {}, 'media'))),
        h('div', { class: 'carrera-yo__puntos' },
          h('strong', {}, String(y.puntos.disponibles)), h('small', {}, y.puntos.disponibles === 1 ? 'punto' : 'puntos'),
          h('a', { class: ['btn', 'btn--compacto', y.puntos.disponibles ? 'btn--primario' : 'btn--secundario'], href: '#/carrera/futbolista' }, y.puntos.disponibles ? 'Mejorar' : 'Ver')),
        h('button', { class: 'carrera-yo__editar', type: 'button', onclick: abrirEditar, 'aria-label': 'Editar tu futbolista' }, icon('pencil', { size: 16 }))),
      h('section', { class: 'carrera-caja' },
        h('h3', { class: 'carrera-caja__titulo' }, 'Plantilla', h('span', {}, `${c.plazas}/${c.max}`)),
        ...porLinea.map(([p, lista]) => h('div', { class: 'carrera-linea' },
          h('p', { class: 'carrera-linea__nombre' }, `${NOMBRE_POSICION[p]}s`, h('span', {}, String(lista.length))),
          lista.length ? h('ul', {}, lista.map((f) => h('li', { class: ['carrera-jugador', f.soyYo && 'is-yo'] },
            retrato(f, c.escudo, 'sm'),
            h('span', { class: 'carrera-jugador__nombre' }, f.nombre, f.soyYo ? h('small', {}, ' (tú)') : null, f.capitan ? h('span', { class: 'carrera-capitan' }, 'C') : null),
            h('span', { class: 'carrera-jugador__pie' }, NOMBRE_PIE[f.pie]),
            h('strong', { class: 'carrera-jugador__media' }, String(f.media)))))
            : h('p', { class: 'texto-suave carrera-linea__vacia' }, 'Nadie todavía: lo cubrirá un jugador automático.')))),
      h('p', { class: 'texto-suave carrera-nota' }, 'Próximamente: la liga contra 9 equipos automáticos. Lo que mejores desde hoy ya contará.'));
  }

  function MiFutbolista() {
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
    return h('div', { class: 'carrera' },
      h('section', { class: 'carrera-ficha' },
        h('div', { class: 'carrera-ficha__retrato' }, retrato(y, c.escudo, 'xl')),
        h('div', { class: 'carrera-ficha__datos' },
          h('strong', { class: 'carrera-yo__nombre' }, y.nombre),
          h('span', { class: 'carrera-yo__pos' }, h('span', { class: ['pos-chip', `is-${y.posicion.toLowerCase()}`] }, y.posicion), NOMBRE_POSICION[y.posicion], ' · ', NOMBRE_PIE[y.pie]),
          h('span', { class: 'carrera-ficha__media' }, h('b', {}, String(y.media)), h('small', {}, 'media')))),
      h('section', { class: 'carrera-puntos' },
        h('div', {}, h('strong', {}, String(y.puntos.disponibles)), h('small', {}, 'por gastar')),
        h('div', {}, h('strong', {}, String(y.puntos.ganados)), h('small', {}, 'ganados')),
        h('div', {}, h('strong', {}, String(y.puntos.gastados)), h('small', {}, 'gastados'))),
      h('section', { class: 'carrera-caja' },
        h('h3', { class: 'carrera-caja__titulo' }, 'Atributos'),
        h('ul', { class: 'carrera-atributos' }, orden.map((a) => {
          const v = y.atributos[a]; const coste = y.siguiente[a];
          const puede = coste != null && y.puntos.disponibles >= coste;
          return h('li', { class: ['carrera-atributo', (pesos[a] || 0) >= 0.4 && 'is-principal'] },
            h('span', { class: 'carrera-atributo__icono' }, icon(ICONO_ATRIBUTO[a], { size: 20 })),
            h('span', { class: 'carrera-atributo__texto' },
              h('strong', {}, NOMBRE_ATRIBUTO[a], h('small', {}, pesos[a] ? ` · ${Math.round(pesos[a] * 100)} % de tu media` : ' · no cuenta en tu media')),
              h('span', { class: 'carrera-atributo__pista' }, h('span', { class: 'carrera-atributo__barra', style: { '--v': v / 99 } })),
              h('small', { class: 'texto-suave' }, TEXTO_ATRIBUTO[a])),
            h('strong', { class: 'carrera-atributo__valor' }, String(v)),
            coste == null ? h('span', { class: 'carrera-atributo__max' }, 'Máx.')
              : h('button', { class: ['btn', 'btn--compacto', 'carrera-atributo__mas', puede && 'is-puede'], type: 'button', disabled: !puede, onclick: (e) => mejorar(a, e.currentTarget),
                'aria-label': `Subir ${NOMBRE_ATRIBUTO[a]} (cuesta ${coste})` }, '+1', h('small', {}, `${coste} pt`)));
        }))),
      h('section', { class: 'carrera-caja' },
        h('h3', { class: 'carrera-caja__titulo' }, 'Tus puntos'),
        h('p', { class: 'texto-suave' }, `Cuentan los retos acertados desde que entraste (${fechaCorta(d.desde)}). Acierto = 7 − intentos + bono del nivel.`),
        y.puntos.dias.length ? h('ul', { class: 'carrera-retos' }, y.puntos.dias.map((r) => h('li', { class: r.puntos ? null : 'is-fallo' },
          h('span', {}, fechaCorta(r.fecha)), h('span', { class: 'carrera-retos__nivel' }, IconoNivel(r.nivel, { tamano: 18 }), NOMBRE_NIVEL[r.nivel]),
          h('span', {}, r.estado === 'ganado' ? `${r.intentos}/6` : 'Fallado'), h('strong', {}, r.puntos ? `+${r.puntos}` : '0'))))
          : h('p', { class: 'carrera-vacio' }, 'Aún no has jugado ningún reto desde que entraste. ¡El de hoy ya cuenta!'),
        h('a', { class: 'btn btn--primario', href: '#/' }, 'Jugar el reto de hoy')));
  }

  function pintar() {
    const futbolista = vista === 'futbolista' && d.club;
    render(contenedor, h('div', { class: 'pantalla pantalla--carrera' },
      Barra(futbolista ? 'Tu futbolista' : 'Modo carrera'),
      !d.club ? SinClub() : futbolista ? MiFutbolista() : MiClub()));
  }

  cargar();
}
