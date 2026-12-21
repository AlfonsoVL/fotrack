# Verificación del lote 4 (21 dic 2026)

50 futbolistas metidos a mano, como los lotes 2 y 3: 12 POR, 18 DEF, 10 MC, 10 DEL (13 Fácil, 12 Normal,
12 Difícil, 13 Leyenda). Datos en `lote_4.py`; migraciones 068 (futbolistas, trayectorias, 44 clubes nuevos, media
y buscador), 069 (aspecto y equipaciones), 070 (calendario desde el 11 ene 2027) y 071 (escudos de Wikipedia).

**Fuente:** infobox y texto del artículo de cada uno en Wikipedia en inglés, consultados el 21 dic 2026: año de
nacimiento, clubes con años y cesiones, partidos con la selección absoluta y el dato curioso (cada uno buscado en el
texto del artículo).

**Criterios (los de los lotes anteriores):**
- Fuera filiales y equipos B: Real Madrid B y Castilla, Atlético B, Real Sociedad B, Osasuna B, Valencia B,
  Villarreal B y C, Sevilla B, Burdeos II, Metz II, Toulouse II, Stuttgart II, Bayern II y Leverkusen II.
- Fuera fichajes o cesiones sin partidos: Atlético de Bono, Ajax de Filipe Luís, Everton de Mustafi, Guadalajara y
  Celta de Vela, Al-Gharafa de Sergio Rico, Al Ain de Rui Patrício, Guará y Gama de Lúcio, Wimbledon, Coventry y
  West Ham de Shilton, Eastern de Moore, Albacete de Camacho, Serrano de Garrincha y el equipo Pro-40 de Howard.
- Fuera etapas de invitado o amateur tras la retirada: Banks (Cleveland Stokers, Hellenic, St Patrick's), Moore
  (Carolina Lightnin'), Charlton (Newcastle KB United, Perth Azzurri, Blacktown), Neeskens (después del Groningen),
  Garrincha (Sacrofano) y Hamšík (su academia).
- Cesión y compra en una etapa: Bono (Sevilla 2019-23), Raya (Arsenal 2023-26), Filipe Luís (Deportivo 2006-10),
  Vela (Real Sociedad 2011-18), Howard (Everton 2006-16) y Sergio Rico (PSG 2019-24). El Zaragoza de Bono va como
  etapa normal (sin el Atlético, dueño de sus derechos). Los MetroStars son `ny-red-bulls`.
- Nacionalidad: Koulibaly, país Francia y selección Senegal; Yashin, país Rusia y selección Unión Soviética; Bono
  nació en Canadá (país Marruecos); Vidić, 56 partidos contando Serbia y Montenegro.

**Aspecto y equipaciones:** de memoria, época más conocida. Sin equipación por no tener datos fiables: Zagorje,
Treviso, Amiens, UJA Alfortville, Paris 13 Atlético, Spartak Subotica, North Jersey Imperials, Memphis 901, Chiasso,
Iperzola, Viareggio, Fiorenzuola, Lodigiani, Al-Nasr de Dubái, San Antonio Thunder, Seattle Sounders (NASL),
Herning Fremad, Waterford, RCH y Olaria.

**Escudos (071, aplicar tras desplegar):** 31 de los 44 clubes nuevos llevan la imagen del artículo de su club en
Wikipedia, revisada a mano. Con el genérico: Bari, Varese, Rimini, Modena y Fiorenzuola (solo está el del club
refundado; `busqueda` a null), Lodigiani (49 px), Herning Fremad (azul oscuro sin fondo, no se ve), Seattle Sounders
de la NASL (solo el rótulo), Viareggio, Iperzola, North Jersey Imperials, RCH y UJA Alfortville (sin imagen).

**Calendario (070, aplicada):** Normal y Difícil con `programar_retos('2027-01-11', 141, true)`; Fácil además con
`equilibrar_calendario.py` y Leyenda con `variar_leyenda.py` (`tools/datos/calendario_2026_12_21.json`). Hasta el
10 ene no se toca (ventana de 21 días de los sobres). Fácil queda con 2 veces tres españoles seguidos (5 feb y 31
may): desde el 11 ene son 95 de 141 días, más de dos tercios. Nadie repite antes de 34 días en ningún nivel.
