-- Avisos al móvil por tipo (13 dic 2026, a petición del usuario: «en Ajustes, todos los tipos para activar por
-- separado»). Cada suscripción guarda los tipos que quiere (ids de TIPOS_AVISO en src/logica/avisosTipos.js);
-- null = todos (las suscripciones de antes).
alter table futrack.push_suscripciones add column if not exists tipos text[];
