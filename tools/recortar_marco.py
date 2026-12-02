"""Prepara un marco de cromo generado por IA para el juego.

Uso: python3 -I tools/recortar_marco.py <plantilla.png> <rareza>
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
    DESTINO.mkdir(parents=True, exist_ok=True)
    marco.save(DESTINO / f'marco-{rareza}.webp', 'WEBP', quality=88, method=6)
    silueta(marco).save(DESTINO / f'silueta-{rareza}.png', optimize=True)
    transparente = (np.asarray(marco)[..., 3] == 0).mean()
    print(f'marco-{rareza}.webp y silueta-{rareza}.png ({transparente:.1%} transparente)')
