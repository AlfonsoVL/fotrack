"""Genera prompts_jugadores.json: prompts para dibujar con IA las piezas del jugador por capas.

Uso: python3 tools/prompts_jugadores.py > tools/prompts_jugadores.json

Capas (todas en 1024×1024, mismo encuadre, fondo verde croma #00FF00 que luego se quita):
  rostro (cabeza + cuello, por tono de piel)  →  pelo (gris neutro, se tiñe)  →  barba (gris, se tiñe)
  →  camiseta (zonas en rojo y azul puros, se cambian por los colores del club).
Con 34 imágenes salen 12 rostros × 10 peinados × 6 colores de pelo × 6 barbas × 8 camisetas × cualquier color.
"""
import json

ESTILO = (
    "Estilo de ilustración igual que la carta adjunta: retrato digital semirrealista de cromo de fútbol, "
    "sombreado por planos (cel shading) con luces cálidas; SIN luz de borde verde ni ningún tono verde en la pieza "
    "(el brillo verde lo añade el juego y el verde se reserva para el fondo croma), "
    "líneas limpias, rasgos marcados, gesto serio y decidido. Personaje inventado, no es una persona real."
)
ENCUADRE = (
    "Encuadre fijo (muy importante, todas las piezas deben encajar unas encima de otras): lienzo cuadrado "
    "1024×1024, busto de frente y simétrico, mirando a cámara; la coronilla a 120 px del borde superior, "
    "la barbilla a 560 px, el centro de la cara en x = 512; la base del cuello a 680 px; los hombros llegan "
    "a los bordes laterales y al borde inferior. Fondo liso verde croma #00FF00, sin sombras ni degradado."
)
SIN_TEXTO = "Sin texto, sin logotipos, sin marcos, sin marcas de agua."

PIELES = [
    ("piel-1", "muy clara", "#f2d2b8"), ("piel-2", "clara", "#e7b995"), ("piel-3", "morena clara", "#c68a5a"),
    ("piel-4", "morena", "#a96d45"), ("piel-5", "oscura", "#75452f"), ("piel-6", "muy oscura", "#4d3028"),
]
CARAS = [
    ("a", "cara angulosa de adulto, mandíbula marcada, pómulos altos, cejas rectas y espesas"),
    ("b", "cara algo más redonda y joven, mandíbula suave, cejas arqueadas"),
]
# Mismos nombres que PEINADOS y BARBAS de src/logica/avatar.js ('calvo' y 'ninguna' no llevan capa)
PEINADOS = {
    "rapado": "pelo rapado muy corto, una sombra fina pegada al cráneo",
    "corto": "pelo corto clásico peinado de lado, con algo de volumen arriba",
    "tupe": "tupé alto hacia arriba y laterales muy cortos",
    "rizado": "rizos cortos y apretados con volumen moderado",
    "afro": "pelo afro redondo y voluminoso",
    "largo-coleta": "pelo largo recogido en una coleta (se ve el recogido detrás de la cabeza)",
    "melena": "melena lisa hasta los hombros con raya al medio",
    "cresta": "cresta corta en el centro y laterales rapados",
    "trenzas": "trenzas pegadas al cráneo de delante hacia atrás",
}
BARBAS = {
    "sombra": "barba de tres días, sombra fina en mandíbula, barbilla y bigote",
    "perilla": "perilla en la barbilla y bigote fino",
    "corta": "barba corta cuidada, recortada siguiendo la mandíbula",
    "poblada": "barba poblada y densa",
    "bigote": "solo bigote espeso, sin barba",
}
# Mismos nombres que PATRON_CAMISETA de avatar.js; rojo = color principal del club, azul = secundario
CAMISETAS = {
    "lisa": "camiseta lisa de color ROJO, cuello de pico y ribetes de las mangas de color AZUL",
    "rayas": "camiseta de rayas verticales anchas alternas ROJO y AZUL (5 rayas a la vista), cuello de pico AZUL",
    "franja": "camiseta ROJA con una franja horizontal ancha AZUL a la altura del pecho, cuello de pico AZUL",
    "mitad": "camiseta partida en dos mitades verticales: la mitad izquierda ROJA y la derecha AZUL, cuello de pico AZUL",
    "banda": "camiseta ROJA con una banda diagonal ancha AZUL del hombro derecho a la cadera izquierda, cuello de pico AZUL",
    "cuadros": "camiseta de cuadros grandes alternos ROJO y AZUL (como un tablero), cuello de pico AZUL",
    "retro": "camiseta retro de algodón grueso ROJA con cuello de polo y tres botones de color AZUL, estilo años 70",
    "portero": "sudadera de portero de manga larga ROJA con paneles AZULES en hombros y costados, cuello redondo AZUL",
}


