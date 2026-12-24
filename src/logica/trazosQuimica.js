// Trazado de las líneas de química en el campo de Mi equipo (24 dic). Pura: solo geometría, en las unidades del SVG
// (300 de ancho). Cada línea va de ficha a ficha sin pasar por encima de la cara, el nombre o el puesto de nadie: se
// recorta donde sale de sus dos fichas y, si la recta pisa a un tercero, se curva lo justo para esquivarlo.
const RADIO = 27; // círculo (18 % del ancho del campo)
const PIE = { desde: 27, hasta: 58 }; // forma, nombre y puesto, por debajo del centro del círculo
const PASOS = 48;
const DESVIOS = [0, 24, -24, 40, -40, 56, -56, 74, -74, 94, -94];

/** ¿El punto (x, y) pisa la ficha f = { x, y, ancho } (ancho = medio ancho de su nombre), con `m` de margen? */
export function pisa(f, x, y, m = 0) {
  const dx = x - f.x; const dy = y - f.y;
  if (dx * dx + dy * dy < (RADIO + m) ** 2) return true;
  return dy > 0 && dy < PIE.hasta + m && dy > PIE.desde - 8 && Math.abs(dx) < f.ancho + m;
}

/** ¿Una pastilla centrada en (x, y) taparía la ficha de f, su media (arriba a la derecha) o su habilidad (a la izquierda)? */
const tapa = (f, x, y) => pisa(f, x, y, 9) || (Math.abs(x - (f.x + 25)) < 27 && Math.abs(y - (f.y - 23)) < 18)
  || (Math.abs(x - (f.x - 27)) < 24 && Math.abs(y - (f.y + 2)) < 18);

function curva(a, b, desvio) {
  const dx = b.x - a.x; const dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1;
  const cx = (a.x + b.x) / 2 - (dy / l) * desvio * 2; const cy = (a.y + b.y) / 2 + (dx / l) * desvio * 2;
  return Array.from({ length: PASOS + 1 }, (_, i) => {
    const t = i / PASOS; const u = 1 - t;
    return [u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y];
  });
}

/**
 * fichas = [{ x, y, ancho }]; pares = [{ a, b }] (índices). Devuelve, en el mismo orden, { d, x, y }: el trazo y dónde va
 * su pastilla de puntos (lo más centrada que quepa sin pisar fichas ni otras pastillas).
 */
export function trazosQuimica(fichas, pares, { alto = 450 } = {}) {
  const pastillas = [];
  return pares.map(({ a, b }) => {
    const otras = fichas.filter((_, i) => i !== a && i !== b);
    let mejor = null;
    for (const desvio of DESVIOS) {
      const puntos = curva(fichas[a], fichas[b], desvio);
      const golpes = puntos.filter(([x, y]) => x < 8 || x > 292 || y < 8 || y > alto - 8 || otras.some((f) => pisa(f, x, y, 4))).length;
      if (!mejor || golpes < mejor.golpes) mejor = { golpes, puntos };
      if (!golpes) break;
    }
    const libres = mejor.puntos.filter(([x, y]) => !pisa(fichas[a], x, y) && !pisa(fichas[b], x, y));
    const linea = libres.length > 1 ? libres : mejor.puntos.slice(PASOS / 2 - 2, PASOS / 2 + 3);
    const medio = (linea.length - 1) / 2;
    const coste = ([x, y], i) => Math.abs(i - medio)
      + (fichas.some((f) => tapa(f, x, y)) ? 40 : 0)
      + (pastillas.some(([px, py]) => Math.abs(px - x) < 27 && Math.abs(py - y) < 17) ? 200 : 0);
    let elegido = 0;
    linea.forEach((p, i) => { if (coste(p, i) < coste(linea[elegido], elegido)) elegido = i; });
    const [x, y] = linea[elegido];
    pastillas.push([x, y]);
    return { d: `M${linea.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L')}`, x, y };
  });
}
