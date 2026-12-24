// Cara de cada futbolista en los partidos de liga y copa (24 dic, diseño del usuario): el retrato de su cromo con la
// camiseta del equipo con el que juega. Los partidos no traen el aspecto (pesaría en cada sondeo del directo): se pide
// una vez por nombre con la acción `caras`, juntando los de la misma pantalla, y se recuerda mientras la app esté abierta.
import { h } from '../lib/dom.js';
import * as api from '../api/index.js';
import { vestirRetrato } from '../logica/avatar.js';
import { Retrato } from './Retrato.js';
import { RetratoMister } from './AvatarEntrenador.js';
import { avatarFutbolistaPorDefecto } from '../logica/carrera.js';

const LOTE = 60; // nombres por petición (el servidor no admite más)
const CARAS = new Map(); // nombre → retrato base (sin vestir)
const PENDIENTES = new Map(); // nombre → funciones que pintan su cara al llegar
let turno = null;

async function pedirCaras() {
  turno = null;
  const nombres = [...PENDIENTES.keys()];
  const esperan = new Map(PENDIENTES);
  PENDIENTES.clear();
  for (let i = 0; i < nombres.length; i += LOTE) {
    const lote = nombres.slice(i, i + LOTE);
    let caras = {};
    try { caras = (await api.caras(lote)).caras || {}; } catch { /* sin red: cara genérica, y se vuelve a pedir la próxima vez */ }
    for (const n of lote) {
      if (caras[n]) CARAS.set(n, caras[n]);
      for (const pintar of esperan.get(n)) pintar(caras[n] || null);
    }
  }
}

const generica = (nombre, equipo) => RetratoMister(avatarFutbolistaPorDefecto(nombre, equipo.escudo?.colores), { escudo: equipo.escudo, nombre, tamano: 'sm', etiqueta: '' });

/** j = jugador de la ficha del partido; equipo = p.equipos[lado]. Decorativa: el nombre va siempre al lado. */
export function CaraJugador(j, equipo) {
  const caja = h('span', { class: 'cara', 'aria-hidden': 'true' });
  const pintar = (r) => caja.replaceChildren(r ? Retrato(vestirRetrato(r, equipo.escudo)) : generica(j.nombre, equipo));
  if (j.cantera || j.nombre === 'Canterano') pintar(null);
  else if (CARAS.has(j.nombre)) pintar(CARAS.get(j.nombre));
  else {
    if (!PENDIENTES.has(j.nombre)) PENDIENTES.set(j.nombre, []);
    PENDIENTES.get(j.nombre).push(pintar);
    turno ||= setTimeout(pedirCaras, 20);
  }
  return caja;
}
