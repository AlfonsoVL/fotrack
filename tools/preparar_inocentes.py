"""Cromos de los Santos Inocentes (28 dic 2026): de la ilustración a public/inocentes/<id>.webp.

  python3 -I tools/preparar_inocentes.py croma <carpeta>   ilustraciones sueltas <id>.png sobre verde liso (las definitivas)
  python3 -I tools/preparar_inocentes.py lamina <lamina.png>   recorta los 12 de la lámina del usuario (provisionales, 1536×1024)

Los ids son los de src/logica/inocentes.js. Al llegar la ilustración de uno con `sinDibujo`, quitarle esa marca.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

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
    else:
        im = Image.open(ruta).convert('RGB')
        for nombres, (y0, y1) in zip(LAMINA, FILAS):
            for nombre, (x0, x1) in zip(nombres, COLUMNAS):
                guardar(im.crop((x0, y0, x1, y1)), nombre)


main(*sys.argv[1:3])
