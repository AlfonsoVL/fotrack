-- Escudos de los 16 clubes nuevos del lote 17 y de 8 de los 19 que seguían con el genérico (30 dic 2026).
-- Imágenes en public/escudos-clubes/: aplicar después de desplegar.
update futrack.clubes set escudo_url = '/escudos-clubes/accrington-stanley.webp', escudo_equipo = 'thesportsdb:134368 Accrington Stanley' where id = 'accrington-stanley' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/al-diriyah.webp', escudo_equipo = 'thesportsdb:152917 Al-Diriyah' where id = 'al-diriyah' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/atlanta-united.webp', escudo_equipo = 'thesportsdb:135851 Atlanta United' where id = 'atlanta-united' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/bohemians-1905.webp', escudo_equipo = 'thesportsdb:136681 Bohemians 1905' where id = 'bohemians-1905' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/ca-fenix.webp', escudo_equipo = 'thesportsdb:135367 Fénix' where id = 'ca-fenix' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/casa-sports.webp', escudo_equipo = 'thesportsdb:139294 Casa Sport' where id = 'casa-sports' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/exeter-city.webp', escudo_equipo = 'thesportsdb:134365 Exeter City' where id = 'exeter-city' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/fc-wil.webp', escudo_equipo = 'thesportsdb:138988 Wil' where id = 'fc-wil' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/fus-rabat.webp', escudo_equipo = 'thesportsdb:136410 FUS Rabat' where id = 'fus-rabat' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/greuther-furth.webp', escudo_equipo = 'thesportsdb:134099 Greuther Fürth' where id = 'greuther-furth' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/kawasaki-frontale.webp', escudo_equipo = 'thesportsdb:137709 Kawasaki Frontale' where id = 'kawasaki-frontale' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/lincoln-city.webp', escudo_equipo = 'thesportsdb:135900 Lincoln City' where id = 'lincoln-city' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/nordsjaelland.webp', escudo_equipo = 'thesportsdb:133890 FC Nordsjælland' where id = 'nordsjaelland' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/podbrezova.webp', escudo_equipo = 'thesportsdb:143920 Železiarne Podbrezová' where id = 'podbrezova' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/sturm-graz.webp', escudo_equipo = 'thesportsdb:137743 Sturm Graz' where id = 'sturm-graz' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/union-saint-gilloise.webp', escudo_equipo = 'wikipedia:File:Royale_Union_Saint-Gilloise_logo.svg' where id = 'union-saint-gilloise' and escudo_url is null;
-- Los que faltaban: seeklogo, sportslogos.net, oursportscentral y la web del RCH.
update futrack.clubes set escudo_url = '/escudos-clubes/b-1901.webp', escudo_equipo = 'seeklogo:219574' where id = 'b-1901' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/chieti.webp', escudo_equipo = 'seeklogo:128763' where id = 'chieti' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/crossing-molenbeek.webp', escudo_equipo = 'seeklogo:640472' where id = 'crossing-molenbeek' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/neza-fc.webp', escudo_equipo = 'seeklogo:631295' where id = 'neza-fc' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/north-jersey-imperials.webp', escudo_equipo = 'oursportscentral:uslsdnjimperials99' where id = 'north-jersey-imperials' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/putra-samarinda.webp', escudo_equipo = 'seeklogo:323581' where id = 'putra-samarinda' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/rch.webp', escudo_equipo = 'rch-voetbal.nl:logo-rch_def-250' where id = 'rch' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/toronto-falcons.webp', escudo_equipo = 'sportslogos:6008' where id = 'toronto-falcons' and escudo_url is null;
