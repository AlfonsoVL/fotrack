"""Rostros nuevos del retrato a partir de las seis caras ilustradas (sin dibujos nuevos).

Uso: python3 -I tools/rostros_variantes.py            (escribe public/jugadores/ y src/data/piezas-jugador.js)
     python3 -I tools/rostros_variantes.py <carpeta>  (solo las imágenes, en esa carpeta, para mirarlas)

Cada rostro de VARIANTES parte de una de las caras a-f y combina:
- piezas de otra cara (ojos con cejas, nariz o boca), fundidas sin costura en su sitio;
- deformaciones suaves: tamaño y separación de los ojos, ancho y largo de la nariz, ancho y grosor de la boca,
  sonrisa, anchura de pómulos y mandíbula, largo del mentón, tamaño de las orejas, cejas;
- cejas claras, ojos azules o verdes y sonrisa con dientes (con o sin hueco).
Son tipos de cara que recuerdan a un estilo de futbolista, nunca un retrato: no se usa ninguna foto.

Se trabaja con la luz de la cara (0-1), que se saca de la versión de piel 1 y se vuelve a pintar en los 6 tonos con
el mismo degradado que tools/piezas_jugador.py. El cráneo no se toca, así que el pelo encaja como en su cara de
partida; barba, gafas y orejas se recolocan con las medidas nuevas.
"""
import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve

RAIZ = Path(__file__).resolve().parent.parent
JUGADORES = RAIZ / 'public' / 'jugadores'
DATOS = RAIZ / 'src' / 'data' / 'piezas-jugador.js'
K = 2          # se trabaja al doble del lienzo de los archivos (512)
N = 512 * K
CX = 257.0     # eje de la cara
OJO = 41.5     # distancia de cada ojo al eje

# Mismos degradados que PIELES en tools/piezas_jugador.py
PIELES = [
    [(40, 22, 16), (170, 120, 95), (242, 205, 180), (255, 240, 228)],
    [(36, 20, 14), (160, 105, 75), (231, 185, 149), (252, 226, 205)],
    [(30, 16, 10), (137, 86, 56), (198, 138, 90), (240, 196, 155)],
    [(26, 14, 9), (116, 69, 47), (169, 109, 69), (222, 168, 124)],
    [(18, 10, 7), (76, 43, 33), (117, 69, 47), (176, 124, 95)],
    [(12, 7, 5), (46, 29, 26), (77, 48, 40), (140, 100, 82)],
]
POS = [0, 0.35, 0.7, 1.0]
IRIS = {'azul': (112, 150, 186), 'verde': (124, 148, 112), 'miel': (150, 100, 56)}

# Medidas de las caras de partida en el lienzo de 512: cejas, ojos, base de la nariz, línea de la boca y barbilla
MEDIDAS = {
    'a': dict(ceja=135, ojo=152, nariz=192, boca=227, barbilla=287),
    'b': dict(ceja=133, ojo=153, nariz=193, boca=223, barbilla=283),
    'c': dict(ceja=117, ojo=131, nariz=195, boca=223, barbilla=283),
    'd': dict(ceja=137, ojo=151, nariz=195, boca=226, barbilla=287),
    'e': dict(ceja=149, ojo=165, nariz=211, boca=248, barbilla=315),
    'f': dict(ceja=156, ojo=168, nariz=237, boca=261, barbilla=314),
}

VARIANTES = json.loads((RAIZ / 'tools' / 'rostros_variantes.json').read_text())['rostros']


def lum(rgb):
    return rgb @ np.array([0.3, 0.59, 0.11])


def cargar(cara):
    """Luz (0-1) y opacidad de una cara de partida."""
    im = Image.open(JUGADORES / f'rostro-{cara}-1.webp').convert('RGBA').resize((N, N), Image.BICUBIC)
    a = np.asarray(im).astype(np.float32)
    rampa = lum(np.array(PIELES[1], np.float32))
    return np.interp(lum(a[..., :3]), rampa, POS).astype(np.float32), a[..., 3] / 255


def mover(im, sx, sy, orden=1):
    return ndimage.map_coordinates(im, [sy, sx], order=orden, mode='nearest').astype(np.float32)


