"""Quita de los peinados los trazos de ceja de la cabeza sobre la que se dibujaron: con las caras nuevas, de cejas
más altas o más finas, se veían dobles. Uso: python3 -I tools/limpiar_cejas_pelo.py (se puede repetir)."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

CARPETA = Path(__file__).resolve().parent.parent / 'public' / 'jugadores'
for ruta in sorted(CARPETA.glob('pelo-*.png')):
    if ruta.stem.endswith('-brillo'):
        continue
    a = np.asarray(Image.open(ruta).convert('RGBA')).copy()
    zonas, n = ndimage.label(a[..., 3] > 12)
    fuera = np.zeros(zonas.shape, bool)
    mayor = np.argmax(np.bincount(zonas.ravel())[1:]) + 1
    for i, (y, x) in enumerate(ndimage.find_objects(zonas), 1):
        ceja = y.start >= 95 and y.stop <= 165 and x.start >= 172 and x.stop <= 342  # suelto en la frente
        if i != mayor and (ceja or ruta.stem == 'pelo-rapado'):
            fuera |= zonas == i
    if ruta.stem == 'pelo-media-luna':  # y el reflejo del cráneo pegado al triángulo
        fuera[:, :209] |= a[:, :209, 3] > 0
    if not fuera.any():
        continue
    fuera = ndimage.binary_dilation(fuera, iterations=2) & ((zonas != mayor) | fuera)
    brillo = ruta.with_name(f'{ruta.stem}-brillo.png')
    b = np.asarray(Image.open(brillo).convert('RGBA')).copy()
    a[fuera, 3] = 0
    b[fuera, 3] = 0
    Image.fromarray(a).save(ruta, optimize=True)
    Image.fromarray(b).save(brillo, optimize=True)
    print(ruta.stem, int(fuera.sum()))
