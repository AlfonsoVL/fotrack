"""Convierte las ilustraciones generadas con IA (fondo verde croma) en las capas del retrato de los cromos.

Uso: python3 -I tools/piezas_jugador.py <carpeta con las piezas nombradas> <rostro-plantilla.png> [<camiseta-de-referencia.png>]
(las piezas se añaden a las que ya hay en public/jugadores/piezas.json; la camiseta de referencia, una ya buena,
sirve para encajar por su forma las camisetas nuevas, que no tienen cara)
Nombres esperados en la carpeta: rostro-<id>.png, pelo-<id>.png, barba-<id>.png, camiseta-<id>.png.

Escribe en public/jugadores/ (512×512, mismo encuadre que la plantilla):
- rostro-<id>-<0..5>.webp: la cara recoloreada en los 6 tonos de piel (mapa de degradado por luminancia).
- pelo-<id>.png / barba-<id>.png: RGB = sombra (gris, se multiplica sobre el color), A = forma;
  y <…>-brillo.png: blanco con alfa = brillos. El juego pinta el color con la forma como máscara.
- camiseta-<id>-1/2/3.png: máscaras de las zonas de color principal / secundario / detalle,
  camiseta-<id>.png (sombra + forma) y camiseta-<id>-brillo.png.
- piezas.json: lista de piezas y el rectángulo del escudo de cada camiseta (en % del lienzo).

Cada pieza se encaja con la plantilla buscando la escala y el desplazamiento que mejor casan la zona de
ojos, nariz y boca (las piezas traen la cara redibujada, a veces más grande o desplazada).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.signal import fftconvolve

N = 1024          # lienzo de trabajo
SALIDA = 512      # lienzo de los archivos
DESTINO = Path(__file__).resolve().parent.parent / 'public' / 'jugadores'
ZONA_CARA = (slice(300, 600), slice(380, 650))  # ojos, nariz y boca en la plantilla (sin pelo ni barba arriba)

# Tonos de piel (sombra profunda, sombra, medio, luz), de muy clara a muy oscura
PIELES = [
    [(40, 22, 16), (170, 120, 95), (242, 205, 180), (255, 240, 228)],
    [(36, 20, 14), (160, 105, 75), (231, 185, 149), (252, 226, 205)],
    [(30, 16, 10), (137, 86, 56), (198, 138, 90), (240, 196, 155)],
    [(26, 14, 9), (116, 69, 47), (169, 109, 69), (222, 168, 124)],
    [(18, 10, 7), (76, 43, 33), (117, 69, 47), (176, 124, 95)],
    [(12, 7, 5), (46, 29, 26), (77, 48, 40), (140, 100, 82)],
]


def cargar(ruta):
    return np.asarray(Image.open(ruta).convert('RGB').resize((N, N), Image.LANCZOS)).astype(np.float32)


def alfa_croma(a):
    """Opacidad: 0 donde domina el verde del fondo, 1 en la figura."""
    return 1 - np.clip((a[..., 1] - np.maximum(a[..., 0], a[..., 2]) - 20) / 60, 0, 1)


def gris(a):
    return 0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2]


def encajar(pieza, plantilla):
    """Escala y desplaza la pieza para que su cara case con la de la plantilla (correlación normalizada).
    Se busca a media resolución y la posición se pasa al lienzo completo."""
    k = 2
    def reducir(g, lado):
        return np.asarray(Image.fromarray(g).resize((lado, lado), Image.BILINEAR))
    t = reducir(gris(plantilla), N // k)[ZONA_CARA[0].start // k:ZONA_CARA[0].stop // k, ZONA_CARA[1].start // k:ZONA_CARA[1].stop // k]
    t = (t - t.mean()) / (t.std() + 1e-6)
    n = t.size
    uno = np.ones_like(t)
    g = gris(pieza)
    mejor = (-1, 1.0, 0, 0)
    for escala in np.arange(0.75, 1.26, 0.01):
        im = reducir(g, round(N * escala / k))
        num = fftconvolve(im, t[::-1, ::-1], mode='valid')
        suma = fftconvolve(im, uno, mode='valid')
        suma2 = fftconvolve(im ** 2, uno, mode='valid')
        var = suma2 - suma ** 2 / n
        ncc = np.where(var > n * 100, num / np.sqrt(np.maximum(var, 1)) / np.sqrt(n), -1)  # zonas lisas fuera
        y, x = np.unravel_index(np.argmax(ncc), ncc.shape)
        if ncc[y, x] > mejor[0]:
            mejor = (ncc[y, x], escala, ZONA_CARA[0].start - y * k, ZONA_CARA[1].start - x * k)
    val, escala, dy, dx = mejor
    lado = round(N * escala)
    im = Image.fromarray(pieza.astype(np.uint8)).resize((lado, lado), Image.LANCZOS)
    lienzo = Image.new('RGB', (N, N), (0, 255, 0))
    lienzo.paste(im, (int(dx), int(dy)))
    return np.asarray(lienzo).astype(np.float32), (round(float(val), 3), round(float(escala), 2), int(dx), int(dy))


def mascara_piel(a):
    """Piel (o tela, en las camisetas): lo que no es fondo y tiene color (fuera pelo gris y contornos)."""
    mx, mn = a.max(axis=2), a.min(axis=2)
    return (alfa_croma(a) > 0.5) & ((mx - mn) / np.maximum(mx, 1) > 0.25)


def solo_piel(a):
    """Piel: tonos anaranjados (fuera los colores puros de una camiseta dibujada con la pieza)."""
    hsv = np.asarray(Image.fromarray(a.astype(np.uint8)).convert('HSV')).astype(np.float32)
    tono = hsv[..., 0] * 360 / 255
    return mascara_piel(a) & (tono > 6) & (tono < 48) & (hsv[..., 1] < 235)


def tela_pura(a):
    """Camiseta dibujada con la pieza (rojo, azul, amarillo o magenta puros), algo ensanchada."""
    hsv = np.asarray(Image.fromarray(a.astype(np.uint8)).convert('HSV')).astype(np.float32)
    tono = hsv[..., 0] * 360 / 255
    pura = (hsv[..., 1] > 200) & (hsv[..., 2] > 120) & ((tono < 6) | (tono > 280) | ((tono > 50) & (tono < 70)) | ((tono > 200) & (tono < 260)))
    return ndimage.binary_dilation(pura, iterations=5)


def encajar_silueta(pieza, referencia, filas, mascara=None):
    """Encaje por silueta, para piezas cuya cara no es la de la plantilla (caras nuevas, pelos dibujados sobre
    otra cabeza) o que no tienen cara (camisetas): escala y desplazamiento que más coinciden la máscara de la
    pieza con la de referencia en las filas dadas (en las caras, de los ojos al cuello: fuera el cráneo y el pelo)."""
    k = 2
    ref = np.asarray(Image.fromarray(referencia.astype(np.uint8) * 255).resize((N // k, N // k), Image.BILINEAR)) > 127
    y0, y1 = filas[0] // k, filas[1] // k
    t = np.where(ref[y0:y1], 1.0, -1.0)
    m = (mascara or mascara_piel)(pieza)
    mejor = (-1e9, 1.0, 0, 0)
    for escala in np.arange(0.75, 1.26, 0.01):
        lado = round(N * escala / k)
        im = np.asarray(Image.fromarray(m.astype(np.uint8) * 255).resize((lado, lado), Image.BILINEAR)) > 127
        # Se rellena con «fondo» para poder desplazar en ambos sentidos
        borde = N // k
        lienzo = np.full((lado + 2 * borde, lado + 2 * borde), -1.0)
        lienzo[borde:borde + lado, borde:borde + lado] = np.where(im, 1.0, -1.0)
        acuerdo = fftconvolve(lienzo, t[::-1, ::-1], mode='valid')
        y, x = np.unravel_index(np.argmax(acuerdo), acuerdo.shape)
        if acuerdo[y, x] > mejor[0]:
            mejor = (acuerdo[y, x], escala, (y0 - (y - borde)) * k, (0 - (x - borde)) * k)
    val, escala, dy, dx = mejor
    lado = round(N * escala)
    im = Image.fromarray(pieza.astype(np.uint8)).resize((lado, lado), Image.LANCZOS)
    lienzo = Image.new('RGB', (N, N), (0, 255, 0))
    lienzo.paste(im, (int(dx), int(dy)))
    return np.asarray(lienzo).astype(np.float32), ('silueta', round(float(val / t.size), 3), round(float(escala), 2), int(dx), int(dy))


def guardar(arr, nombre, modo='RGBA'):
    DESTINO.mkdir(parents=True, exist_ok=True)
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), modo).resize((SALIDA, SALIDA), Image.LANCZOS)
    if nombre.endswith('.webp'):
        im.save(DESTINO / nombre, 'WEBP', quality=86, method=6)
    else:
        im.save(DESTINO / nombre, optimize=True)


def rostro(a, ident, plantilla):
    alfa = alfa_croma(a)
    if ident != 'a':
        # El cuello y el pecho de cada cara se completan con los de la plantilla: las camisetas tienen la abertura
        # del cuello de la plantilla y, si la cara nueva tiene la V más corta, se vería el fondo
        yy = np.arange(N)[:, None]
        abajo = (yy > 600) & (alfa < 0.5)
        ap = alfa_croma(plantilla)
        a = np.where(abajo[..., None], plantilla, a)
        alfa = np.where(abajo, ap, alfa)
        # Y al revés: si el cuello es más ancho que el de la plantilla, asoma por los lados del cuello de la
        # camiseta. Desde debajo de la barbilla (rampa de 600 a 640) no puede salirse del de la plantilla
        peso = np.clip((yy - 600) / 40, 0, 1)
        tope = ndimage.binary_dilation(ap > 0.5, iterations=2).astype(np.float32)
        alfa = alfa * (1 - peso) + np.minimum(alfa, tope) * peso
    lum = gris(a) / 255
    lo, hi = np.percentile(lum[alfa > 0.5], [2, 99.5])
    t = np.clip((lum - lo) / (hi - lo), 0, 1)
    pos = [0, 0.35, 0.7, 1.0]
    for i, rampa in enumerate(PIELES):
        r = np.array(rampa, np.float32)
        rgb = np.stack([np.interp(t, pos, r[:, c]) for c in range(3)], -1)
        guardar(np.dstack([rgb, alfa * 255]), f'rostro-{ident}-{i}.webp')


def sombra_y_brillo(a, forma, nombre):
    """Sombra (gris para multiplicar) y brillo (blanco con alfa) a partir de la luminancia de la pieza."""
    lum = gris(a) / 255
    dentro = forma > 0.5
    medio = np.percentile(lum[dentro], 60) if dentro.any() else 0.5
    sombra = np.clip(lum / max(medio, 1e-3), 0, 1) * 255
    brillo = np.clip((lum - medio) / max(1 - medio, 1e-3), 0, 1) * 0.75 * forma
    guardar(np.dstack([sombra, sombra, sombra, forma * 255]), f'{nombre}.png')
    blanco = np.full(lum.shape, 255.0)
    guardar(np.dstack([blanco, blanco, blanco, brillo * 255]), f'{nombre}-brillo.png')


def pelo_o_barba(a, plantilla, nombre, tipo):
    """Pelo o barba: lo gris (poco saturado) que no está en la plantilla, dentro de su zona."""
    alfa = alfa_croma(a)
    sat = a.max(axis=2) - a.min(axis=2)
    dif = np.abs(a - plantilla).mean(axis=2)
    yy = np.arange(N)[:, None] * np.ones((1, N))
    piel_plantilla = alfa_croma(plantilla) > 0.5
    # Grado de «pelo»: cuanto menos saturado respecto a la piel, más pelo (la sombra de barba es semitransparente)
    pelo = np.clip((115 - sat) / 70, 0, 1) * alfa
    pelo *= np.clip((dif - 8) / 20, 0, 1)  # lo que ya estaba en la plantilla (cejas, ojos, contornos) no cuenta
    pelo *= ~tela_pura(a)  # contornos de una camiseta dibujada con la pieza
    # Cejas de otra cabeza (piezas no dibujadas sobre la plantilla): trazo casi negro dentro de la piel de la
    # plantilla justo por encima del corte del cuero cabelludo; el pelo gris de esa franja es más claro
    pelo *= ~ndimage.binary_dilation(piel_plantilla & (yy > 230) & (gris(a) < 50), iterations=2)
    if tipo == 'barba':
        pelo *= (yy > 380) & (yy < 720)       # de la nariz al cuello
        pelo *= ndimage.binary_erosion(piel_plantilla, iterations=10)  # sin los contornos de cuello y orejas
    else:
        xx = np.arange(N)[None, :] * np.ones((N, 1))
        # cuero cabelludo, sienes (pelo de los lados hasta las orejas: semicalvo, mullet…) y lo que cae fuera de la cabeza
        pelo *= (yy < 300) | ~piel_plantilla | ((yy < 430) & (np.abs(xx - 512) > 150))
        pelo *= yy < 820
    forma = ndimage.gaussian_filter(pelo, 0.8)
    etiquetas, n = ndimage.label(forma > 0.35)
    if n:
        tam = ndimage.sum(forma > 0.35, etiquetas, range(1, n + 1))
        # Fuera los trazos sueltos (contornos de la cara sobre la que se dibujó la pieza): en el pelo solo
        # quedan las masas grandes; la barba sí puede tener trozos pequeños (bigote, perilla)
        minimo = max(250, tam.max() * 0.04) if tipo == 'pelo' else 250
        validos = tam > minimo
        if tipo == 'pelo':
            # y fuera las líneas finas sueltas (contorno del cuello de la cabeza sobre la que se dibujó)
            cajas = ndimage.find_objects(etiquetas)
            alto = np.array([sl[0].stop - sl[0].start for sl in cajas])
            ancho = np.array([sl[1].stop - sl[1].start for sl in cajas])
            fina = (tam / np.maximum(alto, 1) < 8) | ((ancho < 16) & (alto > 3 * ancho))
            validos &= ~(fina & (tam < tam.max() * 0.2))
        grandes = np.isin(etiquetas, np.nonzero(validos)[0] + 1)
        forma *= ndimage.binary_dilation(grandes, iterations=3)
    if tipo == 'barba':
        forma = limpiar_barba(forma)
    sombra_y_brillo(a, forma, nombre)


def camiseta(a, nombre):
    """Zonas de color por tono: rojo = principal, azul = secundario, amarillo = detalle, magenta = escudo."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(axis=2), a.min(axis=2)
    sat = (mx - mn) / np.maximum(mx, 1)
    hsv = np.asarray(Image.fromarray(a.astype(np.uint8)).convert('HSV')).astype(np.float32)
    tono = hsv[..., 0] * 360 / 255
    yy = np.arange(N)[:, None] * np.ones((1, N))
    zona = (yy > 600) & (sat > 0.45)
    rojo = zona & ((tono < 12) | (tono > 345)) & (g < 0.45 * r)
    amarillo = zona & (tono > 40) & (tono < 75)
    azul = zona & (tono > 200) & (tono < 265)
    magenta = zona & (tono > 280) & (tono < 335)
    claves = [rojo | magenta, azul, amarillo]
    # Contornos oscuros dentro de la camiseta: a la zona más cercana
    tela = rojo | azul | amarillo | magenta
    contorno = (mx < 90) & (yy > 600) & ndimage.binary_dilation(tela, iterations=4) & ~tela
    etiqueta = np.zeros(a.shape[:2], np.int8)
    for i, m in enumerate(claves, 1):
        etiqueta[m] = i
    _, (iy, ix) = ndimage.distance_transform_edt(etiqueta == 0, return_indices=True)
    cercana = etiqueta[iy, ix]
    forma_total = ndimage.gaussian_filter((tela | contorno).astype(np.float32), 0.7)
    for i in (1, 2, 3):
        m = ((etiqueta == i) | (contorno & (cercana == i))).astype(np.float32)
        m = ndimage.gaussian_filter(m, 0.7)
        blanco = np.full(m.shape, 255.0)
        guardar(np.dstack([blanco, blanco, blanco, m * 255]), f'{nombre}-{i}.png')
    # Sombra: valor (máximo de los canales) respecto al de la tela; brillo: blancura (mínimo de los canales)
    valor = mx / 255
    medio = np.percentile(valor[tela], 55) if tela.any() else 1
    sombra = np.clip(valor / medio, 0, 1) * 255
    guardar(np.dstack([sombra, sombra, sombra, forma_total * 255]), f'{nombre}.png')
    brillo = np.clip(mn / 255 - 0.05, 0, 1) * 0.9 * forma_total * (~contorno)
    blanco = np.full(brillo.shape, 255.0)
    guardar(np.dstack([blanco, blanco, blanco, brillo * 255]), f'{nombre}-brillo.png')
    escudo = None
    if magenta.sum() > 300:
        ys, xs = np.nonzero(ndimage.binary_opening(magenta, iterations=2))
        escudo = {'x': round(xs.mean() / N * 100, 2), 'y': round(ys.mean() / N * 100, 2),
                  'ancho': round((np.ptp(xs) + 1) / N * 100, 2)}
    return escudo


