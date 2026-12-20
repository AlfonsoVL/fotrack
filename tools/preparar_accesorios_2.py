"""Accesorios del retrato, tandas 2 y 3 (20 dic): cada tanda viene con la misma cabeza calva con barba en todas las
imágenes (tanda 2 en tiras de 217×759; tanda 3 en 345×434). La base es la mediana de todas (sin accesorio); cada
accesorio sale de lo que cambia respecto a ella y se lleva al lienzo de 512 de public/jugadores/ encajado con la cara a:
se mide en la base el centro de cejas y ojos y su separación (en la cara a, 255,5 / 142 y 73 px; en la tanda 2 salió
115,85 / 252,8 y escala 0,94, comprobada superponiendo la base con rostro-a).

  python3 -I tools/preparar_accesorios_2.py <carpeta con accesorio-*.png> public/jugadores [nombre …]

Gorro (y cascos) se tiñen por zonas (rojo → -1, azul → -2) con sombra y brillo; el cordón del silbato también (rojo → -1)
y el silbato va aparte con su color (-fijo.png). El resto, con su color. Hace falta scipy.
"""
import glob, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ENTRADA, OUT = sys.argv[1], sys.argv[2]
SOLO = set(sys.argv[3:])
N = 512
CENTRO, ESCALA, C_OUT = None, None, (255.5, 142.0)
SEPARACION_A = 73.0  # separación de los dos grupos ceja+ojo en la cara a
ANCHO = ALTO = None
# Medidas comprobadas a mano por tamaño de imagen (en las tiras de la tanda 2 la medición automática se lía con la barba)
MEDIDAS = {(217, 759): ((115.85, 252.8), 0.94)}
ESPEJO = {'aro'}
SIN_FILTRO_PIEL = {'tirita', 'cadena', 'cicatriz', 'pecas', 'lapiz', 'tatuaje'}  # la tirita de la ceja es color carne; el oro de la cadena se confunde con la piel
FILAS = {'aro': (318, 385)}  # solo los lóbulos
RATIO = {'aro': 0.3, 'pecas': 0.0, 'cicatriz': 0.4, 'pinganillo': 0.02}
PUNTOS = {'pecas': 40}  # solo manchas pequeñas (fuera labios, bigote y contornos)  # trozos que se quedan: los menores que esta parte del mayor fuera (los contornos de la cara)
FIJO = {'silbato'}  # lo que no se tiñe va aparte con su color (el silbato del cordón)
TINTE = {'gorro': ['rojo', 'azul'], 'cascos': ['rojo', 'azul'], 'silbato': ['rojo'],
         'bandana': ['rojo', 'azul'], 'boina': ['rojo', 'azul'], 'gorra-atras': ['rojo', 'azul'], 'sombrero': ['rojo', 'azul']}
# Caja (x0, y0, x1, y1) en la imagen original donde está cada accesorio (tanda 3: las cabezas no salen idénticas y lo de
# fuera de la caja es ruido). Los teñidos, solo por su color y dentro de su caja.
CAJAS = {'bandana': (0, 0, 345, 330), 'boina': (0, 0, 345, 175), 'gorra-atras': (0, 0, 345, 285), 'sombrero': (0, 0, 345, 195),
         'cicatriz': (108, 70, 165, 145), 'lapiz': (45, 40, 125, 170), 'pecas': (55, 135, 285, 192), 'piercing': (232, 98, 272, 138),
         'pinganillo': (38, 145, 155, 295), 'tatuaje': (70, 265, 165, 375)}
SOLO_COLOR = {'bandana', 'boina', 'gorra-atras', 'sombrero'}
UMBRAL = {'pecas': 14, 'cicatriz': 22}  # diferencia mínima con la base (las sutiles, más baja)

def cargar(n):
    return np.array(Image.open(f'{ENTRADA}/accesorio-{n}.png').convert('RGB').crop((0, 0, ANCHO, ALTO))).astype(np.float32)

