"""Prepara los iconos ilustrados del partido (6 dic 2026; prompt en tools/prompts_iconos_partido.json).

Uso: python3 -I tools/preparar_iconos_partido.py <hoja.png> [retos]
Con «retos», la hoja de la ayuda de los retos (7 dic): calendario, trayectoria, pista, ayuda, sobre, candado.
Hoja de 3×2 sobre magenta croma, en el orden de NOMBRES. Quita el magenta (como los sellos: el fondo unido al borde y
los huecos cerrados, como la anilla del silbato o el asa del botiquín), recorta y escribe public/iconos/<nombre>.webp.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import preparar_sellos as ps  # noqa: E402

NOMBRES = ['silbato', 'red', 'tarjetas', 'marcaje', 'lesion', 'pizarra']
RETOS = ['calendario', 'trayectoria', 'pista', 'ayuda', 'sobre', 'candado']

if __name__ == '__main__':
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    ps.DESTINO = ps.RAIZ / 'public' / 'iconos'
    ps.LADO = 256  # en el rótulo del directo se pintan a ~96 px css
    ps.DESTINO.mkdir(parents=True, exist_ok=True)
    ps.hoja(sys.argv[1], RETOS if sys.argv[2:] == ['retos'] else NOMBRES, 3, 2)
