"""Ilustraciones de La Gaceta (21 dic): papel antiguo y las seis fotos de portada, sobre magenta.

Uso: python3 -I tools/preparar_gaceta.py <papel.png> <fotos.png>
Prompts en tools/prompts_gaceta.json. Escribe public/gaceta/papel.webp (transparente, para `border-image`) y
public/gaceta/<foto>.webp (tinta sobre crema, sin restos de magenta).
"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location('sellos', RAIZ / 'tools' / 'preparar_sellos.py')
_sellos = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_sellos)

FOTOS = ['celebra', 'lluvia', 'duelo', 'hundido', 'portero', 'equipo']  # 2 columnas x 3 filas
DESTINO = RAIZ / 'public' / 'gaceta'


def tramos(lleno):
    """Tramos seguidos de True de más de 100 px."""
    cortes = np.flatnonzero(np.diff(np.concatenate([[0], lleno.astype(int), [0]])))
    return [(a, b) for a, b in zip(cortes[::2], cortes[1::2]) if b - a > 100]


def main(papel, fotos):
    DESTINO.mkdir(parents=True, exist_ok=True)
    p = _sellos.quitar_magenta(Image.open(papel))
    p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    p.resize((720, round(720 * p.height / p.width)), Image.LANCZOS).save(DESTINO / 'papel.webp', quality=82, alpha_quality=90)

    im = Image.open(fotos).convert('RGB')
    a = np.asarray(im).astype(int)
    foto = np.minimum(a[..., 0], a[..., 2]) - a[..., 1] < 100
    columnas, filas = tramos(foto.mean(axis=0) > .5), tramos(foto.mean(axis=1) > .5)
    assert len(columnas) == 2 and len(filas) == 3, (columnas, filas)
    for i, nombre in enumerate(FOTOS):
        (x0, x1), (y0, y1) = columnas[i % 2], filas[i // 2]
        celda = im.crop((x0 + 4, y0 + 4, x1 - 4, y1 - 4))
        ImageOps.colorize(ImageOps.autocontrast(celda.convert('L'), cutoff=1), '#17130e', '#f6e2b8').save(DESTINO / f'{nombre}.webp', quality=80)


main(*sys.argv[1:3])