def main():
    datos = {
        "descripcion": "Piezas del jugador por capas para montar los avatares de los cromos de Futrack.",
        "como_funciona": [
            "El juego apila: rostro → pelo → barba → camiseta, todas con el mismo encuadre de 1024×1024.",
            "El pelo y la barba se dibujan en gris y el juego los tiñe (negro, castaño oscuro, castaño, rubio, pelirrojo, canoso).",
            "La camiseta se dibuja con ROJO puro (#FF0000) para el color principal y AZUL puro (#0000FF) para el secundario; "
            "el juego cambia esos dos colores por los del club conservando las sombras.",
            "El fondo verde croma #00FF00 lo quita el juego. Si algo sale verde dentro de la pieza, repítela.",
        ],
        "pasos": [
            "1. Genera primero 'rostro-piel-4-a' (adjunta la carta de referencia). Revisa que cumpla el encuadre: será la plantilla de todo lo demás.",
            "2. Resto de rostros: adjunta la carta de referencia y 'rostro-piel-4-a'.",
            "3. Pelos y barbas: adjunta 'rostro-piel-4-a' (se dibujan sobre esa cabeza).",
            "4. Camisetas: adjunta la carta de referencia y 'rostro-piel-4-a' (para que el cuello encaje).",
            "5. Guarda cada imagen con su 'id' como nombre (p. ej. pelo-tupe.png) y pásamelas en un zip.",
        ],
        "total_imagenes": len(PIELES) * len(CARAS) + len(PEINADOS) + len(BARBAS) + len(CAMISETAS),
        "rostros": [], "pelos": [], "barbas": [], "camisetas": [],
    }
    for pid, nombre, hexa in PIELES:
        for cid, cara in CARAS:
            datos["rostros"].append({
                "id": f"rostro-{pid}-{cid}",
                "adjuntar": ["carta de referencia"] + ([] if (pid, cid) == ("piel-4", "a") else ["rostro-piel-4-a"]),
                "prompt": (
                    f"{ESTILO} Dibuja solo la cabeza y el cuello de un futbolista: {cara}, piel {nombre} (tono base {hexa}), "
                    "cabeza completamente calva y lisa (sin pelo, sin barba ni sombra de barba; el pelo y la barba van en otras capas), "
                    "orejas visibles, cejas oscuras naturales. El cuello baja hasta el borde inferior y se ve el arranque del pecho en forma de V "
                    "con piel hasta 820 px; el resto del torso y los hombros llevan una camiseta lisa del mismo verde croma #00FF00 que el fondo "
                    "(se tapará con la capa de camiseta). "
                    + ("Mismo encuadre, tamaño de cabeza y posición exactos que la imagen 'rostro-piel-4-a' adjunta; solo cambian la piel y la forma de la cara. "
                       if (pid, cid) != ("piel-4", "a") else "")
                    + f"{ENCUADRE} {SIN_TEXTO}"
                ),
            })
    for k, desc in PEINADOS.items():
        datos["pelos"].append({
            "id": f"pelo-{k}",
            "adjuntar": ["rostro-piel-4-a"],
            "prompt": (
                f"{ESTILO} Sobre la cabeza calva de la imagen adjunta, dibuja este peinado: {desc}. El pelo en GRIS NEUTRO "
                "(de gris oscuro a gris claro, sin ningún color ni tono cálido), con mechones, brillos y sombras del mismo estilo. "
                "No cambies nada más: misma cara, misma piel, mismo encuadre y posición exactos que la imagen adjunta, mismo fondo verde croma. "
                f"{SIN_TEXTO}"
            ),
        })
    for k, desc in BARBAS.items():
        datos["barbas"].append({
            "id": f"barba-{k}",
            "adjuntar": ["rostro-piel-4-a"],
            "prompt": (
                f"{ESTILO} Sobre la cara de la imagen adjunta, dibuja solo esta barba: {desc}. La barba en GRIS NEUTRO "
                "(de gris oscuro a gris claro, sin ningún color), con textura de pelo del mismo estilo. "
                "No cambies nada más: misma cara, misma cabeza calva, mismo encuadre y posición exactos, mismo fondo verde croma. "
                f"{SIN_TEXTO}"
            ),
        })
    for k, desc in CAMISETAS.items():
        datos["camisetas"].append({
            "id": f"camiseta-{k}",
            "adjuntar": ["carta de referencia", "rostro-piel-4-a"],
            "prompt": (
                f"{ESTILO} Dibuja solo la camiseta de fútbol puesta en un busto invisible (sin cabeza, sin cuello, sin brazos a la vista): {desc}. "
                "Usa exactamente ROJO puro #FF0000 y AZUL puro #0000FF como colores de la tela, con pliegues, luces y sombras del mismo estilo "
                "(más claros y más oscuros, pero siempre del mismo tono rojo o azul; nada blanco, negro ni de otro color). "
                "Sin escudo, sin marcas, sin patrocinador, sin dorsal. "
                "Hombros, caída y abertura del cuello exactamente donde están en la imagen 'rostro-piel-4-a' adjunta: la abertura del cuello "
                "queda vacía y se ve el fondo verde croma #00FF00 a través de ella. "
                f"{ENCUADRE} {SIN_TEXTO}"
            ),
        })
    print(json.dumps(datos, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
