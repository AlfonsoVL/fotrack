"""Prepara los iconos ilustrados del partido (6 dic 2026; prompt en tools/prompts_iconos_partido.json).

Uso: python3 -I tools/preparar_iconos_partido.py <hoja.png> [retos]
Con «retos», «vacias» o «tacticas», las hojas del 7 dic (ver HOJAS).
Hoja de 3×2 sobre magenta croma, en el orden de NOMBRES. Quita el magenta (como los sellos: el fondo unido al borde y
los huecos cerrados, como la anilla del silbato o el asa del botiquín), recorta y escribe public/iconos/<nombre>.webp.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import preparar_sellos as ps  # noqa: E402

NOMBRES = ['silbato', 'red', 'tarjetas', 'marcaje', 'lesion', 'pizarra']
RETOS = ['calendario', 'trayectoria', 'pista', 'ayuda', 'sobre', 'candado']
HOJAS = {'retos': RETOS,
         'vacias': ['ligas', 'fichajes', 'libreta', 'album', 'reciclaje', 'quiniela'],
         'tacticas': ['tac-presion', 'tac-posesion', 'tac-autobus', 'tac-contraataque', 'tac-equilibrada', 'racha'],
         'trofeos': ['trofeo-goleador', 'trofeo-defensa', 'trofeo-racha'],
         'extras': ['regalo', 'copa', 'diana'],
         'club': ['quimica', 'cronica', 'camiseta', 'corona', 'megafono', 'directo'],
         'avisos': ['destello', 'cronometro', 'campana', 'aviso', 'fallo', 'escudo'],
         'habilidades': ['hab-vestuario', 'hab-quimica', 'hab-ataque', 'hab-defensa', 'hab-contra', 'hab-cantera', 'hab-libreta', 'hab-fisico', 'hab-balon'],
         'gaceta': ['periodico', 'maquina-escribir'],
         'botones-liga': ['crear-liga', 'unirse-liga']}

if __name__ == '__main__':
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    ps.DESTINO = ps.RAIZ / 'public' / 'iconos'
    ps.LADO = 256  # en el rótulo del directo se pintan a ~96 px css
    ps.DESTINO.mkdir(parents=True, exist_ok=True)
    nombres = HOJAS[sys.argv[2]] if sys.argv[2:] else NOMBRES
    columnas = min(3, len(nombres))
    ps.hoja(sys.argv[1], nombres, columnas, (len(nombres) + 2) // 3)  # trofeos: una sola fila
