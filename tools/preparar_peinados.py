"""Peinados nuevos del retrato (20 dic, «peinados míticos»): todas las imágenes vienen con la misma cabeza (con barba
gris, que no se quiere) y ya alineadas entre sí. La mediana de todas da la cabeza sin peinado propio: de ella salen la
barba, cejas, ojos y contornos de la cara, que se quitan; el pelo es lo gris (poco saturado) que queda. Se lleva al
lienzo de 512 de public/jugadores/ encajado con la cara a por cejas y ojos, como los accesorios
(tools/preparar_accesorios_2.py), y se escriben pelo-<x>.png (sombra para multiplicar + forma) y pelo-<x>-brillo.png.

  python3 -I tools/preparar_peinados.py <carpeta con pelo-*.png> public/jugadores [nombre …]

Hace falta scipy.
"""
import glob, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ENTRADA, OUT = sys.argv[1], sys.argv[2]
SOLO = set(sys.argv[3:])
N = 512
C_OUT = (255.5, 142.0)   # centro de cejas y ojos en la cara a
SEPARACION_A = 73.0      # separación de los dos grupos ceja+ojo en la cara a

def hsv(a):
    V = a.max(2); mn = a.min(2)
    return V, mn, V - mn

def verde(a):
    return (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) > 40

def medir(base):
    f = ~verde(base)
    m = (base.mean(2) < 60) & f
    alto = base.shape[0]; m[:int(alto * 0.2)] = False; m[int(alto * 0.5):] = False
    lab, n = ndimage.label(m)
    grupos = sorted(((len(yy), yy.mean(), xx.mean()) for k in range(1, n + 1) for yy, xx in [np.where(lab == k)]), reverse=True)[:2]
    (_, y1, x1), (_, y2, x2) = grupos
    return ((x1 + x2) / 2, (y1 + y2) / 2), SEPARACION_A / abs(x1 - x2)

def warp(arr, centro, s):
    cx, cy = centro
    chans = [np.array(Image.fromarray(arr[..., k].astype(np.float32), mode='F').transform(
        (N, N), Image.AFFINE, (1 / s, 0, cx - C_OUT[0] / s, 0, 1 / s, cy - C_OUT[1] / s), resample=Image.BICUBIC)) for k in range(arr.shape[2])]
    return np.clip(np.dstack(chans), 0, 255)

def guardar(arr, nombre):
    a = arr.astype(np.uint8); a[a[..., 3] == 0, :3] = 0
    Image.fromarray(a, 'RGBA').save(f'{OUT}/{nombre}', optimize=True)

def principal():
    fs = sorted(glob.glob(f'{ENTRADA}/pelo-*.png'))
    tam = [Image.open(f).size for f in fs]
    W, H = min(t[0] for t in tam), min(t[1] for t in tam)
    todas = {f.split('pelo-')[-1][:-4]: np.array(Image.open(f).convert('RGB').crop((0, 0, W, H))).astype(np.float32) for f in fs}
    base = np.median(np.stack(list(todas.values())), 0)
    centro, s = medir(base)
    ex, ey = centro; sep = SEPARACION_A / s  # en píxeles de la imagen
    print('centro', [round(v, 1) for v in centro], 'escala', round(s, 3))
    yy, xx = np.mgrid[0:H, 0:W]
    Vb, mnb, Sb = hsv(base)
    piel_b = (Sb > 90) & ~verde(base)
    gris_b = (Sb < 70) & ~verde(base)
    # Barba de la mediana: lo gris bajo la nariz y entre las orejas
    barba = gris_b & (yy > ey + 0.55 * sep) & (np.abs(xx - ex) < 1.05 * sep)
    barba = ndimage.binary_dilation(ndimage.binary_closing(barba, iterations=2), iterations=3)
    # Cejas, ojos y contornos de cara, orejas y cuello: lo oscuro de la mediana junto a su piel, por debajo de las cejas
    contorno = (Vb < 110) & ndimage.binary_dilation(piel_b, iterations=3) & (yy > ey - 0.35 * sep)
    contorno = ndimage.binary_dilation(contorno, iterations=1)
    quitar = barba | contorno
    for n, a in todas.items():
        if SOLO and n not in SOLO: continue
        V, mn, S = hsv(a)
        igual = np.abs(a - base).max(2) < 35  # lo de la mediana solo se quita donde este peinado no lo tapa
        pelo = np.clip((80 - S) / 40, 0, 1) * ~verde(a) * ~(quitar & igual)
        pelo *= (yy < H - 3)  # la camiseta es verde: ya queda fuera
        m = pelo > 0.5
        lab, k = ndimage.label(m)
        if k:
            sz = ndimage.sum(m, lab, range(1, k + 1))
            m = np.isin(lab, 1 + np.where(sz >= max(40, 0.04 * sz.max()))[0])
        # huecos pequeños dentro del pelo (entre rizos), rellenos
        lab2, k2 = ndimage.label(~m)
        if k2:
            sz2 = ndimage.sum(~m, lab2, range(1, k2 + 1))
            m = m | np.isin(lab2, 1 + np.where(sz2 < 25)[0])
        forma = np.maximum(pelo, m * 0.0) * ndimage.binary_dilation(m, iterations=1)
        forma = ndimage.gaussian_filter(forma, 0.5)
        lum = a.mean(2) / 255
        medio = np.percentile(lum[forma > 0.5], 60)
        sombra = np.clip(lum / max(medio, 1e-3), 0, 1) * 255
        brillo = np.clip((lum - medio) / max(1 - medio, 1e-3), 0, 1) * 0.75 * forma
        blanco = np.full(lum.shape, 255.0)
        guardar(warp(np.dstack([sombra, sombra, sombra, forma * 255]), centro, s), f'pelo-{n}.png')
        guardar(warp(np.dstack([blanco, blanco, blanco, brillo * 255]), centro, s), f'pelo-{n}-brillo.png')
        print(n)

principal()
