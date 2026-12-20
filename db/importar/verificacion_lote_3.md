# Verificación del lote 3 (20 dic 2026)

50 futbolistas metidos a mano, como el lote 2: 12 POR, 19 DEF, 10 MC, 9 DEL (12 Fácil, 13 Normal, 13 Difícil,
12 Leyenda). Datos en `lote_3.py`; migraciones 064 (futbolistas, trayectorias, 39 clubes nuevos, media y buscador),
065 (aspecto y equipaciones) y 066 (calendario desde el 11 ene 2027).

**Fuente:** infobox y texto del artículo de cada uno en Wikipedia en inglés, consultados el 20 dic 2026: año de
nacimiento, clubes con años y cesiones, partidos con la selección absoluta y el dato curioso (cada uno buscado en el
texto del artículo; el de Cafú se dejó sin «seguidas», que el artículo no dice así).

**Criterios (los de los lotes 1 y 2):**
- Fuera filiales y equipos B o C: Real Madrid B y C, Valencia B, Basconia, Bilbao Athletic, San Sebastián, Karlsruher
  II, Celta B, Sevilla B, Nice II, Bayern II, Osasuna B, Barcelona B y Villarreal C.
- Fuera cesiones o fichajes sin partidos: Getafe 2022-23 de Kiko Casilla, Alcorcón de Diego López, Lugano de Dida,
  Chievo de Júlio César, Sampdoria de Vieri, Škoda Plzeň y Košice de Nedvěd; la Roma de Chiellini (traspaso sin
  jugar: va junto con el Livorno 2000-04).
- Fuera clubes amateur tras la retirada: Royton Town de Scholes, Noordwijk de Van der Sar, Independiente de Salgado
  (2018), INF Vichy, JS Saint-Pierroise y Lège-Cap-Ferret de Papin; y el PaPe de Hyypiä (3 partidos con 15 años).
  Se quedan KuMu, Køge, Lugo, Kerala Blasters, Persib y Sabail (profesionales).
- Bruno Fernandes: la Sampdoria va como traspaso (empezó cedido con obligación). Tomasson: cesión y compra del
  Villarreal en una etapa. Scholes: Manchester United 1993-2013 en una etapa (volvió tras retirarse seis meses).
- Palop se cambió por Kepa (Palop no jugó con la selección absoluta y las pistas la piden).

**Aspecto y equipaciones:** de memoria, época más conocida. Inseguros: el aspecto de Arconada (melena y bigote) y
Goikoetxea (rizado). Sin equipación por no tener datos fiables: Ponferradina, Al-Qadsiah, Sharjah, Marsala, KuMu,
MyPa, Leça, Sabail, Køge, De Graafschap, AGOVV, Al-Duhail, Marsonia, NK Zagreb, Mantova, Cobh Ramblers y Alverca.

**Escudos: pendientes.** Los 31 clubes nuevos con `busqueda` (Lugo, Cartagena, Bournemouth, QPR, Rangers, Venezia,
Panathinaikos…) siguen con el genérico: el endpoint de escudos pide la clave de administración, que no está en el
entorno de Claude, y TheSportsDB no se puede llamar desde él. Con la clave: `/api/admin/escudos?clave=…&ids=…`
(7 por llamada). Sin `busqueda` a propósito: Marsala, KuMu, Leça, Køge, AGOVV, Marsonia, Vancouver Whitecaps (NASL)
y Dukla Praga.

**Habilidades especiales:** ver `verificacion_especiales.md` (lote 3).
