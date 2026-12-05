// Preparar un escudo subido por el jugador (5 dic), todo en el navegador y sin dependencias:
//   1. límite de peso del archivo original (MAX_ARCHIVO) y solo imágenes;
//   2. quitar el fondo: se mira el color del borde y se borra por relleno desde los bordes todo lo que se le parece
//      (con un margen suave para que no queden dientes). Sirve para escudos sobre fondo liso (blanco, de color o una
//      foto de un dibujo en papel); si el borde ya es transparente, no se toca;
//   3. recortar a lo que queda, centrar en un cuadrado con un pequeño margen y bajarlo a LADO px;
//   4. guardar en WebP (o PNG si el navegador no sabe) y, si pasa de MAX_SALIDA, probar más pequeño.
// El servidor vuelve a comprobar tipo, tamaño y que sea cuadrado (src/logica/imagen.js).

import { MAX_BYTES } from '../logica/imagen.js';

export const MAX_ARCHIVO = 5 * 1024 * 1024; // 5 MB
export const MAX_SALIDA = MAX_BYTES - 4 * 1024;
const LADO = 256;
const TRABAJO = 512; // lado máximo para quitar el fondo (más rápido y suficiente)
const TOLERANCIA = 42; // distancia de color al fondo que se borra del todo
const SUAVE = 30; // de TOLERANCIA a TOLERANCIA + SUAVE, transparencia gradual

async function cargar(archivo) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(archivo, { imageOrientation: 'from-image' }); } catch { /* cae al <img> */ }
  }
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally { URL.revokeObjectURL(url); }
}

const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Color del fondo: el más repetido del borde (en cubos de 16), o null si el borde es casi todo transparente. */
function colorDeFondo(d, w, h) {
  const cubos = new Map();
  let transparentes = 0; let total = 0;
  const mirar = (x, y) => {
    const i = (y * w + x) * 4;
    total += 1;
    if (d[i + 3] < 128) { transparentes += 1; return; }
    const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    const c = cubos.get(k) || { n: 0, r: 0, g: 0, b: 0 };
    c.n += 1; c.r += d[i]; c.g += d[i + 1]; c.b += d[i + 2];
    cubos.set(k, c);
  };
  for (let x = 0; x < w; x += 1) { mirar(x, 0); mirar(x, h - 1); }
  for (let y = 1; y < h - 1; y += 1) { mirar(0, y); mirar(w - 1, y); }
  if (transparentes > total * 0.5) return null;
  let mejor = null;
  for (const c of cubos.values()) if (!mejor || c.n > mejor.n) mejor = c;
  // Si el borde no tiene un color dominante (una foto), mejor no tocar nada
  if (!mejor || mejor.n < (total - transparentes) * 0.35) return null;
  return [mejor.r / mejor.n, mejor.g / mejor.n, mejor.b / mejor.n];
}

/** Borra el fondo por relleno desde los bordes. Devuelve la fracción de píxeles borrados. */
function quitarFondo(datos) {
  const { data: d, width: w, height: h } = datos;
  const fondo = colorDeFondo(d, w, h);
  if (!fondo) return 0;
  const dist = (i) => Math.hypot(d[i] - fondo[0], d[i + 1] - fondo[1], d[i + 2] - fondo[2]);
  const visto = new Uint8Array(w * h);
  const cola = new Int32Array(w * h);
  let ini = 0; let fin = 0; let borrados = 0;
  const meter = (p) => { if (!visto[p]) { visto[p] = 1; cola[fin++] = p; } };
  for (let x = 0; x < w; x += 1) { meter(x); meter((h - 1) * w + x); }
  for (let y = 0; y < h; y += 1) { meter(y * w); meter(y * w + w - 1); }
  while (ini < fin) {
    const p = cola[ini++];
    const i = p * 4;
    if (d[i + 3] === 0) { borrados += 1; } else {
      const dd = dist(i);
      if (dd > TOLERANCIA + SUAVE) continue; // borde del escudo: aquí se para
      if (dd <= TOLERANCIA) { d[i + 3] = 0; borrados += 1; } else {
        d[i + 3] = Math.min(d[i + 3], Math.round(255 * (dd - TOLERANCIA) / SUAVE));
        continue; // el margen suave no se propaga
      }
    }
    const x = p % w; const y = (p - x) / w;
    if (x > 0) meter(p - 1);
    if (x < w - 1) meter(p + 1);
    if (y > 0) meter(p - w);
    if (y < h - 1) meter(p + w);
  }
  return borrados / (w * h);
}

/** Caja de lo que no es transparente: { x, y, w, h } o null si está todo vacío. */
function caja({ data: d, width: w, height: h }) {
  let x0 = w; let y0 = h; let x1 = -1; let y1 = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (d[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

const aDataUrl = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(blob); });
const aBlob = (c, tipo, calidad) => new Promise((ok) => c.toBlob(ok, tipo, calidad));

/**
 * Prepara un escudo a partir del archivo elegido. → { dataUrl, bytes, fondoQuitado }.
 * Lanza un Error con un mensaje para el jugador si no se puede.
 */
export async function prepararEscudo(archivo, { quitar = true } = {}) {
  if (!archivo || !/^image\//.test(archivo.type || '')) throw new Error('Elige una imagen (PNG, JPG o WebP)');
  if (archivo.size > MAX_ARCHIVO) throw new Error(`La imagen pesa demasiado: como mucho ${MAX_ARCHIVO / 1024 / 1024} MB`);
  let fuente;
  try { fuente = await cargar(archivo); } catch { throw new Error('No se ha podido abrir la imagen'); }
  const w0 = fuente.width; const h0 = fuente.height;
  if (!w0 || !h0) throw new Error('No se ha podido abrir la imagen');
  const k = Math.min(1, TRABAJO / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * k)); const h = Math.max(1, Math.round(h0 * k));
  const c = lienzo(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(fuente, 0, 0, w, h);
  fuente.close?.();
  const datos = ctx.getImageData(0, 0, w, h);
  const original = quitar ? new Uint8ClampedArray(datos.data) : null;
  let fondoQuitado = false;
  if (quitar) {
    const parte = quitarFondo(datos);
    // Si se ha borrado casi todo (la imagen era del color del fondo), mejor dejarla como estaba
    if (parte > 0.97) datos.data.set(original); else fondoQuitado = parte > 0.02;
    ctx.putImageData(datos, 0, 0);
  }
  const b = caja(datos) || { x: 0, y: 0, w, h };
  const lado = Math.max(b.w, b.h);
  const margen = Math.round(lado * 0.04);
  for (const tam of [LADO, 192, 128]) {
    const salida = lienzo(tam, tam);
    const sx = salida.getContext('2d');
    sx.imageSmoothingQuality = 'high';
    const escala = (tam - 2 * Math.round(tam * margen / (lado + 2 * margen))) / lado;
    const dw = b.w * escala; const dh = b.h * escala;
    sx.drawImage(c, b.x, b.y, b.w, b.h, (tam - dw) / 2, (tam - dh) / 2, dw, dh);
    for (const [tipo, calidad] of [['image/webp', 0.86], ['image/webp', 0.7], ['image/png']]) {
      const blob = await aBlob(salida, tipo, calidad);
      if (!blob || (blob.type !== 'image/webp' && blob.type !== 'image/png')) continue;
      if (blob.size <= MAX_SALIDA) return { dataUrl: await aDataUrl(blob), bytes: blob.size, fondoQuitado };
    }
  }
  throw new Error('La imagen tiene demasiado detalle para un escudo: prueba con otra más sencilla');
}
