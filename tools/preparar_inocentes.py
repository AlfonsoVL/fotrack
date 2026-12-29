"""Cromos de los Santos Inocentes (28 dic 2026): de la ilustración a public/inocentes/<id>.webp.

  python3 -I tools/preparar_inocentes.py croma <carpeta>   ilustraciones sueltas <id>.png sobre verde liso (las definitivas)
  python3 -I tools/preparar_inocentes.py carta <carpeta>   cartas enteras <id>.png, con su marco y su nombre, sobre un fondo liso
                                                           de cualquier color (las del usuario del 22 dic); llevan `entera: true`
  python3 -I tools/preparar_inocentes.py monigote <imagen.png>   monigote de papel (blanco, sobre verde liso) → monigote.webp
  python3 -I tools/preparar_inocentes.py maldini <carpeta>   las dos poses del chasquido (maldini-antes.png y maldini-despues.png,
                                                             sobre magenta liso) → maldini.webp y maldini-chas.webp
  python3 -I tools/preparar_inocentes.py lamina <lamina.png>   recorta los 12 de la lámina del usuario (provisionales, 1536×1024)

Los ids son los de src/logica/inocentes.js. Al llegar la ilustración de uno con `sinDibujo`, quitarle esa marca.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DESTINO = Path(__file__).resolve().parent.parent / 'public' / 'inocentes'
ANCHO = 600
LAMINA = [['carmen-de-mairena', 'laporta', 'chiquito', 'torrente', 'el-fary', 'jesulin'],
          ['ramon-garcia', 'la-turuta', 'tamara', 'el-risitas', 'rajoy', 'arevalo']]
COLUMNAS = [(22, 250), (284, 506), (537, 759), (793, 1013), (1049, 1269), (1297, 1517)]
FILAS = [(277, 541), (652, 911)]


def sin_verde(im):
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    otro = np.maximum(r, b)
    alfa = np.clip((90 - (g - otro)) * 255 // 50, 0, 255)
    g = np.where(alfa < 255, np.minimum(g, otro + 12), g)
    return Image.fromarray(np.dstack([r, g, b, alfa]).astype(np.uint8), 'RGBA')


def recortar_monigote(im):
    """Papel blanco sobre verde: todo lo que tira a verde es fondo, también la sombra que hace sobre él."""
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    otro = np.maximum(r, b)
    alfa = Image.fromarray(np.where(g - otro > 25, 0, 255).astype(np.uint8))
    alfa = alfa.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1))
    papel = Image.fromarray(np.dstack([r, np.minimum(g, otro + 4), b]).astype(np.uint8))
    papel.putalpha(alfa)
    papel = papel.crop(alfa.point(lambda v: 255 if v > 127 else 0).getbbox())
    return papel.resize((480, round(papel.height * 480 / papel.width)), Image.LANCZOS)


def marco(im):
    """Interior del marco dorado (rectángulo redondeado): nada de ahí dentro es fondo, aunque sea del mismo color."""
    a = np.asarray(im).astype(np.int16)
    oro = (a[..., 0] > 170) & (a[..., 1] > 110) & (a[..., 0] - a[..., 2] > 70)
    al, an = oro.shape
    izq, der = oro[al // 2].nonzero()[0][[0, -1]]
    # arriba y abajo, a un cuarto del ancho: en el centro puede asomar la cabeza
    arriba = min(oro[:, x].nonzero()[0][0] for x in (an // 4, an * 3 // 4))
    abajo = max(oro[:, x].nonzero()[0][-1] for x in (an // 4, an * 3 // 4))
    dentro = Image.new('L', im.size, 0)
    ImageDraw.Draw(dentro).rounded_rectangle((izq + 6, arriba + 6, der - 6, abajo - 6), radius=an // 7, fill=255)
    return dentro


def recortar_carta(im):
    """Quita el fondo liso que rodea el marco (relleno desde las esquinas) y deja la carta en 3:4, todas iguales."""
    im = im.convert('RGB')
    fondo = im.copy()
    marca = (1, 254, 3)
    for x, y in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)]:
        if fondo.getpixel((x, y)) != marca:
            ImageDraw.floodfill(fondo, (x, y), marca, thresh=110)
    dif = ImageChops.difference(fondo, Image.new('RGB', im.size, marca)).convert('L')
    alfa = dif.point(lambda v: 255 if v else 0)
    # el borde se mete un poco hacia dentro para no arrastrar el color del fondo
    alfa = alfa.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1))
    alfa = ImageChops.lighter(alfa, marco(im))
    caja = alfa.point(lambda v: 255 if v > 127 else 0).getbbox()
    im.putalpha(alfa)
    return im.crop(caja).resize((ANCHO, ANCHO * 4 // 3), Image.LANCZOS)


def recortar_maldini(im):
    """Fondo magenta fuera (también el hueco entre los dedos), sin tocar las gemas, y mismo encuadre para las dos poses."""
    a = np.asarray(im.convert('RGB')).astype(np.int32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    magenta = np.minimum(r, b) - g
    fondo = Image.fromarray(((magenta > 200) * 255).astype(np.uint8))
    cerca = np.asarray(fondo.filter(ImageFilter.MaxFilter(9))) > 0
    alfa = np.where(cerca, 255 - np.clip((magenta - 25) * 255 // 200, 0, 255), 255)
    sobra = np.where(cerca, np.clip(magenta, 0, None), 0)  # reflejo magenta del borde
    color = np.stack([r - sobra, g, b - sobra], -1).clip(0, 255)
    salida = Image.fromarray(np.dstack([color, alfa]).astype(np.uint8), 'RGBA')
    return salida.crop((10, 115, 1010, 1195)).resize((750, 810), Image.LANCZOS)


def guardar(im, nombre):
    im = im.resize((ANCHO, round(im.height * ANCHO / im.width)), Image.LANCZOS)
    im.save(DESTINO / f'{nombre}.webp', quality=86, method=6)
    print(nombre, im.size)


def main(modo, ruta):
    DESTINO.mkdir(parents=True, exist_ok=True)
    if modo == 'croma':
        for f in sorted(Path(ruta).glob('*.png')):
            im = sin_verde(Image.open(f))
            caja = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
            aire = round((caja[3] - caja[1]) * 0.05)  # un poco de aire sobre la cabeza
            guardar(im.crop((caja[0], caja[1] - aire, caja[2], caja[3])), f.stem)
    elif modo == 'monigote':
        recortar_monigote(Image.open(ruta)).save(DESTINO / 'monigote.webp', quality=88, method=6)
    elif modo == 'maldini':
        for f, nombre in (('maldini-antes.png', 'maldini'), ('maldini-despues.png', 'maldini-chas')):
            recortar_maldini(Image.open(Path(ruta) / f)).save(DESTINO / f'{nombre}.webp', quality=88, method=6)
    elif modo == 'carta':
        for f in sorted(Path(ruta).glob('*.png')):
            guardar(recortar_carta(Image.open(f)), f.stem)
    else:
        im = Image.open(ruta).convert('RGB')
        for nombres, (y0, y1) in zip(LAMINA, FILAS):
            for nombre, (x0, x1) in zip(nombres, COLUMNAS):
                guardar(im.crop((x0, y0, x1, y1)), nombre)


main(*sys.argv[1:3])
