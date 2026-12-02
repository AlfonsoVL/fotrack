"""Genera la migración con el aspecto de los futbolistas y la equipación de cada club.
Uso: python3 db/aspecto/generar.py > db/migraciones/010_aspecto_y_equipaciones.sql"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from aspecto_futbolistas import ASPECTO, CINTA  # noqa: E402
from equipaciones import EQUIPACION  # noqa: E402

PELOS = {'rapado', 'corto', 'tupe', 'rizado', 'afro', 'coleta', 'melena', 'cresta', 'calvo', 'trenzas', 'entradas',
         'semicalvo', 'engominado', 'media-melena', 'mullet', 'rastas', 'mono', 'flequillo'}
BARBAS = {'ninguna', 'sombra', 'perilla', 'corta', 'poblada', 'bigote'}
COLORES = {'negro', 'castano-oscuro', 'castano', 'rubio', 'pelirrojo', 'canoso'}
MODELOS = {'lisa', 'mangas', 'rayas-anchas', 'rayas-finas', 'franja-central', 'franjas-horizontales', 'franja-pecho',
           'banda', 'v-pecho', 'mitades', 'retro'}
q = lambda s: "'" + s.replace("'", "''") + "'"

print('-- Aspecto de los futbolistas verificados y equipación clásica de cada club (2 dic 2026).')
print('-- Generado por db/aspecto/generar.py desde db/aspecto/aspecto_futbolistas.py y equipaciones.py.')
print('alter table futrack.clubes add column if not exists color3 text;')
print('alter table futrack.clubes add column if not exists camiseta text;')
filas = []
for fid, (piel, pelo, color, barba, cara) in sorted(ASPECTO.items()):
    assert 0 <= piel <= 5 and pelo in PELOS and barba in BARBAS and color in COLORES and cara in 'abcdef', fid
    pelo = 'largo-coleta' if pelo == 'coleta' else pelo
    filas.append(f"({q(fid)},{piel},{q(pelo)},{q(color)},{q(barba)},{q(cara)},{'true' if fid in CINTA else 'null'})")
print("update futrack.futbolistas f set avatar = coalesce(f.avatar, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object("
      "'piel', v.p, 'pelo', v.pe, 'colorPelo', v.co, 'barba', v.b, 'cara', v.c, 'cinta', v.ci)) from (values\n"
      + ',\n'.join(filas) + '\n) v(id, p, pe, co, b, c, ci) where f.id = v.id;')
filas = []
for cid, (modelo, c1, c2, c3) in sorted(EQUIPACION.items()):
    assert modelo in MODELOS, cid
    filas.append(f'({q(cid)},{q(modelo)},{q(c1)},{q(c2)},{q(c3)})')
print('update futrack.clubes c set camiseta = v.m, color1 = v.c1, color2 = v.c2, color3 = v.c3 from (values\n'
      + ',\n'.join(filas) + '\n) v(id, m, c1, c2, c3) where c.id = v.id;')
