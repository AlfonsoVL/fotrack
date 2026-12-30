"""Prepara las ilustraciones de las medallas (3 dic 2026; prompts en tools/prompts_logros.json).

Uso: python3 -I tools/preparar_logros.py <carpeta> --hojas <h1> <h2> <h3> <h4> --marcos bronce=<a> plata=<b> oro=<c> leyenda=<d>
  - 4 marcos cuadrados (bronce, plata, oro, leyenda): se reconocen por el color del borde.
  - 4 hojas de 3×2 símbolos (1536×1024): se reconocen por el orden de HOJAS (se identifican por el icono
    de la primera celda, ver `firma`), o se pasan en orden con --hojas a b c d.
     python3 -I tools/preparar_logros.py --hojas8 <h1> <h2>   (30 dic: dos hojas de 4×2, prompts en tools/prompts_logros_2.txt;
     `asistencia` va montada en una medalla redonda de carrera, public/logros/carrera/carrera_asistencias_10.webp, y no se guarda suelta)
Quita el verde croma, recorta y escribe public/logros/marco-<grado>.webp, public/logros/<simbolo>.webp
y src/data/medallas-piezas.js (centro y radio del medallón de cada marco, en % del marco).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / 'public' / 'logros'
# Símbolos de cada hoja, en el orden del prompt (izquierda a derecha, arriba abajo)
HOJAS = {
    '1': ['porteria', 'cronometro', 'diana', 'hemeroteca', 'camiseta', 'calendario'],
    '2': ['corona', 'naipes', 'bota', 'copa', 'llama', 'rayo'],
    '3': ['cromos', 'sobre', 'cambio', 'manos', 'destello', 'medalla'],
    '4': ['escudo', 'pizarra', 'jugadores', 'banderin', 'luna', 'interrogacion'],
}
HOJAS8 = [
    ['tres-balones', 'bocina', 'muro', 'pases', 'copa-corona', 'birrete', 'pulpo', 'megafono'],
    ['cono', 'televisor', 'movil', 'contenedor', 'libros', 'asistencia', 'tarjeta', 'tirita'],
]
ANCHO_MARCO = 300   # px del marco (se pinta a ~90 px css: 3x)
LADO_SIMBOLO = 200


def quitar_verde(im):
    """Alfa por «verdor» (g muy por encima de r y b) con borde suave, y sin halo verde."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    verdor = g - np.maximum(r, b)
    alfa = np.clip((90 - verdor) / 50, 0, 1)          # verdor ≥ 90 → transparente; ≤ 40 → opaco
    g2 = np.minimum(g, np.maximum(r, b) + 12)          # quita el tinte verde de los bordes
    out = np.dstack([r, np.where(alfa < 1, g2, g), b, alfa * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def recortar(im, margen=4):
    caja = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    x0, y0, x1, y1 = caja
    return im.crop((max(0, x0 - margen), max(0, y0 - margen), min(im.width, x1 + margen), min(im.height, y1 + margen)))


def grado_de(im):
    """bronce / plata / oro / leyenda por el color medio de lo que no es verde ni el medallón."""
    a = np.asarray(im).astype(np.float32)
    op = a[..., 3] > 200
    rgb = a[..., :3][op]
    claro = rgb[rgb.mean(1) > 90]
    r, g, b = claro.mean(0)
    if b > g + 25 and r > g:
        return 'leyenda'
    if abs(r - b) < 25 and abs(r - g) < 25:
        return 'plata'
    return 'oro' if g / max(r, 1) > 0.72 else 'bronce'


def medallon(im):
    """Centro y radio del medallón oscuro en % del marco: la mancha oscura conexa que contiene el centro."""
    from scipy import ndimage
    a = np.asarray(im).astype(np.int16)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    oscuro = (al > 200) & (np.maximum(np.maximum(r, g), b) < 90) & (b >= r)
    etiquetas, _ = ndimage.label(oscuro)
    cy0, cx0 = im.height * 0.43, im.width * 0.5
    zona = etiquetas[int(cy0) - 10:int(cy0) + 10, int(cx0) - 10:int(cx0) + 10]
    valores, cuentas = np.unique(zona[zona > 0], return_counts=True)
    disco = etiquetas == valores[np.argmax(cuentas)]
    ys, xs = np.nonzero(disco)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    radio = (xs.max() - xs.min() + ys.max() - ys.min()) / 4
    return {'x': round(float(cx / im.width * 100), 2), 'y': round(float(cy / im.height * 100), 2),
            'r': round(float(radio / im.width * 100), 2)}


def simbolos(hoja, columnas, nombres):
    ancho, alto = hoja.width // columnas, hoja.height // 2
    for i, nombre in enumerate(nombres):
        x, y = (i % columnas) * ancho, (i // columnas) * alto
        im = recortar(hoja.crop((x, y, x + ancho, y + alto)), margen=2)
        lado = max(im.size)
        cuadro = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
        cuadro.paste(im, ((lado - im.width) // 2, (lado - im.height) // 2))
        cuadro.resize((LADO_SIMBOLO, LADO_SIMBOLO), Image.LANCZOS).save(DESTINO / f'{nombre}.webp', quality=88, method=6)


def main():
    if sys.argv[1] == '--hojas8':
        for p, nombres in zip(sys.argv[2:], HOJAS8):
            simbolos(quitar_verde(Image.open(p)), 4, nombres)
        return
    carpeta = Path(sys.argv[1])
    orden = None
    if '--hojas' in sys.argv:
        orden = []
        for x in sys.argv[sys.argv.index('--hojas') + 1:]:
            if x.startswith('--'):
                break
            orden.append(x)
    DESTINO.mkdir(parents=True, exist_ok=True)
    imagenes = sorted(p for p in carpeta.iterdir() if p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'))
    marcos = [p for p in imagenes if Image.open(p).size[0] == Image.open(p).size[1]]
    hojas = [p for p in imagenes if p not in marcos]
    datos = {}
    # --marcos bronce=a.png plata=b.png …: el grado a mano (la detección por color puede fallar con el tornasolado)
    a_mano = {}
    if '--marcos' in sys.argv:
        for x in sys.argv[sys.argv.index('--marcos') + 1:]:
            if '=' not in x:
                break
            k, v = x.split('=', 1)
            a_mano[carpeta / v] = k
        marcos = list(a_mano)
    for p in marcos:
        im = recortar(quitar_verde(Image.open(p)))
        grado = a_mano.get(p) or grado_de(im)
        im = im.resize((ANCHO_MARCO, round(im.height * ANCHO_MARCO / im.width)), Image.LANCZOS)
        datos[grado] = {**medallon(im), 'aspecto': round(im.width / im.height, 4)}
        im.save(DESTINO / f'marco-{grado}.webp', quality=88, method=6)
        print('marco', grado, p.name, im.size, datos[grado])
    if orden:
        hojas = [carpeta / n for n in orden]
    for clave, p in zip(sorted(HOJAS), hojas):
        hoja = quitar_verde(Image.open(p))
        simbolos(hoja, 3, HOJAS[clave])
        print('hoja', clave, p.name)
    js = RAIZ / 'src' / 'data' / 'medallas-piezas.js'
    js.write_text('// Generado con tools/preparar_logros.py: medallón de cada marco de medalla (centro y radio en % del marco).\n'
                  f'export const MARCOS_MEDALLA = {json.dumps(datos, ensure_ascii=False)};\n'
                  f'export const SIMBOLOS_MEDALLA = {json.dumps(sorted(n for v in HOJAS.values() for n in v))};\n')


if __name__ == '__main__':
    main()