def medir_craneos(rostros):
    """Los peinados se dibujaron sobre el cráneo de la plantilla (cara a). Para cada cara: escala y desplazamiento
    (en % del lienzo) que llevan ese cráneo al suyo, midiendo la coronilla y el ancho de la cabeza a la altura de
    la frente. El juego se los aplica a la capa del pelo."""
    def medir(ident):
        al = np.asarray(Image.open(DESTINO / f'rostro-{ident}-0.webp').convert('RGBA'))[..., 3] > 128
        filas = np.nonzero(al.sum(axis=1) > 8)[0]
        arriba = filas[0]
        fila = arriba + round(al.shape[0] * 0.13)
        xs = np.nonzero(al[fila])[0]
        return arriba, xs.min(), xs.max(), al.shape[0]
    ya, x0a, x1a, lado = medir('a')
    salida = {}
    for ident in rostros:
        y, x0, x1, _ = medir(ident)
        escala = (x1 - x0) / (x1a - x0a)
        salida[ident] = {'escala': round(float(escala), 3), 'dx': round(float(((x0 + x1) - (x0a + x1a)) / 2 / lado * 100), 2),
                         'dy': round(float((y - ya) / lado * 100), 2), 'origen': round(float(ya / lado * 100), 2)}
    return salida


# Nariz, boca y mentón (px en el lienzo de 512, en el eje de la cara) medidos a mano sobre cada rostro. Las barbas
# se dibujaron sobre la cara a; en las caras que se separan más de 5 px (e, f) se ajusta su altura (escala y
# desplazamiento verticales por mínimos cuadrados) para que el bigote quede entre la nariz y la boca.
RASGOS = {'a': (192, 227, 287), 'b': (193, 223, 283), 'c': (195, 220, 283), 'd': (195, 225, 287),
          'e': (211, 248, 315), 'f': (237, 260, 314)}


