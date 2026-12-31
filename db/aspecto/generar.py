"""Genera la migración con el aspecto de los futbolistas y la equipación de cada club.
Uso: python3 db/aspecto/generar.py > db/migraciones/010_aspecto_y_equipaciones.sql
     python3 db/aspecto/generar.py --solo id1,id2,club3 > db/migraciones/0NN_aspecto_<lote>.sql
     (--solo: solo esos futbolistas y clubes, para las altas nuevas; sin los alter table)"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from aspecto_futbolistas import ASPECTO, CINTA  # noqa: E402
from equipaciones import EQUIPACION  # noqa: E402

PELOS = {'rapado', 'corto', 'tupe', 'rizado', 'afro', 'coleta', 'melena', 'cresta', 'calvo', 'trenzas', 'entradas',
         'semicalvo', 'engominado', 'media-melena', 'mullet', 'rastas', 'mono', 'flequillo',
         'media-luna', 'afro-xl', 'coletita', 'melena-rizada', 'melena-lisa', 'cresta-alta', 'rizos-80', 'trenzas-pegadas', 'pinchos', 'cortinilla', 'mono-alto', 'rapado-raya'}
BARBAS = {'ninguna', 'sombra', 'perilla', 'corta', 'poblada', 'bigote', 'larga', 'frondosa'}
COLORES = {'negro', 'castano-oscuro', 'castano', 'rubio', 'pelirrojo', 'canoso', 'platino', 'ceniza', 'caoba', 'azul', 'rosa',
           'castano-claro', 'gris', 'blanco', 'rojo', 'naranja', 'verde', 'turquesa', 'morado'}
CARAS = {*'abcdefghijklmnopqrstuvwx', *(f'r{i}' for i in range(1, 11))}
MODELOS = {'lisa', 'mangas', 'rayas-anchas', 'rayas-finas', 'franja-central', 'franjas-horizontales', 'franja-pecho',
           'banda', 'v-pecho', 'mitades', 'retro'}
SOLO = set(sys.argv[sys.argv.index('--solo') + 1].split(',')) if '--solo' in sys.argv else None
q = lambda s: "'" + s.replace("'", "''") + "'"

print('-- Aspecto de los futbolistas verificados y equipación clásica de cada club (2 dic 2026).')
print('-- Generado por db/aspecto/generar.py desde db/aspecto/aspecto_futbolistas.py y equipaciones.py.')
if SOLO is None:
    print('alter table futrack.clubes add column if not exists color3 text;')
    print('alter table futrack.clubes add column if not exists camiseta text;')
    ASPECTO_SAL, EQUIP_SAL = ASPECTO, EQUIPACION
else:
    falta = SOLO - set(ASPECTO) - set(EQUIPACION)
    assert not falta, f'sin datos: {sorted(falta)}'
    ASPECTO_SAL = {k: v for k, v in ASPECTO.items() if k in SOLO}
    EQUIP_SAL = {k: v for k, v in EQUIPACION.items() if k in SOLO}
filas = []
for fid, (piel, pelo, color, barba, cara) in sorted(ASPECTO_SAL.items()):
    assert 0 <= piel <= 5 and pelo in PELOS and barba in BARBAS and color in COLORES and cara in CARAS, fid
    pelo = 'largo-coleta' if pelo == 'coleta' else pelo
    filas.append(f"({q(fid)},{piel},{q(pelo)},{q(color)},{q(barba)},{q(cara)},{'true' if fid in CINTA else 'null'})")
if filas:
    print("update futrack.futbolistas f set avatar = coalesce(f.avatar, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object("
          "'piel', v.p, 'pelo', v.pe, 'colorPelo', v.co, 'barba', v.b, 'cara', v.c, 'cinta', v.ci)) from (values\n"
          + ',\n'.join(filas) + '\n) v(id, p, pe, co, b, c, ci) where f.id = v.id;')
filas = []
for cid, (modelo, c1, c2, c3) in sorted(EQUIP_SAL.items()):
    assert modelo in MODELOS, cid
    filas.append(f'({q(cid)},{q(modelo)},{q(c1)},{q(c2)},{q(c3)})')
if filas:
    print('update futrack.clubes c set camiseta = v.m, color1 = v.c1, color2 = v.c2, color3 = v.c3 from (values\n'
          + ',\n'.join(filas) + '\n) v(id, m, c1, c2, c3) where c.id = v.id;')
