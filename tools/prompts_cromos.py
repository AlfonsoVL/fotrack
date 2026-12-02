"""Genera prompts_cromos.json: catálogo de piezas y prompts completos para los cromos de Futrack.

Uso: python3 tools/prompts_cromos.py > prompts_cromos.json
Combinatoria determinista (semilla fija): cada rareza recorre todas las pieles, peinados,
colores de pelo, patrones y colores de camiseta y posiciones de forma equilibrada.
"""
import itertools
import json
import random

random.seed(2026)

RAREZAS = {
    "bronce": {
        "rotulo": "BRONCE",
        "marco": "marco de bronce envejecido, tonos cobre y marrón cálido, biselado sencillo con pocos brillos, acabado mate satinado",
        "placa": "placa de rareza con una estrella sencilla",
        "fondo": "estadio de noche con focos y destellos verdes apagados",
        "sensacion": "carta común",
        "media": (64, 74),
    },
    "plata": {
        "rotulo": "PLATA",
        "marco": "marco de plata pulida con reflejos azul hielo, biselado doble con remaches finos, brillo metálico frío",
        "placa": "placa de rareza con dos laureles plateados",
        "fondo": "estadio de noche con focos y destellos verdes y azul claro",
        "sensacion": "carta poco común",
        "media": (75, 82),
    },
    "oro": {
        "rotulo": "ORO",
        "marco": "marco de oro brillante con biselado grueso y esquinas facetadas, destellos de luz en los bordes",
        "placa": "placa de rareza con corona dorada y laureles",
        "fondo": "estadio de noche con focos y destellos verdes intensos",
        "sensacion": "carta rara",
        "media": (83, 89),
    },
    "leyenda": {
        "rotulo": "LEYENDA",
        "marco": "marco de oro negro y oro rosa con incrustaciones de gemas verdes, filigrana ornamental y acabado holográfico iridiscente en el borde",
        "placa": "placa de rareza con corona grande brillante y alas doradas a los lados",
        "fondo": "estadio de noche con aura dorada, partículas de luz y rayos detrás del jugador",
        "sensacion": "carta legendaria única",
        "media": (90, 96),
    },
}

PIELES = ["muy clara", "clara", "morena clara", "morena", "oscura", "muy oscura"]
PELOS = ["rapado", "corto peinado de lado", "con tupé", "en rizos cortos", "en melena hasta los hombros",
         "en trenzas pegadas", "calvo", "recogido en coleta corta"]
COLORES_PELO = ["negro", "castaño", "rubio", "pelirrojo", "canoso"]
BARBAS = ["sin barba", "barba de tres días", "barba corta cuidada", "bigote", "perilla"]
EXTRAS = ["cinta blanca en el pelo", "muñequeras", "brazalete de capitán", "ningún complemento"]

PATRONES = {
    "rayas": "una camiseta de rayas verticales anchas de colores {c1} y {c2}, con cuello de pico de color {c1}",
    "liso": "una camiseta lisa de color {c1} con cuello redondo y ribetes de color {c2} en mangas y cuello",
    "franjas": "una camiseta de franjas horizontales de colores {c1} y {c2}, con cuello redondo",
    "mitades": "una camiseta partida en dos mitades verticales, la izquierda de color {c1} y la derecha de color {c2}",
    "banda": "una camiseta de color {c1} con una banda diagonal de color {c2} del hombro a la cadera",
}
RETRO = "una camiseta retro de algodón de color {c1} con cuello de botones de color {c2} y mangas largas, estilo años 70"
PORTERO = "una sudadera de portero de manga larga de color {c1} con paneles de color {c2} en los hombros, y guantes de portero visibles"
COLORES = [("rojo", "blanco"), ("azul", "blanco"), ("negro", "blanco"), ("verde", "blanco"),
           ("amarillo", "azul"), ("granate", "azul marino"), ("celeste", "blanco"), ("naranja", "negro")]
COLORES_PORTERO = [("verde lima", "negro"), ("naranja", "gris"), ("amarillo", "negro"), ("rosa", "azul marino")]

POSICIONES = {
    "POR": {"nombre": "Portero", "gesto": "portero alto y corpulento, gesto concentrado, brazos cruzados con guantes"},
    "DFC": {"nombre": "Defensa", "gesto": "defensa de complexión fuerte, mandíbula marcada y mirada seria"},
    "MC": {"nombre": "Centrocampista", "gesto": "centrocampista de complexión media, gesto sereno y cerebral, media sonrisa"},
    "DC": {"nombre": "Delantero", "gesto": "delantero atlético con gesto ambicioso, mirada hacia arriba y barbilla levantada"},
}
# Peso de cada atributo respecto a la media por posición (Ataque, Creación, Defensa, Portería)
PERFIL = {"POR": (0.35, 0.55, 0.65, 1.04), "DFC": (0.6, 0.72, 1.04, 0.42),
          "MC": (0.86, 1.04, 0.8, 0.42), "DC": (1.04, 0.92, 0.55, 0.4)}