def fundir(base, pieza, mascara):
    """Mete `pieza` en `base` dentro de la máscara igualando los bordes (membrana: sin costura ni cambio de tono)."""
    paso = 4  # la diferencia que se reparte es muy suave: basta con resolverla a menos resolución
    m = mascara[::paso, ::paso]
    dif = ndimage.gaussian_filter(base - pieza, paso)[::paso, ::paso]
    ys, xs = np.nonzero(m)
    num = -np.ones(m.shape, int)
    num[ys, xs] = np.arange(len(ys))
    f, c, v, b = [], [], [], np.zeros(len(ys))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        j = num[ys + dy, xs + dx]
        dentro = j >= 0
        f.append(np.nonzero(dentro)[0]); c.append(j[dentro]); v.append(-np.ones(dentro.sum()))
        b[~dentro] += dif[ys + dy, xs + dx][~dentro]
    f.append(np.arange(len(ys))); c.append(np.arange(len(ys))); v.append(np.full(len(ys), 4.0))
    sol = spsolve(csr_matrix((np.concatenate(v), (np.concatenate(f), np.concatenate(c)))), b)
    d = dif.copy()
    d[ys, xs] = sol
    d = np.asarray(Image.fromarray(d.astype(np.float32)).resize((N, N), Image.BICUBIC))
    peso = np.clip(ndimage.gaussian_filter(ndimage.binary_erosion(mascara, iterations=2 * K).astype(np.float32), 1.5 * K), 0, 1)
    d = d * np.clip(pieza / 0.35, 0, 1)  # la tinta (cejas, pestañas, contornos) sigue igual de oscura
    return base * (1 - peso) + np.clip(pieza + d, 0, 1) * peso


def rejilla():
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / K
    return x, y


def trasplante(luz, m, parte, de):
    """Pone los ojos, la nariz o la boca de otra cara en el sitio de los de esta."""
    otra, _ = cargar(de)
    o = MEDIDAS[de]
    x, y = rejilla()
    clave = {'ojos': 'ojo', 'nariz': 'nariz', 'boca': 'boca'}[parte]
    pieza = mover(otra, x * K, (y - m[clave] + o[clave]) * K)
    if parte == 'ojos':
        alto = max(m['ojo'] - m['ceja'], o['ojo'] - o['ceja'])
        c, ry, rx, p = m['ojo'] - alto / 2 + 1, alto / 2 + 17, 88, 6
        m['ceja'] = m['ojo'] - (o['ojo'] - o['ceja'])
    elif parte == 'nariz':
        arriba = m['ojo'] + 4
        c, ry, rx, p = (arriba + m['nariz'] + 13) / 2, (m['nariz'] + 13 - arriba) / 2, 35, 4
    else:
        c, ry, rx, p = m['boca'] + 3, 19, 47, 4
    mascara = (np.abs((x - CX) / rx) ** p + np.abs((y - c) / ry) ** p) < 1
    return fundir(luz, pieza, mascara)


def deformar(v, m):
    """Desplazamiento (en píxeles de 512) de donde se lee cada punto, sumando todas las deformaciones pequeñas."""
    x, y = rejilla()
    ux, uy = np.zeros_like(x), np.zeros_like(y)

    def zona(cx, cy, rx, ry, sx=1.0, sy=1.0, dx=0.0, dy=0.0, giro=0.0):
        w = np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** 2)
        px, py = x - cx - dx, y - cy - dy
        ux[:] += w * (cx + px / sx - x)
        uy[:] += w * (cy + (py - giro * px) / sy - y)

    g = lambda k, d=1.0: v.get(k, d)
    for lado in (-1, 1):
        ex = CX + lado * OJO
        zona(ex, m['ojo'], 34, 15, g('ojo_ancho'), g('ojo_alto'), lado * g('ojos_separados', 0), g('ojo_dy', 0), lado * g('ojo_giro', 0))
        zona(ex, m['ceja'], 42, 11, 1, g('ceja_grosor'), 0, g('ceja_dy', 0), lado * g('ceja_giro', 0))
        zona(CX + lado * 98, m['ojo'] + 33, 22, 44, 1, g('oreja'), lado * g('oreja_fuera', 0), 0)
    zona(CX, m['nariz'] - 6, 40, 26, g('nariz_ancho'), 1, 0, g('nariz_dy', 0))
    zona(CX, (m['ojo'] + m['nariz']) / 2 - 8, 20, 22, g('puente'), 1)
    zona(CX, m['boca'], 58, 20, g('boca_ancho'), g('labios'), 0, g('boca_dy', 0))
    sonrisa = g('sonrisa', 0)  # comisuras hacia arriba
    if sonrisa:
        w = np.exp(-(((x - CX) / 62) ** 4 + ((y - m['boca']) / 20) ** 4))
        uy += w * sonrisa * np.clip(np.abs(x - CX) / 36, 0, 1.3) ** 2
    # Anchura por filas: pómulos y mandíbula. Fuera de la cara el efecto se apaga
    fuera = np.clip((150 - np.abs(x - CX)) / 50, 0, 1)
    for clave, cy, alto in (('pomulos', m['ojo'] + 35, 34), ('mandibula', m['boca'] + 22, 30)):
        s = g(clave)
        ux += np.exp(-((y - cy) / alto) ** 2) * fuera * (x - CX) * (1 / s - 1)
    s = g('barbilla_ancho')  # solo la punta del mentón
    ux += np.exp(-((y - m['barbilla'] + 8) / 17) ** 2 - ((x - CX) / 62) ** 4) * (x - CX) * (1 / s - 1)
    d = g('menton', 0)  # mentón más largo (o más corto, en negativo)
    if d:
        bajo = m['boca'] + 9
        w = np.where(y < m['barbilla'] + d, np.clip((y - bajo) / (m['barbilla'] + d - bajo), 0, 1), np.clip(1 - (y - m['barbilla'] - d) / 48, 0, 1))
        uy -= d * w
    return ux, uy


