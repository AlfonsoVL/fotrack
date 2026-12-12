// Notificaciones push (13 dic, a petición del usuario: «avisar antes de los partidos»). Web Push con VAPID y cifrado
// aes128gcm (RFC 8291 y 8292) hecho con node:crypto, sin dependencias. Claves en Vercel: VAPID_PUBLIC_KEY (punto
// P-256 sin comprimir, base64url, 65 bytes), VAPID_PRIVATE_KEY (el escalar d, base64url, 32 bytes) y VAPID_SUBJECT.
import { createECDH, createHmac, createCipheriv, createPrivateKey, sign, randomBytes } from 'node:crypto';

const b64u = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const deB64u = (t) => Buffer.from(String(t).replace(/-/g, '+').replace(/_/g, '/'), 'base64');

const hmac = (clave, datos) => createHmac('sha256', clave).update(datos).digest();
// HKDF con una sola vuelta de expansión (todas las salidas que hacen falta son de 32 bytes o menos)
const hkdf = (sal, ikm, info, largo) => hmac(hmac(sal, ikm), Buffer.concat([info, Buffer.from([1])])).subarray(0, largo);

/** Cifra el mensaje para una suscripción ({ keys: { p256dh, auth } }) → cuerpo aes128gcm listo para enviar. */
export function cifrar(mensaje, { p256dh, auth }, { sal = randomBytes(16), ecdh = null } = {}) {
  const uaPublica = deB64u(p256dh);
  const secreto = deB64u(auth);
  const yo = ecdh || createECDH('prime256v1');
  if (!ecdh) yo.generateKeys();
  const asPublica = yo.getPublicKey();
  const compartido = yo.computeSecret(uaPublica);
  const ikm = hkdf(secreto, compartido, Buffer.concat([Buffer.from('WebPush: info\0'), uaPublica, asPublica]), 32);
  const cek = hkdf(sal, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16);
  const nonce = hkdf(sal, ikm, Buffer.from('Content-Encoding: nonce\0'), 12);
  const c = createCipheriv('aes-128-gcm', cek, nonce);
  const cifrado = Buffer.concat([c.update(Buffer.concat([Buffer.from(mensaje), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const cabecera = Buffer.alloc(21);
  sal.copy(cabecera, 0); cabecera.writeUInt32BE(4096, 16); cabecera[20] = asPublica.length;
  return Buffer.concat([cabecera, asPublica, cifrado]);
}

/** Cabecera Authorization de VAPID para el servicio push del endpoint (JWT ES256, 12 h). */
export function vapid(endpoint, { publica, privada, sujeto }, ahora = Date.now()) {
  const aud = new URL(endpoint).origin;
  const pub = deB64u(publica);
  const clave = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: privada, x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) } });
  const datos = `${b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64u(JSON.stringify({ aud, exp: Math.floor(ahora / 1000) + 12 * 3600, sub: sujeto }))}`;
  const firma = sign('sha256', Buffer.from(datos), { key: clave, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${datos}.${b64u(firma)}, k=${publica}`;
}

const SUJETO = () => process.env.VAPID_SUBJECT || 'mailto:futrack@fotrack.vercel.app';
const publicaDe = (privada) => { const e = createECDH('prime256v1'); e.setPrivateKey(Buffer.from(privada, 'base64url')); return e.getPublicKey().toString('base64url'); };

/**
 * Claves VAPID. La privada vive en la base (futrack.push_claves, generada allí: nunca pasa por el repo ni por el chat)
 * o, si se prefiere, en las variables VAPID_PRIVATE_KEY / VAPID_PUBLIC_KEY. La pública se deriva de la privada.
 * leerPrivada: async () => privada | null (el almacén). Se guarda en memoria.
 */
let cache = null;
export async function clavesVapid(leerPrivada) {
  if (cache) return cache;
  const privada = process.env.VAPID_PRIVATE_KEY || (leerPrivada ? await leerPrivada() : null);
  if (!privada) return null;
  cache = { publica: process.env.VAPID_PUBLIC_KEY || publicaDe(privada), privada, sujeto: SUJETO() };
  return cache;
}

/**
 * Envía un aviso a una suscripción ({ endpoint, p256dh, auth }). datos = { titulo, cuerpo, url, etiqueta }.
 * → { ok, estado, caducada } (caducada: 404/410, hay que borrar la suscripción).
 */
export async function enviarPush(sub, datos, claves) {
  if (!claves) return { ok: false, estado: 0, caducada: false };
  const cuerpo = cifrar(JSON.stringify(datos), { p256dh: sub.p256dh, auth: sub.auth });
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { Authorization: vapid(sub.endpoint, claves), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'high' },
    body: cuerpo,
  });
  return { ok: r.status >= 200 && r.status < 300, estado: r.status, caducada: r.status === 404 || r.status === 410 };
}
