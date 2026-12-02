"""Prepara un marco de cromo generado por IA para el juego.

Uso: python3 -I tools/recortar_marco.py <plantilla.png> <rareza> [--borrar-punto] [--borrar-tramos]
  --borrar-punto   la IA pintó el punto verde en el minicampo: se borra y se redibujan la línea de medio
                   campo y el círculo central (el punto lo coloca el juego según la posición).
  --borrar-tramos  los tramos de las barras no son 10 o no están donde los del bronce: se tapan con el fondo
                   de cada fila y el juego dibuja los 10 suyos (vacíos y llenos) en el sitio del bronce.
Escribe public/cromos/marco-<rareza>.webp (marco con el centro transparente) y
public/cromos/silueta-<rareza>.png (forma de la carta, para recortar el estadio y el avatar).

La IA no devuelve transparencia de verdad (pinta blanco o un tablero gris): se marcan como fondo los
píxeles claros y sin color conectados con el borde de la imagen o con el hueco central del jugador, se
les pone alfa 0 y se suaviza 2 px el borde del marco para que no quede halo blanco.
La plantilla tiene que respetar la composición del marco de bronce (mismas placas en el mismo sitio):
las coordenadas de components/Carta.js son las de ese marco.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

UMBRAL_CLARO = 200     # los tres canales por encima de esto…
UMBRAL_GRIS = 22       # …y casi sin color (máx − mín por debajo de esto)
DESTINO = Path(__file__).resolve().parent.parent / 'public' / 'cromos'


def recortar(entrada):
    im = np.asarray(Image.open(entrada).convert('RGB').resize((1024, 1536), Image.LANCZOS)).astype(np.int16)
    h, w, _ = im.shape
    claro = (im.min(axis=2) > UMBRAL_CLARO) & ((im.max(axis=2) - im.min(axis=2)) < UMBRAL_GRIS)
    etiquetas, _ = ndimage.label(claro)
    # Semillas: todo el borde de la imagen y varios puntos del hueco del jugador
    semillas = set(np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]])))
    for (fy, fx) in [(0.25, 0.4), (0.25, 0.55), (0.18, 0.45), (0.32, 0.5)]:
        semillas.add(etiquetas[int(h * fy), int(w * fx)])
    semillas.discard(0)
    fondo = np.isin(etiquetas, list(semillas))

    alfa = np.where(fondo, 0, 255).astype(np.float32)
    anillo = ndimage.binary_dilation(fondo, iterations=2) & ~fondo
    suave = np.clip((255 - im.mean(axis=2)) / (255 - 150), 0, 1) * 255
    alfa[anillo] = np.minimum(alfa[anillo], suave[anillo])
    return Image.fromarray(np.dstack([im.astype(np.uint8), alfa.astype(np.uint8)]), 'RGBA')


def borrar_punto(marco):
    """Quita el punto verde pintado en el minicampo (x 60-220, y 420-580) y redibuja lo que tapaba."""
    a = np.asarray(marco).astype(np.int16)
    zona = a[420:580, 60:220]
    verde = (zona[..., 1] > 180) & (zona[..., 0] < 170) & (zona[..., 2] < 140)
    if verde.sum() < 30:
        return marco
    ys, xs = np.nonzero(verde)
    cx, cy = int(xs.mean()) + 60, int(ys.mean()) + 420
    r = int(max(np.ptp(xs), np.ptp(ys)) / 2) + 10  # con su sombra y su brillo
    linea = (a[..., 1] > 110) & (a[..., 2] > 100) & (a[..., 0] < 160)
    # Línea de medio campo: la fila con más turquesa cerca del punto; bordes del campo en esa fila
    filas = [(linea[y, 60:220].sum(), y) for y in range(cy - r, cy + r)]
    medio = max(filas)[1]
    xs_l = np.nonzero(linea[medio, 60:220])[0] + 60
    izq, der = xs_l.min(), xs_l[xs_l < 205].max()
    en_ficha = np.zeros(linea.shape, bool)
    en_ficha[420:580, 60:220] = True
    turquesa = linea & en_ficha & (a[..., 1] > 180)  # solo las líneas del minicampo, no los grises de la carta
    color_linea = tuple(int(v) for v in np.median(a[turquesa][:, :3], axis=0))
    anillo = np.zeros(a.shape[:2], bool)
    yy, xx = np.ogrid[:a.shape[0], :a.shape[1]]
    disco = (yy - cy) ** 2 + (xx - cx) ** 2 <= r ** 2
    anillo = ((yy - cy) ** 2 + (xx - cx) ** 2 <= (r + 6) ** 2) & ~disco & ~linea
    fondo = tuple(int(v) for v in np.median(a[anillo][:, :3], axis=0))
    salida = np.asarray(marco).copy()
    salida[disco, :3] = fondo
    # Redibujar a 4× para que salga suave
    k = 4
    capa = Image.new('RGBA', (marco.width * k, marco.height * k), (0, 0, 0, 0))
    from PIL import ImageDraw
    d = ImageDraw.Draw(capa)
    centro = ((izq + der) / 2) * k
    radio = (der - izq) * 0.17 * k
    d.line([(izq * k, medio * k), (der * k, medio * k)], fill=color_linea + (255,), width=3 * k)
    d.ellipse([centro - radio, medio * k - radio, centro + radio, medio * k + radio], outline=color_linea + (255,), width=3 * k)
    capa = capa.resize(marco.size, Image.LANCZOS)
    base = Image.fromarray(salida, 'RGBA')
    recorte = Image.new('L', marco.size, 0)
    recorte.paste(Image.fromarray((disco * 255).astype(np.uint8), 'L'))
    base.paste(capa, (0, 0), Image.fromarray((np.asarray(capa)[..., 3] * disco).astype(np.uint8), 'L'))
    return base


def borrar_tramos(marco):
    """Tapa los tramos grises pintados de las cuatro barras con el fondo de su fila."""
    a = np.asarray(marco).astype(np.int16)
    r, g, b, al = (a[..., i] for i in range(4))
    gris = (r > 85) & (r < 185) & (g > 95) & (g < 190) & (b > 100) & (b < 200) & (abs(r - g) < 25) & (abs(g - b) < 30) & (al > 200)
    etiquetas, _ = ndimage.label(gris)
    filas = {}
    for sl in ndimage.find_objects(etiquetas):
        alto, ancho = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if 14 <= alto <= 45 and 20 <= ancho <= 70 and sl[0].start > 1000:
            filas.setdefault(round((sl[0].start + sl[0].stop) / 40), []).append(sl)
    salida = np.asarray(marco).copy().astype(np.float32)
    for tramos in filas.values():
        if len(tramos) < 5:
            continue
        y0 = min(t[0].start for t in tramos) - 5
        y1 = max(t[0].stop for t in tramos) + 5
        x0 = min(t[1].start for t in tramos) - 8
        x1 = max(t[1].stop for t in tramos) + 8
        izq = salida[y0:y1, x0 - 6:x0, :3].mean(axis=1)
        der = salida[y0:y1, x1:x1 + 6, :3].mean(axis=1)
        t = np.linspace(0, 1, x1 - x0)[None, :, None]
        salida[y0:y1, x0:x1, :3] = izq[:, None, :] * (1 - t) + der[:, None, :] * t
    return Image.fromarray(salida.astype(np.uint8), 'RGBA')


def silueta(marco):
    """Forma exterior de la carta: lo que no es transparente conectado con el borde de la imagen."""
    a = np.asarray(marco)[..., 3]
    etiquetas, _ = ndimage.label(a < 128)
    borde = set(np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]]))) - {0}
    dentro = ndimage.binary_erosion(~np.isin(etiquetas, list(borde)), iterations=6)  # que el estadio no asome
    forma = Image.fromarray(dentro.astype(np.uint8) * 255, 'L').resize((256, 384), Image.LANCZOS)
    rgba = Image.new('RGBA', forma.size, (255, 255, 255, 0))
    rgba.putalpha(forma)  # la máscara de CSS usa el canal alfa
    return rgba


if __name__ == '__main__':
    entrada, rareza = sys.argv[1], sys.argv[2]
    marco = recortar(entrada)
    if '--borrar-punto' in sys.argv:
        marco = borrar_punto(marco)
    if '--borrar-tramos' in sys.argv:
        marco = borrar_tramos(marco)
    DESTINO.mkdir(parents=True, exist_ok=True)
    marco.save(DESTINO / f'marco-{rareza}.webp', 'WEBP', quality=88, method=6)
    silueta(marco).save(DESTINO / f'silueta-{rareza}.png', optimize=True)
    transparente = (np.asarray(marco)[..., 3] == 0).mean()
    print(f'marco-{rareza}.webp y silueta-{rareza}.png ({transparente:.1%} transparente)')
