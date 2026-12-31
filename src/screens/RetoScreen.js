// Reto de un nivel (diseños 2-9): trayectoria, pistas, buscador e historial. Tras un fallo se
// muestra la pantalla «¡Ups!» con la pista nueva; al terminar, el resultado.
import { h, render } from '../lib/dom.js';
import * as api from '../api/index.js';
import { icon } from '../lib/icons.js';
import { TopBar } from '../components/TopBar.js';
import { NivelChip } from '../components/NivelChip.js';
import { AttemptCounter } from '../components/AttemptCounter.js';
import { Trayectoria } from '../components/Trayectoria.js';
import { Pistas, PremioLeyenda } from '../components/Pistas.js';
import { TarjetaPuntos } from '../components/PuntosEntrenador.js';
import { vigilarReto, dejarDeVigilar, perdioExtra } from '../lib/juegoLimpio.js';
import { BuscadorJugador } from '../components/BuscadorJugador.js';
import { Historial } from '../components/Historial.js';
import { Resultado } from '../components/Resultado.js';
import { Fallo } from '../components/FalloScreen.js';
import { NuevoCromo } from '../components/NuevoCromo.js';
import { precargarSobre } from '../components/AbrirSobre.js';
import { AperturaInocentes, precargarInocente } from '../components/AperturaInocentes.js';
import { Chasquido, precargarChasquido } from '../components/Chasquido.js';
import { NIVEL_EXTRA } from '../logica/atributos.js';
import { NOMBRE_NIVEL } from '../lib/format.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast, ToastMedalla } from '../components/Toast.js';

