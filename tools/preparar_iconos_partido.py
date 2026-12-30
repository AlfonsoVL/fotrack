"""Prepara los iconos ilustrados del partido (6 dic 2026; prompt en tools/prompts_iconos_partido.json).

Uso: python3 -I tools/preparar_iconos_partido.py <hoja.png> [retos]
Con «retos», «vacias» o «tacticas», las hojas del 7 dic (ver HOJAS).
Hoja de 3×2 sobre magenta croma, en el orden de NOMBRES. Quita el magenta (como los sellos: el fondo unido al borde y
los huecos cerrados, como la anilla del silbato o el asa del botiquín), recorta y escribe public/iconos/<nombre>.webp.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np  # noqa: E402
import preparar_sellos as ps  # noqa: E402
from PIL import Image  # noqa: E402
from scipy import ndimage  # noqa: E402

NOMBRES = ['silbato', 'red', 'tarjetas', 'marcaje', 'lesion', 'pizarra']
RETOS = ['calendario', 'trayectoria', 'pista', 'ayuda', 'sobre', 'candado']
HOJAS = {'retos': RETOS,
         'vacias': ['ligas', 'fichajes', 'libreta', 'album', 'reciclaje', 'quiniela'],
         'tacticas': ['tac-presion', 'tac-posesion', 'tac-autobus', 'tac-contraataque', 'tac-equilibrada', 'racha'],
         'trofeos': ['trofeo-goleador', 'trofeo-defensa', 'trofeo-racha'],
         'extras': ['regalo', 'copa', 'diana'],
         'club': ['quimica', 'cronica', 'camiseta', 'corona', 'megafono', 'directo'],
         'avisos': ['destello', 'cronometro', 'campana', 'aviso', 'fallo', 'escudo'],
         'puestos': ['pos-portero', 'pos-central', 'pos-lateral', 'pos-pivote', 'pos-medio', 'pos-interior', 'pos-mediapunta', 'pos-extremo', 'pos-delantero'],
         'habilidades': ['hab-vestuario', 'hab-quimica', 'hab-ataque', 'hab-defensa', 'hab-contra', 'hab-cantera', 'hab-libreta', 'hab-fisico', 'hab-balon'],
         'gaceta': ['periodico', 'maquina-escribir'],
         'botones-liga': ['crear-liga', 'unirse-liga']}

CON_MARCO = {'botones-liga'}  # hojas que vienen con marco plateado y fondo azul: se quitan los dos


def quitar_marco(im):
    """Deja solo el dibujo: fuera el magenta, el marco y el fondo azul, que acaba en el contorno negro del dibujo."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    negro = ndimage.binary_closing(a.max(2) < 42, iterations=1)
    etiquetas, n = ndimage.label(~negro)
    indices = range(1, n + 1)
    r, g, b = (ndimage.median(a[..., i], etiquetas, indices) for i in range(3))
    zonas = ndimage.sum(~negro, etiquetas, indices)
    # Azul marino del fondo (también en los huecos de las asas); los gajos del balón son más grises
    azul = [i for i in indices if r[i - 1] < 14 and b[i - 1] > 52 and b[i - 1] - r[i - 1] > 45 and zonas[i - 1] > 60]
    fondo = np.isin(etiquetas, azul + [etiquetas[0, 0]])
    # Lo que queda: el dibujo y las líneas finas del marco; estas se van al abrir y al quedarse con la pieza mayor
    piezas, _ = ndimage.label(ndimage.binary_opening(~fondo, iterations=3))
    dibujo = piezas == np.bincount(piezas.ravel())[1:].argmax() + 1
    # Contorno de 9 px como mucho: las sombras oscuras del fondo se pegan a él y dejaban picos
    interior = ndimage.binary_opening(dibujo & (a.max(2) > 90), iterations=2)
    corto = dibujo & (ndimage.distance_transform_edt(~interior) < 10)
    dibujo &= ndimage.binary_fill_holes(corto)  # lo oscuro de dentro (los gajos del balón) se queda
    # Borde suave sobre el contorno negro, sin rastro de azul
    alfa = np.clip(ndimage.gaussian_filter(dibujo.astype(np.float32), 1.0) * 2 - 1, 0, 1)
    orilla = dibujo & ~ndimage.binary_erosion(dibujo, iterations=4)
    a[(orilla & (a.max(2) < 110)) | ~dibujo] = (10, 13, 20)
    return Image.fromarray(np.dstack([a, alfa * 255]).astype(np.uint8), 'RGBA')


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    ps.DESTINO = ps.RAIZ / 'public' / 'iconos'
    ps.LADO = 256  # en el rótulo del directo se pintan a ~96 px css
    ps.DESTINO.mkdir(parents=True, exist_ok=True)
    nombres = HOJAS[sys.argv[2]] if sys.argv[2:] else NOMBRES
    if sys.argv[2:] and sys.argv[2] in CON_MARCO:
        ps.quitar_magenta = quitar_marco
    columnas = min(3, len(nombres))
    ps.hoja(sys.argv[1], nombres, columnas, (len(nombres) + 2) // 3)  # trofeos: una sola fila
