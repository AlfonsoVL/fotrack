// Escudos subidos por los jugadores (5 dic): el del club de cada entrenador y el de la liga (solo su creador).
// El navegador ya los manda preparados (src/lib/imagen.js: sin fondo, cuadrados, 256 px y ligeros); aquí, en el
// servidor y en la demo, se comprueba lo que llega: PNG o WebP de verdad (cabecera), cuadrado, como mucho 512 px de
// lado y MAX_BYTES de peso. Funciones puras (sirven en Node y en el navegador).

export const MAX_BYTES = 80 * 1024;
export const MAX_LADO = 512;

function bytesDe(base64) {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(base64, 'base64'));
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

const texto = (b, i, n) => String.fromCharCode(...b.slice(i, i + n));
const le24 = (b, i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);

/** Ancho y alto de un PNG o WebP (o null si la cabecera no es válida). */
export function medidas(b, tipo) {
  if (tipo === 'png') {
    if (b.length < 24 || b[0] !== 0x89 || texto(b, 1, 3) !== 'PNG' || texto(b, 12, 4) !== 'IHDR') return null;
    const be = (i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
    return { ancho: be(16), alto: be(20) };
  }
  if (b.length < 30 || texto(b, 0, 4) !== 'RIFF' || texto(b, 8, 4) !== 'WEBP') return null;
  const trozo = texto(b, 12, 4);
  if (trozo === 'VP8X') return { ancho: 1 + le24(b, 24), alto: 1 + le24(b, 27) };
  if (trozo === 'VP8L') {
    if (b[20] !== 0x2f) return null;
    return { ancho: 1 + (b[21] | ((b[22] & 0x3f) << 8)), alto: 1 + ((b[22] >> 6) | (b[23] << 2) | ((b[24] & 0x0f) << 10)) };
  }
  if (trozo === 'VP8 ') return { ancho: (b[26] | (b[27] << 8)) & 0x3fff, alto: (b[28] | (b[29] << 8)) & 0x3fff };
  return null;
}

/**
 * Comprueba un escudo subido (data URL). Devuelve { tipo: 'png' | 'webp', base64, bytes } o lanza un Error con un
 * mensaje para el jugador.
 */
export function validarImagen(dataUrl) {
  const m = /^data:image\/(png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('La imagen tiene que ser PNG o WebP');
  const [, tipo, base64] = m;
  if (base64.length > Math.ceil(MAX_BYTES / 3) * 4 + 4) throw new Error(`La imagen pesa demasiado (máximo ${Math.round(MAX_BYTES / 1024)} KB)`);
  const b = bytesDe(base64);
  if (b.length > MAX_BYTES) throw new Error(`La imagen pesa demasiado (máximo ${Math.round(MAX_BYTES / 1024)} KB)`);
  const md = medidas(b, tipo);
  if (!md) throw new Error('La imagen no se puede leer');
  if (md.ancho !== md.alto) throw new Error('La imagen tiene que ser cuadrada');
  if (md.ancho > MAX_LADO || md.ancho < 32) throw new Error(`La imagen tiene que medir de 32 a ${MAX_LADO} píxeles de lado`);
  return { tipo, base64, bytes: b.length };
}

/** URL de una imagen guardada: la clave del servidor (/api/imagen/<clave>) o, en la demo, la data URL tal cual. */
export const urlImagen = (clave) => (!clave ? null : String(clave).startsWith('data:') ? String(clave) : `/api/imagen/${clave}`);
