-- Dos de los 12 escudos que faltaban (31 dic 2026): Albissola (Wikipedia italiana, el de 2018) y Svendborg (web oficial del SfB).
-- Imágenes en public/escudos-clubes/: aplicar después de desplegar.
update futrack.clubes set escudo_url = '/escudos-clubes/albissola.webp', escudo_equipo = 'wikipedia:File:Logo_Albissola_2010_versione_2018.png' where id = 'albissola' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/svendborg.webp', escudo_equipo = 'sfb.dk:sfb-logo' where id = 'svendborg' and escudo_url is null;