def mover(a, s, dx, dy):
    cx, cy = a.shape[1] / 2, a.shape[0] / 2
    return np.dstack([np.array(Image.fromarray(a[..., k], mode='F').transform((a.shape[1], a.shape[0]), Image.AFFINE,
        (1 / s, 0, cx - (cx + dx) / s, 0, 1 / s, cy - (cy + dy) / s), resample=Image.BICUBIC)) for k in range(3)])

def alinear(a, base):
    # Búsqueda de escala y desplazamiento con la imagen en gris (más rápido) y luego se mueve la de color
    h, w = base.shape[:2]; reg = (slice(int(h * 0.25), int(h * 0.75), 2), slice(int(w * 0.2), int(w * 0.8), 2))
    ga, gb = a.mean(2, keepdims=True), base.mean(2)
    def err(s, dx, dy): return np.median(np.abs(mover1(ga, s, dx, dy) - gb)[reg])
    mejor = min((err(s, dx, dy), s, dx, dy) for s in np.arange(0.97, 1.035, 0.01) for dx in range(-8, 9, 2) for dy in range(-8, 9, 2))
    _, s, dx, dy = mejor
    mejor = min((err(s, dx + i, dy + k), s, dx + i, dy + k) for i in (-1, 0, 1) for k in (-1, 0, 1))
    return mover(a, *mejor[1:])

def mover1(g, s, dx, dy):
    cx, cy = g.shape[1] / 2, g.shape[0] / 2
    return np.array(Image.fromarray(g[..., 0], mode='F').transform((g.shape[1], g.shape[0]), Image.AFFINE,
        (1 / s, 0, cx - (cx + dx) / s, 0, 1 / s, cy - (cy + dy) / s), resample=Image.BILINEAR))

def medir(base):
    # Los dos grupos oscuros de ceja + ojo en la base: su punto medio y su separación
    f = ~((base[..., 1] - np.maximum(base[..., 0], base[..., 2])) > 60)
    m = (base.mean(2) < 60) & f
    alto = base.shape[0]; m[:int(alto * 0.15)] = False; m[int(alto * 0.55):] = False
    lab, n = ndimage.label(m)
    grupos = sorted(((len(yy), yy.mean(), xx.mean()) for k in range(1, n + 1) for yy, xx in [np.where(lab == k)]), reverse=True)[:2]
    (_, y1, x1), (_, y2, x2) = grupos
    return ((x1 + x2) / 2, (y1 + y2) / 2), SEPARACION_A / abs(x1 - x2)

def warp(arr):
    (cx, cy), s = CENTRO, ESCALA
    chans = [np.array(Image.fromarray(arr[..., k].astype(np.float32), mode='F').transform(
        (N, N), Image.AFFINE, (1 / s, 0, cx - C_OUT[0] / s, 0, 1 / s, cy - C_OUT[1] / s), resample=Image.BICUBIC)) for k in range(arr.shape[2])]
    return np.clip(np.dstack(chans), 0, 255)

def guardar(arr, nombre):
    a = np.clip(warp(arr), 0, 255).astype(np.uint8)
    a[a[..., 3] == 0, :3] = 0
    Image.fromarray(a, 'RGBA').save(f'{OUT}/{nombre}', optimize=True)

def limpiar(m, minimo, ratio=0.04):
    lab, n = ndimage.label(m)
    if not n: return m
    sz = ndimage.sum(m, lab, range(1, n + 1))
    return np.isin(lab, 1 + np.where(sz >= max(minimo, ratio * sz.max()))[0])

