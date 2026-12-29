#!/usr/bin/env python3
"""Iconos recortados del tablero de la previa y el directo (24 dic, diseño del usuario).
Uso: python3 -I tools/recortar_iconos_tablero.py <tablero-previa.png> <tablero-ficha.png>
Recorta cada icono de los tableros (fondo azul noche), quita el fondo unido al borde y lo escribe en public/iconos/ a 192 px.
De la nube de lluvia salen también las de frío y viento; el sol y el calor se dibujan aquí."""
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SALIDA = Path(__file__).resolve().parent.parent / 'public' / 'iconos'
TAM = 192
CAJAS = {'estadio': (58, 676, 144, 730), 'clima-lluvia': (174, 676, 244, 734), 'grada': (288, 674, 358, 722),
         'bota': (718, 416, 772, 460), 'corner': (868, 414, 912, 466)}
CAJAS_FICHA = {'guante': (814, 201, 868, 252), 'cambio': (821, 389, 868, 440), 'tarjeta-amarilla': (314, 821, 358, 871)}


def recortar(im, caja):
    x = im.crop(caja)
    x = x.resize((x.width * 6, x.height * 6), Image.LANCZOS)
    a = np.asarray(x).astype(np.float32)
    fondo = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), axis=0)
    dist = np.sqrt(((a - fondo) ** 2).sum(2))
    marcas, _ = ndimage.label(dist < 62)
    borde = set(np.unique(np.concatenate([marcas[0], marcas[-1], marcas[:, 0], marcas[:, -1]]))) - {0}
    fuera = np.isin(marcas, list(borde))
    alfa = ndimage.gaussian_filter((~fuera).astype(np.float32), 2.2)
    trozos, n = ndimage.label(alfa > 0.5)
    pesos = ndimage.sum(alfa > 0.5, trozos, range(1, n + 1))
    vale = np.isin(trozos, [i + 1 for i, p in enumerate(pesos) if p > 0.004 * alfa.size])
    alfa *= ndimage.binary_dilation(vale, iterations=4)
    sal = Image.fromarray(np.dstack([a.clip(0, 255), alfa * 255]).astype(np.uint8), 'RGBA')
    return cuadrar(sal.crop(Image.fromarray((alfa > 0.3).astype(np.uint8) * 255).getbbox()))


def cuadrar(x):
    lado = round(max(x.size) * 1.06)
    c = Image.new('RGBA', (lado, lado))
    c.paste(x, ((lado - x.width) // 2, (lado - x.height) // 2))
    return c.resize((TAM, TAM), Image.LANCZOS)


def lienzo():
    im = Image.new('RGBA', (TAM * 4, TAM * 4))
    return im, ImageDraw.Draw(im)


def sol(centro, borde, rayo):
    im, d = lienzo()
    m = TAM * 2
    for i in range(12):
        t = i * math.pi / 6
        ancho = 0.11
        pts = [(m + r * math.cos(t + k), m + r * math.sin(t + k)) for r, k in ((235, -ancho), (350 if i % 2 else 310, 0), (235, ancho))]
        d.polygon(pts, fill=rayo)
    d.ellipse((m - 205, m - 205, m + 205, m + 205), fill=borde)
    d.ellipse((m - 180, m - 180, m + 180, m + 180), fill=centro)
    d.ellipse((m - 120, m - 135, m + 20, m - 20), fill=(255, 255, 255, 90))
    return im.resize((TAM, TAM), Image.LANCZOS)


def nube(lluvia):
    """La nube del tablero sin gotas (lo que queda por encima de su base)."""
    a = np.asarray(lluvia).copy()
    trozos, n = ndimage.label(a[..., 3] > 90)
    mayor = 1 + int(np.argmax(ndimage.sum(np.ones_like(trozos), trozos, range(1, n + 1))))
    a[..., 3] = np.where(ndimage.binary_dilation(trozos == mayor, iterations=2), a[..., 3], 0)
    corte = int(TAM * 0.635)  # la gota pegada a la base
    a[corte:, :, 3] = 0
    return Image.fromarray(a, 'RGBA')


def frio(base):
    im, d = lienzo()
    for cx, cy, r in ((250, 640, 62), (400, 690, 62), (550, 640, 62)):
        for i in range(6):
            t = i * math.pi / 3 + math.pi / 6
            x, y = cx + r * math.cos(t), cy + r * math.sin(t)
            d.line((cx, cy, x, y), fill=(190, 232, 255, 255), width=17)
            d.ellipse((x - 13, y - 13, x + 13, y + 13), fill=(255, 255, 255, 255))
    im = im.resize((TAM, TAM), Image.LANCZOS)
    im.alpha_composite(base)
    return im


def viento(base):
    im, d = lienzo()
    for y, x0, x1 in ((585, 130, 560), (655, 230, 660), (725, 160, 480)):
        d.line((x0, y, x1, y), fill=(142, 203, 255, 255), width=28)
        for x in (x0, x1):
            d.ellipse((x - 14, y - 14, x + 14, y + 14), fill=(142, 203, 255, 255))
        d.arc((x1 - 50, y - 86, x1 + 50, y + 14), -90, 90, fill=(142, 203, 255, 255), width=28)
    im = im.resize((TAM, TAM), Image.LANCZOS)
    im.alpha_composite(base)
    return im


def main():
    im = Image.open(sys.argv[1]).convert('RGB')
    hechos = {n: recortar(im, c) for n, c in CAJAS.items()}
    ficha = Image.open(sys.argv[2]).convert('RGB')
    hechos |= {n: recortar(ficha, c) for n, c in CAJAS_FICHA.items()}
    a = np.asarray(hechos['tarjeta-amarilla']).astype(np.float32)  # la roja, la misma teñida
    luz = a[..., :3].max(2, keepdims=True) / 255
    hechos['tarjeta-roja'] = Image.fromarray(np.dstack([luz * (239, 44, 58), a[..., 3]]).astype(np.uint8), 'RGBA')
    base = nube(hechos['clima-lluvia'])
    hechos['clima-frio'] = frio(base)
    hechos['clima-viento'] = viento(base)
    hechos['clima-despejado'] = sol((255, 211, 77, 255), (201, 122, 10, 255), (242, 182, 50, 255))
    hechos['clima-calor'] = sol((255, 138, 46, 255), (190, 40, 24, 255), (239, 59, 74, 255))
    for n, x in hechos.items():
        x.save(SALIDA / f'{n}.webp', quality=88, method=6)
        print(n, (SALIDA / f'{n}.webp').stat().st_size)


if __name__ == '__main__':
    main()
