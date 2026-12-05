# Verificación del lote 2 (5 dic 2026)

50 futbolistas metidos a mano (sin el importador: no se pudo usar la clave de administración desde el entorno de Claude),
con mayoría de porteros y defensas: 12 POR, 18 DEF, 10 MC, 10 DEL (13 Fácil, 12 Normal, 12 Difícil, 13 Leyenda).
Datos en `lote_2.py`; migraciones 036 (futbolistas, trayectorias, clubes nuevos, media) y 037 (aspecto y equipaciones).

**Fuente:** infobox y texto del artículo de cada uno en Wikipedia en inglés (`https://en.wikipedia.org/wiki/<Nombre>`),
consultados el 5 dic 2026: año de nacimiento, clubes con años (cesiones y filiales), partidos con la selección absoluta y
el dato curioso (cada uno comprobado en el texto del artículo; los que no cuadraban se cambiaron, p. ej. Bacca no fue
pescador ni cobrador: era ayudante del conductor de un autobús; Abidal tuvo un «tumor» en el hígado, no se dice cáncer).

**Criterios (los del lote 1):** fuera filiales y equipos B; fuera clubes amateur tras la retirada (Santa Coloma de
Capdevila, Orange County Blue Star de Klinsmann) y antes del profesionalismo (Tàrrega, Lyon-Duchère, Dunărea Calafat);
fuera cesiones o fichajes sin ningún partido (Beira-Mar y Olhanense de Oblak, Elche de Unai Simón, Dinamo de Moscú y
Oporto B de Thiago Silva —va en el dato—, Empoli de Maxwell, Celta de Diego Alves, Atlético de Demichelis en 2013);
cesiones detrás del club dueño; en activo = hasta 2026.

**Cambios posteriores a junio de 2026 que salen en Wikipedia** (se han respetado): ter Stegen cedido al Girona y al Ajax
en 2026; Carvajal al Getafe (2026); Rodri al Barça (2026); Thiago Silva al Oporto y de vuelta al Fluminense (2026); Bacca
al Deportivo Cali (2026); Santa Cruz al Nacional de Asunción (2026). Si alguno se corrige en Wikipedia, revisar.

**Escudos** (5 dic): los 34 clubes con `busqueda` cargados con `/api/admin/escudos`, sin duplicados. **Pendiente:**
equipación de 15 clubes sin datos fiables (ver `db/aspecto/equipaciones.py`).