PAISES = [("España", "🇪🇸"), ("Brasil", "🇧🇷"), ("Argentina", "🇦🇷"), ("Francia", "🇫🇷"), ("Italia", "🇮🇹"),
          ("Portugal", "🇵🇹"), ("Países Bajos", "🇳🇱"), ("Alemania", "🇩🇪"), ("Inglaterra", "🏴"),
          ("Uruguay", "🇺🇾"), ("Colombia", "🇨🇴"), ("Nigeria", "🇳🇬"), ("Senegal", "🇸🇳"),
          ("Marruecos", "🇲🇦"), ("México", "🇲🇽"), ("Croacia", "🇭🇷")]
# Nombres inventados: combinaciones poco habituales para no coincidir con futbolistas reales
NOMBRES = ["Iker", "Teo", "Bruno", "Dario", "Nilo", "Ezequiel", "Malik", "Ander", "Lior", "Tiago",
           "Joël", "Remo", "Kofi", "Yago", "Ilan", "Sandro", "Oriol", "Emre", "Luca", "Amadou"]
APELLIDOS = ["Valdés Roca", "Marín Ollero", "Castañar", "Brenner", "Okafor Lima", "Duvall", "Ferraz",
             "Montiel Sanz", "Kovač Ruiz", "Abadía", "Lindqvist", "Saldaña", "Mbaye Torres", "Quintela",
             "Arrieta", "Vidmar", "Peñalver", "Haddad", "Corvino", "Uribarri"]

# Todas las combinaciones nombre + apellido, barajadas: ningún nombre se repite entre cromos
NOMBRES_UNICOS = [f"{a} {b}" for a in NOMBRES for b in APELLIDOS]
random.shuffle(NOMBRES_UNICOS)

PLANTILLA = (
    "Usa la imagen adjunta como referencia de composición. "
    "Carta coleccionable de fútbol vertical, proporción 2:3 (1024×1536), ilustración digital semirrealista "
    "con sombreado cel y acabado brillante. Arriba a la izquierda, el logotipo «FUTRACK» con un balón y un arco verde. "
    "Arriba a la derecha, {placa}, con el texto «{rotulo}». {estrellas}"
    "A la izquierda, una ficha con la posición «{pos}» y un minicampo con un punto verde en su zona. "
    "A la derecha, un escudo con «MEDIA» y el número {media} entre laureles. "
    "En el centro, un futbolista inventado (no es una persona real), de cintura para arriba y mirando al frente: "
    "{gesto}, piel {piel}, {pelo_txt}, {barba}, {extra}. "
    "Lleva {camiseta}, sin escudo, sin marcas y sin patrocinador. "
    "Al fondo, {fondo}. Debajo, una banda con el nombre «{nombre}» y una línea con la bandera de {pais} y el texto "
    "«{pais}» / «{posicion}». Al pie, cuatro filas con icono, nombre y barra segmentada de 10 tramos: "
    "Ataque {a} ({ta} tramos llenos), Creación {c} ({tc}), Defensa {d} ({td}), Portería {p} ({tp}). "
    "Marco: {marco}. Sensación de {sensacion}. Texto en español, nítido y bien escrito. "
    "Sin marcas de agua ni otros textos."
)
PLANTILLA_VACIA = (
    "Usa la imagen adjunta como referencia de composición. Genera solo la plantilla de la carta Futrack, sin jugador "
    "y sin ningún texto ni número: {marco}; {placa}, vacía; ficha de posición vacía con el minicampo; escudo de media "
    "vacío entre laureles; banda del nombre vacía; línea de país y posición vacía; cuatro filas de estadísticas solo "
    "con los iconos (diana, nodos, escudo, guante) y las barras de 10 tramos vacías. En el hueco del jugador, {fondo}. "
    "Proporción 2:3, 1024×1536, fondo exterior transparente. Sensación de {sensacion}."
)


def ciclo(lista, n):
    """n elementos recorriendo la lista entera (barajada) tantas veces como haga falta."""
    salida = []
    while len(salida) < n:
        tanda = lista[:]
        random.shuffle(tanda)
        salida += tanda
    return salida[:n]


def atributos(pos, media):
    vals = [max(20, min(99, round(media * w + random.randint(-2, 2)))) for w in PERFIL[pos]]
    return vals


