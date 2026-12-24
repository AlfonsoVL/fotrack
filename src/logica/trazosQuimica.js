// Trazado de las líneas de química en el campo de Mi equipo (24 dic). Pura: solo geometría, en las unidades del SVG
// (300 de ancho). Las líneas se reparten el campo entre todas: cada una prueba varias curvas y se queda con la que menos
// pisa a otros jugadores, menos se cruza o se pega a las demás y menos se desvía. Las pastillas de puntos se colocan al
// final, donde no tapen a nadie ni a otra línea.
const RADIO = 27; // círculo (18 % del ancho del campo)
const PIE = { desde: 19, nombre: 45, hasta: 58, puesto: 20 }; // forma y nombre, y debajo el puesto (más estrecho)
const PASOS = 40;
const DESVIOS = [0, 14, -14, 26, -26, 40, -40, 56, -56, 74, -74, 94, -94];
const SESGOS = [0.5, 0.25, 0.75]; // dónde se abomba la curva: en el medio o más cerca de una de las dos fichas
const VUELTAS = 4;
const COSTE = { pisar: 30, cruce: 26, pegada: 3, desvio: 0.22, sesgo: 3, corta: 1.6, tapada: 12 };
const LARGO_MINIMO = 34; // entre dos fichas muy juntas, la línea se abomba para que se vea y quepa su pastilla
const PEGADAS = 11; // más cerca que esto, dos líneas parecen una

/** ¿El punto (x, y) pisa la ficha f = { x, y, ancho } (ancho = medio ancho de su nombre), con `m` de margen? */
export function pisa(f, x, y, m = 0) {
  const dx = x - f.x; const dy = y - f.y;
  if (dx * dx + dy * dy < (RADIO + m) ** 2) return true;
  if (dx > 8 - m && dx < 39 + m && dy > -35 - m && dy < -11 + m) return true; // su media, arriba a la derecha
  return dy > PIE.desde && dy < PIE.hasta + m && Math.abs(dx) < (dy < PIE.nombre + m ? f.ancho : PIE.puesto) + m;
}

/** ¿Una pastilla centrada en (x, y) taparía la ficha de f, su media (arriba a la derecha) o su habilidad (a la izquierda)? */
const tapa = (f, x, y) => pisa(f, x, y, 9) || (Math.abs(x - (f.x + 25)) < 27 && Math.abs(y - (f.y - 23)) < 18)
  || (Math.abs(x - (f.x - 27)) < 24 && Math.abs(y - (f.y + 2)) < 18);

function curva(a, b, desvio, sesgo) {
  const dx = b.x - a.x; const dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1;
  const cx = a.x + dx * sesgo - (dy / l) * desvio * 2; const cy = a.y + dy * sesgo + (dx / l) * desvio * 2;
  return Array.from({ length: PASOS + 1 }, (_, i) => {
    const t = i / PASOS; const u = 1 - t;
    return [u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y];
  });
}

/** El trozo de la curva que se ve: desde que sale de la ficha a hasta que entra en la de b. */
function visible(puntos, a, b) {
  let i = 0; while (i < PASOS && pisa(a, ...puntos[i], 3)) i += 1;
  let j = PASOS; while (j > 0 && pisa(b, ...puntos[j], 3)) j -= 1;
  return j - i >= 2 ? puntos.slice(i, j + 1) : puntos.slice(PASOS / 2 - 2, PASOS / 2 + 3);
}

const largo = (p) => p.slice(1).reduce((t, [x, y], i) => t + Math.hypot(x - p[i][0], y - p[i][1]), 0);

function opciones(fichas, { a, b }, alto) {
  const otras = fichas.filter((_, i) => i !== a && i !== b);
  return DESVIOS.flatMap((desvio) => (desvio ? SESGOS : [0.5]).map((sesgo) => {
    const linea = visible(curva(fichas[a], fichas[b], desvio, sesgo), fichas[a], fichas[b]);
    const golpes = linea.filter(([x, y]) => x < 8 || x > 292 || y < 8 || y > alto - 8 || otras.some((f) => pisa(f, x, y, 4))).length;
    const sinSitio = linea.every(([x, y]) => fichas.some((f) => pisa(f, x, y, 5))); // no cabría su pastilla
    return { linea, coste: golpes * COSTE.pisar + Math.max(0, LARGO_MINIMO - largo(linea)) * COSTE.corta + (sinSitio ? COSTE.tapada : 0) + Math.abs(desvio) * COSTE.desvio + (sesgo === 0.5 ? 0 : COSTE.sesgo) };
  }));
}

const lado = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const seCortan = (p, q, r, s) => lado(p, q, r) !== lado(p, q, s) && lado(r, s, p) !== lado(r, s, q);

/** Lo que estorban dos líneas entre sí: sus cruces y los tramos en que van pegadas. */
function roce(p, q) {
  let total = 0;
  for (let i = 0; i < p.length; i += 1) {
    let pegado = false;
    for (let j = 0; j < q.length; j += 1) {
      const dx = p[i][0] - q[j][0]; const dy = p[i][1] - q[j][1];
      if (dx * dx + dy * dy < PEGADAS ** 2) pegado = true;
      if (i && j && Math.abs(dx) < 40 && Math.abs(dy) < 40 && seCortan(p[i - 1], p[i], q[j - 1], q[j])) total += COSTE.cruce;
    }
    if (pegado) total += COSTE.pegada;
  }
  return total;
}

/**
 * fichas = [{ x, y, ancho }]; pares = [{ a, b }] (índices). Devuelve, en el mismo orden, { d, x, y, extremos }: el trazo,
 * dónde va su pastilla de puntos y los dos puntos en que la línea toca a sus fichas.
 */
export function trazosQuimica(fichas, pares, { alto = 450 } = {}) {
  const todas = pares.map((par) => opciones(fichas, par, alto));
  const elegidas = todas.map((ops) => ops.reduce((m, o) => (o.coste < m.coste ? o : m)));
  for (let vuelta = 0, cambio = true; cambio && vuelta < VUELTAS; vuelta += 1) {
    cambio = false;
    todas.forEach((ops, i) => {
      const total = (o, tope) => {
        let c = o.coste;
        for (let k = 0; k < elegidas.length && c < tope; k += 1) if (k !== i) c += roce(o.linea, elegidas[k].linea);
        return c;
      };
      let mejor = elegidas[i]; let menor = total(mejor, Infinity);
      ops.forEach((o) => { const c = total(o, menor); if (c < menor - 0.01) { mejor = o; menor = c; } });
      if (mejor !== elegidas[i]) { elegidas[i] = mejor; cambio = true; }
    });
  }
  const pastillas = [];
  return elegidas.map(({ linea }, i) => {
    const medio = (linea.length - 1) / 2;
    const coste = ([x, y], k) => Math.abs(k - medio)
      + (fichas.some((f) => pisa(f, x, y, 5)) ? 90 : 0) + (fichas.some((f) => tapa(f, x, y)) ? 40 : 0)
      + elegidas.filter((o, n) => n !== i && o.linea.some(([px, py]) => Math.abs(px - x) < 14 && Math.abs(py - y) < 10)).length * 15
      + (pastillas.some(([px, py]) => Math.abs(px - x) < 27 && Math.abs(py - y) < 17) ? 200 : 0);
    let elegido = 0; let menor = Infinity;
    linea.forEach((p, k) => { const c = coste(p, k); if (c < menor) { menor = c; elegido = k; } });
    const [x, y] = linea[elegido];
    pastillas.push([x, y]);
    return { d: `M${linea.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L')}`, x, y, extremos: [linea[0], linea[linea.length - 1]] };
  });
}
