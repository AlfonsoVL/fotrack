// POST /api/kofi: Ko-fi avisa aquí de cada pago (22 dic; se configura en ko-fi.com/manage/webhooks). Excepción a «mismo
// origen»: lo llama el servidor de Ko-fi y se reconoce por el token de verificación (KOFI_TOKEN en Vercel).
// Llega como formulario con un campo `data` (JSON). Hay que contestar 200; si no, Ko-fi lo reintenta con el mismo
// message_id. De quien dona no se guarda nada: ni nombre, ni correo, ni mensaje.
import { createHash, timingSafeEqual } from 'node:crypto';
import { enviar, leerCuerpo } from './_comun.js';
import { guardarDonacion } from './_apoyo.js';

const TIPOS = ['Donation', 'Subscription'];
const huella = (t) => createHash('sha256').update(String(t)).digest();

export default async function handler(req, res) {
  if (req.method !== 'POST') return enviar(res, 405, { error: 'Método no permitido' });
  const token = process.env.KOFI_TOKEN || '';
  if (!token) return enviar(res, 503, { error: 'Sin configurar' });
  let d;
  try { d = JSON.parse((await leerCuerpo(req)).data); } catch { d = null; }
  if (!d || typeof d !== 'object') return enviar(res, 400, { error: 'Datos no válidos' });
  if (!timingSafeEqual(huella(d.verification_token || ''), huella(token))) return enviar(res, 401, { error: 'No autorizado' });

  // El botón «enviar prueba» de Ko-fi manda el token bueno y un pago inventado con el número de transacción 00000000-…
  if (String(d.kofi_transaction_id || '').startsWith('00000000-')) { console.log('[futrack] Ko-fi: prueba recibida'); return enviar(res, 200, { ok: true, prueba: true }); }
  if (!TIPOS.includes(d.type)) return enviar(res, 200, { ok: true, ignorado: true });

  const importe = Number(d.amount);
  const moneda = String(d.currency || '').toUpperCase();
  const id = String(d.message_id || '').slice(0, 100);
  if (!id || !(importe > 0 && importe < 100000) || !/^[A-Z]{3}$/.test(moneda)) return enviar(res, 400, { error: 'Datos no válidos' });
  const cuando = Date.parse(d.timestamp);
  try {
    await guardarDonacion({ id, importe, moneda, fecha: new Date(Number.isFinite(cuando) ? cuando : Date.now()).toISOString() });
    return enviar(res, 200, { ok: true });
  } catch (e) {
    console.error('[futrack] Ko-fi', e?.message);
    return enviar(res, 500, { error: 'Error del servidor' });
  }
}
