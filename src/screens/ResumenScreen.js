// Tu año en Futrack (31 dic, a petición del usuario: «un resumen del 2026 como hacen aplicaciones como Spotify, con una
// animación»). A pantalla completa y por tarjetas: cada una se anima al entrar (CSS, con --d de retraso) y pasa sola cuando
// se llena su barra. Tocar a la derecha o a la izquierda avanza o vuelve; mantener el dedo la para. Las que no tienen
// datos no salen. Datos de api.resumenAnual() y las medallas de api.misLogros(). Con «reducir movimiento» no hay
// animación ni paso automático.
import { h, render, prefiereMenosMovimiento } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Cromo } from '../components/Cromo.js';
import { Carta } from '../components/Carta.js';
import { Escudo } from '../components/Escudo.js';
import { Medalla } from '../components/Medalla.js';
import { Ilustrado, IconoTactica } from '../components/IconoPartido.js';
import { IconoNivel, Marca } from '../components/Sello.js';
import { RetratoMister } from '../components/AvatarEntrenador.js';
import { avatarFutbolistaPorDefecto } from '../logica/carrera.js';
import { Toast } from '../components/Toast.js';
import { NOMBRE_NIVEL, plural, hoyMadrid } from '../lib/format.js';
import { guardar } from '../lib/storage.js';
import { sonidoActivo, ponerSonido, prepararAudio, pitar, sonarGol } from '../lib/sonidos.js';
import { compartir, origen } from '../lib/share.js';
import { imagenResumen } from '../lib/imagenResumen.js';

export const CLAVE_VISTO = 'resumen.visto';
const GRADO = { leyenda: 3, oro: 2, plata: 1, bronce: 0 };
const decimal = (n) => String(n).replace('.', ',');
const fecha = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const d = (s) => ({ '--d': `${s}s` });

/** Medallas del año: las de retos, rachas y carrera, hasta su último día; las que se conceden al abrir la vitrina, un par de días más. */
function logrosDelAnio(logros, anio) {
  return (logros || []).filter((l) => {
    if (!l.conseguido_at) return false;
    return hoyMadrid(new Date(l.conseguido_at)) <= (['album', 'club', 'secretas'].includes(l.categoria) ? `${anio + 1}-01-02` : `${anio}-12-31`);
  }).sort((a, b) => (GRADO[b.grado] || 0) - (GRADO[a.grado] || 0));
}

