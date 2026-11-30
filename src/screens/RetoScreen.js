// Reto de un nivel: trayectoria, pistas, buscador e historial; al terminar, el resultado.
import { h, render, animar } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as api from '../api/index.js';
import { TopBar } from '../components/TopBar.js';
import { NivelChip } from '../components/NivelChip.js';
import { AttemptCounter } from '../components/AttemptCounter.js';
import { Trayectoria } from '../components/Trayectoria.js';
import { Pistas } from '../components/Pistas.js';
import { BuscadorJugador } from '../components/BuscadorJugador.js';
import { Historial } from '../components/Historial.js';
import { Resultado } from '../components/Resultado.js';
import { LoadingState, ErrorState } from '../components/Estados.js';
import { Toast, ToastMedalla } from '../components/Toast.js';

const TEXTO_NIVEL = {
  facil: 'Ves los clubes, los años y los escudos.',
  normal: 'Solo escudos y años.',
  dificil: 'Solo escudos. Ojo con las cesiones.',
  leyenda: 'Cada fallo destapa el siguiente club.',
};

export function RetoScreen({ contenedor, nivel, onInicio, onStats }) {
  let estado = null;
  let enviando = false;

  async function cargar() {
    render(contenedor, LoadingState('Buscando al jugador del día…'));
    try {
      estado = await api.empezarReto(nivel);
      pintar();
    } catch (e) {
      render(contenedor, ErrorState({ error: e, onReintentar: cargar, onInicio }));
    }
  }

  function Fallo(pistaNueva) {
    const p = estado.pistas.find((x) => x.tipo === pistaNueva);
    return h('div', { class: 'aviso-fallo', role: 'alert' },
      h('span', { class: 'aviso-fallo__icono' }, icon('circle-x', { size: 28 })),
      h('div', {},
        h('strong', {}, '¡Ups! No era ese jugador…'),
        p ? h('span', {}, `Nueva pista: ${p.etiqueta.toLowerCase()}`) : nivel === 'leyenda' ? h('span', {}, 'Se destapa otro club') : null));
  }

  function pintar({ pistaNueva = null, fallo = false } = {}) {
    const terminado = estado.estado !== 'jugando';
    const barra = TopBar({ chip: NivelChip(nivel), derecha: AttemptCounter(estado), onVolver: onInicio });
    if (terminado) {
      render(contenedor, h('div', { class: 'pantalla pantalla--reto' }, barra, Resultado(estado, { onInicio })));
      return;
    }
    const buscador = BuscadorJugador({ onElegir: enviar, probados: estado.intentos.map((i) => i.nombre) });
    const aviso = fallo ? Fallo(pistaNueva) : null;
    render(contenedor, h('div', { class: 'pantalla pantalla--reto' },
      barra,
      estado.intentos.length === 0 ? h('p', { class: 'reto__ayuda' }, `¿Quién hizo este camino? ${TEXTO_NIVEL[nivel]}`) : null,
      Trayectoria(estado),
      aviso,
      Pistas(estado, { nueva: pistaNueva }),
      h('div', { class: 'reto__buscador' }, buscador),
      Historial(estado)));
    if (aviso) animar(aviso, 'anim-sacudir');
  }

  async function enviar(sugerencia) {
    if (enviando) return;
    enviando = true;
    const antes = estado.pistas.filter((p) => !p.bloqueada).length;
    try {
      estado = await api.responder(estado.reto.id, { id: sugerencia.id, texto: sugerencia.nombre });
      const abiertas = estado.pistas.filter((p) => !p.bloqueada);
      const nueva = abiertas.length > antes ? abiertas[abiertas.length - 1].tipo : null;
      pintar({ pistaNueva: nueva, fallo: estado.estado === 'jugando' });
      if (estado.estado !== 'jugando') {
        onStats?.();
        window.scrollTo({ top: 0 });
      }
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