def prompts_de(rareza, n):
    r = RAREZAS[rareza]
    pieles, pelos, cpelos = ciclo(PIELES, n), ciclo(PELOS, n), ciclo(COLORES_PELO, n)
    barbas, extras = ciclo(BARBAS, n), ciclo(EXTRAS, n)
    patrones, colores = ciclo(list(PATRONES), n), ciclo(COLORES, n)
    posiciones = ciclo(["POR", "DFC", "DFC", "MC", "MC", "DC", "DC", "DC"], n)
    paises = ciclo(PAISES, n)
    nombres = [NOMBRES_UNICOS.pop() for _ in range(n)]
    salida = []
    for i in range(n):
        pos = posiciones[i]
        media = random.randint(*r["media"])
        a, c, d, p = atributos(pos, media)
        c1, c2 = colores[i]
        if pos == "POR":
            c1, c2 = random.choice(COLORES_PORTERO)
            patron, camiseta = "portero", PORTERO.format(c1=c1, c2=c2)
        elif rareza == "leyenda" and i % 3 == 0:
            patron, camiseta = "retro", RETRO.format(c1=c1, c2=c2)
        else:
            patron, camiseta = patrones[i], PATRONES[patrones[i]].format(c1=c1, c2=c2)
        # Calvos y rapados no llevan coleta ni melena con color raro: el color se omite si es calvo
        pelo, color_pelo = pelos[i], cpelos[i]
        if pelo == "calvo":
            color_pelo = ""
            pelo_txt = "calvo"
        else:
            pelo_txt = f"pelo {pelo} de color {color_pelo}"
        estrellas_n = [1, 2, 3][i % 3]
        estrellas = (f"Bajo esa placa, {estrellas_n} estrella{'s' if estrellas_n > 1 else ''} dorada"
                     f"{'s' if estrellas_n > 1 else ''} de 3 posibles (las que faltan, en gris). ")
        pais, bandera = paises[i]
        datos = dict(
            rotulo=r["rotulo"], placa=r["placa"], estrellas=estrellas, pos=pos, media=media,
            gesto=POSICIONES[pos]["gesto"], piel=pieles[i], pelo_txt=pelo_txt,
            barba=barbas[i], extra=extras[i], camiseta=camiseta, fondo=r["fondo"], nombre=nombres[i],
            pais=pais, posicion=POSICIONES[pos]["nombre"], a=a, c=c, d=d, p=p,
            ta=round(a / 10), tc=round(c / 10), td=round(d / 10), tp=round(p / 10),
            marco=r["marco"], sensacion=r["sensacion"],
        )
        texto = PLANTILLA.format(**datos).replace(", ningún complemento", "")
        salida.append({
            "id": f"{rareza}-{i + 1:02d}",
            "rareza": rareza,
            "calidad_estrellas": estrellas_n,
            "posicion": pos,
            "media": media,
            "atributos": {"ataque": a, "creacion": c, "defensa": d, "porteria": p},
            "nombre": nombres[i],
            "pais": pais,
            "bandera": bandera,
            "aspecto": {"piel": pieles[i], "pelo": pelo, "color_pelo": color_pelo or None,
                        "barba": barbas[i], "extra": extras[i]},
            "camiseta": {"patron": patron, "color1": c1, "color2": c2},
            "prompt": texto,
        })
    return salida


def main():
    por_rareza = 24
    datos = {
        "descripcion": "Prompts para generar cromos de Futrack con la imagen de generación de OpenAI. "
                       "Adjunta siempre la carta de referencia (oro) para mantener la composición.",
        "uso": [
            "Copia el campo 'prompt' de cada cromo y adjunta la carta de referencia.",
            "Si una carta sale con algo mal, pide 'misma carta, solo cambia X' en vez de repetir el prompt.",
            "Los nombres son inventados; no uses nombres de futbolistas o entrenadores reales.",
            "Las barras suelen salir inexactas: para la app, usa las plantillas vacías y que la app pinte los números.",
        ],
        "tamano": "1024x1536",
        "plantilla": PLANTILLA,
        "catalogo": {
            "rarezas": {k: {kk: vv for kk, vv in v.items() if kk != "media"} | {"media_min": v["media"][0], "media_max": v["media"][1]}
                        for k, v in RAREZAS.items()},
            "pieles": PIELES,
            "pelos": PELOS,
            "colores_pelo": COLORES_PELO,
            "barbas": BARBAS,
            "extras": EXTRAS,
            "patrones_camiseta": PATRONES | {"retro": RETRO, "portero": PORTERO},
            "colores_camiseta": [list(c) for c in COLORES],
            "colores_portero": [list(c) for c in COLORES_PORTERO],
            "posiciones": POSICIONES,
            "combinaciones_posibles": len(RAREZAS) * len(PIELES) * len(PELOS) * len(COLORES_PELO)
                                      * len(BARBAS) * len(EXTRAS) * len(PATRONES) * len(COLORES) * len(POSICIONES),
        },
        "plantillas_vacias": [
            {"id": f"plantilla-{k}", "rareza": k,
             "prompt": PLANTILLA_VACIA.format(marco=v["marco"], placa=v["placa"], fondo=v["fondo"], sensacion=v["sensacion"])}
            for k, v in RAREZAS.items()
        ],
        "cromos": list(itertools.chain.from_iterable(prompts_de(k, por_rareza) for k in RAREZAS)),
    }
    print(json.dumps(datos, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
