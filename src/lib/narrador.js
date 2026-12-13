// Voz del narrador (13 dic, a petición del usuario; audios suyos hechos en ElevenLabs): una frase al azar al empezar
// el partido en directo, en cada gol y al final. `rotulo()` llama a `narrar(tipo)` en los tres momentos; para añadir
// frases, poner el archivo en `public/narrador/` y su ruta en `FRASES`.
// Una frase no pisa a otra: si suena una, la siguiente espera a que acabe (si tuviera que esperar más de `ESPERA_MAX`, se salta).
// Suena por el mismo Web Audio que los pitidos (desbloqueado con el primer toque por `prepararAudio`); si el navegador
// no deja sonar, no pasa nada. Se apaga en Ajustes («Voz del narrador», `futrack.narrador`, por dispositivo) y
// también con el altavoz del directo (`sonidoActivo`).
import { leer, guardar } from './storage.js';
import { audio, sonidoActivo } from './sonidos.js';

export const FRASES = {
  inicio: ['/narrador/inicio-1.mp3', '/narrador/inicio-2.mp3', '/narrador/inicio-3.mp3'],
  gol: ['/narrador/gol-1.mp3', '/narrador/gol-2.mp3', '/narrador/gol-3.mp3'],
  final: ['/narrador/final-1.mp3', '/narrador/final-2.mp3', '/narrador/final-3.mp3'],
};
/** Retraso tras el rótulo para no pisar el pitido (s). */
const RETRASO = { inicio: 0.9, gol: 0.6, final: 1.4 };
const VOLUMEN = 0.9;

const CLAVE = 'narrador'; // storage.js pone el prefijo «futrack.»
export const narradorActivo = () => leer(CLAVE, true) !== false;
export const ponerNarrador = (on) => guardar(CLAVE, !!on);

const buffers = new Map(); // url → Promise<AudioBuffer|null>
const ultima = {}; // última frase de cada evento, para no repetirla seguida
let libre = 0; // instante (en el reloj del audio) en que acaba la última frase
const ESPERA_MAX = 4;

function cargar(c, url) {
  if (!buffers.has(url)) {
    buffers.set(url, fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => new Promise((ok, mal) => c.decodeAudioData(b, ok, mal)))
      .catch(() => { buffers.delete(url); return null; }));
  }
  return buffers.get(url);
}

/** Descarga y decodifica de antemano las frases (al entrar en el directo), para que suenen a tiempo. */
export function precargarNarrador(eventos = Object.keys(FRASES)) {
  if (!narradorActivo()) return;
  const c = audio(); if (!c) return;
  for (const e of eventos) for (const url of FRASES[e] || []) cargar(c, url);
}

/** Al entrar en el directo: con el primer toque (cuando el navegador ya deja crear el audio) precarga las frases. */
export function prepararNarrador() {
  window.addEventListener('pointerdown', () => precargarNarrador(), { once: true, capture: true });
}

/** Dice una frase al azar del evento ('inicio' | 'gol' | 'final'). Sin frases, apagado o sin audio: nada. */
export async function narrar(evento) {
  const lista = FRASES[evento] || [];
  if (!lista.length || !narradorActivo() || !sonidoActivo()) return;
  const c = audio(); if (!c) return;
  const opciones = lista.length > 1 ? lista.filter((u) => u !== ultima[evento]) : lista;
  const url = opciones[Math.floor(Math.random() * opciones.length)];
  ultima[evento] = url;
  const t0 = c.currentTime + (RETRASO[evento] ?? 0.5);
  try {
    const buf = await cargar(c, url);
    if (!buf || c.state !== 'running') return; // bloqueado por el navegador: sin voz
    const ahora = c.currentTime;
    const empieza = Math.max(t0, ahora, libre + 0.15);
    if (empieza - Math.max(t0, ahora) > ESPERA_MAX) return; // demasiada cola: mejor callar que llegar tarde
    const fuente = c.createBufferSource(); fuente.buffer = buf;
    const g = c.createGain(); g.gain.value = VOLUMEN;
    fuente.connect(g).connect(c.destination);
    fuente.start(empieza);
    libre = empieza + buf.duration;
  } catch { /* sin voz */ }
}
