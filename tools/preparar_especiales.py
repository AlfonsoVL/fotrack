"""Prepara las ilustraciones de las habilidades especiales (5 dic 2026; prompts en tools/prompts_especiales.json).

Uso: python3 -I tools/preparar_especiales.py <placa.png> <hoja1.png> <hoja2.png> <hoja3.png> <hoja4.png>
  - placa: el hexágono dorado vacío (cualquier tamaño cuadrado, sobre verde croma).
  - hojas: 3×2 símbolos en gris sobre verde croma (1536×1024), en el orden de HOJAS.
Quita el verde, recorta y escribe public/especiales/placa.webp y public/especiales/<efecto>.webp.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / 'public' / 'especiales'
# Símbolos de cada hoja, en el orden del prompt (izquierda a derecha, arriba abajo). Los 4 últimos, de reserva.
HOJAS = [
    ['regate', 'velocidad', 'vision', 'llegada', 'disparo', 'remate'],
    ['cabeza', 'centro', 'falta', 'penalti', 'proteccion', 'muro'],
    ['recuperador', 'reflejos', 'parapenaltis', 'pies', 'resistencia', 'liderazgo'],
    ['decisivo', 'limpio', 'entrada', 'chilena', 'vaselina', 'pase_largo'],
]
ALTO_PLACA = 240     # se pinta a 24-80 px css
LADO_SIMBOLO = 192


def quitar_verde(im):
    """Alfa por «verdor» (g muy por encima de r y b) con borde suave, y sin halo verde."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    verdor = g - np.maximum(r, b)
    alfa = np.clip((90 - verdor) / 50, 0, 1)
    g2 = np.minimum(g, np.maximum(r, b) + 12)
    out = np.dstack([r, np.where(alfa < 1, g2, g), b, alfa * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def recortar(im, margen=2):
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return im.crop((max(0, x0 - margen), max(0, y0 - margen), min(im.width, x1 + margen), min(im.height, y1 + margen)))


def cuadrado(im, lado):
    """Centra en un lienzo cuadrado transparente y lo escala a `lado`."""
    n = max(im.width, im.height)
    lienzo = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    lienzo.paste(im, ((n - im.width) // 2, (n - im.height) // 2), im)
    return lienzo.resize((lado, lado), Image.LANCZOS)


def main():
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    DESTINO.mkdir(parents=True, exist_ok=True)
    placa = recortar(quitar_verde(Image.open(sys.argv[1])), 0)
    # Los destellos de las puntas sobresalen: la placa se mide por el oro, no por los brillos
    ancho = round(placa.width * ALTO_PLACA / placa.height)
    placa.resize((ancho, ALTO_PLACA), Image.LANCZOS).save(DESTINO / 'placa.webp', quality=90, method=6)
    print('placa', placa.size, '→', (ancho, ALTO_PLACA), f'proporción {placa.width / placa.height:.3f}')
    for ruta, nombres in zip(sys.argv[2:], HOJAS):
        hoja = Image.open(ruta).convert('RGB')
        celda_w, celda_h = hoja.width // 3, hoja.height // 2
        for i, nombre in enumerate(nombres):
            x, y = (i % 3) * celda_w, (i // 3) * celda_h
            simbolo = recortar(quitar_verde(hoja.crop((x + 8, y + 8, x + celda_w - 8, y + celda_h - 8))))
            cuadrado(simbolo, LADO_SIMBOLO).save(DESTINO / f'{nombre}.webp', quality=88, method=6)
            print(nombre, simbolo.size)


if __name__ == '__main__':
    main()
