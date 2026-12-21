# Verificación del lote 6 (21 dic 2026)

50 futbolistas metidos a mano, como los lotes 2-5: 9 POR, 19 DEF, 12 MC, 10 DEL (13 Fácil, 12 Normal, 12 Difícil,
13 Leyenda). Pedido: «sigue adelante con otra tanda de futbolistas». Datos en `lote_6.py`; migraciones 076
(futbolistas, trayectorias, 30 clubes nuevos, media y buscador), 077 (aspecto y equipaciones), 078 (calendario desde
el 11 ene 2027) y 079 (escudos de Wikipedia).

**Fuente:** infobox y texto del artículo de cada uno en Wikipedia en inglés, consultados el 21 dic 2026: año de
nacimiento, clubes con años y cesiones, partidos con la selección absoluta y el dato curioso (cada uno buscado en el
texto del artículo: Cubarsí, el más joven en jugar una eliminatoria de Champions con 17 años y 50 días; el gol de Hakan
Şükür a los 10,8 s en el Mundial 2002; Rensenbrink, autor del gol 1.000 de los Mundiales; Djalma Santos, que solo jugó
la final de 1958 y entró en el once del torneo; Hoddle, seleccionador de Inglaterra en el Mundial 1998…).

**Criterios (los de los lotes anteriores):**
- Fuera filiales, equipos B y cantera, y clubes en los que no jugó ningún partido: Maldonado y Manchester City de Rulli,
  Dinamo Tbilisi de Mamardashvili, Brøndby de Friedel, la cesión al Swindon de Given (1994) y la Roma de Ryan. Fuera
  también el partido suelto de Seeler con el Cork Celtic (1978).
- Cesión y compra en una etapa: Foyth en el Villarreal (2020-2026), Ayoze en el Betis (2023-2024), Pezzella en la
  Fiorentina (2017-2021), De Paul en el Inter Miami (2025-2026), Ocampos en el Olympique de Marsella (2015-2019). Rulli,
  Real Sociedad 2014-2020 en una sola etapa.
- Mamardashvili: Rustavi y Locomotive Tbilisi como cesiones sin el club dueño (no jugó con el Dinamo).
- Nacionalidad: Brahim Díaz va con Marruecos (36 partidos), Dasayev con la Unión Soviética (país Rusia).
- Ninguno con 0 partidos internacionales: por eso Diego Carlos (solo partidos olímpicos con Brasil) se cambió por
  Yerry Mina.
- El infobox no traía la selección de Shay Given (República de Irlanda, 134) ni los clubes de Ocampos: se leyeron del
  texto del artículo.

**Aspecto y equipaciones:** de memoria, época más conocida. Sin equipación por no tener datos fiables: Rustavi,
Locomotive Tbilisi, Plaza Colonia, Volgar Astrakhan, Tampa Bay Mutiny y Zawisza Bydgoszcz.

**Habilidades especiales:** 24 (lista en `verificacion_especiales.md`).

**Escudos (079, aplicar tras desplegar):** 29 de los 30 clubes nuevos, con la imagen del artículo de su club en
Wikipedia, revisada a mano sobre fondo oscuro. Con el genérico: AFC DWS (Wikipedia no sirvió la imagen).

**Calendario (078, aplicada):** Normal y Difícil con `programar_retos('2027-01-11', 141, true)`; Fácil además con
`equilibrar_calendario.py` y Leyenda con `variar_leyenda.py` (`tools/datos/calendario_2026_12_21c.json`). Hasta el
10 ene no se toca (ventana de 21 días de los sobres). Sørloth (Normal) y Maceda (Leyenda) se quedaban fuera hasta junio
y se pusieron a mano el 30 may (por Gameiro) y el 26 abr (por Goikoetxea). Nadie repite antes de 34 días en ningún
nivel (Normal 58, Difícil 60). Los nuevos salen desde el 12 ene (Difícil), 13 ene (Fácil), 14 ene (Leyenda) y 15 ene
(Normal). Leyenda desde el 11 ene: Madrid 11 %, Barça 16 %, España 12 %.
