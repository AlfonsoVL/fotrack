// Texto compartible SIN spoilers: nunca el nombre del jugador ni sus clubes.
import { NOMBRE_NIVEL } from './format.js';
import { juegoLimpio } from './juegoLimpio.js';

const EMOJI_NIVEL = { facil: '⭐', normal: '📊', dificil: '🏆', leyenda: '👑' };

/** 🟥 fallo · 🟩 acierto · ⬜ sin usar */
export function casillas(estado) {
  const out = [];
  for (let i = 0; i < estado.max; i += 1) {
    const x = estado.intentos[i];
    out.push(!x ? '⬜' : x.acierto ? '🟩' : '🟥');
  }
  return out.join('');
}

export function origen() {
  try {
    const o = window.location.origin;
    return o && o.startsWith('http') ? o : 'https://fotrack.vercel.app';
  } catch {
    return 'https://fotrack.vercel.app';
  }
}

const LETRA_NIVEL = { facil: 'f', normal: 'n', dificil: 'd', leyenda: 'l' };

/** Enlace del resultado: /r/<nivel>/<número>/<intentos|x> (api/r.js). Al pegarlo en WhatsApp, X o Telegram sale la
 * tarjeta con el nivel y las casillas (public/og/), y quien lo abre llega al juego. */
export function enlaceResultado(estado) {
  const { nivel, numero } = estado.reto;
  const r = estado.estado === 'ganado' ? estado.intentos.length : 'x';
  return LETRA_NIVEL[nivel] && numero ? `${origen()}/r/${LETRA_NIVEL[nivel]}/${numero}/${r}` : origen();
}

export function textoCompartir(estado) {
  const { nivel, numero, libre } = estado.reto;
  const ganado = estado.estado === 'ganado';
  const marcador = `${ganado ? estado.intentos.length : 'X'}/${estado.max}`;
  return [
    `FUTRACK #${numero}${libre ? ' (reto libre)' : ''} · ${EMOJI_NIVEL[nivel]} ${NOMBRE_NIVEL[nivel]} ${marcador}`,
    casillas(estado),
    juegoLimpio(estado.reto.id) ? '🔒 Sin salir de la app' : null,
    estado.racha > 1 ? `🔥 Racha: ${estado.racha} días` : null,
    enlaceResultado(estado),
  ].filter(Boolean).join('\n');
}

/** Enlace de WhatsApp para invitar a la app (botón del inicio). La portada lleva la tarjeta og:image. */
export function enlaceInvitarApp() {
  const texto = `⚽ ¿Reconoces su camino?\nCada día, un futbolista que adivinar por su trayectoria de clubes. Gana cromos, monta tu equipo y juega ligas con tus amigos en Futrack:\n${origen()}/`;
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

/** Comparte con la hoja nativa del móvil o, si no hay, copia al portapapeles. Devuelve 'compartido' | 'copiado' | 'error'. */
export async function compartir(texto) {
  try {
    if (navigator.share) {
      await navigator.share({ text: texto });
      return 'compartido';
    }
  } catch (e) {
    if (e?.name === 'AbortError') return 'cancelado';
  }
  try {
    await navigator.clipboard.writeText(texto);
    return 'copiado';
  } catch {
    return 'error';
  }
}