export function RetoScreen({ contenedor, nivel, onInicio, onRuta }) {
  let estado = null;
  let enviando = false;

  async function cargar() {
    render(contenedor, LoadingState('Buscando al jugador del día…'));
    try {
      estado = await api.empezarReto(nivel);
      pintar();
    } catch (e) {
      if (e?.tipo === 'ya_elegido') { render(contenedor, YaElegido()); return; }
      render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio }));
    }
  }

  function YaElegido() {
    return h('div', { class: 'pantalla pantalla--reto' },
      TopBar({ chip: NivelChip(nivel), onVolver: onInicio }),
      h('section', { class: 'club-vacio' },
        icon('lock', { size: 56 }),
        h('h2', {}, 'Hoy ya has elegido nivel'),
        h('p', {}, 'Solo se puede jugar un reto al día. Mañana podrás elegir este nivel.'),
        h('button', { class: 'btn btn--primario', type: 'button', onclick: () => onRuta('reto') }, 'Ir a mi reto de hoy'),
        h('button', { class: 'btn btn--secundario', type: 'button', onclick: onInicio }, 'Volver al inicio')));
  }

  // Al acertar, los intentos van en las casillas del resultado
  // El cromo ganado y si compite en alguna liga (para los puntos del duelo). Se pide al acertar, mientras se ve el cromo
  let premios = null;
  const pedirPremios = () => { premios ||= api.inicio().catch(() => null); return premios; };
  const barra = () => TopBar({ chip: NivelChip(nivel), derecha: estado.estado === 'ganado' ? null : AttemptCounter(estado), onVolver: onInicio });

  // Juego limpio: mientras el reto está en juego, salir de la app más de 15 s quita el extra del nivel al cromo (28 dic)
  // y el candado del resultado. Se avisa siempre bajo el buscador, y al volver el aviso cambia sin repintar lo demás.
  function AvisoSalida() {
    const extra = NIVEL_EXTRA[estado.reto?.nivel] || 0;
    const nombre = NOMBRE_NIVEL[estado.reto?.nivel];
    const perdido = extra > 0 && perdioExtra(estado.reto?.id);
    return h('p', { class: ['juego-limpio', 'juego-limpio--aviso', perdido && 'is-perdido'], role: perdido ? 'status' : null },
      perdido ? `Has salido de Futrack más de 15 segundos: si aciertas, tu cromo no llevará el +${extra} de ${nombre}`
        : extra ? `🔒 Si sales de Futrack más de 15 segundos, tu cromo pierde el +${extra} de ${nombre}`
          : '🔒 Si no sales de Futrack hasta acabar, tu resultado lleva el candado');
  }
  const alSalir = () => { if (estado?.estado === 'jugando') contenedor.querySelector('.juego-limpio--aviso')?.replaceWith(AvisoSalida()); };
  window.addEventListener('futrack:salida', alSalir);
  window.addEventListener('hashchange', () => window.removeEventListener('futrack:salida', alSalir), { once: true });

  function pintar({ pistaNueva = null } = {}) {
    if (estado.estado === 'jugando') vigilarReto(estado.reto?.id);
    if (estado.estado !== 'jugando') {
      dejarDeVigilar(estado.reto?.id);
      const ganado = estado.estado === 'ganado';
      render(contenedor, h('div', { class: ['pantalla', 'pantalla--reto', ganado && 'pantalla--acertado'] }, barra(), Resultado(estado, { onInicio, onRuta, premios: ganado ? pedirPremios() : null })));
      // Al acertar: cuánto falta para el próximo punto de habilidad (o los que tienes por gastar) y, si has ganado
      // uno, el aviso de celebración (lo saca main.js al refrescar los avisos)
      if (estado.estado === 'ganado') {
        window.addEventListener('futrack:avisos-listos', (ev) => {
          const acciones = contenedor.querySelector('.resultado__accesos');
          const t = ev.detail?.entrenador ? TarjetaPuntos(ev.detail.entrenador, { onClick: () => onRuta(ev.detail.entrenador.creado ? 'equipo/entrenador/habilidades' : 'equipo/entrenador') }) : null;
          if (acciones && t && !contenedor.querySelector('.tarjeta-puntos')) { t.classList.add('anim-fade'); acciones.before(t); }
        }, { once: true });
        window.dispatchEvent(new Event('futrack:avisos'));
      }
      return;
    }
    const buscador = BuscadorJugador({ onElegir: enviar, probados: estado.intentos.map((i) => i.nombre) });
    render(contenedor, h('div', { class: ['pantalla', 'pantalla--reto', `pantalla--${nivel}`] },
      barra(),
      Trayectoria(estado),
      PremioLeyenda(estado),
      Pistas(estado, { nueva: pistaNueva }),
      h('div', { class: 'reto__buscador' }, buscador),
      AvisoSalida(),
      Historial(estado)));
  }

  function mostrarFallo(pistaNueva, clubNuevo) {
    const pista = pistaNueva ? estado.pistas.find((p) => p.tipo === pistaNueva) : null;
    const desde = estado.reto?.pistasDesde || 1;
    const fallos = estado.intentos.filter((i) => !i.acierto).length;
    const tabla = estado.reto?.sobresPorIntentos;
    const premio = tabla && fallos < tabla.length ? tabla[fallos] : null; // con el próximo intento
    const aviso = [
      !pista && desde > 1 && fallos < desde ? (desde - fallos === 1 ? 'Si vuelves a fallar, llega la primera pista.' : `Las pistas llegan desde el ${desde}.º fallo, o antes si ya no quedan escudos.`) : null,
      premio != null && tabla[fallos - 1] !== premio ? (premio === 0 ? 'Si aciertas ahora, te llevas solo el cromo.' : `Si aciertas ahora, te llevas el cromo y ${premio === 1 ? '1 sobre' : `${premio} sobres`}.`) : null,
    ].filter(Boolean).join(' ');
    const fallo = Fallo({ pista, clubNuevo, aviso, onContinuar: () => { pintar({ pistaNueva }); window.scrollTo({ top: 0 }); } });
    render(contenedor, h('div', { class: 'pantalla pantalla--reto pantalla--fallo' }, barra(), fallo));
    window.scrollTo({ top: 0 });
    fallo.enfocar();
  }

  // Sobres de regalo de la partida (0 en Fácil, 2 en Leyenda); los servidores viejos solo mandan `sobre`
  const sobresDe = (f) => (f?.sobres?.length ? f.sobres : f?.sobre ? [f.sobre] : []);

  const esInocentes = () => estado.reto?.fecha === '2026-12-28';

  // Inocentada (28 dic): tras el cromo del reto (o el de consolación) y antes de los sobres de verdad sale uno de broma que parece de los de siempre. Si no se
  // puede pedir, se sigue como cualquier día (queda por abrir en el álbum)
  async function mostrarInocentada(sobres, seguir) {
    let carta;
    try { ({ carta } = await api.abrirInocentes()); await precargarInocente(carta); } catch { await seguir(); return; }
    const el = AperturaInocentes(carta, {
      textoSeguir: sobres === 0 ? 'Ver el resultado' : sobres === 1 ? 'Ahora sí: abrir tu sobre de verdad' : `Ahora sí: abrir tus ${sobres} sobres de verdad`,
      onSeguir: seguir,
    });
    render(contenedor, h('div', { class: 'pantalla pantalla--reto pantalla--cromo pantalla--inocentes' }, el));
    window.scrollTo({ top: 0 });
    el.enfocar();
  }

  // Inocentada (28 dic): al primer fallo, el chasquido de Maldini. Con menos de 2 cromos no hay mitad que quitar
  async function mostrarChasquido() {
    let cromos;
    try { [cromos] = await Promise.all([api.coleccion(), precargarChasquido()]); } catch { return; }
    if (cromos?.length > 1 && contenedor.querySelector('.pantalla--reto')) await Chasquido(cromos);
  }

  async function mostrarCromo(futbolista, { sobre = false, numero = 0, consuelo = false } = {}) {
    let d = null;
    try { d = await api.cromo(futbolista); } catch { /* sin detalle: directo al resultado */ }
    if (!d) { pintar(); return; }
    // El sobre se pinta con sus imágenes ya descargadas (como mucho 4 s de espera; el botón muestra la rueda)
    if (sobre) await precargarSobre(d.rareza, 4000);
    const sobres = consuelo ? [] : sobresDe(estado.final);
    const siguiente = sobres[sobre ? numero : 0]?.jugador;
    const broma = !sobre && esInocentes();
    const el = NuevoCromo(d, {
      sobre,
      haySobre: !!siguiente || broma,
      numeroSobre: sobre ? numero : 0,
      totalSobres: sobres.length,
      nivelReto: estado.reto?.nivel,
      consuelo,
      onSeguir: async () => {
        const seguir = async () => {
          if (siguiente) { await mostrarCromo(siguiente, { sobre: true, numero: (sobre ? numero : 0) + 1 }); return; }
          pintar(); window.scrollTo({ top: 0 });
        };
        await (broma ? mostrarInocentada(sobres.length, seguir) : seguir());
      },
    });
    render(contenedor, h('div', { class: 'pantalla pantalla--reto pantalla--cromo' }, el));
    window.scrollTo({ top: 0 });
    el.enfocar();
  }

  async function enviar(sugerencia) {
    if (enviando) return;
    enviando = true;
    const pistasAntes = estado.pistas.filter((p) => !p.bloqueada).length;
    const clubesAntes = estado.trayectoria.length;
    try {
      estado = await api.responder(estado.reto.id, { id: sugerencia.id, texto: sugerencia.nombre, salio: perdioExtra(estado.reto.id) });
      if (estado.estado !== 'jugando') dejarDeVigilar(estado.reto.id);
      if (estado.estado === 'ganado') pedirPremios();
      const abiertas = estado.pistas.filter((p) => !p.bloqueada);
      const nueva = abiertas.length > pistasAntes ? abiertas[abiertas.length - 1].tipo : null;
      if (estado.estado === 'jugando') {
        if (esInocentes() && estado.intentos.length === 1) await mostrarChasquido();
        mostrarFallo(nueva, estado.trayectoria.length > clubesAntes);
      }
      else if (estado.estado === 'ganado' && estado.final?.cromo?.jugador) await mostrarCromo(estado.final.cromo.jugador);
      // Fallo (4 dic): cromo de consolación (bronce con −6), si el servidor lo ha dado
      else if (estado.estado === 'perdido' && estado.final?.consuelo?.jugador) await mostrarCromo(estado.final.consuelo.jugador, { consuelo: true });
      else { pintar(); window.scrollTo({ top: 0 }); }
      (estado.logrosPartida || []).forEach((l, i) => setTimeout(() => ToastMedalla(l), 900 + i * 1200));
    } catch (e) {
      if (e?.tipo === 'repetido') Toast('Ya has probado con ese jugador.', { tipo: 'error' });
      else if (e?.tipo === 'terminada') cargar();
      else Toast('No se ha podido enviar. Inténtalo otra vez.', { tipo: 'error' });
    } finally {
      enviando = false;
    }
  }

  cargar();
}
