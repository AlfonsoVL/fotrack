"""Ilustraciones del sorteo de la copa (6 dic): quita el verde croma con transparencia parcial (el cristal del bombo
deja ver lo de detrás), quita el reflejo verde, recorta y guarda en public/sorteo/. Además mide el papel de la bola
abierta (dónde va el nombre del equipo) y lo escribe en src/data/sorteo-piezas.js.
Uso: python3 -I tools/preparar_sorteo.py <bombo-vacio.png> <bombo-lleno.png> <bola.png> <bola-abierta.png>"""
import sys, os, json
from PIL import Image
import numpy as np

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'public', 'sorteo')

def sin_verde(ruta):
    a = np.asarray(Image.open(ruta).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    exceso = g - np.maximum(r, b)              # cuánto verde de más tiene cada píxel
    alfa = 1 - np.clip((exceso - 18) / 150, 0, 1)
    # Quita el reflejo verde (el cristal y los bordes): el verde no puede pasar del mayor de los otros dos
    g2 = np.minimum(g, np.maximum(r, b) + 6)
    # Lo que se ve a través del cristal: aclara un poco para que no quede gris sucio
    rgb = np.stack([r, g2, b], -1)
    out = np.dstack([rgb, alfa * 255]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    caja = im.getchannel('A').point(lambda x: 255 if x > 20 else 0).getbbox()
    return im.crop(caja)

def guardar(im, nombre, ancho):
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(os.path.join(SALIDA, f'{nombre}.webp'), quality=88, method=6)
    return im

def main(vacio, lleno, bola, abierta):
    os.makedirs(SALIDA, exist_ok=True)
    tam = {}
    for ruta, nombre, ancho in [(vacio, 'bombo-vacio', 640), (lleno, 'bombo-lleno', 640), (bola, 'bola', 360), (abierta, 'bola-abierta', 480)]:
        im = guardar(sin_verde(ruta), nombre, ancho)
        tam[nombre] = [im.width, im.height]
    # Papel crema de la bola abierta: más rojo que azul (la bola es blanca neutra)
    im = np.asarray(Image.open(os.path.join(SALIDA, 'bola-abierta.webp')).convert('RGBA')).astype(int)
    crema = (im[..., 0] - im[..., 2] > 22) & (im[..., 0] > 200) & (im[..., 3] > 200)
    # Filas y columnas donde el papel ocupa más de la mitad (la bola tiene algún brillo cálido suelto)
    filas = np.where(crema.sum(1) > im.shape[1] * 0.5)[0]
    cols = np.where(crema[filas].mean(0) > 0.5)[0]
    pct = lambda v, t: round(float(v) / t * 100, 1)
    papel = {'x': pct(cols.min(), im.shape[1]), 'y': pct(filas.min(), im.shape[0]),
             'ancho': pct(cols.max() - cols.min(), im.shape[1]), 'alto': pct(filas.max() - filas.min(), im.shape[0])}
    with open(os.path.join(RAIZ, 'src', 'data', 'sorteo-piezas.js'), 'w') as f:
        f.write('// Generado por tools/preparar_sorteo.py: tamaños de las piezas y el papel de la bola abierta (en % de la imagen).\n')
        f.write(f'export const PIEZAS_SORTEO = {json.dumps({"tam": tam, "papel": papel}, ensure_ascii=False)};\n')
    print(tam, papel)

if __name__ == '__main__':
    main(*sys.argv[1:5])