def sonrisa_dientes(luz, alfa, m, s):
    """Abre la boca por la línea de los labios y pinta los dientes de arriba. s = {ancho, alto, hueco?, palas?}"""
    x, y = rejilla()
    L, A = s['ancho'], s['alto']
    u = np.clip((x - CX) / L, -1, 1)
    linea = m['boca'] - 1 - 3.5 * np.abs(u) ** 2          # borde de abajo del labio de arriba
    abre = A * (1 - np.abs(u) ** 2.4)
    abajo = np.where(y > linea, np.where(y < linea + abre, y - linea, abre * np.clip(1 - (y - linea - abre) / 26, 0, 1)), 0)
    luz = mover(luz, x * K, (y - abajo) * K)
    ab = lambda b: np.clip(b * K + 0.5, 0, 1)              # borde suavizado
    boca = ab(y - linea) * ab(linea + abre - y) * (np.abs(x - CX) < L)
    alto_d = A * 0.8 * (1 - 0.75 * np.abs(u) ** 2.2)
    if s.get('palas'):  # las dos palas, más largas
        alto_d = np.where(np.abs(x - CX) < 9.5, np.minimum(alto_d + s['palas'], abre), alto_d)
    diente = ab(y - linea - 0.8) * ab(linea + alto_d - y) * (np.abs(u) < 0.93)
    sombra = 1 - 0.35 * np.abs(u) ** 2 - 0.22 * np.clip(1 - (y - linea) / 3, 0, 1)
    d = np.abs(x - CX)
    juntas = np.zeros_like(x)
    for p, f in ((0, 0.4), (9.5, 0.45), (17, 0.4), (23.5, 0.35), (29, 0.3)):
        juntas = np.maximum(juntas, f * np.clip(1.2 - np.abs(d - p), 0, 1))
    if s.get('hueco'):
        juntas = np.maximum(juntas, np.clip(s['hueco'] - d + 0.5, 0, 1))
    return luz, boca, diente * (1 - juntas), sombra


