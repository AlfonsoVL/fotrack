"""Ilustraciones de La Gaceta (21 dic): papel antiguo y fotos de portada en hojas de 2 x 3 viñetas sobre magenta.

Uso: python3 -I tools/preparar_gaceta.py papel <papel.png>
     python3 -I tools/preparar_gaceta.py <hoja> <fotos.png>     (hoja: una de HOJAS)
Prompts en tools/prompts_gaceta.json. Escribe public/gaceta/papel.webp (transparente, para `border-image`) y
public/gaceta/<foto>.webp (tinta sobre crema, sin restos de magenta). La trama de puntos es lo que más pesa en WebP:
un desenfoque mínimo y 560 px de ancho las dejan en unos 20-35 KB sin que se note en el móvil.
"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location('sellos', RAIZ / 'tools' / 'preparar_sellos.py')
_sellos = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_sellos)

# Viñetas por filas, con el encuadre de las que no vienen apaisadas: (desde, alto) en tanto por uno del alto de la viñeta
HOJAS = {
    'base': [('celebra', None), ('lluvia', None), ('duelo', None), ('hundido', None), ('portero', None), ('equipo', None)],
    'partido': [('tarjeta', (.004, .66)), ('penalti', (.115, .75)), ('chilena', (.006, .66)),
                ('goleado', (.302, .66)), ('falta', (.014, .66)), ('rodillas', (.034, .66))],
    'ambiente': [('viento', (.18, .75)), ('frio', (.14, .66)), ('calor', (.03, .66)),
                 ('mister', (.06, .66)), ('aficion', (.3, .66)), ('farolillo', (.04, .78))],
    'variantes': [('puno', (0, .66)), ('charco', (.24, .7)), ('cabezazo', (.01, .66)),
                  ('poste', (.13, .8)), ('paradon', (.11, .66)), ('manteo', (.005, .7))],
}
ANCHO = 560
DESTINO = RAIZ / 'public' / 'gaceta'


def tramos(lleno):
    """Tramos seguidos de True de más de 100 px."""
    cortes = np.flatnonzero(np.diff(np.concatenate([[0], lleno.astype(int), [0]])))
    return [(a, b) for a, b in zip(cortes[::2], cortes[1::2]) if b - a > 100]


def papel(ruta):
    p = _sellos.quitar_magenta(Image.open(ruta))
    p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    p.resize((720, round(720 * p.height / p.width)), Image.LANCZOS).save(DESTINO / 'papel.webp', quality=55, alpha_quality=80, method=6)


def fotos(hoja, ruta):
    im = Image.open(ruta).convert('RGB')
    a = np.asarray(im).astype(int)
    foto = np.minimum(a[..., 0], a[..., 2]) - a[..., 1] < 100
    columnas, filas = tramos(foto.mean(axis=0) > .5), tramos(foto.mean(axis=1) > .5)
    assert len(columnas) == 2 and len(filas) == 3, (columnas, filas)
    for i, (nombre, encuadre) in enumerate(HOJAS[hoja]):
        (x0, x1), (y0, y1) = columnas[i % 2], filas[i // 2]
        if encuadre:
            alto = y1 - y0
            y0, y1 = y0 + round(encuadre[0] * alto), min(y1, y0 + round(sum(encuadre) * alto))
        celda = im.crop((x0 + 4, y0 + 4, x1 - 4, y1 - 4))
        celda = ImageOps.colorize(ImageOps.autocontrast(celda.convert('L'), cutoff=1), '#17130e', '#f6e2b8')
        if celda.width > ANCHO:
            celda = celda.resize((ANCHO, round(celda.height * ANCHO / celda.width)), Image.LANCZOS)
        celda.filter(ImageFilter.GaussianBlur(.5)).save(DESTINO / f'{nombre}.webp', quality=48, method=6)


DESTINO.mkdir(parents=True, exist_ok=True)
if sys.argv[1] == 'papel':
    papel(sys.argv[2])
else:
    fotos(*sys.argv[1:3])
