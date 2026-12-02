// GET /r/<nivel>/<numero>/<resultado> (reescrito aquí en vercel.json): página del enlace del resultado compartido.
// Lleva og:image del resultado (public/og/<nivel>-<1…6|x>.jpg) para que WhatsApp, X, Telegram… enseñen una
// tarjeta con el nivel y las casillas, y manda a la persona al juego. Excepción a «mismo origen»: la leen los
// rastreadores de las redes. No expone nada del reto (solo lo que ya dice el texto compartido) y los parámetros
// se validan con listas cerradas.
const NIVELES = { f: 'facil', n: 'normal', d: 'dificil', l: 'leyenda' };
const NOMBRE = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil', leyenda: 'Leyenda' };
const EMOJI = { facil: '⭐', normal: '📊', dificil: '🏆', leyenda: '👑' };
const BASE = 'https://fotrack.vercel.app';

export default function handler(req, res) {
  const url = new URL(req.url, BASE);
  const nivel = NIVELES[url.searchParams.get('n')];
  const numero = Number(url.searchParams.get('num'));
  const r = String(url.searchParams.get('r') || '').toLowerCase();
  const valido = nivel && Number.isInteger(numero) && numero > 0 && numero < 100000 && /^([1-6]|x)$/.test(r);
  const titulo = valido ? `FUTRACK #${numero} · ${EMOJI[nivel]} ${NOMBRE[nivel]} ${r === 'x' ? 'X' : r}/6` : 'Futrack · ¿Reconoces su camino?';
  const desc = !valido ? 'Adivina el futbolista por su trayectoria de clubes. Un reto nuevo cada día.'
    : r === 'x' ? '¿Tú lo habrías sacado? Adivina el futbolista por su trayectoria de clubes. Un reto nuevo cada día.'
      : r === '1' ? '¡A la primera! ¿Lo superas? Adivina el futbolista por su trayectoria de clubes.'
        : `Lo adivinó en ${r} intentos. ¿Lo superas? Adivina el futbolista por su trayectoria de clubes.`;
  const imagen = `${BASE}/og/${valido ? `${nivel}-${r}` : 'futrack'}.jpg`;
  const destino = '/';
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>${titulo}</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Futrack"><meta property="og:locale" content="es_ES">
<meta property="og:url" content="${BASE}${url.pathname}">
<meta property="og:title" content="${titulo}"><meta property="og:description" content="${desc}">
<meta property="og:image" content="${imagen}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${titulo}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${titulo}">
<meta name="twitter:description" content="${desc}"><meta name="twitter:image" content="${imagen}">
<meta http-equiv="refresh" content="0; url=${destino}">
<script>location.replace(${JSON.stringify(destino)})</script>
</head><body style="background:#06121f;color:#fff;font-family:system-ui;text-align:center;padding:40px">
<p><a href="${destino}" style="color:#2ee66b">Ir a Futrack</a></p></body></html>`;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=3600');
  res.statusCode = 200;
  res.end(html);
}
