#!/usr/bin/env python3
"""Sobre de Navidad (23 dic): el sobre de siempre en rojo, con copos y nieve sobre el escudo.
Uso: python3 -I tools/sobre_navidad.py  → public/cromos/sobre-navidad.webp y public/iconos/sobre-navidad.webp"""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent / 'public'
E = 2  # se dibuja al doble y se reduce

base = Image.open(RAIZ / 'cromos/sobre.webp').convert('RGBA')
W, H = base.size
a = np.asarray(base).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
# Azul → rojo; el dorado (rojo > azul) no se toca. Mezcla suave para no dejar halos en los bordes
azul = np.clip((b - r) / 24, 0, 1)
rojo = np.stack([np.clip(b * 1.35 + 22, 0, 255), np.clip(r * 0.75 + g * 0.12, 0, 255), np.clip(r * 0.75 + g * 0.18, 0, 255)], -1)
a[..., :3] = a[..., :3] * (1 - azul[..., None]) + rojo * azul[..., None]
sobre = Image.fromarray(a.astype(np.uint8), 'RGBA')


def copo(d, x, y, radio, color, grosor):
    for k in range(6):
        ang = math.pi / 3 * k + math.pi / 6
        dx, dy = math.cos(ang), math.sin(ang)
        d.line([(x * E, y * E), ((x + dx * radio) * E, (y + dy * radio) * E)], fill=color, width=round(grosor * E))
        for t, largo in ((0.5, 0.32), (0.75, 0.22)):
            for s in (-1, 1):
                q = ang + s * math.pi / 3.4
                px, py = x + dx * radio * t, y + dy * radio * t
                d.line([(px * E, py * E), ((px + math.cos(q) * radio * largo) * E, (py + math.sin(q) * radio * largo) * E)], fill=color, width=round(grosor * E))


capa = Image.new('RGBA', (W * E, H * E), (255, 255, 255, 0))
d = ImageDraw.Draw(capa)
for x, y, radio, alfa in ((672, 178, 50, 235), (200, 800, 44, 220), (765, 640, 30, 190), (98, 560, 26, 180), (690, 1130, 40, 210),
                          (160, 1130, 30, 190), (330, 165, 24, 190), (720, 860, 22, 170), (90, 400, 20, 160), (800, 330, 22, 170), (250, 930, 18, 160)):
    copo(d, x, y, radio, (255, 255, 255, alfa), max(2.4, radio / 11))
azar = random.Random(25)
for _ in range(70):
    x, y, t = azar.uniform(60, 840), azar.uniform(130, 1230), azar.uniform(1.5, 4)
    dentro = 175 < x < 725 and 290 < y < 800
    if not dentro:
        d.ellipse([(x - t) * E, (y - t) * E, (x + t) * E, (y + t) * E], fill=(255, 255, 255, azar.randint(110, 210)))

# Nieve acumulada sobre el borde de arriba del escudo
borde = [(140, 300), (250, 276), (350, 246), (450, 204), (550, 246), (650, 276), (760, 300)]
nieve = Image.new('L', (W * E, H * E), 0)
n = ImageDraw.Draw(nieve)
for (x0, y0), (x1, y1) in zip(borde, borde[1:]):
    for i in range(24):
        t = i / 24
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        lado = min(1, (min(x - 140, 760 - x) + 14) / 60)
        radio = 17 * lado * (1 + 0.28 * math.sin(x / 19) + 0.16 * math.sin(x / 7.3))
        n.ellipse([(x - radio * 1.25) * E, (y - radio * 1.1) * E, (x + radio * 1.25) * E, (y + radio * 0.95) * E], fill=255)
for x, y, largo, ancho in ((205, 290, 34, 9), (300, 266, 26, 8), (395, 232, 32, 9), (505, 232, 24, 8), (590, 262, 36, 10), (690, 290, 26, 8)):
    n.rounded_rectangle([(x - ancho) * E, y * E, (x + ancho) * E, (y + largo) * E], radius=ancho * E, fill=255)
nieve = nieve.filter(ImageFilter.GaussianBlur(3 * E)).point(lambda v: max(0, min(255, (v - 105) * 6)))
sombra = ImageChops.offset(nieve, 0, 7 * E).filter(ImageFilter.GaussianBlur(5 * E)).point(lambda v: v * 5 // 10)
capa.alpha_composite(Image.merge('RGBA', [Image.new('L', capa.size, v) for v in (40, 0, 8)] + [sombra]))
# Volumen: blanco arriba y azulado abajo
luz = ImageChops.offset(nieve, 0, -7 * E).filter(ImageFilter.GaussianBlur(4 * E))
capa.paste(Image.composite(Image.new('RGB', capa.size, (255, 255, 255)), Image.new('RGB', capa.size, (176, 205, 236)), luz).convert('RGBA'), (0, 0), nieve)

capa = capa.resize((W, H), Image.LANCZOS)
capa.putalpha(ImageChops.multiply(capa.getchannel('A'), base.getchannel('A')))
sobre.alpha_composite(capa)
sobre.save(RAIZ / 'cromos/sobre-navidad.webp', quality=88, method=6)

# Icono de Premios y del inicio
alto = 250
mini = sobre.resize((round(W * alto / H), alto), Image.LANCZOS)
icono = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
icono.alpha_composite(mini, ((256 - mini.width) // 2, 3))
icono.save(RAIZ / 'iconos/sobre-navidad.webp', quality=88, method=6)
