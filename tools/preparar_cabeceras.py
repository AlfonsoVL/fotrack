"""Cabeceras con imagen de Mi equipo (29 dic): recorta las ilustraciones de 1536x1024 a la franja apaisada (2,6:1).

Uso: python3 -I tools/preparar_cabeceras.py <equipo|entrenador|liga|fichajes> <imagen.png>
Escribe public/iconos/<nombre>-hero.webp. `ARRIBA` es dónde empieza la franja (en píxeles de 1536 de ancho): la placa
con el nombre tapa el tercio de abajo, así que lo importante tiene que quedar en los dos de arriba.
"""
import sys
from pathlib import Path

from PIL import Image

ARRIBA = {'equipo': 150, 'entrenador': 190, 'liga': 158, 'fichajes': 95}
ANCHO, ALTO, SALIDA = 1536, 590, (1280, 492)

nombre, origen = sys.argv[1:3]
im = Image.open(origen).convert('RGB')
im = im.resize((ANCHO, round(im.height * ANCHO / im.width)), Image.LANCZOS)
y = ARRIBA[nombre]
destino = Path(__file__).resolve().parent.parent / 'public' / 'iconos' / f'{nombre}-hero.webp'
im.crop((0, y, ANCHO, y + ALTO)).resize(SALIDA, Image.LANCZOS).save(destino, quality=78, method=6)
print(destino, destino.stat().st_size // 1024, 'KB')