def medir_barbillas(rostros):
    xa = np.array(RASGOS['a'], float)
    salida = {}
    for ident in rostros:
        y = np.array(RASGOS.get(ident, RASGOS['a']), float)
        if np.abs(y - xa).max() <= 5:
            salida[ident] = {'escala': 1.0, 'dy': 0.0}
            continue
        s = ((xa - xa.mean()) * (y - y.mean())).sum() / ((xa - xa.mean()) ** 2).sum()
        salida[ident] = {'escala': round(float(s), 3), 'dy': round(float((y.mean() - s * xa.mean()) / N * 100), 2)}
    return salida


def limpiar_barba(alfa):
    """Quita de la máscara de una barba lo que no es pelo: los trazos de la mandíbula y el cuello de la cara a
    (por debajo de su mandíbula) y las líneas de las orejas, que en otras caras quedarían sueltos."""
    ys, xs = np.mgrid[0:alfa.shape[0], 0:alfa.shape[1]] * (512 / alfa.shape[0])
    margen = np.where(np.abs(xs - 257.5) < 30, 1, 7)
    fuera = (ys > 288 - 0.00527 * (xs - 257.5) ** 2 - margen) | (((xs < 180) | (xs > 333)) & (ys < 262))
    return np.where(fuera, 0, alfa)


