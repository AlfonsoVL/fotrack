// La jornada en directo de todas tus ligas en una sola página (#/directo). 28 dic 2026, a petición del usuario.
// Todas las ligas juegan el domingo con los mismos turnos (20:00, 20:06…), así que en cada turno hay un partido de cada
// una a la vez: arriba, los que se están jugando ahora, con su marcador y lo último que ha pasado; debajo, todos los de
// la jornada por horas. Tocar uno lo abre en el directo de siempre (DirectoScreen).
import { h, render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { escudoDe, nombreDe, eventosDe, filaHecho } from '../components/Partido.js';
import { textoCuenta } from '../components/Previa.js';
import { rotulo } from '../components/Rotulo.js';
import { Ilustrado, precargarIconosRotulo } from '../components/IconoPartido.js';
import { prepararAudio } from '../lib/sonidos.js';
import { prepararNarrador, jugadaMarcador } from '../lib/narrador.js';
import { conLimite, esperaSondeo, alVolver } from '../lib/sondeo.js';
import { horaDe, minutoTranscurrido } from '../logica/equipo.js';
import { BotonSonido, hastaMinuto, jornadaVista, marcarVista } from './DirectoScreen.js';

const SONDEO = 5000;
const REINTENTO = 2000;
const LINEAS = 3; // últimas jugadas de cada partido en juego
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
  const EscudoLiga = (l, clase) => (l.liga.escudo ? h('img', { class: clase, src: l.liga.escudo, alt: '' }) : Ilustrado('users', 22, { clase }));
  const Equipo = (p, lado) => h('span', { class: 'jornada-equipo' }, escudoDe(p.equipos[lado], 'md'), h('strong', {}, nombreDe(p, lado)));

  /** Un partido que se está jugando: marcador, goleadores y lo último que ha pasado. */
  function EnJuego(x) {
    const { l, p, minuto } = x;
    const eventos = eventosDe(p).filter((e) => e.minuto).reverse().slice(0, LINEAS);
    return h('a', { class: ['jornada-vivo', p.mio && 'is-mio'], href: enlace(x) },
      h('span', { class: 'jornada-vivo__cab' }, EscudoLiga(l, 'jornada-liga'), h('b', {}, l.liga.nombre), p.mio ? h('em', {}, 'Tu partido') : null,
        h('span', { class: 'jornada-vivo__minuto' }, h('span', { class: 'directo__punto', 'aria-hidden': 'true' }), minuto === 45 ? 'Descanso' : `${minuto}'`)),
      h('span', { class: 'jornada-vivo__marcador' }, Equipo(p, 'local'), h('b', { 'aria-label': `${p.golesLocal} a ${p.golesVisitante}` }, `${p.golesLocal} - ${p.golesVisitante}`), Equipo(p, 'visitante')),
      h('span', { class: 'jornada-vivo__barra', 'aria-hidden': 'true' }, h('span', { style: { width: `${(minuto / 90) * 100}%` } })),
      eventos.length ? h('ol', { class: 'cronologia cronologia--directo' }, eventos.map((e) => {
        const li = filaHecho(p, e, { ilustrado: true });
        const k = `${clave(l, p)}|${e.tipo}|${e.minuto}|${e.autor || e.entra || ''}`;
        if (!lineasVistas.has(k)) { lineasVistas.add(k); li.classList.add('is-nuevo'); }
        return li;
      })) : h('span', { class: 'jornada-vivo__nada' }, 'Rueda el balón…'),
      h('span', { class: 'jornada-vivo__ir' }, 'Ver este partido', icon('chevron-right', { size: 18 })));
  }

  function Fila(x) {
    const { l, p, estado, minuto, tapado } = x;
    const centro = estado === 'espera' ? 'VS' : tapado ? '? - ?' : `${p.golesLocal} - ${p.golesVisitante}`;
    return h('li', {}, h('a', { class: ['jornada-fila', p.mio && 'is-mio', estado === 'vivo' && 'is-vivo'], href: enlace(x) },
      EscudoLiga(l, 'jornada-liga'),
      h('span', { class: 'jornada-fila__equipo is-local' }, h('span', {}, nombreDe(p, 'local')), escudoDe(p.equipos.local, 'sm')),
      h('span', { class: 'jornada-fila__centro' }, h('b', {}, centro), estado === 'espera' ? null : h('small', {}, estado === 'vivo' ? `${minuto}'` : 'Final')),
      h('span', { class: 'jornada-fila__equipo' }, escudoDe(p.equipos.visitante, 'sm'), h('span', {}, nombreDe(p, 'visitante')))));
  }

  function PorHoras(lista) {
    const horas = [...new Set(lista.map((x) => x.p.inicio))];
    return h('section', { class: 'partido-seccion jornada-horas' }, h('h3', {}, 'Todos los partidos'),
      horas.map((t) => h('div', { class: 'jornada-hora' }, h('h4', {}, horaDe(t)), h('ul', {}, lista.filter((x) => x.p.inicio === t).map(Fila)))));
  }

  function pintar() {
    if (!ligas.length) {
      render(contenedor, h('div', { class: 'pantalla pantalla--directo pantalla--jornada' }, TopBar({ titulo: 'En directo', onVolver }),
        h('section', { class: 'directo__pregunta' }, Ilustrado('radio', 72), h('h2', {}, 'Ahora no hay jornada'),
          h('p', {}, 'Los domingos, desde las 19:00, podrás seguir aquí a la vez los partidos de todas tus ligas.'),
          h('a', { class: 'btn btn--primario', href: '#/ligas' }, 'Ir a Mis ligas'))));
      return;
    }
    const lista = partidosAhora();
    const jugando = lista.filter((x) => x.estado === 'vivo');
    const proximo = lista.find((x) => x.estado === 'espera');
    const fin = acabado();
    render(contenedor, h('div', { class: 'pantalla pantalla--directo pantalla--jornada' },
      TopBar({ titulo: fin ? 'Final' : lista.some((x) => x.estado !== 'espera') ? 'En directo' : 'Previa', onVolver: () => { parar(); onVolver(); }, derecha: BotonSonido() }),
      h('p', { class: 'directo__liga' }, ligas.map((l) => `${l.liga.nombre} · J${l.numero}`).join('  |  ')),
      jugando.length ? h('section', { class: 'jornada-ahora', 'aria-label': 'Se están jugando ahora' }, jugando.map(EnJuego)) : null,
      proximo ? h('p', { class: ['jornada-cuenta', jugando.length && 'is-pequena'] }, icon('clock', { size: 16 }),
        jugando.length ? `Los siguientes, a las ${horaDe(proximo.p.inicio)}`
          : [`${proximo.p.inicio === lista[0].p.inicio ? 'Empieza la jornada' : 'Siguientes partidos'} en `, h('strong', {}, textoCuenta(proximo.p.inicio - ahoraSrv()))]) : null,
      fin ? h('section', { class: 'jornada-fin' }, h('h2', {}, 'Jornada terminada'),
        ligas.map((l) => h('a', { class: 'btn btn--secundario', href: `#/liga/${encodeURIComponent(l.liga.id)}` }, icon('trophy', { size: 18 }), `Clasificación de ${l.liga.nombre}`))) : null,
      PorHoras(lista)));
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