def pintar(v, ident, destino):
    m = dict(MEDIDAS[v['base']])
    luz, alfa = cargar(v['base'])
    for parte in ('ojos', 'boca', 'nariz'):
        if v.get(parte) and v[parte] != v['base']:
            luz = trasplante(luz, m, parte, v[parte])
    x, y = rejilla()
    # Iris y cejas se marcan antes de deformar, donde se sabe dónde están
    iris = np.zeros_like(x)
    fuente = v.get('ojos', v['base'])
    if v.get('iris'):
        for lado, ex in ((-1, 215), (1, 297.5)):
            ex += {'b': 0.5, 'c': 0, 'e': 0.5, 'f': 0.5}.get(fuente, 0)
            r = np.hypot(x - ex, y - m['ojo'])
            radio = 8 if fuente == 'b' else 6.6
            iris = np.maximum(iris, np.clip(radio - r, 0, 1) * np.clip(r - 2.6, 0, 1))
        iris *= np.clip((0.62 - luz) / 0.12, 0, 1) * np.clip(y - m['ojo'] + (5.5 if fuente == 'b' else 3.2), 0, 1)
    if v.get('cejas') == 'claras':
        w = np.exp(-(((np.abs(x - CX) - 42) / 46) ** 6 + ((y - m['ceja']) / 13) ** 6))
        w *= np.clip((m['ojo'] - (8 if fuente == 'b' else 5) - y) / 2, 0, 1)
        luz = luz + w * np.clip((0.40 - luz) / 0.2, 0, 1) * (0.31 - luz * 0.6)
    ux, uy = deformar(v, m)
    sx, sy = (x + ux) * K, (y + uy) * K
    luz, alfa, iris = mover(luz, sx, sy, 3), np.clip(mover(alfa, sx, sy), 0, 1), mover(iris, sx, sy)
    m['nariz'] += v.get('nariz_dy', 0); m['boca'] += v.get('boca_dy', 0); m['barbilla'] += v.get('menton', 0)
    boca = diente = sombra = None
    if v.get('dientes'):
        luz, boca, diente, sombra = sonrisa_dientes(luz, alfa, m, v['dientes'])
    luz = np.clip(luz, 0, 1)
    for i, rampa in enumerate(PIELES):
        r = np.array(rampa, np.float32)
        rgb = np.stack([np.interp(luz, POS, r[:, c]) for c in range(3)], -1)
        if v.get('iris'):
            color = np.array(IRIS[v['iris']], np.float32) * (0.72 + 0.5 * luz[..., None])
            rgb = rgb * (1 - 0.85 * iris[..., None]) + color * 0.85 * iris[..., None]
        if boca is not None:
            rgb = rgb * (1 - boca[..., None]) + np.array((58, 20, 20), np.float32) * boca[..., None]
            blanco = np.array((250, 244, 234), np.float32) * (sombra * (1 - 0.03 * i))[..., None]
            rgb = rgb * (1 - diente[..., None]) + blanco * diente[..., None]
        im = Image.fromarray(np.clip(np.dstack([rgb, alfa * 255]), 0, 255).astype(np.uint8), 'RGBA')
        im.resize((512, 512), Image.LANCZOS).save(destino / f'rostro-{ident}-{i}.webp', 'WEBP', quality=86, method=4)
    return m


def barbilla(m):
    """Encaje vertical de las barbas (dibujadas sobre la cara a), como medir_barbillas en piezas_jugador.py."""
    xa = np.array([MEDIDAS['a'][k] for k in ('nariz', 'boca', 'barbilla')], float)
    y = np.array([m[k] for k in ('nariz', 'boca', 'barbilla')], float)
    s = ((xa - xa.mean()) * (y - y.mean())).sum() / ((xa - xa.mean()) ** 2).sum()
    return {'escala': round(float(s), 3), 'dy': round(float((y.mean() - s * xa.mean()) / 512 * 100), 2)}


def main():
    prueba = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    destino = prueba or JUGADORES
    destino.mkdir(parents=True, exist_ok=True)
    texto = DATOS.read_text()
    piezas = json.loads(re.search(r'PIEZAS = (\{.*\});', texto).group(1))
    with ProcessPoolExecutor() as grupo:
        medidas = list(grupo.map(pintar, VARIANTES.values(), VARIANTES, [destino] * len(VARIANTES)))
    for (ident, v), m in zip(VARIANTES.items(), medidas):
        base = v['base']
        piezas['craneo'][ident] = piezas['craneo'][base]
        piezas['orejas'][ident] = piezas['orejas'][base]
        piezas['gafas'][ident] = {**piezas['gafas'][base], 'dy': round(piezas['gafas'][base]['dy'] + v.get('ojo_dy', 0) / 5.12, 2)}
        piezas['barbilla'][ident] = barbilla(m)
    piezas['rostros'] = [*MEDIDAS, *VARIANTES, *[r for r in piezas['rostros'] if r not in MEDIDAS and r not in VARIANTES]]  # las dibujadas se quedan
    if not prueba:
        nuevo = json.dumps(piezas, ensure_ascii=False)
        DATOS.write_text(re.sub(r'PIEZAS = \{.*\};', lambda _: f'PIEZAS = {nuevo};', texto))
    print(len(VARIANTES), 'rostros')


if __name__ == '__main__':
    main()
