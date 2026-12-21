# Verificación del lote 7 (21 dic 2026)

50 futbolistas metidos a mano, como los lotes 2-6: 8 POR, 20 DEF, 11 MC, 11 DEL (13 Fácil, 12 Normal, 12 Difícil,
13 Leyenda). Pedido: «añade otra tanda pero no me digas qué jugadores». Datos en `lote_7.py`; migraciones 080
(futbolistas, trayectorias, 32 clubes nuevos, media y buscador), 081 (aspecto y equipaciones) y 082 (calendario desde
el 11 ene 2027). Sin migración de escudos: el usuario buscará él los que faltan.

**Fuente:** infobox y texto del artículo de cada uno en Wikipedia en inglés, consultados el 21 dic 2026: año de
nacimiento, clubes con años y cesiones, partidos con la selección absoluta y el dato curioso (cada uno buscado en el
texto del artículo: Ansu Fati, goleador más joven de la Champions con 17 años y 40 días; Pagliuca, primer portero
expulsado en un Mundial; Schwarzer, debut en la Champions con 41 años; Fontaine, 13 goles en el Mundial 1958; Gentile y
sus 23 faltas a Maradona en 1982; Briegel, 7,44 m de longitud a los 16 años…).

**Criterios (los de los lotes anteriores):**
- Antonio Adán no entró: sin partidos con la selección absoluta (infobox). En su lugar, Sergio Asenjo (1 partido, 2016).
- Fuera clubes en los que no jugó ningún partido: Manchester City de Porro, Tottenham de Pau López, Real Madrid de Raúl
  de Tomás, Villarreal de Cáceres y la cesión de Arthur al Liverpool se deja como cesión porque sí jugó.
- Fuera clubes amateur o de categorías bajas: Arona de Gentile, Sintrense y Fátima de Semedo, Polonia Hamilton de Lato
  y los de menos de 5 partidos de Jairzinho (Kaizer Chiefs, Fast Clube, Botafogo 1981).
- Cesiones marcadas por separado de la etapa en propiedad cuando el club compró después (Porro en el Sporting y el
  Tottenham, Asenjo en el Villarreal, Lenglet en el Atlético).

**Aspecto y equipaciones:** de memoria, época más conocida. Sin equipación por no tener datos fiables: los 13 de la
línea «Lote 7» de `db/aspecto/equipaciones.py`.

**Habilidades especiales:** 17 (lista en `verificacion_especiales.md`).

**Calendario (082, aplicada):** Normal y Difícil con `programar_retos('2027-01-11', 141, true)`; Fácil además con
`equilibrar_calendario.py` y Leyenda con `variar_leyenda.py` (`tools/datos/calendario_2026_12_21d.json`). Hasta el
10 ene no se toca. Manolo Sanchís se quedaba fuera (Madrid ×0,4 con un solo club) y se puso a mano el 29 ene (por
Nesta, que sale también el 23 may). Nadie repite antes de 34 días (Fácil 35, Normal 64, Difícil 66, Leyenda 95). En
Fácil 96 de los 131 futbolistas son españoles: desde el 11 ene salen 23 veces tres españoles seguidos (no hay
extranjeros para separarlos).
