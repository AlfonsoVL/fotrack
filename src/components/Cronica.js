// Crónica del partido: enseña la de siempre (`p.resumen`) y, en cuanto llega, la escrita (21 dic, acción `cronica`), con
// su titular. Si no hay (demo, error o partido sin ella), se queda la de siempre.
import { h } from '../lib/dom.js';
import * as api from '../api/index.js';

const PEDIDAS = new Map(); // ref → promesa de { titular, texto } o null (una vez por visita: el directo se repinta a menudo)
const LISTAS = new Map(); // ref → { titular, texto }
const ESPERAS = [8000, 10000, 15000]; // si la está escribiendo otra petición (tarda unos 12 s), se vuelve a preguntar

async function pedir(ref) {
  for (let i = 0; ; i += 1) {
    const c = await api.cronica(ref);
    if (c?.texto) { LISTAS.set(ref, c); return c; }
    if (!c?.pendiente || i >= ESPERAS.length) return null;
    await new Promise((r) => { setTimeout(r, ESPERAS[i]); });
  }
}
function cronicaDe(ref) {
  if (!PEDIDAS.has(ref)) PEDIDAS.set(ref, pedir(ref).catch(() => null));
  return PEDIDAS.get(ref);
}

/** Bloque con la crónica de `p` (null si no hay ninguna). */
export function TextoCronica(p) {
  if (!p.resumen && !p.cronicaRef) return null;
  const caja = h('div', { class: 'cronica-escrita' });
  const escrita = (c) => caja.replaceChildren(h('h4', { class: 'cronica-escrita__titular' }, c.titular),
    ...c.texto.split('\n').map((t) => h('p', { class: 'cronica__texto' }, t)));
  const ya = LISTAS.get(p.cronicaRef);
  if (ya) { escrita(ya); return caja; }
  if (p.resumen) caja.append(h('p', { class: 'cronica__texto' }, p.resumen));
  if (p.cronicaRef) cronicaDe(p.cronicaRef).then((c) => { if (c) escrita(c); });
  return caja;
}