def zonas_color(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    V = a.max(2); mn = a.min(2); S = (V - mn) / np.maximum(V, 1)
    H = np.where(V == r, ((g - b) / np.maximum(V - mn, 1e-3)) % 6, 3) * 60
    rojo = ((H < 12) | (H > 340)) & (S > 0.55) & (V > 90)  # la piel anda por 20-35°
    return {'rojo': rojo, 'azul': (b > 100) & (b - r > 50) & (b - g > 40)}

def principal():
    global CENTRO, ESCALA, ANCHO, ALTO
    fs = sorted(glob.glob(f'{ENTRADA}/accesorio-*.png'))
    nombres = [f.split('accesorio-')[1][:-4] for f in fs]
    tam = [Image.open(f).size for f in fs]
    ANCHO, ALTO = min(t[0] for t in tam), min(t[1] for t in tam)
    todas = {n: cargar(n) for n in nombres}
    base = np.median(np.stack(list(todas.values())), 0)
    if (ANCHO, ALTO) not in MEDIDAS:  # tanda 3: cada cabeza sale algo movida; se alinea con la mediana y se repite
        for _ in range(2):
            todas = {n: alinear(a, base) for n, a in todas.items()}
            base = np.median(np.stack(list(todas.values())), 0)
    CENTRO, ESCALA = MEDIDAS.get((ANCHO, ALTO)) or medir(base)
    print('centro', [round(v, 1) for v in CENTRO], 'escala', round(ESCALA, 3))
    for n, a in todas.items():
        if SOLO and n not in SOLO: continue
        d = np.abs(a - base).max(2)
        verde = (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) > 60
        verdoso = (a[..., 1] - np.maximum(a[..., 0], a[..., 2])) > 12  # la camiseta verde por los huecos (cadena)
        borde = np.zeros(d.shape, bool); borde[:, :8] = borde[:, -8:] = True  # el filo de la tira
        u = UMBRAL.get(n, 40)
        caja = np.ones(d.shape, bool)
        if n in CAJAS: caja[:] = False; x0, y0, x1, y1 = CAJAS[n]; caja[y0:y1, x0:x1] = True
        borde = borde | ~caja
        if n in SOLO_COLOR:
            zc0 = zonas_color(a); d = np.where(np.any([zc0[z] for z in TINTE[n]], 0), 255.0, 0.0)
            d = np.where(ndimage.binary_closing(d > 0, iterations=3), 255.0, 0.0)
        m = limpiar((d > u) & ~verde & ~borde, 4 if n in UMBRAL else 20, RATIO.get(n, 0.15))
        if n in PUNTOS:
            lab, k = ndimage.label(m); sz = ndimage.sum(m, lab, range(1, k + 1))
            m = np.isin(lab, 1 + np.where((sz >= 3) & (sz <= PUNTOS[n]))[0])
        m = ndimage.binary_closing(m, iterations=2) & ~verde
        m = ndimage.binary_fill_holes(m) & ~verde
        alfa = np.clip((d - min(18, u - 6)) / (30 if n not in UMBRAL else 16), 0, 1) * ndimage.binary_dilation(m, iterations=1) * ~borde
        alfa = np.maximum(alfa, m * 1.0) if n in TINTE else alfa
        alfa = ndimage.gaussian_filter(alfa, 0.5)
        # quitar el verde que se cuela en los bordes
        g = a[..., 1]; mx = np.maximum(a[..., 0], a[..., 2]); a = a.copy(); a[..., 1] = np.minimum(g, mx + 10)
        if n not in TINTE:
            # la piel de la base no sale igual en todas las tiras: fuera lo que tenga color de piel clara
            r_, g_, b_ = a[..., 0], a[..., 1], a[..., 2]; V_ = a.max(2); S_ = (V_ - a.min(2)) / np.maximum(V_, 1)
            H_ = np.where(V_ == r_, ((g_ - b_) / np.maximum(V_ - a.min(2), 1e-3)) % 6, 3) * 60
            piel = (V_ > 165) & (H_ > 12) & (H_ < 38) & (S_ > 0.3) & (S_ < 0.82)
            if n not in SIN_FILTRO_PIEL: alfa = alfa * ~verdoso
            if n not in SIN_FILTRO_PIEL: alfa = alfa * ~ndimage.binary_dilation(piel, iterations=1)
            elif n not in UMBRAL: alfa = alfa * limpiar(d > 55, 30, 0.1)
            if n in FILAS: fil = np.zeros(d.shape, bool); fil[FILAS[n][0]:FILAS[n][1]] = True; alfa = alfa * fil
            if n in ESPEJO:  # el otro lado se corta en el filo de la tira: se copia el izquierdo en espejo
                rgba = warp(np.dstack([a, alfa * 255]))
                izq = rgba[:, :int(C_OUT[0])]
                der = izq[:, ::-1]
                rgba[:, N - der.shape[1]:] = np.where(der[..., 3:] > rgba[:, N - der.shape[1]:, 3:], der, rgba[:, N - der.shape[1]:])
                o = np.clip(rgba, 0, 255).astype(np.uint8); o[o[..., 3] == 0, :3] = 0
                Image.fromarray(o, 'RGBA').save(f'{OUT}/accesorio-{n}.png', optimize=True); print(n, 'color + espejo'); continue
            guardar(np.dstack([a, alfa * 255]), f'accesorio-{n}.png'); print(n, 'color'); continue
        zc = zonas_color(a); V = a.max(2); mn = a.min(2)
        zon = [limpiar(zc[z] & m, 15) for z in TINTE[n]]
        teñido = np.any(zon, 0)
        teñido = ndimage.binary_fill_holes(ndimage.binary_closing(teñido, iterations=2)) & m
        cont = ndimage.binary_dilation(teñido, iterations=2) & ~teñido & (V < 90) & m
        total = teñido | cont
        dist = [ndimage.distance_transform_edt(~z) if z.any() else np.full(V.shape, 1e9) for z in zon]
        idx = np.argmin(np.dstack(dist), 2)
        at = ndimage.gaussian_filter(total.astype(float), 0.6)
        sombra = np.zeros(V.shape)
        for k, z in enumerate(zon):
            sel = total & (idx == k)
            med = np.percentile(V[z], 60) if z.any() else 200
            sombra[sel] = np.clip(V[sel] / med, 0, 1)
        brillo = np.clip((mn - 70) / 110, 0, 1) * 0.8 * total
        blanco = np.full(V.shape, 255.)
        for k in range(len(zon)):
            mk = ndimage.gaussian_filter((total & (idx == k)).astype(float), 0.6)
            guardar(np.dstack([blanco] * 3 + [mk * 255]), f'accesorio-{n}-{k + 1}.png')
        guardar(np.dstack([sombra * 255] * 3 + [at * 255]), f'accesorio-{n}.png')
        guardar(np.dstack([blanco] * 3 + [brillo * 255]), f'accesorio-{n}-brillo.png')
        fijo = alfa * ~ndimage.binary_dilation(total, iterations=1)
        if n in FIJO and fijo.max() > 0.5:
            guardar(np.dstack([a, fijo * 255]), f'accesorio-{n}-fijo.png'); print(n, 'tinte + fijo')
        else: print(n, 'tinte')

def tapa_pelo():
    # Lo que va en la cabeza tapa el pelo: máscara que esconde lo que queda por encima de su borde de abajo
    for n in TAPA:
        f = f'{OUT}/accesorio-{n}.png'
        try: a = np.asarray(Image.open(f))[..., 3] / 255.
        except FileNotFoundError: continue
        m = a > 0.5; mask = np.ones(a.shape)
        for x in range(N):
            ys = np.where(m[:230, x])[0]
            if len(ys): mask[:ys.max() - 3, x] = 0
        mask = ndimage.gaussian_filter(mask, 1.2)
        Image.fromarray(np.dstack([np.full((N, N, 3), 255, np.uint8), (mask * 255).astype(np.uint8)]), 'RGBA').save(f'{OUT}/accesorio-{n}-pelo.png', optimize=True)

TAPA = ['gorro', 'boina', 'sombrero', 'gorra-atras', 'bandana']
principal()
tapa_pelo()
