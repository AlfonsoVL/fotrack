# Rehace el calendario de Leyenda para que no salgan tantos del Real Madrid (20 dic 2026, a petición del usuario:
# «están saliendo muchos del Real Madrid, debe ser más aleatorio y que haya de todo»).
#
# El problema no era el orden sino la bolsa: de 67 leyendas, 24 pasaron por el Madrid y 21 por el Barça (40 por
# alguno de los dos), y el calendario por vueltas saca a todos igual de a menudo. Aquí cada leyenda tiene un
# ritmo: Madrid ×0,4 si es de toda la vida (3 clubes o menos: Gento, Santillana, Butragueño…) y ×0,6 el resto
# de los que pasaron por allí, Barça ×0,7, los demás ×1. Cada día se elige, entre los que cumplen las reglas
# duras, el que más «le toca» (días desde su última vez × ritmo × un azar de ±20 %) menos lo que
# penalizan las reglas blandas.
#
# Duras: mismo futbolista a 34 días o más (los del Madrid, 60, salvo en la ventana); nunca dos del Madrid en tres días seguidos ni más
# de dos en siete; nunca dos del Barça seguidos; nunca tres días del mismo país.
# Blandas: club en común con ayer, mismo país que ayer, tres posiciones seguidas, dos leyendas de 1-2 clubes seguidas.
#
# Días: hasta HOY quedan como están (ya jugados o en juego). De mañana a HOY + 21 solo se reordenan los que ya
# estaban ahí (ventana de la bolsa de sobres: nadie de fuera puede entrar, porque podría haber salido ya en un
# sobre). Desde HOY + 22, libre.
#
# Uso: python3 -I tools/variar_leyenda.py tools/datos/calendario_leyenda_<fecha>.json 2026-12-20 > cambios.json
# Luego se aplica con un UPDATE de futrack.retos (ver db/migraciones/062).

import json, random, re, sys
from datetime import date, timedelta
from pathlib import Path

texto = (Path(__file__).parent / 'equilibrar_calendario.py').read_text()
ATTRS = re.search(r'ATTRS = """(.*?)"""', texto, re.S).group(1)
A = {}
for linea in ATTRS.strip().split('\n'):
    i, pais, pos, rz, clubs = linea.split('|')
    if rz != 'leyenda':
        continue
    pais = {'Rumanía': 'Rumania'}.get(pais, pais)
    c = set(clubs.split(','))
    A[i] = dict(pais=pais, pos=pos, clubs=c, rm='real-madrid' in c, fcb='barcelona' in c)

CAL = json.load(open(sys.argv[1]))
HOY = date.fromisoformat(sys.argv[2])
D0 = date.fromisoformat(CAL['desde'])
ORIG = CAL['leyenda']
N = len(ORIG)
FIJO = (HOY - D0).days + 1          # índices < FIJO no se tocan
VENTANA = FIJO + 21                  # índices FIJO..VENTANA-1 se reordenan entre sí
# Tercer argumento opcional (20 dic, lote 3): fecha desde la que se rehace; los días anteriores quedan como están
# (sin reordenar la ventana) y desde ahí entran todas las leyendas, también las nuevas.
LIBRE_DESDE = date.fromisoformat(sys.argv[3]) if len(sys.argv) > 3 else None
if LIBRE_DESDE:
    FIJO = VENTANA = (LIBRE_DESDE - D0).days

def RITMO(j):
    a = A[j]
    if a['rm']:
        return 0.4 if len(a['clubs']) <= 3 else 0.6   # madridistas de toda la vida, la que menos
    return 0.7 if a['fcb'] else 1.0


GAP = lambda j: 60 if A[j]['rm'] else 34


def duro(c, i, j, gap=None):
    """¿Puede ir j en el día i, mirando solo hacia atrás?"""
    g = gap or GAP(j)
    for k in range(max(0, i - g + 1), i):
        if c[k] == j:
            return False
    a = A[j]
    if a['rm']:
        if any(A[c[k]]['rm'] for k in range(max(0, i - 2), i)):
            return False
        if sum(A[c[k]]['rm'] for k in range(max(0, i - 6), i)) >= 2:
            return False
    if a['fcb'] and i >= 1 and A[c[i - 1]]['fcb']:
        return False
    if i >= 2 and A[c[i - 1]]['pais'] == A[c[i - 2]]['pais'] == a['pais']:
        return False
    return True


