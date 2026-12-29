-- Escudos de 7 de los 7 clubes nuevos del lote 16 (29 dic 2026), de TheSportsDB y, si no están ahí, de Wikipedia.
-- Imágenes en public/escudos-clubes/: aplicar después de desplegar.
update futrack.clubes set escudo_url = '/escudos-clubes/afc-wimbledon.webp', escudo_equipo = 'thesportsdb:134241 AFC Wimbledon' where id = 'afc-wimbledon' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/cuneo.webp', escudo_equipo = 'thesportsdb:135949 Cuneo' where id = 'cuneo' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/fk-krasnodar.webp', escudo_equipo = 'thesportsdb:134433 Krasnodar' where id = 'fk-krasnodar' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/gyor.webp', escudo_equipo = 'thesportsdb:134314 Győri ETO' where id = 'gyor' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/matera.webp', escudo_equipo = 'thesportsdb:134685 Matera' where id = 'matera' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/vfl-bochum.webp', escudo_equipo = 'thesportsdb:133839 Bochum' where id = 'vfl-bochum' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/york-city.webp', escudo_equipo = 'thesportsdb:134383 York City' where id = 'york-city' and escudo_url is null;
