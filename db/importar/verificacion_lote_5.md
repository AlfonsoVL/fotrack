# Verificación del lote 5 (21 dic 2026)

50 futbolistas metidos a mano, como los lotes 2-4: 8 POR, 17 DEF, 13 MC, 12 DEL (13 Fácil, 12 Normal, 12 Difícil,
13 Leyenda). Pedido: «añade otra tanda de futbolistas de todas las posiciones y niveles». Datos en `lote_5.py`;
migraciones 072 (futbolistas, trayectorias, 46 clubes nuevos, media y buscador), 073 (aspecto y equipaciones), 074
(calendario desde el 11 ene 2027) y 075 (escudos de Wikipedia).

**Fuente:** infobox y texto del artículo de cada uno en Wikipedia en inglés, consultados el 21 dic 2026: año de
nacimiento, clubes con años y cesiones, partidos con la selección absoluta y el dato curioso (cada uno buscado en el
texto del artículo).

**Criterios (los de los lotes anteriores):**
- Fuera filiales, equipos B y cantera, y clubes en los que no jugó ningún partido (sus cesiones quedan como cesión
  sin el club dueño: Villarreal de Molina, Levante y Huesca de Remiro, Valladolid de Hermoso, Barnsley de Trippier,
  Trento y Ravenna de Toldo, Como de Rossi).
- Cesión y compra en una etapa: los dos se juntan como etapa normal.
- Nacionalidad = país de nacimiento: Laporte nació en Francia (selección España), Rodrigo Moreno en Brasil (España),
  Kondogbia en Francia (República Centroafricana, tras cinco partidos con Francia), Masopust en la actual República
  Checa (Checoslovaquia).
- Ninguno con 0 partidos internacionales: por eso Palop (sin partidos con España) se cambió por José Francisco Molina.
- Alias sin chocar con otros futbolistas del juego: fuera «Schmeichel» (está Peter), «Correa» (están los dos Correa) y
  «Dembélé».
- Paolo Rossi: el infobox se salta un número y el Hellas Verona 1986-87 se añadió a mano.
- Datos curiosos cambiados por no encontrarse en el artículo: Xhaka (los hermanos en la Euro 2016 → la cantera del
  Basilea con Taulant), Couto (→ capitán en la Euro 2004 y 110 partidos), Carrick (→ penalti en la final de 2008).

**Aspecto y equipaciones:** de memoria, época más conocida. Sin equipación por no tener datos fiables: Lusail, Vaduz,
Rentistas, Boston River, Trento, Tor di Quinto, Zwolle, Famalicão, Ústí nad Labem, California Surf, Barmbek-
Uhlenhorst, Palestino, Madureira, Crossing Molenbeek, Kőbányai TC, Young Fellows y Guangzhou City.

**Escudos (075, aplicar tras desplegar):** 31 de los 46 clubes nuevos, con la imagen del artículo de su club en
Wikipedia, revisada a mano. Con el genérico: Falkirk y Lusail (azul oscuro sin fondo, no se ve), Boston River (no se
pudo bajar), Messina, Trapani, Carpi, Trento y Germinal Beerschot (solo está el del club
refundado o sucesor), Young Fellows (el del club fusionado), Ústí nad Labem (solo el de ahora con el patrocinador en
el nombre), Defensor, Tor di Quinto, Crossing Molenbeek, Barmbek-Uhlenhorst y Kőbányai TC (sin imagen).

**Calendario (074, aplicada):** Normal y Difícil con `programar_retos('2027-01-11', 141, true)`; Fácil además con
`equilibrar_calendario.py` y Leyenda con `variar_leyenda.py` (`tools/datos/calendario_2026_12_21b.json`). Hasta el
10 ene no se toca (ventana de 21 días de los sobres). Nadie repite antes de 34 días en ningún nivel (Normal y Difícil,
52). Los nuevos salen desde el 12 ene (Leyenda), 13 ene (Normal), 14 ene (Fácil) y 17 ene (Difícil). Leyenda desde el
11 ene: Madrid 15 %, Barça 16 %, España 16 %.