def main():
    carpeta, ruta_plantilla = Path(sys.argv[1]), sys.argv[2]
    camiseta_ref = sys.argv[3] if len(sys.argv) > 3 else None
    plantilla = cargar(ruta_plantilla)
    # Se añaden a las piezas que ya hay (así se puede pasar solo una tanda nueva)
    previo = DESTINO / 'piezas.json'
    piezas = json.loads(previo.read_text()) if previo.exists() else {'rostros': [], 'pelos': [], 'barbas': [], 'camisetas': {}}
    piel_plantilla = mascara_piel(plantilla)
    tela_ref = None
    if camiseta_ref:  # una camiseta ya buena (encaja con la plantilla): su forma sirve de referencia
        tela_ref = mascara_piel(encajar(cargar(camiseta_ref), plantilla)[0]) & (np.arange(N)[:, None] > 600)
    for ruta in sorted(carpeta.glob('*.png')):
        tipo, _, ident = ruta.stem.partition('-')
        a = cargar(ruta)
        if ruta.resolve() == Path(ruta_plantilla).resolve():
            ajuste = 'plantilla'
        elif tipo == 'camiseta' and tela_ref is not None:
            a, ajuste = encajar_silueta(a, tela_ref, (600, N))
        else:
            b, ajuste = encajar(a, plantilla)
            if ajuste[0] < 0.75 and tipo in ('rostro', 'pelo'):  # la cara no es la de la plantilla
                b, ajuste = encajar_silueta(a, piel_plantilla, (380, 860), solo_piel)
            a = b
        print(ruta.name, ajuste)
        if tipo == 'rostro':
            rostro(a, ident, plantilla)
            piezas['rostros'] = sorted(set(piezas['rostros']) | {ident})
        elif tipo in ('pelo', 'barba'):
            pelo_o_barba(a, plantilla, ruta.stem, tipo)
            piezas[f'{tipo}s'] = sorted(set(piezas[f'{tipo}s']) | {ident})
        elif tipo == 'camiseta':
            piezas['camisetas'][ident] = {'escudo': camiseta(a, ruta.stem)}
    piezas['craneo'] = medir_craneos(piezas['rostros'])
    piezas['barbilla'] = medir_barbillas(piezas['rostros'])
    (DESTINO / 'piezas.json').write_text(json.dumps(piezas, ensure_ascii=False, indent=1))
    # Mismo catálogo como módulo JS (la app también corre sin Vite, que es quien sabría importar JSON)
    js = Path(__file__).resolve().parent.parent / 'src' / 'data' / 'piezas-jugador.js'
    js.write_text('// Generado por tools/piezas_jugador.py: piezas del retrato y rectángulo del escudo de cada camiseta (%).\n'
                  f'export const PIEZAS = {json.dumps(piezas, ensure_ascii=False)};\n')
    print(json.dumps(piezas, ensure_ascii=False))


if __name__ == '__main__':
    main()
