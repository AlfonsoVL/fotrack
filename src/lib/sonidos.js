// Sonidos del directo (6 dic, a petición del usuario): pitido del árbitro y gol con la red y la grada. Se generan con
// Web Audio (sin archivos). Se pueden silenciar (futrack.sonido) y no suenan hasta que el jugador ha tocado la página
// (lo exigen los navegadores): `prepararAudio` desbloquea el audio en el primer toque.
import { leer, guardar } from './storage.js';

const CLAVE = 'sonido'; // storage.js ya pone el prefijo «futrack.»
export const sonidoActivo = () => leer(CLAVE, true) !== false;
export const ponerSonido = (on) => guardar(CLAVE, !!on);

let ctx = null;
let blanco = null;
export function audio() {
  try {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  } catch { return null; }
}
/** Desbloquea el audio con el primer toque en la página (iPhone y Chrome lo piden). */
export function prepararAudio() {
  const f = () => { const c = audio(); if (c) { const o = c.createBufferSource(); o.buffer = c.createBuffer(1, 1, 22050); o.connect(c.destination); o.start(); } };
  window.addEventListener('pointerdown', f, { once: true, capture: true });
}
function ruido(c) {
  if (blanco && blanco.sampleRate === c.sampleRate) return blanco;
  blanco = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
  const d = blanco.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  return blanco;
}

/** Un toque de silbato de `dur` segundos desde `t0`: tono agudo con el trino de la bolita y algo de soplido. */
function silbato(c, t0, dur, volumen = 0.16) {
  const salida = c.createGain();
  salida.gain.setValueAtTime(0, t0);
  salida.gain.linearRampToValueAtTime(volumen, t0 + 0.015);
  salida.gain.setValueAtTime(volumen, Math.max(t0 + 0.02, t0 + dur - 0.04));
  salida.gain.linearRampToValueAtTime(0, t0 + dur);
  salida.connect(c.destination);
  const tono = c.createOscillator(); tono.type = 'triangle'; tono.frequency.setValueAtTime(3050, t0);
  const trino = c.createOscillator(); trino.frequency.value = 32; // la bolita del silbato
  const fm = c.createGain(); fm.gain.value = 220; trino.connect(fm).connect(tono.frequency);
  const am = c.createGain(); am.gain.value = 0.75; const amp = c.createGain(); amp.gain.value = 0.25; trino.connect(amp).connect(am.gain);
  tono.connect(am).connect(salida);
  const soplo = c.createBufferSource(); soplo.buffer = ruido(c);
  const banda = c.createBiquadFilter(); banda.type = 'bandpass'; banda.frequency.value = 3100; banda.Q.value = 3;
  const g = c.createGain(); g.gain.value = 0.35; soplo.connect(banda).connect(g).connect(salida);
  for (const n of [tono, trino, soplo]) { n.start(t0); n.stop(t0 + dur + 0.05); }
}

/** Pitido del árbitro: 'inicio' (uno largo), 'final' (dos cortos y uno largo) o 'descanso' (dos). */
export function pitar(tipo = 'inicio') {
  if (!sonidoActivo()) return;
  const c = audio(); if (!c) return;
  const toques = { inicio: [0.75], final: [0.22, 0.22, 0.95], descanso: [0.3, 0.5] }[tipo] || [0.6];
  let t = c.currentTime + 0.03;
  for (const d of toques) { silbato(c, t, d); t += d + 0.13; }
}

