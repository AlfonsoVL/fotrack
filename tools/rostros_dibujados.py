"""Rostros del retrato dibujados aparte (fondo verde croma, prompts en tools/prompts_rostros.txt).

Uso: python3 -I tools/rostros_dibujados.py <carpeta con <nombre>.png> [<carpeta de prueba>]

A diferencia de tools/piezas_jugador.py, que busca el encaje por correlación con la cara a, aquí los rasgos de cada
dibujo están medidos a mano (RASGOS, en píxeles del original de 1254) y todos comparten encuadre:
- la cabeza se escala igual en todos y se deja con la coronilla a la misma altura;
- el cuello se estira y se ajusta fila a fila al de la cara a, porque las camisetas llevan su abertura;
- la luz se iguala a la de las caras a-f y se pinta con los mismos 6 degradados de piel. Los dientes, el blanco de
  los ojos, los iris azules y las cejas rubias conservan su color.
Escribe public/jugadores/rostro-<id>-<0..5>.webp y el encaje de pelo, barba, gafas y orejas en piezas-jugador.js.
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rostros_variantes import DATOS, JUGADORES, MEDIDAS, PIELES, POS, barbilla, cargar, lum  # noqa: E402

LADO = 1254                # lienzo de los dibujos
K = 2                      # se trabaja al doble del lienzo de los archivos (512)
N = 512 * K
CX, CX0 = 257.0, 627.0     # eje de la cara, en el archivo y en el dibujo
EX, EY = 0.3716, 0.355     # escala del dibujo al archivo
CORONILLA, CORONILLA0 = 28, 70
PICO, PICO0 = 443, 1190    # punta de la V del pecho

# id: (dibujo, ojos, base de la nariz, línea de la boca, barbilla)
RASGOS = {
    'r1': ('rubio', 440, 603, 683, 850),
    'r2': ('orejas', 433, 618, 675, 866),
    'r3': ('labios', 457, 600, 688, 880),
    'r4': ('veterano', 443, 602, 683, 855),
    'r5': ('rasgados', 452, 620, 692, 852),
    'r6': ('cejas', 452, 605, 680, 853),
    'r7': ('sonrisa', 412, 540, 620, 850),
    'r8': ('joven', 432, 557, 625, 810),
    'r9': ('nariz', 442, 645, 705, 857),
    'r10': ('picaro', 487, 680, 720, 888),
}


def a_archivo(y):
    return CORONILLA + (y - CORONILLA0) * EY


def figura(alfa):
    """Solo la cabeza y el cuello: fuera las líneas sueltas de la camiseta."""
    et, n = ndimage.label(ndimage.binary_opening(alfa > 0.5, iterations=5))
    mayor = et == 1 + np.argmax(ndimage.sum(alfa > 0.5, et, range(1, n + 1)))
    return alfa * ndimage.gaussian_filter(ndimage.binary_dilation(mayor, iterations=4).astype(np.float32), 1)


def bordes(alfa):
    """Borde izquierdo y derecho de cada fila (en px de 512, respecto al eje)."""
    m = alfa > 0.5
    izq = np.where(m.any(1), m.argmax(1), np.nan) / K - CX
    der = np.where(m.any(1), m.shape[1] - 1 - m[:, ::-1].argmax(1), np.nan) / K - CX
    return izq, der


def muestrear(canal, x, y):
    return ndimage.map_coordinates(canal, [y, x], order=1, mode='nearest')


def pintar(ident, carpeta, destino, luz_ref, borde_a):
    nombre, ojo, nariz, boca, ment = RASGOS[ident]
    im = Image.open(carpeta / f'{nombre}.png').convert('RGB')
    assert im.size == (LADO, LADO), im.size
    a = ndimage.gaussian_filter(np.asarray(im).astype(np.float32), (0.8, 0.8, 0))
    alfa = 1 - np.clip((a[..., 1] - np.maximum(a[..., 0], a[..., 2]) - 15) / 70, 0, 1)
    alfa = figura(alfa)
    a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]))  # sin reflejo verde en los bordes

    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / K
    fin = a_archivo(ment) + 6                          # de aquí para abajo, el cuello se estira hasta la V
    y0 = CORONILLA0 + (y - CORONILLA) / EY
    t = np.clip((y - fin) / (PICO - fin), 0, 1.2)
    yfin = CORONILLA0 + (fin - CORONILLA) / EY
    y0 = np.where(y > fin, yfin + t * (PICO0 - yfin), y0)
    x0 = CX0 + (x - CX) / EX
    previa = muestrear(alfa, x0, y0)
    izq, der = bordes(previa)
    # Cada mitad de cada fila del cuello, al ancho del de la cara a
    filas = np.arange(N) / K
    peso = np.clip((filas - (fin - 24)) / 40, 0, 1)
    peso = peso * peso * (3 - 2 * peso)
    fila = []
    for nuestro, suyo in ((izq, borde_a[0]), (der, borde_a[1])):
        r = np.where(np.abs(suyo) > 6, nuestro / suyo, np.nan)
        r = np.where(np.isfinite(r), r, 1)
        r = ndimage.gaussian_filter1d(np.clip(r, 0.6, 1.6), 3 * K)
        fila.append(1 + (r - 1) * peso)
    s = np.where(x < CX, fila[0][:, None], fila[1][:, None])
    x0 = CX0 + (x - CX) * s / EX

    alfa = np.clip(muestrear(alfa, x0, y0), 0, 1)
    rgb0 = np.stack([muestrear(a[..., c], x0, y0) for c in range(3)], -1)
    l0 = lum(rgb0) / 255
    # Misma luz que las caras a-f: sombra profunda, tono medio y brillo
    dentro = alfa > 0.9
    luz = np.interp(l0, np.percentile(l0[dentro], [1, 15, 50, 90, 99.7]), luz_ref).astype(np.float32)

    # Lo que no es piel conserva su color
    mx, mn = rgb0.max(-1), rgb0.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1)
    yo, yb = a_archivo(ojo), a_archivo(boca)
    ojos = (np.abs(y - yo) < 9) & (np.abs(np.abs(x - CX) - 39) < 24)
    boca_z = (np.abs(y - yb) < 17) & (np.abs(x - CX) < 48)
    claro = np.clip((0.44 - sat) / 0.08, 0, 1) * np.clip((l0 - 0.42) / 0.12, 0, 1)
    # Los dientes son lo claro de dentro de la boca; el dibujo los trae algo cálidos y en las pieles oscuras se perdían
    dientes = boca_z * np.clip((0.52 - sat) / 0.08, 0, 1) * np.clip((l0 - 0.5) / 0.12, 0, 1)
    dientes = dientes if nombre in ('sonrisa', 'orejas') else np.zeros_like(dientes)
    rgb0 = rgb0 + (np.array([238, 232, 222], np.float32) * np.clip(l0 / 0.85, 0, 1)[..., None] - rgb0) * dientes[..., None]
    propio = np.maximum(dientes, 0.45 * claro * ojos)
    propio = np.maximum(propio, ojos * np.clip((rgb0[..., 2] - rgb0[..., 0]) / 25, 0, 1))
    if nombre == 'rubio':
        ceja = (np.abs(y - a_archivo(395)) < 12) & (np.abs(np.abs(x - CX) - 40) < 38)
        rgb0 = np.where(ceja[..., None], rgb0 * 0.72 + mx[..., None] * 0.2, rgb0)  # menos naranjas
        propio = np.maximum(propio, 0.75 * ceja * np.clip((rgb0[..., 1] / np.maximum(rgb0[..., 0], 1) - 0.67) / 0.05, 0, 1) * (l0 > 0.5))
    propio = ndimage.gaussian_filter(propio.astype(np.float32), 0.6)[..., None]
    for i, rampa in enumerate(PIELES):
        r = np.array(rampa, np.float32)
        rgb = np.stack([np.interp(luz, POS, r[:, c]) for c in range(3)], -1)
        rgb = rgb * (1 - propio) + rgb0 * (1.06 - 0.03 * i) * propio
        sal = Image.fromarray(np.clip(np.dstack([rgb, alfa * 255]), 0, 255).astype(np.uint8), 'RGBA')
        sal.resize((512, 512), Image.LANCZOS).save(destino / f'rostro-{ident}-{i}.webp', 'WEBP', quality=86, method=4)
    m = dict(ojo=yo, nariz=a_archivo(nariz), boca=yb, barbilla=a_archivo(ment))
    return m, alfa


def medir(alfa):
    """Coronilla, ancho del cráneo, ancho de las orejas y altura del lóbulo (px de 512)."""
    izq, der = bordes(alfa)
    filas = np.nonzero((alfa > 0.5).sum(1) > 8 * K)[0]
    y = filas[0]
    f = y + 66 * K
    ancho = der - izq
    zona = ancho[f:f + 170 * K]
    oreja = np.nanmax(zona)
    lobulo = f + np.nonzero(zona > (oreja + ancho[f]) / 2)[0][-1]
    return dict(coronilla=y / K, izq=izq[f], der=der[f], oreja=oreja, lobulo=lobulo / K)


def main():
    carpeta = Path(sys.argv[1])
    prueba = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    destino = prueba or JUGADORES
    destino.mkdir(parents=True, exist_ok=True)
    ref = [cargar(c) for c in 'abcdef']
    luz_ref = np.mean([np.percentile(l[al > 0.9], [1, 15, 50, 90, 99.7]) for l, al in ref], 0)
    alfa_a = figura(ref[0][1])
    borde_a, ma = bordes(alfa_a), medir(alfa_a)
    texto = DATOS.read_text()
    piezas = json.loads(re.search(r'PIEZAS = (\{.*\});', texto).group(1))
    for ident in RASGOS:
        m, alfa = pintar(ident, carpeta, destino, luz_ref, borde_a)
        q = medir(alfa)
        esc = (q['der'] - q['izq']) / (ma['der'] - ma['izq'])
        pc = lambda v: round(float(v) / 5.12, 2)
        piezas['craneo'][ident] = {'escala': round(float(esc), 3), 'dx': pc((q['der'] + q['izq'] - ma['der'] - ma['izq']) / 2),
                                   'dy': pc(q['coronilla'] - ma['coronilla']), 'origen': 7.62}
        piezas['barbilla'][ident] = barbilla(m)
        o = 27.73 * 5.12
        piezas['gafas'][ident] = {'escala': round(float(esc), 3), 'dy': pc(m['ojo'] - o - (MEDIDAS['a']['ojo'] - o) * esc), 'origen': 27.73}
        eo, o = q['oreja'] / ma['oreja'], 37.11 * 5.12
        piezas['orejas'][ident] = {'escala': round(float(eo), 3), 'dy': pc(q['lobulo'] - o - (ma['lobulo'] - o) * eo), 'origen': 37.11}
        print(ident, RASGOS[ident][0], piezas['craneo'][ident], piezas['barbilla'][ident], piezas['gafas'][ident], piezas['orejas'][ident])
    piezas['rostros'] = [*[r for r in piezas['rostros'] if r not in RASGOS], *RASGOS]
    if not prueba:
        nuevo = json.dumps(piezas, ensure_ascii=False)
        DATOS.write_text(re.sub(r'PIEZAS = \{.*\};', lambda _: f'PIEZAS = {nuevo};', texto))


if __name__ == '__main__':
    main()