def blando(c, i, j):
    if i < 1:
        return 0
    a, b = A[j], A[c[i - 1]]
    p = 0
    if a['pais'] == b['pais']:
        p += 1
    if (a['clubs'] - {'real-madrid', 'barcelona'}) & b['clubs']:
        p += 2
    if len(a['clubs']) <= 2 and len(b['clubs']) <= 2:
        p += 3
    if i >= 2 and a['pos'] == b['pos'] == A[c[i - 2]]['pos']:
        p += 3
    return p


def ventana(c, rnd):
    """Reordena los días de la ventana con los mismos futbolistas (recocido)."""
    idx = list(range(FIJO, min(VENTANA, N)))
    if not idx:
        return c

    def coste(c):
        t = 0
        for i in idx:
            t += 0 if duro(c, i, c[i], 34) else 100
            t += blando(c, i, c[i])
        for i in range(VENTANA, min(N, VENTANA + 3)):  # que encaje con lo que viene detrás
            t += blando(c, i, c[i])
        return t

    mejor, cm = c[:], coste(c)
    t = cm
    for it in range(40000):
        i, j = rnd.choice(idx), rnd.choice(idx)
        if i == j:
            continue
        c[i], c[j] = c[j], c[i]
        n = coste(c)
        temp = max(0.05, 2 * (1 - it / 30000))
        if n <= t or rnd.random() < 2.718 ** ((t - n) / temp):
            t = n
            if n < cm:
                mejor, cm = c[:], n
        else:
            c[i], c[j] = c[j], c[i]
    return mejor


BASE = ventana(ORIG[:], random.Random(0))


def construir(semilla):
    rnd = random.Random(semilla)
    c = BASE[:]
    for i in range(VENTANA, N):
        cands = [j for j in A if duro(c, i, j)]
        if not cands:
            return None, 1e9
        def ultima(j):
            for k in range(i - 1, -1, -1):
                if c[k] == j:
                    return i - k
            return 200
        c[i] = max(cands, key=lambda j: ultima(j) * RITMO(j) * rnd.uniform(0.8, 1.2) - blando(c, i, j))
    pen = sum(blando(c, i, c[i]) for i in range(FIJO, N))
    return c, pen


def resumen(c, desde, hasta):
    dias = c[desde:hasta]
    n = len(dias)
    rm = sum(A[j]['rm'] for j in dias)
    fcb = sum(A[j]['fcb'] for j in dias)
    esp = sum(A[j]['pais'] == 'España' for j in dias)
    rm2 = sum(A[c[i]]['rm'] and A[c[i - 1]]['rm'] for i in range(desde, hasta))
    rm3 = sum(A[c[i]]['rm'] and any(A[c[k]]['rm'] for k in (i - 1, i - 2)) for i in range(desde, hasta))
    gaps = {}
    for i, j in enumerate(c):
        gaps.setdefault(j, []).append(i)
    mingap = min((b - a) for v in gaps.values() for a, b in zip(v, v[1:]) if b >= desde)
    distintos = len(set(dias))
    return (f'{n} días · Madrid {rm} ({100 * rm / n:.0f} %) · Barça {fcb} ({100 * fcb / n:.0f} %) · España {esp} '
            f'({100 * esp / n:.0f} %) · Madrid en días seguidos {rm2} · Madrid a ≤2 días {rm3} · '
            f'{distintos} distintos · repetición mínima {mingap} días')


mejor, pm = None, 1e9
for s in range(200):
    c, p = construir(s)
    if c and p < pm:
        mejor, pm = c, p

print('antes  ', resumen(ORIG, FIJO, N), file=sys.stderr)
print('después', resumen(mejor, FIJO, N), file=sys.stderr)
cambios = [((D0 + timedelta(days=k)).isoformat(), mejor[k]) for k in range(FIJO, N) if mejor[k] != ORIG[k]]
print(len(cambios), 'días cambiados', file=sys.stderr)
json.dump({'calendario': mejor, 'cambios': cambios}, sys.stdout, ensure_ascii=False)
