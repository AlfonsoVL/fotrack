"""Baja de Wikidata los nombres de futbolistas para el buscador de los retos → db/nombres/futbolistas.tsv.

Uso:  python3 tools/nombres_wikidata.py bajar <carpeta>      (una consulta por minuto, unos 25 min; se puede repetir)
      python3 tools/nombres_wikidata.py montar <carpeta> <catalogo.json>
`catalogo.json` = [[id, nombre, año de nacimiento, [alias…]]…] de los futbolistas del juego:
  select json_agg(json_build_array(id, nombre, nacimiento, alias)) from futrack.futbolistas where verificado
`montar` quita del archivo los nombres repetidos y los otros nombres de los futbolistas del juego, y los enseña.
Después, con el archivo ya desplegado: GET /api/admin/nombres?clave=<ADMIN_CLAVE>&archivo=1
"""
import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path

# Selecciones por grupos (cada grupo, una consulta) y artículos de Wikipedia mínimos
GRUPOS = ['Q29:4', 'Q142', 'Q155', 'Q145', 'Q21 Q22 Q25 Q27', 'Q183', 'Q38', 'Q29999 Q31', 'Q45 Q77', 'Q739 Q298 Q96',
          'Q414', 'Q733 Q419 Q736 Q750 Q717', 'Q224 Q403 Q215 Q225 Q221 Q236 Q36704 Q222', 'Q159 Q15180 Q212',
          'Q36 Q213 Q214 Q33946', 'Q28 Q218 Q219', 'Q41 Q43', 'Q40 Q39', 'Q756617 Q35 Q34 Q20 Q33 Q189', 'Q1028 Q262 Q948 Q79',
          'Q1041 Q1008 Q1009 Q1033 Q117 Q912', 'Q974 Q1006 Q258 Q945 Q983 Q916 Q1011 Q1000 Q971', 'Q17 Q884 Q408',
          'Q30 Q16 Q800 Q783 Q804 Q766', 'Q801 Q794 Q230 Q399 Q851 Q227 Q265']
MINIMO = 6
CONSULTA = '''SELECT ?p ?es ?en ?s (MIN(YEAR(?b)) AS ?a) WHERE {{ VALUES ?c {{ {paises} }}
  ?p wdt:P27 ?c; wdt:P106 wd:Q937857; wdt:P21 wd:Q6581097; wikibase:sitelinks ?s. FILTER(?s >= {minimo})
  OPTIONAL {{ ?p wdt:P569 ?b }} OPTIONAL {{ ?p rdfs:label ?es FILTER(lang(?es) = "es") }}
  OPTIONAL {{ ?p rdfs:label ?en FILTER(lang(?en) = "en") }} }} GROUP BY ?p ?es ?en ?s'''


def bajar(carpeta):
    carpeta.mkdir(parents=True, exist_ok=True)
    pendientes, fallos = list(GRUPOS), defaultdict(int)
    while pendientes:
        grupo = pendientes.pop(0)
        paises, _, minimo = grupo.partition(':')
        destino = carpeta / f"{paises.replace(' ', '-')}.json"
        if destino.exists():
            continue
        consulta = CONSULTA.format(paises=' '.join('wd:' + p for p in paises.split()), minimo=minimo or MINIMO)
        peticion = urllib.request.Request('https://query.wikidata.org/sparql', data=urllib.parse.urlencode({'query': consulta}).encode(),
                                          headers={'User-Agent': 'FootballNames/1.0 (names list builder)', 'Accept': 'application/sparql-results+json'})
        try:
            filas = json.load(urllib.request.urlopen(peticion, timeout=90))['results']['bindings']
        except Exception as e:  # 429 (una consulta por minuto) o consulta demasiado lenta
            fallos[grupo] += 1
            print(paises, e, flush=True)
            if fallos[grupo] < 8:
                pendientes.append(grupo)
        else:
            valor = lambda f, k: f.get(k, {}).get('value', '')
            destino.write_text(json.dumps([[f['p']['value'].split('/')[-1], int(f['s']['value']), valor(f, 'es'), valor(f, 'en'), valor(f, 'a')]
                                           for f in filas], ensure_ascii=False))
            print(paises, len(filas), flush=True)
        time.sleep(62)