/** Número que sube desde 0 al entrar la tarjeta. */
function Cifra(n, { retraso = 0.3, dura = 1.1, clase = null } = {}) {
  const el = h('span', { class: clase, 'aria-label': String(n) }, prefiereMenosMovimiento() ? String(n) : '0');
  if (!prefiereMenosMovimiento()) {
    let t0 = null;
    const paso = (t) => {
      t0 ??= t;
      const x = Math.min(1, Math.max(0, (t - t0) / 1000 - retraso) / dura);
      el.textContent = String(Math.round(n * (1 - (1 - x) ** 3)));
      if (x < 1 && (el.isConnected || t - t0 < 200)) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  return el;
}
const Rotulo = (texto, s = 0.1) => h('p', { class: 'res-rotulo res-sube', style: d(s) }, texto);
const Titulo = (texto, s = 0.2) => h('h2', { class: 'res-titulo res-sube', style: d(s) }, texto);
const Nota = (texto, s) => h('p', { class: 'res-nota res-sube', style: d(s) }, texto);
const Dato = (dibujo, cifra, texto, s) => h('li', { class: 'res-dato res-lado', style: d(s) }, dibujo, h('strong', {}, cifra), h('span', {}, texto));
const confeti = (n) => h('div', { class: 'res-confeti', 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => h('i', { style: { '--x': `${(i * 37) % 100}%`, '--d': `${((i * 7) % 20) / 10}s`, '--g': `${(i * 53) % 360}deg`, '--t': `${2.4 + (i % 5) * 0.4}s` } })));

// ── Las tarjetas: { id, tema, seg, pinta() } ──
function tarjetas(x, medallas, acciones) {
  const r = x.retos; const l = x.liga; const c = x.cromos;
  const t = [];
  const pon = (si, id, tema, seg, pinta, alEntrar = null) => { if (si) t.push({ id, tema, seg, pinta, alEntrar }); };

  pon(true, 'inicio', 'verde', 5.5, () => [
    h('div', { class: 'res-anios', 'aria-hidden': 'true' }, Array.from({ length: 7 }, () => h('span', {}, `${x.anio} `.repeat(6)))),
    h('div', { class: 'res-centro' },
      x.club ? h('div', { class: 'res-cae', style: d(0.3) }, Escudo(x.club, { tamano: 'xl' })) : h('img', { class: 'res-logo res-cae', style: d(0.3), src: '/logo-futrack.webp', alt: '' }),
      h('h1', { class: 'res-portada' }, h('span', { class: 'res-lado', style: d(0.8) }, 'Tu'), h('b', { class: 'res-golpe', style: d(1.1) }, String(x.anio)), h('span', { class: 'res-lado', style: d(1.4) }, 'en Futrack')),
      x.club ? h('p', { class: 'res-club res-sube', style: d(1.8) }, x.club.nombre) : null,
      h('p', { class: 'res-pista res-sube', style: d(2.4) }, 'Toca para pasar · mantén para parar')),
  ], () => pitar('inicio'));

  pon(r.jugados, 'retos', 'azul', 7.5, () => [
    Rotulo(r.primero ? `Debutaste el ${fecha(r.primero)}` : 'Tus retos'),
    h('p', { class: 'res-gigante' }, Cifra(r.acertados)),
    Titulo(r.acertados === 1 ? 'reto acertado' : 'retos acertados', 0.4),
    h('ol', { class: 'res-dias', 'aria-label': `Jugaste ${r.jugados} y acertaste ${r.acertados}` }, r.dias.map((q, i) => h('li', { class: [q.x === 'G' && 'is-bien', q.x === 'P' && 'is-mal'], style: d(0.9 + i * 0.05) }, String(Number(q.fecha.slice(8)))))),
    Nota(`De ${plural(r.jugados, 'que jugaste', 'que jugaste')}: un ${r.porcentaje} % de acierto`, 2.7),
  ]);

  pon(r.acertados, 'estilo', 'morado', 7, () => [
    Rotulo('Tu manera de jugar'), Titulo('Ojo de ojeador'),
    h('ul', { class: 'res-datos' },
      r.mejorRacha > 1 ? Dato(Ilustrado('flame', 54), `${r.mejorRacha} días`, 'acertando seguido, tu mejor racha', 0.6) : null,
      r.aLaPrimera ? Dato(Ilustrado(null, 54, { dibujo: 'diana' }), String(r.aLaPrimera), r.aLaPrimera === 1 ? 'acertado al primer intento' : 'acertados al primer intento', 1) : null,
      r.alUltimo ? Dato(Ilustrado('timer', 54), String(r.alUltimo), 'en el último intento, sobre la bocina', 1.4) : null,
      r.favorito ? Dato(IconoNivel(r.favorito, { tamano: 54 }), NOMBRE_NIVEL[r.favorito], `tu nivel favorito: ${plural(r.niveles.find((n) => n.id === r.favorito).jugados, 'vez', 'veces')}`, 1.8) : null),
    r.puesto && r.puesto.de > 9 && r.puesto.puesto <= r.puesto.de / 2
      ? h('p', { class: 'res-puesto res-golpe', style: d(2.5) }, h('small', {}, 'Por retos acertados'), h('b', {}, `${r.puesto.puesto}.º`), h('small', {}, `de ${r.puesto.de} jugadores`)) : null,
  ]);

  pon(c.total, 'cromos', 'dorado', 7, () => [
    Rotulo('Tu álbum'),
    h('p', { class: 'res-gigante' }, Cifra(c.total)),
    Titulo(c.total === 1 ? 'futbolista pegado' : 'futbolistas pegados', 0.4),
    h('div', { class: 'res-abanico', 'aria-hidden': 'true' }, c.mejores.slice(0, 7).map((k, i, a) => h('span', { style: { '--d': `${0.8 + i * 0.13}s`, '--i': String(i - (a.length - 1) / 2) } }, Cromo(k, { tamano: 'medio' })))),
    h('ul', { class: 'res-rarezas' }, ['leyenda', 'oro', 'plata', 'bronce'].filter((k) => c.rarezas[k]).map((k, i) => h('li', { class: 'res-golpe', style: d(2 + i * 0.2) }, Marca(`rareza-${k}`), h('b', {}, String(c.rarezas[k])), h('small', {}, k)))),
  ]);

  pon(l?.usado?.cromo, 'usado', 'noche', 8, () => [
    h('div', { class: 'res-rayos', 'aria-hidden': 'true' }),
    Rotulo('Tu jugador más usado'), Titulo('El primero en la pizarra'),
    h('div', { class: 'res-carta' }, h('div', { class: 'res-carta__giro' }, h('div', { class: 'res-carta__frente' }, Carta(l.usado.cromo)), h('img', { class: 'res-carta__dorso', src: '/cromos/reverso.webp', alt: '' }))),
    h('p', { class: 'res-nota res-nota--fuerte res-sube', style: d(3) }, [`${l.usado.partidos} de ${plural(l.jugados, 'partido', 'partidos')}`, l.usado.goles ? plural(l.usado.goles, 'gol', 'goles') : null, l.usado.asistencias ? plural(l.usado.asistencias, 'asistencia', 'asistencias') : null, l.usado.nota ? `nota ${decimal(l.usado.nota)}` : null].filter(Boolean).join(' · ')),
  ]);

  const crack = (rotulo, k, texto, s) => (k?.cromo ? h('li', { class: 'res-crack res-lado', style: d(s) }, Cromo(k.cromo, { tamano: 'mini' }), h('span', {}, h('small', {}, rotulo), h('strong', {}, k.nombre), h('em', {}, texto))) : null);
  pon(l && (l.goleador || l.asistente || l.mejorNota), 'cracks', 'verde', 7, () => [
    Rotulo('Los que te dieron más'), Titulo('Tus cracks'),
    h('ul', { class: 'res-cracks' },
      l.goleador ? crack('Goleador', l.goleador, plural(l.goleador.goles, 'gol', 'goles'), 0.6) : null,
      l.asistente ? crack('Mejor pasador', l.asistente, plural(l.asistente.asistencias, 'asistencia', 'asistencias'), 1.2) : null,
      l.mejorNota ? crack('El mejor partido', l.mejorNota, `Un ${decimal(l.mejorNota.nota)} contra ${l.mejorNota.rival}`, 1.8) : null),
  ]);

  pon(l, 'partidos', 'azul', 7, () => {
    const max = Math.max(1, l.g, l.e, l.p);
    const col = (n, texto, clase, s) => h('li', { class: clase }, h('b', {}, Cifra(n, { retraso: s })), h('span', { class: 'res-columna', style: { '--v': n / max, '--d': `${s}s` } }), h('small', {}, texto));
    return [
      Rotulo('En tus ligas'), Titulo(plural(l.jugados, 'partido', 'partidos')),
      h('ul', { class: 'res-balance' }, col(l.g, l.g === 1 ? 'Victoria' : 'Victorias', 'is-bien', 0.5), col(l.e, l.e === 1 ? 'Empate' : 'Empates', 'is-empate', 0.8), col(l.p, l.p === 1 ? 'Derrota' : 'Derrotas', 'is-mal', 1.1)),
      h('ul', { class: 'res-datos' },
        Dato(Ilustrado(null, 48, { dibujo: 'red' }), String(l.gf), l.gf === 1 ? `gol marcado (${l.gc} en contra)` : `goles marcados (${l.gc} en contra)`, 1.9),
        l.tactica ? Dato(IconoTactica({ id: l.tactica.id }, 48), l.tactica.nombre, `tu táctica favorita: ${plural(l.tactica.veces, 'partido', 'partidos')}`, 2.3) : null),
    ];
  });

  const marcador = (m) => h('div', { class: 'res-marcador' },
    h('span', { class: 'res-marcador__equipo res-cae', style: d(0.4) }, Escudo(m.yo.escudo || {}, { tamano: 'lg' }), h('strong', {}, m.yo.nombre)),
    h('span', { class: 'res-marcador__goles res-golpe', style: d(0.9) }, Cifra(m.mios, { retraso: 1, dura: 0.9 }), h('i', {}, '-'), Cifra(m.suyos, { retraso: 1, dura: 0.9 })),
    h('span', { class: 'res-marcador__equipo res-cae', style: d(0.6) }, Escudo(m.rival.escudo || {}, { tamano: 'lg' }), h('strong', {}, m.rival.nombre)));
  const goles = (m) => h('ul', { class: 'res-goles' }, m.goles.slice(0, 7).map((g, i) => h('li', { class: 'res-lado', style: d(2 + i * 0.25) }, h('b', {}, `${g.minuto}'`), g.autor)));
  pon(l?.goleada, 'goleada', 'dorado', 7.5, () => [
    confeti(36), Rotulo('Tu victoria más abultada'), Titulo(l.goleada.mios - l.goleada.suyos >= 3 ? '¡Menuda paliza!' : '¡Qué tarde aquella!'),
    marcador(l.goleada), goles(l.goleada), Nota(`${fecha(l.goleada.fecha)} · ${l.goleada.liga}`, 1.6),
  ], () => sonarGol(true));
  pon(l?.tropiezo, 'tropiezo', 'lluvia', 6.5, () => [
    h('div', { class: 'res-lluvia', 'aria-hidden': 'true' }, Array.from({ length: 28 }, (_, i) => h('i', { style: { '--x': `${(i * 41) % 100}%`, '--d': `${((i * 13) % 20) / 20}s` } }))),
    Rotulo('Tu derrota más dura'), Titulo('Esto no lo cuentes'),
    marcador(l.tropiezo), h('img', { class: 'res-cubo res-cae', style: d(1.8), src: '/iconos/cubo-agua.webp', alt: '' }), Nota(`${fecha(l.tropiezo.fecha)} · ${l.tropiezo.liga}`, 2.2),
  ]);

  pon(medallas.length, 'logros', 'morado', 7, () => [
    Rotulo('Tu vitrina'),
    h('p', { class: 'res-gigante' }, Cifra(medallas.length)),
    Titulo(medallas.length === 1 ? 'logro conseguido' : 'logros conseguidos', 0.4),
    h('ul', { class: 'res-medallas' }, medallas.slice(0, 6).map((m, i) => { const el = Medalla({ ...m, nueva: false }); el.classList.add('res-golpe'); el.style.setProperty('--d', `${1 + i * 0.22}s`); el.querySelector('button').tabIndex = -1; return el; })),
    medallas.length > 6 ? Nota('Estos son los de más categoría', 2.6) : null,
  ]);

  const k = x.carrera;
  pon(k, 'carrera', 'verde', 7, () => [
    Rotulo('Modo carrera'), Titulo(k.nombre),
    h('div', { class: 'res-cara res-golpe', style: d(0.5) }, RetratoMister(k.avatar || avatarFutbolistaPorDefecto(k.nombre, k.escudo?.colores), { escudo: k.escudo, nombre: k.nombre, tamano: 'xl', etiqueta: `Cara de ${k.nombre}` })),
    Nota(k.club, 0.8),
    h('ul', { class: 'res-cuatro' }, [[k.partidos, k.partidos === 1 ? 'partido' : 'partidos'], [k.goles, k.goles === 1 ? 'gol' : 'goles'], [k.asistencias, k.asistencias === 1 ? 'asistencia' : 'asistencias'],
      k.nota ? [decimal(k.nota), 'de nota media'] : [k.momentos, 'momentos ganados']].map(([n, texto], i) => h('li', { class: 'res-golpe', style: d(1.2 + i * 0.2) }, h('b', {}, String(n)), h('small', {}, texto)))),
  ]);

  const { filas, lineas } = final(x, medallas);
  pon(true, 'final', 'noche', 0, () => [
    confeti(24),
    h('div', { class: 'res-final res-golpe', style: d(0.1) },
      h('img', { class: 'res-final__logo', src: '/logo-futrack.webp', alt: 'Futrack' }),
      h('h2', {}, `Mi ${x.anio}`),
      x.club ? h('div', { class: 'res-final__club' }, Escudo(x.club, { tamano: 'md' }), h('strong', {}, x.club.nombre)) : null,
      h('ul', { class: 'res-final__cifras' }, filas.map(([n, texto]) => h('li', {}, h('b', {}, String(n)), h('small', {}, texto)))),
      h('ul', { class: 'res-final__lineas' }, lineas.map(([a, b]) => h('li', {}, h('small', {}, a), h('strong', {}, b))))),
    h('div', { class: 'res-botones res-sube', style: d(0.7) },
      h('button', { class: 'btn btn--primario', type: 'button', onclick: acciones.compartir }, icon('share-2', { size: 20 }), 'Compartir mi año'),
      h('button', { class: 'btn btn--secundario', type: 'button', onclick: acciones.repetir }, 'Verlo otra vez')),
  ], () => pitar('final'));
  return t;
}

/** Lo que sale en la tarjeta final y en la imagen que se comparte. */
function final(x, medallas) {
  const { retos: r, cromos: c, liga: l } = x;
  return {
    filas: [
      [r.acertados, r.acertados === 1 ? 'reto acertado' : 'retos acertados'], [`${r.porcentaje} %`, 'de acierto'], [r.mejorRacha, 'mejor racha'],
      [c.total, 'futbolistas'], [medallas.length, medallas.length === 1 ? 'logro' : 'logros'], l ? [l.g, l.g === 1 ? 'victoria' : 'victorias'] : [r.aLaPrimera, 'a la primera'],
    ],
    lineas: [
      l?.usado ? ['Mi jugador más usado', l.usado.nombre] : c.mejores[0] ? ['Mi mejor cromo', c.mejores[0].nombre] : null,
      l?.goleador ? ['Mi goleador', `${l.goleador.nombre} · ${plural(l.goleador.goles, 'gol', 'goles')}`] : null,
      l?.goleada ? ['Mi victoria más abultada', `${l.goleada.mios}-${l.goleada.suyos} a ${l.goleada.rival.nombre}`] : null,
    ].filter(Boolean),
  };
}

export function ResumenScreen({ contenedor, onInicio, onRuta }) {
  async function cargar() {
    render(contenedor, LoadingState());
    try {
      const [x, logros] = await Promise.all([api.resumenAnual(), api.misLogros().catch(() => [])]);
      if (!contenedor.isConnected) return;
      if (!x.retos.jugados && !x.cromos.total) {
        render(contenedor, h('div', { class: 'pantalla res-vacio' }, Ilustrado('calendar', 96), h('h2', {}, `No jugaste en ${x.anio}`), h('p', {}, 'Empieza hoy con el reto diario y el año que viene tendrás tu resumen.'),
          h('button', { class: 'btn btn--primario', type: 'button', onclick: onInicio }, 'Ir al reto de hoy')));
        return;
      }
      guardar(CLAVE_VISTO, x.anio);
      render(contenedor);
      abrir(x, logrosDelAnio(logros, x.anio));
    } catch (e) {
      if (e?.tipo === 'no_disponible') {
        render(contenedor, h('div', { class: 'pantalla res-vacio' }, Ilustrado('timer', 96), h('h2', {}, 'Aún queda partido'), h('p', {}, 'Tu resumen del año sale el 1 de enero.'),
          h('button', { class: 'btn btn--primario', type: 'button', onclick: onInicio }, 'Volver al inicio')));
        return;
      }
      render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio }));
    }
  }

  function abrir(x, medallas) {
    const quieto = prefiereMenosMovimiento();
    const { filas, lineas } = final(x, medallas);
    let imagen = null; // se prepara al llegar al final: al tocar «Compartir» ya tiene que estar (el móvil exige compartir en el mismo toque)
    const compartirAnio = async () => {
      const texto = `Mi ${x.anio} en Futrack: ${plural(x.retos.acertados, 'reto acertado', 'retos acertados')}${x.liga?.usado ? ` y ${x.liga.usado.nombre} siempre en mi once` : ''}. ¿Y el tuyo?\n${origen()}/`;
      const blob = imagen;
      if (blob) {
        const archivo = new File([blob], `mi-${x.anio}-futrack.png`, { type: 'image/png' });
        try { if (navigator.canShare?.({ files: [archivo] })) { await navigator.share({ files: [archivo], text: texto }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
        const url = URL.createObjectURL(blob);
        h('a', { href: url, download: archivo.name }).click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        Toast('Imagen descargada', { tipo: 'exito' });
        return;
      }
      const res = await compartir(texto);
      if (res === 'copiado') Toast('Texto copiado', { tipo: 'exito' });
      if (res === 'error') Toast('No se ha podido compartir', { tipo: 'error' });
    };
    const lista = tarjetas(x, medallas, { compartir: compartirAnio, repetir: () => ir(0) });
    let i = -1;
    const barras = h('div', { class: 'res-barras', 'aria-hidden': 'true' }, lista.map(() => h('span', {}, h('i', {}))));
    const escena = h('div', { class: 'res-escena', 'aria-live': 'polite' });
    const sonido = h('button', { class: 'res-boton', type: 'button', onclick: () => { ponerSonido(!sonidoActivo()); pintarSonido(); } });
    const pintarSonido = () => { sonido.replaceChildren(icon(sonidoActivo() ? 'volume-2' : 'volume-x', { size: 22 })); sonido.setAttribute('aria-label', sonidoActivo() ? 'Quitar el sonido' : 'Poner el sonido'); };
    pintarSonido();
    const capa = h('div', { class: ['resumen', quieto && 'is-quieto'], role: 'dialog', 'aria-modal': 'true', 'aria-label': `Tu ${x.anio} en Futrack`, tabindex: '-1' },
      escena,
      h('div', { class: 'res-arriba' }, barras, h('div', { class: 'res-controles' }, sonido, h('button', { class: 'res-boton', type: 'button', 'aria-label': 'Cerrar', onclick: () => salir() }, icon('x', { size: 24 })))));

    function ir(n) {
      if (n < 0 || n >= lista.length) return;
      i = n;
      const t = lista[n];
      capa.className = ['resumen', `tema-${t.tema}`, quieto && 'is-quieto'].filter(Boolean).join(' ');
      [...barras.children].forEach((b, j) => {
        b.className = j < n ? 'is-hecha' : j === n ? 'is-activa' : '';
        const llena = h('i', { style: { '--seg': `${t.seg}s` } });
        if (j === n && t.seg && !quieto) llena.addEventListener('animationend', () => { if (i === n) ir(n + 1); });
        b.replaceChildren(llena);
      });
      escena.replaceChildren(h('section', { class: ['res-tarjeta', `res-tarjeta--${t.id}`] }, t.pinta()));
      t.alEntrar?.();
      if (t.id === 'final' && !imagen) imagenResumen({ anio: x.anio, club: x.club, filas, lineas }).then((b) => { imagen = b; }).catch(() => {});
    }

    // Toque corto: pasar o volver. Mantener: parar (barra y animaciones) hasta soltar.
    let abajo = 0; let parar = null;
    const soltar = () => { clearTimeout(parar); capa.classList.remove('is-parado'); };
    capa.addEventListener('pointerdown', (e) => { if (e.target.closest('button, a')) return; prepararAudio(); abajo = Date.now(); parar = setTimeout(() => capa.classList.add('is-parado'), 180); });
    capa.addEventListener('pointerup', (e) => {
      if (!abajo) return;
      const corto = Date.now() - abajo < 300; abajo = 0; soltar();
      if (corto && !e.target.closest('button, a')) ir(e.clientX < window.innerWidth * 0.3 ? i - 1 : i + 1);
    });
    capa.addEventListener('pointercancel', () => { abajo = 0; soltar(); });
    capa.addEventListener('contextmenu', (e) => e.preventDefault());
    const tecla = (e) => {
      if (e.key === 'Escape') salir();
      else if (e.key === 'ArrowRight') ir(i + 1);
      else if (e.key === 'ArrowLeft') ir(i - 1);
    };
    const quitar = () => { i = -1; capa.remove(); document.body.classList.remove('sin-scroll'); document.removeEventListener('keydown', tecla); window.removeEventListener('hashchange', quitar); };
    const salir = () => { quitar(); if (window.location.hash.startsWith('#/resumen')) onRuta(''); };
    document.addEventListener('keydown', tecla);
    window.addEventListener('hashchange', quitar);
    document.body.append(capa);
    document.body.classList.add('sin-scroll');
    capa.focus({ preventScroll: true });
    // Las imágenes grandes, antes de que toquen
    for (const src of ['/cromos/reverso.webp', x.liga?.usado?.cromo && `/cromos/marco-${x.liga.usado.cromo.rareza}.webp`, '/cromos/fondo.webp', '/iconos/cubo-agua.webp']) if (src) new Image().src = src;
    ir(0);
  }
  cargar();
}
