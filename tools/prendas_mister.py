"""Prendas del entrenador (5 dic): traje y abrigo dibujados por código, en el mismo formato que las camisetas del
retrato (public/jugadores/camiseta-<x>-1|2|3.png = máscaras blancas de las tres zonas de color, camiseta-<x>.png =
sombra que se multiplica, camiseta-<x>-brillo.png = brillos). La silueta del cuerpo sale de la camiseta lisa, así
encajan con las caras y los hombros de siempre.

  traje:  1 = chaqueta (con solapas)  · 2 = camisa (cuello cerrado) · 3 = corbata
  abrigo: 1 = abrigo (cuello subido)  · 2 = bufanda                  · 3 = rayas de la bufanda

Uso: python3 -I tools/prendas_mister.py [carpeta]   (por defecto public/jugadores)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

K = 4  # se dibuja a 4× y se reduce: bordes suaves
N = 512
RAIZ = Path(__file__).resolve().parent.parent
CARPETA = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / 'public' / 'jugadores'


def alfa(nombre):
    return np.array(Image.open(CARPETA / nombre).convert('RGBA'))[..., 3]


def cuerpo():
    """Silueta de la camiseta lisa con el escote relleno (fila a fila, de su borde izquierdo al derecho)."""
    u = np.maximum.reduce([alfa(f'camiseta-lisa-{i}.png') for i in (1, 2, 3)])
    lleno = u.copy()
    for y in range(N):
        xs = np.where(u[y] > 100)[0]
        if len(xs):
            lleno[y, xs.min():xs.max() + 1] = np.maximum(lleno[y, xs.min():xs.max() + 1], 255)
    return Image.fromarray(lleno).resize((N * K, N * K), Image.LANCZOS)


def lienzo():
    return Image.new('L', (N * K, N * K), 0)


def poli(im, puntos, valor=255):
    ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in puntos], fill=valor)
    return im


def linea(im, puntos, ancho, valor):
    ImageDraw.Draw(im).line([(x * K, y * K) for x, y in puntos], fill=valor, width=int(ancho * K), joint='curve')
    return im


def circulo(im, x, y, r, valor):
    ImageDraw.Draw(im).ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill=valor)
    return im


def espejo(puntos):
    return [(N - x, y) for x, y in puntos]


def resta(a, b):
    return Image.fromarray(np.clip(np.array(a, dtype=np.int16) - np.array(b, dtype=np.int16), 0, 255).astype(np.uint8))


def interseca(a, b):
    return Image.fromarray(np.minimum(np.array(a), np.array(b)))


def une(*ims):
    return Image.fromarray(np.maximum.reduce([np.array(i) for i in ims]))


def guardar_mascara(im, nombre):
    a = im.resize((N, N), Image.LANCZOS)
    rgba = Image.new('RGBA', (N, N), (255, 255, 255, 0))
    rgba.putalpha(a)
    rgba.save(CARPETA / nombre, optimize=True)


def sombra_base(silueta):
    """Sombra de volumen: más oscuro hacia los lados y abajo (se multiplica sobre el color)."""
    w = N * K
    x = np.abs(np.arange(w) - w / 2) / (w / 2)
    y = np.arange(w) / w
    v = 255 - 70 * x[None, :] ** 2.4 - 25 * np.clip((y[:, None] - 0.86) / 0.14, 0, 1)
    return Image.fromarray(np.clip(v, 0, 255).astype(np.uint8)), silueta


def guardar_sombra(gris, silueta, nombre):
    g = gris.filter(ImageFilter.GaussianBlur(K * 0.8)).resize((N, N), Image.LANCZOS)
    a = silueta.resize((N, N), Image.LANCZOS)
    rgba = Image.merge('RGBA', (g, g, g, a))
    rgba.save(CARPETA / nombre, optimize=True)


def guardar_brillo(silueta, manchas, nombre):
    b = lienzo()
    for (x, y, rx, ry, v) in manchas:
        ImageDraw.Draw(b).ellipse([(x - rx) * K, (y - ry) * K, (x + rx) * K, (y + ry) * K], fill=v)
    b = interseca(b.filter(ImageFilter.GaussianBlur(K * 10)), silueta)
    rgba = Image.new('RGBA', (N, N), (255, 255, 255, 0))
    rgba.putalpha(b.resize((N, N), Image.LANCZOS))
    rgba.save(CARPETA / nombre, optimize=True)


def traje(base):
    # Abertura de la chaqueta: una V desde la base del cuello hasta abajo
    abertura = poli(lienzo(), [(186, 368), (326, 368), (276, 520), (236, 520)])
    # La piel del cuello que se ve por encima del cuello de la camisa
    piel = poli(lienzo(), [(150, 300), (362, 300), (330, 372), (300, 384), (256, 396), (212, 384), (182, 372)])
    camisa = resta(interseca(abertura, base), piel)
    alas = une(poli(lienzo(), [(194, 374), (256, 398), (230, 438), (214, 424)]), poli(lienzo(), espejo([(194, 374), (256, 398), (230, 438), (214, 424)])))
    camisa = une(camisa, alas)
    nudo = [(245, 398), (267, 398), (263, 420), (249, 420)]
    pala = [(249, 420), (263, 420), (274, 478), (256, 506), (238, 478)]
    corbata = une(poli(lienzo(), nudo), poli(lienzo(), pala))
    corbata = interseca(corbata, base)
    camisa = resta(camisa, corbata)
    chaqueta = resta(resta(base, abertura), piel)
    # Las alas del cuello de la camisa van por encima de la chaqueta
    chaqueta = resta(chaqueta, alas)
    guardar_mascara(chaqueta, 'camiseta-traje-1.png')
    guardar_mascara(camisa, 'camiseta-traje-2.png')
    guardar_mascara(corbata, 'camiseta-traje-3.png')

    silueta = une(chaqueta, camisa, corbata)
    gris, _ = sombra_base(silueta)
    # Solapas: un poco más oscuras, con su borde y la muesca
    for lado in (lambda p: p, espejo):
        solapa = lado([(186, 368), (236, 520), (214, 520), (176, 430), (166, 396), (178, 372)])
        poli(gris, solapa, 222)
        linea(gris, lado([(186, 368), (236, 520)]), 2.2, 120)
        linea(gris, lado([(178, 372), (166, 396), (176, 430), (214, 520)]), 1.8, 140)
        linea(gris, lado([(166, 396), (184, 404)]), 1.6, 140)  # muesca de la solapa
        linea(gris, lado([(194, 374), (214, 424), (230, 438), (256, 398)]), 1.6, 150)  # ala de la camisa
        linea(gris, lado([(92, 470), (110, 512)]), 2.0, 200)  # pliegue de la manga
        linea(gris, lado([(150, 468), (196, 470)]), 1.6, 175)  # bolsillo de pecho
    linea(gris, nudo + [nudo[0]], 1.6, 120)
    linea(gris, [(249, 420), (238, 478), (256, 506), (274, 478), (263, 420)], 1.6, 120)
    linea(gris, [(252, 424), (254, 470)], 2.4, 205)  # sombra central de la corbata
    guardar_sombra(gris, silueta, 'camiseta-traje.png')
    guardar_brillo(silueta, [(118, 400, 64, 18, 55), (394, 400, 64, 18, 55), (258, 452, 5, 26, 60)], 'camiseta-traje-brillo.png')


def abrigo(base):
    # Bufanda: vuelta alrededor de la base del cuello y una punta que cae por delante
    vuelta = [(186, 366), (326, 366), (334, 398), (300, 416), (256, 424), (212, 416), (178, 398)]
    punta = [(232, 404), (276, 404), (290, 512), (240, 512)]
    bufanda = interseca(une(poli(lienzo(), vuelta), poli(lienzo(), punta)), une(base, poli(lienzo(), vuelta)))
    rayas = lienzo()
    for y0 in (450, 472, 494):
        poli(rayas, [(226, y0), (296, y0), (297, y0 + 9), (225, y0 + 9)])
    rayas = interseca(rayas, poli(lienzo(), punta))
    bufanda = resta(bufanda, rayas)
    # Cuello del abrigo subido, a los lados de la bufanda
    cuello = une(poli(lienzo(), [(150, 392), (178, 352), (196, 366), (186, 400), (170, 420)]),
                 poli(lienzo(), espejo([(150, 392), (178, 352), (196, 366), (186, 400), (170, 420)])))
    piel = poli(lienzo(), [(150, 300), (362, 300), (326, 366), (186, 366)])
    abrigo_ = resta(resta(une(base, cuello), piel), une(bufanda, rayas))
    guardar_mascara(abrigo_, 'camiseta-abrigo-1.png')
    guardar_mascara(bufanda, 'camiseta-abrigo-2.png')
    guardar_mascara(rayas, 'camiseta-abrigo-3.png')

    silueta = une(abrigo_, bufanda, rayas)
    gris, _ = sombra_base(silueta)
    for lado in (lambda p: p, espejo):
        linea(gris, lado([(150, 392), (178, 352), (196, 366), (186, 400), (170, 420), (150, 392)]), 1.8, 135)  # cuello
        linea(gris, lado([(186, 400), (226, 512)]), 2.0, 140)  # borde de la solapa
        linea(gris, lado([(96, 466), (114, 512)]), 2.2, 195)  # pliegue de la manga
        circulo(gris, *lado([(206, 470)])[0], 5.5, 120)  # botones (cruzado)
        circulo(gris, *lado([(212, 502)])[0], 5.5, 120)
    linea(gris, vuelta + [vuelta[0]], 1.8, 150)
    linea(gris, [(232, 404), (240, 512)], 1.8, 150)
    linea(gris, [(276, 404), (290, 512)], 1.8, 150)
    linea(gris, [(212, 416), (256, 410), (300, 416)], 1.6, 185)  # pliegue de la vuelta
    for x in range(244, 290, 9):
        linea(gris, [(x, 506), (x + 1, 512)], 1.4, 170)  # flecos
    guardar_sombra(gris, silueta, 'camiseta-abrigo.png')
    guardar_brillo(silueta, [(116, 404, 64, 18, 50), (396, 404, 64, 18, 50), (256, 384, 36, 6, 60)], 'camiseta-abrigo-brillo.png')


if __name__ == '__main__':
    b = cuerpo()
    traje(b)
    abrigo(b)
    print('Hecho: camiseta-traje-* y camiseta-abrigo-* en', CARPETA)
