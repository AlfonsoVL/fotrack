"""Prepara las ilustraciones de la apertura del sobre (prompts en tools/prompts_sobre.json).

Uso: python3 -I tools/preparar_sobre.py <sobre.png> <reverso.png>

- sobre.png (1024×1536 sobre verde croma): quita el verde (con antiderrame en los bordes), recorta al sobre
  y lo deja en 2:3 con márgenes transparentes → public/cromos/sobre.webp
- reverso.png (1024×1536, a sangre) → public/cromos/reverso.webp
Imprime dónde queda el sobre para ajustar CORTE (línea de rasgado) y el sitio del logotipo en AbrirSobre.js.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SALIDA = Path(__file__).resolve().parent.parent / 'public' / 'cromos'


def sin_croma(rgb):
    a = rgb.astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    exceso = g - np.maximum(r, b)  # cuánto domina el verde
    alfa = np.clip(1 - (exceso - 40) / 90, 0, 1)  # verde puro → transparente; borde → semitransparente
    alfa[g < 120] = np.maximum(alfa[g < 120], 1)  # zonas oscuras nunca son fondo
    g2 = np.where(exceso > 0, np.maximum(r, b) + exceso * 0.15, g)  # antiderrame
    out = np.dstack([r, g2, b, alfa * 255]).clip(0, 255).astype(np.uint8)
    return out


def main(sobre, reverso):
    s = np.asarray(Image.open(sobre).convert('RGB'))
    rgba = sin_croma(s)
    ys, xs = np.where(rgba[..., 3] > 200)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    alto = y1 - y0
    ancho = round(alto * 2 / 3)
    lienzo = Image.new('RGBA', (ancho, alto), (0, 0, 0, 0))
    lienzo.paste(Image.fromarray(rgba[y0:y1, x0:x1]), ((ancho - (x1 - x0)) // 2, 0))
    lienzo.save(SALIDA / 'sobre.webp', quality=88, method=6)
    print(f'sobre: recorte x {x0}-{x1}, y {y0}-{y1} → {ancho}×{alto} (margen {(ancho - (x1 - x0)) // 2} px por lado)')
    print(f'  para pasar a %: y_rel = (y - {y0}) / {alto}; x_rel = (x - {x0} + {(ancho - (x1 - x0)) // 2}) / {ancho}')

    Image.open(reverso).convert('RGB').save(SALIDA / 'reverso.webp', quality=88, method=6)
    print('reverso: public/cromos/reverso.webp')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
