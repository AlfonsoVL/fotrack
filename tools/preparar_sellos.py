"""Prepara los sellos y marcas de los cromos (5 dic 2026; prompts en tools/prompts_sellos.json).

Uso: python3 -I tools/preparar_sellos.py <sellos.png> <marcas.png> <rarezas.png>
  - sellos: 3×2 sellos de nivel sobre magenta croma (orden de SELLOS).
  - marcas: 3×2 galón, estrellas, veterano, canterano y balón (orden de MARCAS).
  - rarezas: 2×2 iconos de rareza (orden de RAREZAS).
Quita el magenta (solo el fondo unido a los bordes de la celda: las gemas rosas de la corona se quedan), separa el
color del borde del magenta, recorta y escribe public/sellos/<nombre>.webp.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / 'public' / 'sellos'
SELLOS = ['nivel-facil', 'nivel-normal', 'nivel-dificil', 'nivel-leyenda', 'nivel-consuelo', 'nivel-reciclaje']
MARCAS = ['galon', 'estrella', 'estrella-vacia', 'veterano', 'canterano', 'balon']
RAREZAS = ['rareza-bronce', 'rareza-plata', 'rareza-oro', 'rareza-leyenda']
LADO = 160          # se pintan a 12-56 px css
MAGENTA = np.array([255.0, 0.0, 255.0])


def quitar_magenta(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # «Magentez»: rojo y azul altos y verde bajo
    d = np.minimum(r, b) - g
    fondo = d > 150
    # Fondo = lo unido al borde de la celda y los huecos cerrados de magenta puro (entre las asas del trofeo:
    # magentez media ~240). Las gemas rosas y moradas de la corona (magentez media 130-150) no se tocan.
    etiquetas, n = ndimage.label(fondo)
    borde = set(np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]]))) - {0}
    medias = ndimage.mean(d, etiquetas, range(1, n + 1))
    huecos = {i + 1 for i, m in enumerate(medias) if m > 220}
    fondo = np.isin(etiquetas, list(borde | huecos))
    # Borde suave: los píxeles junto al fondo con algo de magenta se vuelven semitransparentes
    cerca = ndimage.binary_dilation(fondo, iterations=3) & ~fondo
    alfa = np.ones_like(d)
    alfa[fondo] = 0
    mezcla = np.clip(1 - (d - 20) / 130, 0, 1)
    alfa[cerca] = np.minimum(alfa[cerca], mezcla[cerca])
    # Separar el color de verdad del magenta en los píxeles mezclados: C = (P − (1 − α)·M) / α
    al = np.clip(alfa, 1e-3, 1)[..., None]
    limpio = np.clip((a - (1 - al) * MAGENTA) / al, 0, 255)
    rgb = np.where((alfa < 1)[..., None], limpio, a)
    return Image.fromarray(np.dstack([rgb, alfa * 255]).clip(0, 255).astype(np.uint8), 'RGBA')


def recortar_cuadrado(im):
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    pieza = im.crop((x0, y0, x1, y1))
    lado = max(pieza.size)
    lienzo = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    lienzo.paste(pieza, ((lado - pieza.width) // 2, (lado - pieza.height) // 2))
    return lienzo.resize((LADO, LADO), Image.LANCZOS)


def hoja(ruta, nombres, columnas, filas):
    im = Image.open(ruta).convert('RGB')
    w, h = im.width / columnas, im.height / filas
    for i, nombre in enumerate(nombres):
        c, f = i % columnas, i // columnas
        celda = im.crop((round(c * w), round(f * h), round((c + 1) * w), round((f + 1) * h)))
        pieza = recortar_cuadrado(quitar_magenta(celda))
        pieza.save(DESTINO / f'{nombre}.webp', 'WEBP', quality=90, method=6)
        print(nombre, (DESTINO / f'{nombre}.webp').stat().st_size, 'bytes')


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    DESTINO.mkdir(parents=True, exist_ok=True)
    hoja(sys.argv[1], SELLOS, 3, 2)
    hoja(sys.argv[2], MARCAS, 3, 2)
    hoja(sys.argv[3], RAREZAS, 2, 2)
