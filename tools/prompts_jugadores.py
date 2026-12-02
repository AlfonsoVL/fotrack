"""Genera prompts_jugadores.json: prompts para dibujar con IA las piezas del jugador por capas.

Uso: python3 tools/prompts_jugadores.py > tools/prompts_jugadores.json

Capas (todas en 1024×1024, mismo encuadre, fondo verde croma #00FF00 que luego se quita):
  rostro (cabeza + cuello, por tono de piel)  →  pelo (gris neutro, se tiñe)  →  barba (gris, se tiñe)
  →  camiseta (zonas en rojo y azul puros, se cambian por los colores del club).
Con 38 imágenes salen 12 rostros × 10 peinados × 6 colores de pelo × 6 barbas × 8 camisetas × cualquier color.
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

# La piel la pone el juego recoloreando cada cara (6 tonos), así que solo hacen falta caras distintas.
# Se piden SIN adjuntar ningún rostro (si se adjunta, la IA lo copia) y el juego las encaja con la plantilla.
CARAS = {
    "rostro-piel-4-a": None,  # la plantilla, ya hecha (cara angulosa de adulto)
    "rostro-b": None,         # ya hecha (cara redonda y joven)
    "rostro-c": "cara alargada y delgada, pómulos marcados, mentón estrecho, nariz larga y recta, cejas rectas",
    "rostro-d": "cara ancha y cuadrada de veterano de unos 34 años, mandíbula muy ancha, nariz algo torcida de boxeador, arrugas de expresión en la frente",
    "rostro-e": "cara ovalada, labios gruesos, nariz ancha, ojos almendrados, cejas espesas y rectas",
    "rostro-f": "cara en forma de corazón, frente ancha y barbilla fina, ojos claros algo hundidos, nariz aguileña, expresión fría",
}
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
# Modelos de camiseta imitando los diseños clásicos (el juego los colorea con los de cada club):
# ROJO = color principal, AZUL = secundario, AMARILLO = cuello y ribetes, MAGENTA = hueco del escudo
CAMISETAS = {
    "lisa": "camiseta lisa: cuerpo y mangas ROJO, cuello de pico AMARILLO y ribetes de las mangas AMARILLO (como el Real Madrid)",
    "mangas": "cuerpo ROJO y mangas enteras AZUL, cuello de pico AMARILLO (como el Arsenal)",
    "rayas-anchas": "rayas verticales anchas alternas ROJO y AZUL, 5 rayas a la vista en el pecho, mangas ROJO, cuello de pico AMARILLO (como el Atlético de Madrid o el Barcelona)",
    "rayas-finas": "rayas verticales finas alternas ROJO y AZUL, unas 11 rayas a la vista, mangas ROJO, cuello redondo AMARILLO (como la Juventus o el Inter)",
    "franja-central": "cuerpo ROJO con una única franja vertical ancha AZUL por el centro del pecho, de arriba abajo, mangas ROJO, cuello redondo AMARILLO (como el Ajax)",
    "franjas-horizontales": "franjas horizontales anchas alternas ROJO y AZUL en el cuerpo, mangas ROJO, cuello redondo AMARILLO (como el Celtic)",
    "franja-pecho": "cuerpo ROJO con una franja horizontal ancha AZUL a la altura del pecho que cruza de lado a lado, mangas ROJO, cuello de pico AMARILLO (como Boca Juniors)",
    "banda": "cuerpo ROJO con una banda diagonal ancha AZUL desde el hombro derecho del jugador (a la izquierda de la imagen) hasta la cadera contraria, mangas ROJO, cuello de pico AMARILLO (como River Plate o el Rayo Vallecano)",
    "v-pecho": "cuerpo ROJO con una V grande AZUL en el pecho que baja desde los hombros hasta el centro, mangas ROJO, cuello de pico AMARILLO (como Vélez Sarsfield)",
    "mitades": "camiseta partida en dos mitades verticales: la mitad izquierda de la imagen ROJO y la derecha AZUL, cada manga del color de su mitad, cuello de pico AMARILLO (como el Blackburn Rovers)",
    "retro": "camiseta retro de algodón grueso ROJO, cuello de polo con tres botones AMARILLO y puños AMARILLO, sin cuello de pico, estilo años 60-70",
    "portero": "sudadera de portero de manga larga ROJO con paneles AZUL en hombros y costados, cuello redondo AMARILLO",
}


def main():
    datos = {
        "descripcion": "Piezas del jugador por capas para montar los avatares de los cromos de Futrack.",
        "como_funciona": [
            "El juego apila: rostro → pelo → barba → camiseta, todas con el mismo encuadre de 1024×1024.",
            "La piel la pone el juego: recolorea cada cara en 6 tonos (de muy clara a muy oscura) conservando las sombras. No hace falta pedir rostros por tono de piel.",
            "Las caras nuevas se piden SIN adjuntar ningún rostro y en una conversación nueva (si no, la IA copia la anterior); el juego las escala y coloca para que encajen con 'rostro-piel-4-a'.",
            "El pelo y la barba se dibujan en gris y el juego los tiñe (negro, castaño oscuro, castaño, rubio, pelirrojo, canoso).",
            "La camiseta se dibuja con ROJO puro (#FF0000) para el color principal, AZUL puro (#0000FF) para el secundario, "
            "AMARILLO puro (#FFFF00) para el cuello y los ribetes y un hueco MAGENTA (#FF00FF) para el escudo; el juego cambia "
            "esos colores por los del club conservando las sombras y pone el escudo en el hueco.",
            "El fondo verde croma #00FF00 lo quita el juego. Si algo sale verde dentro de la pieza, repítela.",
        ],
        "hechas": ["rostro-piel-4-a (plantilla)", "rostro-b (cara redonda y joven)", "pelo-rapado"],
        "pasos": [
            "1. 'rostro-piel-4-a' ya está hecho: es la plantilla de todo lo demás.",
            "2. Caras nuevas (rostro-c a rostro-f): cada una en una conversación nueva, adjuntando solo la carta de oro como referencia de estilo, nunca un rostro.",
            "3. Pelos y barbas: adjunta 'rostro-piel-4-a' (se dibujan sobre esa cabeza).",
            "4. Camisetas: adjunta 'rostro-piel-4-a' (para que los hombros y el cuello encajen).",
            "5. Guarda cada imagen con su 'id' como nombre (p. ej. pelo-tupe.png) y pásamelas en un zip.",
        ],
        "total_imagenes": len(CARAS) + len(PEINADOS) + len(BARBAS) + len(CAMISETAS),
        "rostros": [], "pelos": [], "barbas": [], "camisetas": [],
    }
    for cid, rasgos in CARAS.items():
        if not rasgos:
            continue
        datos["rostros"].append({
            "id": cid,
            "adjuntar": ["carta de referencia (solo estilo)"],
            "prompt": (
                "Usa la imagen adjunta SOLO como referencia de estilo de ilustración (no copies la cara). Retrato de un futbolista "
                "inventado (no es una persona real), de frente y simétrico, mirando a cámara, cabeza completamente calva y lisa, "
                f"sin barba, sin bigote ni sombra de barba: {rasgos}. Piel de tono medio. Se ven el cuello y el arranque del pecho en V; "
                "los hombros llevan una camiseta lisa verde croma #00FF00 igual que el fondo. Encuadre: lienzo cuadrado 1024×1024, "
                "la cabeza ocupa el centro, coronilla cerca de 100 px del borde superior y barbilla hacia 560 px. Estilo semirrealista "
                "con sombreado por planos, líneas limpias, sin luz verde en la piel. Fondo liso verde croma #00FF00. Sin texto."
            ),
        })
    for k, desc in PEINADOS.items():
        datos["pelos"].append({
            "id": f"pelo-{k}",
            "adjuntar": ["rostro-piel-4-a"],
            "prompt": (
                f"{ESTILO} Sobre la cabeza calva de la imagen adjunta, dibuja este peinado: {desc}. Solo el pelo de la cabeza: sin barba, sin bigote ni sombra de barba. El pelo en GRIS NEUTRO "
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
            "adjuntar": ["rostro-piel-4-a"],
            "prompt": (
                f"{ESTILO} Usa la imagen adjunta como plantilla de posición. Dibuja solo la camiseta de fútbol puesta en un busto "
                f"invisible (sin cabeza, sin cuello, sin brazos a la vista): {desc}. "
                "Colores de la tela EXACTOS y planos, solo estos cuatro: ROJO puro #FF0000 (color principal), AZUL puro #0000FF "
                "(color secundario), AMARILLO puro #FFFF00 (cuello y ribetes) y un pequeño escudo liso MAGENTA puro #FF00FF "
                "(un cuadrado de esquinas redondeadas de unos 90 px, sin ningún dibujo dentro) en el lado izquierdo del pecho del "
                "jugador, a la derecha de la imagen, a la altura del corazón. Pliegues, luces y sombras del mismo estilo, pero siempre "
                "dentro del mismo tono de cada color (más claro o más oscuro, nunca blanco, negro, gris ni de otro color). "
                "Sin marca de ropa, sin patrocinador, sin dorsal ni números. Hombros, caída y abertura del cuello exactamente donde "
                "están en la imagen adjunta: la abertura del cuello coincide con la V de piel y queda vacía, mostrando el fondo verde "
                f"croma #00FF00. {ENCUADRE} {SIN_TEXTO}"
            ),
        })
    print(json.dumps(datos, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
