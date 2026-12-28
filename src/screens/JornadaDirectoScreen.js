// La jornada en directo de todas tus ligas en una sola página (#/directo). 28 dic 2026, a petición del usuario.
// Todas las ligas juegan el domingo con los mismos turnos (20:00, 20:06…), así que en cada turno hay un partido de cada
// una a la vez. Con el diseño del usuario (28 dic): cada liga con su color, los partidos en juego en grande, la cuenta
// atrás sobre el estadio cuando no hay ninguno y, al final, los resultados de cada liga. Tocar un partido lo abre en el
// directo de siempre (DirectoScreen). Solo para quien juega ese domingo en 2 ligas o más: con una, va a su directo.
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Escudo } from '../components/Escudo.js';
import { escudoDe, eventosDe, filaHecho } from '../components/Partido.js';
import { textoCuenta } from '../components/Previa.js';
import { rotulo } from '../components/Rotulo.js';
import { Ilustrado, precargarIconosRotulo } from '../components/IconoPartido.js';
import { prepararAudio } from '../lib/sonidos.js';
import { prepararNarrador, jugadaMarcador } from '../lib/narrador.js';
import { apellidoDe } from '../lib/format.js';
import { conLimite, esperaSondeo, alVolver } from '../lib/sondeo.js';
import { horaDe, minutoTranscurrido } from '../logica/equipo.js';
import { BotonSonido, hastaMinuto, jornadaVista, marcarVista } from './DirectoScreen.js';

const SONDEO = 5000;
const REINTENTO = 2000;
const LINEAS = 2; // últimas jugadas de cada partido en juego: con dos partidos, todo cabe en la pantalla
const RECIEN = 2; // minutos que un gol se queda señalado en su tarjeta
const COLORES = ['#1f7ae0', '#f07f1b', '#8b4be0', '#12a08c', '#d6407f']; // el de cada liga en toda la página, por orden
const ROTULO_MS = 2700; // lo que dura un rótulo: si caen dos goles a la vez, uno detrás de otro