/** Gol: el balonazo, la red que se mueve y la grada que ruge. `mio` = más fuerte y más largo. */
export function sonarGol(mio = false) {
  if (!sonidoActivo()) return;
  const c = audio(); if (!c) return;
  const t0 = c.currentTime + 0.03;
  // Balonazo: golpe grave muy corto
  const golpe = c.createOscillator(); golpe.type = 'sine';
  golpe.frequency.setValueAtTime(140, t0); golpe.frequency.exponentialRampToValueAtTime(45, t0 + 0.12);
  const gg = c.createGain(); gg.gain.setValueAtTime(0.5, t0); gg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
  golpe.connect(gg).connect(c.destination); golpe.start(t0); golpe.stop(t0 + 0.2);
  // La red: soplo que baja de agudo a grave y se apaga (el «chas» de la malla)
  const red = c.createBufferSource(); red.buffer = ruido(c);
  const fr = c.createBiquadFilter(); fr.type = 'bandpass'; fr.Q.value = 1.2;
  fr.frequency.setValueAtTime(4200, t0 + 0.02); fr.frequency.exponentialRampToValueAtTime(700, t0 + 0.45);
  const gr = c.createGain(); gr.gain.setValueAtTime(0, t0); gr.gain.linearRampToValueAtTime(0.32, t0 + 0.04); gr.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
  red.connect(fr).connect(gr).connect(c.destination); red.start(t0); red.stop(t0 + 0.6);
  // La grada: rugido que sube, se mantiene y se va (ruido grave con un temblor de voces)
  const dur = mio ? 3.2 : 2.4; const vol = mio ? 0.3 : 0.2;
  const grada = c.createBufferSource(); grada.buffer = ruido(c); grada.loop = true;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300;
  const bp = c.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 520; bp.gain.value = 9; bp.Q.value = 0.8;
  const temblor = c.createOscillator(); temblor.frequency.value = 5.5; const tg = c.createGain(); tg.gain.value = vol * 0.18;
  const env = c.createGain(); const t1 = t0 + 0.12;
  env.gain.setValueAtTime(0, t1); env.gain.linearRampToValueAtTime(vol, t1 + 0.45); env.gain.setValueAtTime(vol, t1 + dur * 0.55);
  env.gain.linearRampToValueAtTime(0, t1 + dur);
  temblor.connect(tg).connect(env.gain);
  grada.connect(lp).connect(bp).connect(env).connect(c.destination);
  grada.start(t1); grada.stop(t1 + dur + 0.1); temblor.start(t1); temblor.stop(t1 + dur + 0.1);
}

// Chasquido grabado (archivo del usuario); si no ha llegado o no se puede decodificar, suena el generado
let grabado = null;
export async function prepararChasquido() {
  const c = audio(); if (!c || grabado) return;
  try {
    const r = await fetch('/inocentes/chasquido.mp3');
    if (!r.ok) return;
    const datos = await r.arrayBuffer();
    grabado = await new Promise((ok, mal) => { const p = c.decodeAudioData(datos, ok, mal); p?.catch?.(mal); });
  } catch { /* se queda el generado */ }
}

/** Chasquido de dedos (inocentada del 28 de diciembre): el grabado o, sin él, uno con eco y viento. */
export function chasquear() {
  if (!sonidoActivo()) return;
  const c = audio(); if (!c) return;
  if (grabado) { const s = c.createBufferSource(); s.buffer = grabado; s.connect(c.destination); s.start(); return; }
  const t0 = c.currentTime + 0.02;
  const golpe = (t, vol) => {
    const s = c.createBufferSource(); s.buffer = ruido(c);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 1.6;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + 0.09);
  };
  [[0, 0.9], [0.16, 0.3], [0.32, 0.12]].forEach(([d, v]) => golpe(t0 + d, v));
  const viento = c.createBufferSource(); viento.buffer = ruido(c); viento.loop = true;
  const lp = c.createBiquadFilter(); lp.type = 'bandpass'; lp.Q.value = 0.9;
  lp.frequency.setValueAtTime(300, t0 + 0.6); lp.frequency.linearRampToValueAtTime(1100, t0 + 2); lp.frequency.linearRampToValueAtTime(250, t0 + 3.4);
  const g = c.createGain(); g.gain.setValueAtTime(0, t0 + 0.6); g.gain.linearRampToValueAtTime(0.16, t0 + 1.6); g.gain.linearRampToValueAtTime(0, t0 + 3.4);
  viento.connect(lp).connect(g).connect(c.destination); viento.start(t0 + 0.6); viento.stop(t0 + 3.5);
}