MINIMO_LISTA = 15  # artículos de Wikipedia para entrar en el archivo


def normalizar(t):
    """Como futrack.normalizar: sin tildes, en minúsculas y solo letras y cifras."""
    t = t.translate(str.maketrans({'ø': 'o', 'Ø': 'o', 'ł': 'l', 'Ł': 'l', 'đ': 'd', 'Đ': 'd', 'ı': 'i', 'ß': 'ss', 'æ': 'ae', 'Æ': 'ae', 'ð': 'd', 'þ': 'th'}))
    t = ''.join(c for c in unicodedata.normalize('NFKD', t) if not unicodedata.combining(c))
    return re.sub('[^a-z0-9]+', ' ', t.lower()).strip()


def vale(n):
    return 3 <= len(n) <= 40 and not re.search(r'[(),\d]', n) and re.search('[A-Za-z]', n)


def montar(carpeta, catalogo):
    personas = {}
    for archivo in carpeta.glob('*.json'):
        for q, fama, es, en, nace in json.loads(archivo.read_text()):
            nombre = re.sub(r'\s+', ' ', es or en).strip()
            if vale(nombre):
                personas[q] = (nombre, fama, int(nace) if re.fullmatch(r'\d{4}', nace) else 0, en)
    por_clave = defaultdict(list)
    for q, (nombre, _, _, en) in personas.items():
        for clave in {normalizar(nombre), normalizar(en)}:
            por_clave[clave].append(q)
    # Quién es en Wikidata cada futbolista del juego: mismo nombre (o alias, o un nombre que contiene el suyo) y mismo año
    por_palabra = defaultdict(set)
    for q, (nombre, _, _, en) in personas.items():
        for palabra in set(normalizar(nombre).split()) | set(normalizar(en).split()):
            por_palabra[palabra].add(q)
    del_juego, sin_pareja = {}, []
    for _id, nombre, nace, alias in catalogo:
        candidatos = {q for n in [nombre, *(alias or [])] for q in por_clave[normalizar(n)]}
        candidatos |= set.intersection(*(por_palabra[p] for p in normalizar(nombre).split()))
        # Sin año de nacimiento, solo vale el nombre exacto
        candidatos = [q for q in candidatos if (abs(personas[q][2] - nace) <= 1 if nace else q in por_clave[normalizar(nombre)])]
        if candidatos:
            exactos = [q for q in candidatos if q in por_clave[normalizar(nombre)]]
            del_juego[max(exactos or candidatos, key=lambda q: personas[q][1])] = nombre
        else:
            sin_pareja.append(nombre)
    lineas, otros_nombres = {}, []
    for q, (nombre, fama, _, _) in personas.items():
        if q in del_juego and normalizar(del_juego[q]) != normalizar(nombre):
            otros_nombres.append((del_juego[q], nombre))
            nombre = del_juego[q]
        clave = normalizar(nombre)
        # Menos conocidos: fuera, que con 25.000 nombres la lista ya no da pistas (los del juego, siempre)
        if fama < MINIMO_LISTA and q not in del_juego:
            continue
        if clave and fama > lineas.get(clave, ('', -1))[1]:
            lineas[clave] = (nombre, fama)
    destino = Path(__file__).resolve().parent.parent / 'db/nombres/futbolistas.tsv'
    destino.parent.mkdir(exist_ok=True)
    destino.write_text(''.join(f'{f}\t{n}\n' for n, f in sorted(lineas.values(), key=lambda x: (-x[1], x[0]))))
    print(f'{len(personas)} futbolistas, {len(lineas)} nombres, {len(del_juego)} del juego')
    print('Del juego sin pareja en Wikidata:', ', '.join(sin_pareja))
    print('Otros nombres de futbolistas del juego (ponerlos de alias):')
    for a, b in sorted(otros_nombres):
        print(f'  {a} = {b}')


if __name__ == '__main__':
    if sys.argv[1] == 'bajar':
        bajar(Path(sys.argv[2]))
    else:
        montar(Path(sys.argv[2]), json.loads(Path(sys.argv[3]).read_text()))