export function JornadaDirectoScreen({ contenedor, onVolver }) {
  let ligas = [];
  let desfase = 0; // reloj del servidor − reloj del móvil
  let sondeo = null;
  let reloj = null;
  let preguntando = false;
  let siguienteRotulo = 0;
  const tapadas = new Set(); // ligas que ya habían acabado al entrar, sin verlas: aquí no se dice su resultado
  const vistos = new Set(); // goles ya celebrados
  let lineasVistas = new Set(); // las líneas ya pintadas no vuelven a entrar con animación

  const vivo = () => contenedor.isConnected && !!contenedor.querySelector('.pantalla--jornada');
  const parar = () => { clearTimeout(sondeo); clearInterval(reloj); sondeo = null; reloj = null; };
  const ahoraSrv = () => Date.now() + desfase;
  const clave = (l, p) => `${l.liga.id}|${p.equipos.local.nombre}`;

  function estadoDe(l, p) {
    const t = ahoraSrv();
    if (l.terminado) return 'final';
    if (l.previa || t < p.inicio) return 'espera';
    return p.estado === 'final' || (p.completo && t >= p.fin) ? 'final' : 'vivo';
  }
  /** Todos los partidos de todas las ligas tal como van ahora, por orden de juego. */
  function partidosAhora() {
    return ligas.flatMap((l) => l.partidos.map((p) => {
      const estado = estadoDe(l, p);
      const minuto = estado === 'vivo' ? minutoTranscurrido(ahoraSrv() - p.inicio, l.descanso || 0) : estado === 'final' ? 90 : 0;
      return { l, estado, minuto, tapado: tapadas.has(l.liga.id), p: estado === 'vivo' ? hastaMinuto(p, minuto) : p };
    })).sort((a, b) => a.p.inicio - b.p.inicio);
  }
  const acabado = () => ligas.every((l) => l.terminado);
  const enlace = ({ l, p, tapado }) => `#/directo/${encodeURIComponent(l.liga.id)}${tapado ? '' : `/vivo/${encodeURIComponent(p.equipos.local.nombre)}`}`;

  // ── Rótulos: uno por turno al empezar y al acabar, y uno por gol ──
  function anunciar(tipo, opciones) {
    const espera = Math.max(0, siguienteRotulo - Date.now());
    siguienteRotulo = Date.now() + espera + ROTULO_MS;
    setTimeout(() => { if (vivo()) rotulo(tipo, opciones); }, espera);
  }
  const cruces = (lista) => lista.map(({ p }) => `${p.equipos.local.nombre} - ${p.equipos.visitante.nombre}`).join(' · ');
  function celebrar(lista, enSilencio = false) {
    for (const { l, p, estado, tapado } of lista) {
      if (tapado || estado === 'espera') continue;
      p.goles.forEach((g, i) => {
        const k = `${clave(l, p)}|${g.equipo}|${g.minuto}|${g.autor}`;
        if (vistos.has(k)) return;
        vistos.add(k);
        if (!enSilencio) anunciar('gol', { detalle: `${g.autor} · ${p.equipos[g.equipo].nombre} · ${g.marcador}`, mio: !!p.mio && g.equipo === p.mio, voz: jugadaMarcador(p.goles, i) });
      });
    }
  }

  // ── Piezas ──
  const colorDe = (l) => COLORES[Math.max(0, ligas.indexOf(l)) % COLORES.length];
  const SelloLiga = (l) => h('span', { class: 'jornada-liga', 'aria-hidden': 'true', 'data-sin-ampliar': '' }, l.liga.escudo ? h('img', { src: l.liga.escudo, alt: '' })
    : [Escudo({ siglas: '', colores: [colorDe(l), '#ffffff'], patron: 'liso' }, { tamano: 'sm' }), h('i', {}, l.liga.nombre.trim().charAt(0).toUpperCase())]);
  const nombre = (p, lado) => p.equipos[lado].nombre;
  const Equipo = (p, lado) => h('span', { class: 'jornada-equipo' }, escudoDe(p.equipos[lado], 'md'), h('strong', {}, nombre(p, lado)));
  const Marcador = (p) => h('b', { 'aria-label': `${p.golesLocal} a ${p.golesVisitante}` }, `${p.golesLocal} - ${p.golesVisitante}`);
  const Cinta = () => h('span', { class: 'jornada-cinta' }, 'Tu partido');
  /** «Luna 9', 52'»: los goles de un equipo, juntos por goleador. */
  function Goleadores(p, lado) {
    const porAutor = new Map();
    for (const g of p.goles) if (g.equipo === lado) porAutor.set(g.autor, [...(porAutor.get(g.autor) || []), `${g.minuto}'`]);
    return h('span', {}, [...porAutor].map(([autor, minutos]) => h('small', {}, h('img', { src: '/sellos/balon.webp', alt: '' }), `${apellidoDe(autor)} ${minutos.join(', ')}`)));
  }

  /** Un partido que se está jugando: marcador, goleadores, la barra con sus goles y lo último que ha pasado. */
  function EnJuego(x) {
    const { l, p, minuto } = x;
    const eventos = eventosDe(p).filter((e) => e.minuto).reverse().slice(0, LINEAS);
    const gol = p.goles.some((g) => minuto - g.minuto <= RECIEN);
    return h('a', { class: ['jornada-vivo', p.mio && 'is-mio', gol && 'is-gol'], style: { '--liga': colorDe(l) }, href: enlace(x) },
      p.mio ? Cinta() : null,
      h('span', { class: 'jornada-vivo__cab' }, SelloLiga(l), h('b', {}, l.liga.nombre),
        h('span', { class: 'jornada-vivo__minuto' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), minuto === 45 ? 'Descanso' : `${minuto}'`)),
      h('span', { class: 'jornada-vivo__marcador' }, Equipo(p, 'local'),
        h('span', { class: 'jornada-vivo__goles' }, Marcador(p), gol ? h('em', {}, '¡Gol!') : null), Equipo(p, 'visitante')),
      p.goles.length ? h('span', { class: 'jornada-vivo__goleadores' }, Goleadores(p, 'local'), Goleadores(p, 'visitante')) : null,
      h('span', { class: 'jornada-vivo__barra', 'aria-hidden': 'true' }, h('span', { style: { width: `${(minuto / 90) * 100}%` } }),
        p.goles.map((g) => h('img', { src: '/sellos/balon.webp', alt: '', style: { left: `${Math.min(100, (g.minuto / 90) * 100)}%` } }))),
      eventos.length ? h('ol', { class: 'jornada-vivo__jugadas' }, eventos.map((e) => {
        const li = filaHecho(p, e, { ilustrado: true });
        const k = `${clave(l, p)}|${e.tipo}|${e.minuto}|${e.autor || e.entra || ''}`;
        if (!lineasVistas.has(k)) { lineasVistas.add(k); li.classList.add('is-nuevo'); }
        return li;
      })) : h('span', { class: 'jornada-vivo__nada' }, 'Rueda el balón…'));
  }

  /** Un partido en una línea. `escudos`: los de los equipos en vez del de la liga (en el bloque de su liga). */
  function Fila(x, { escudos = false } = {}) {
    const { l, p, estado, minuto, tapado } = x;
    return h('li', {}, h('a', { class: ['jornada-fila', escudos && 'is-escudos', p.mio && 'is-mio', estado === 'vivo' && 'is-vivo'], style: { '--liga': colorDe(l) }, href: enlace(x) },
      escudos ? escudoDe(p.equipos.local, 'sm') : SelloLiga(l),
      h('span', { class: 'jornada-fila__equipo' }, nombre(p, 'local')),
      estado === 'espera' ? h('b', {}, 'VS') : tapado ? h('b', { 'aria-label': 'Resultado sin ver' }, '? - ?') : Marcador(p),
      h('span', { class: 'jornada-fila__equipo' }, nombre(p, 'visitante')),
      escudos ? escudoDe(p.equipos.visitante, 'sm') : estado === 'espera' ? null : h('small', {}, estado === 'vivo' ? `${minuto}'` : 'Final'),
      p.mio && !escudos ? Cinta() : null));
  }

  /** Los partidos por horas, en una línea de tiempo. */
  function PorHoras(lista) {
    if (!lista.length) return null;
    const horas = [...new Set(lista.map((x) => x.p.inicio))];
    return h('section', { class: 'jornada-horas' }, h('h3', {}, 'Todos los partidos'),
      horas.map((t) => h('div', { class: 'jornada-hora' }, h('h4', {}, horaDe(t)), h('ul', {}, lista.filter((x) => x.p.inicio === t).map((x) => Fila(x))))));
  }

  /** Sin partidos en juego: la cuenta atrás sobre el estadio y los cruces que vienen, en grande. */
  function CuentaAtras(proximos, primeros) {
    const { inicio } = proximos[0].p;
    return [
      h('section', { class: 'jornada-cuenta' }, h('h2', {}, primeros ? 'Empieza la jornada' : 'Siguientes partidos'),
        h('strong', { role: 'timer' }, textoCuenta(inicio - ahoraSrv()))),
      h('section', { class: 'jornada-primeros' }, h('h3', {}, `${primeros ? 'Los primeros' : 'A continuación'} · ${horaDe(inicio)}`),
        proximos.map((x) => h('a', { class: ['jornada-cruce', x.p.mio && 'is-mio'], style: { '--liga': colorDe(x.l) }, href: enlace(x) },
          h('span', { class: 'jornada-cruce__liga' }, SelloLiga(x.l), x.l.liga.nombre), x.p.mio ? Cinta() : null,
          escudoDe(x.p.equipos.local, 'md'), h('strong', {}, nombre(x.p, 'local')), h('b', {}, 'VS'), h('strong', {}, nombre(x.p, 'visitante')), escudoDe(x.p.equipos.visitante, 'md'))))];
  }

  /** Jornada terminada: tus partidos en grande y los resultados de cada liga con su clasificación. */
  function Final(lista) {
    return [
      lista.filter((x) => x.p.mio && !x.tapado).map((x) => {
        const { p } = x;
        const dif = (p.golesLocal - p.golesVisitante) * (p.mio === 'local' ? 1 : -1);
        return h('a', { class: 'jornada-mio', href: enlace(x) }, Cinta(), h('span', { class: 'jornada-vivo__marcador' }, Equipo(p, 'local'),
          h('span', { class: 'jornada-vivo__goles' }, Marcador(p), h('em', { class: dif > 0 ? 'is-v' : dif < 0 ? 'is-d' : 'is-e' }, dif > 0 ? 'Ganado' : dif < 0 ? 'Perdido' : 'Empate')), Equipo(p, 'visitante')));
      }),
      ligas.map((l) => h('section', { class: 'jornada-bloque', style: { '--liga': colorDe(l) } },
        h('h3', {}, SelloLiga(l), h('span', {}, l.liga.nombre), h('small', {}, `Jornada ${l.numero}`)),
        h('ul', {}, lista.filter((x) => x.l === l).map((x) => Fila(x, { escudos: true }))),
        tapadas.has(l.liga.id) ? h('p', {}, 'Aún no has visto esta jornada. Toca un partido para verla.') : null,
        h('a', { class: 'btn btn--primario', href: `#/liga/${encodeURIComponent(l.liga.id)}` }, icon('trophy', { size: 18 }), 'Ver clasificación')))];
  }

  function pintar() {
    if (!ligas.length) {
      render(contenedor, h('div', { class: 'pantalla pantalla--directo pantalla--jornada' }, TopBar({ titulo: 'En directo', onVolver }),
        h('section', { class: 'directo__pregunta' }, Ilustrado('radio', 72), h('h2', {}, 'Ahora no hay jornada'),
          h('p', {}, 'Los domingos, desde las 19:00, quien juega en 2 ligas o más puede seguir aquí todos sus partidos a la vez.'),
          h('a', { class: 'btn btn--primario', href: '#/ligas' }, 'Ir a Mis ligas'))));
      return;
    }
    const lista = partidosAhora();
    const jugando = lista.filter((x) => x.estado === 'vivo');
    const proximo = lista.find((x) => x.estado === 'espera');
    const fin = acabado();
    // Los que ya salen en grande no se repiten en la lista por horas
    const grandes = jugando.length || fin || !proximo ? jugando : lista.filter((x) => x.p.inicio === proximo.p.inicio);
    render(contenedor, h('div', { class: 'pantalla pantalla--directo pantalla--jornada' },
      TopBar({ titulo: fin ? 'Final' : lista.some((x) => x.estado !== 'espera') ? 'En directo' : 'Previa', onVolver: () => { parar(); onVolver(); }, derecha: BotonSonido() }),
      h('div', { class: 'jornada-ligas' }, ligas.map((l) => h('span', { style: { '--liga': colorDe(l) } }, SelloLiga(l), h('b', {}, l.liga.nombre), `J${l.numero}`))),
      jugando.length ? h('section', { class: 'jornada-ahora', 'aria-label': 'Se están jugando ahora' }, jugando.map(EnJuego)) : null,
      !fin && !jugando.length && proximo ? CuentaAtras(grandes, proximo.p.inicio === lista[0].p.inicio) : null,
      fin ? Final(lista) : PorHoras(lista.filter((x) => !grandes.includes(x)))));
  }

  // ── Reloj y preguntas al servidor (como en DirectoScreen) ──
  function programar() {
    clearTimeout(sondeo);
    if (acabado()) return;
    const t = ahoraSrv();
    const hitos = ligas.flatMap((l) => [l.fin, ...l.partidos.flatMap((p) => [p.inicio, p.fin])]);
    // En la previa no cambia nada hasta el primer pitido; si ya ha sonado y el servidor aún no lo sabe, se insiste
    const enPrevia = ligas.every((l) => l.previa);
    const cada = !enPrevia ? SONDEO : t < Math.min(...ligas.map((l) => l.inicio)) ? 3600000 : 1500;
    sondeo = setTimeout(sondear, esperaSondeo(t, cada, hitos));
  }
  function recibir(r) {
    desfase = r.ligas.length ? r.ligas[0].ahora - Date.now() : 0;
    // Si una liga ha fallado esta vez, se conserva lo último que se sabía de ella
    ligas = ligas.length ? ligas.map((l) => r.ligas.find((n) => n.liga.id === l.liga.id) || l) : r.ligas;
    for (const l of ligas) if (l.terminado && !tapadas.has(l.liga.id)) marcarVista(l.liga.id, l.semana);
  }
  async function sondear() {
    if (!vivo()) { parar(); return; }
    if (preguntando || acabado()) return;
    clearTimeout(sondeo);
    preguntando = true;
    try {
      const r = await conLimite(api.directos());
      if (!vivo()) return;
      recibir(r);
      avanzar();
      programar();
    } catch { sondeo = setTimeout(sondear, REINTENTO); /* un fallo pasajero: se vuelve a intentar */ } finally { preguntando = false; }
  }

  let estados = new Map(); // estado de cada partido la última vez, para los rótulos INICIO y FINAL
  let pintada = '';
  const apuntar = (lista) => { estados = new Map(lista.map((x) => [clave(x.l, x.p), x.estado])); };
  /** Repinta si algo ha cambiado y anuncia los comienzos, los goles y los finales nuevos. */
  function avanzar() {
    const lista = partidosAhora();
    const pasan = (a, b) => lista.filter((x) => !x.tapado && estados.get(clave(x.l, x.p)) === a && x.estado === b);
    const empiezan = pasan('espera', 'vivo'); const terminan = pasan('vivo', 'final');
    celebrar(lista);
    if (terminan.length) anunciar('final', { detalle: terminan.map(({ p }) => `${p.equipos.local.nombre} ${p.golesLocal}-${p.golesVisitante} ${p.equipos.visitante.nombre}`).join(' · ') });
    if (empiezan.length) anunciar('inicio', { detalle: cruces(empiezan) });
    apuntar(lista);
    const firma = lista.map((x) => `${x.estado}${x.minuto}${x.p.goles.length}`).join('|') + acabado();
    if (firma !== pintada) { pintada = firma; pintar(); return; }
    const cuenta = contenedor.querySelector('.jornada-cuenta strong');
    const proximo = lista.find((x) => x.estado === 'espera');
    if (cuenta && proximo) cuenta.textContent = textoCuenta(proximo.p.inicio - ahoraSrv());
  }

  async function cargar() {
    render(contenedor, h('div', { class: 'pantalla--jornada' }, LoadingState('Saltando al césped…')));
    try {
      const r = await api.directos();
      if (!vivo()) return;
      // Con una sola liga no hay nada que juntar: su directo de siempre (sin dejar esta página en el historial)
      if (r.cuantas === 1 && r.ligas.length) { location.replace(`#/directo/${encodeURIComponent(r.ligas[0].liga.id)}`); return; }
      for (const l of r.ligas) if (l.terminado && !jornadaVista(l.liga.id, l.semana)) tapadas.add(l.liga.id);
      recibir(r);
      const lista = partidosAhora();
      celebrar(lista, true); // al entrar a mitad no se celebran los goles que ya habían caído
      apuntar(lista);
      pintar();
      if (!ligas.length || acabado()) return;
      reloj = setInterval(() => { if (vivo()) avanzar(); else parar(); }, 500);
      programar();
    } catch (e) { render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio: onVolver })); }
  }
  alVolver(sondear, vivo);
  prepararAudio();
  prepararNarrador();
  precargarIconosRotulo();
  cargar();
}
