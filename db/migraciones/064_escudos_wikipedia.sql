-- 064 (21 dic 2026): escudos reales de 28 clubes que TheSportsDB no tiene o confunde con otro club.
-- Sacados de Wikipedia (imagen del artículo del club, comprobada a mano que es el de ese club y su época),
-- guardados en public/escudos-clubes/<id>.webp (256 px). escudo_equipo apunta al archivo de origen.
-- Aplicar DESPUÉS de desplegar (si no, la imagen da 404 y se pinta el genérico, sin romper nada).

update futrack.clubes set escudo_url = '/escudos-clubes/boston-minutemen.webp', escudo_equipo = 'wikipedia:File:BostonMinutemen.png' where id = 'boston-minutemen' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/cd-ensidesa.webp', escudo_equipo = 'wikipedia:File:CD Ensidesa.png' where id = 'cd-ensidesa' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/cd-linares.webp', escudo_equipo = 'wikipedia:File:CD Linares escudo.png' where id = 'cd-linares' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/ciudad-de-murcia.webp', escudo_equipo = 'wikipedia:File:CF Ciudad de Murcia.png' where id = 'ciudad-de-murcia' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/cp-merida.webp', escudo_equipo = 'wikipedia:File:CP Mérida.png' where id = 'cp-merida' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/ecija-balompie.webp', escudo_equipo = 'wikipedia:File:Écija Balompié.png' where id = 'ecija-balompie' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/el-jaish-sc.webp', escudo_equipo = 'wikipedia:File:AlJaishQatarlogo.png' where id = 'el-jaish-sc' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/extremadura.webp', escudo_equipo = 'wikipedia:File:CF Extremadura.png' where id = 'extremadura' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/fc-linz.webp', escudo_equipo = 'wikipedia:File:Wappen des FC Linz.jpg' where id = 'fc-linz' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/fc-sportul-studentesc-bucuresti.webp', escudo_equipo = 'wikipedia:File:FC Sportul Studențesc București logo.png' where id = 'fc-sportul-studentesc-bucuresti' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/fk-proleter-zrenjanin.webp', escudo_equipo = 'wikipedia:File:ProleterZrenjanin.png' where id = 'fk-proleter-zrenjanin' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/fort-lauderdale-strikers.webp', escudo_equipo = 'wikipedia:File:FtLauderdaleStrikers.png' where id = 'fort-lauderdale-strikers' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/gladsaxe-hero.webp', escudo_equipo = 'wikipedia:File:Gladsaxe-Hero Boldklub badge.png' where id = 'gladsaxe-hero' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/hfc-haarlem.webp', escudo_equipo = 'wikipedia:File:HFC Haarlem (logo).svg' where id = 'hfc-haarlem' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/iwuanyanwu-nationale.webp', escudo_equipo = 'wikipedia:File:Heartland F.C. logo.svg' where id = 'iwuanyanwu-nationale' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/kb-copenhague.webp', escudo_equipo = 'wikipedia:File:Kjøbenhavns Boldklub logo.png' where id = 'kb-copenhague' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/las-vegas-quicksilvers.webp', escudo_equipo = 'wikipedia:File:LasVegasQuicksilvers77.png' where id = 'las-vegas-quicksilvers' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/lierse.webp', escudo_equipo = 'wikipedia:File:Lierse-SK.png' where id = 'lierse' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/los-angeles-aztecs.webp', escudo_equipo = 'wikipedia:File:Los Angeles Aztecs.png' where id = 'los-angeles-aztecs' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/lucena.webp', escudo_equipo = 'wikipedia:File:Lucena CF.png' where id = 'lucena' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/qingdao-huanghai.webp', escudo_equipo = 'wikipedia:File:Qingdao Huanghai logo.svg' where id = 'qingdao-huanghai' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/rio-branco-esporte-clube.webp', escudo_equipo = 'wikipedia:File:Rio Branco Esporte Clube logo.svg' where id = 'rio-branco-esporte-clube' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/san-diego-sockers.webp', escudo_equipo = 'wikipedia:File:Sandiego sockers logo.png' where id = 'san-diego-sockers' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/sc-campomaiorense.webp', escudo_equipo = 'wikipedia:File:S.C. Campomaiorense Logo.png' where id = 'sc-campomaiorense' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/tonnerre-yaounde.webp', escudo_equipo = 'wikipedia:File:Tonnere Youndé Logo.png' where id = 'tonnerre-yaounde' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/ue-lleida.webp', escudo_equipo = 'wikipedia:File:UE Lleida escudo.png' where id = 'ue-lleida' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/union-estepona.webp', escudo_equipo = 'wikipedia:File:Unión Estepona CF.png' where id = 'union-estepona' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/washington-diplomats.webp', escudo_equipo = 'wikipedia:File:Washington2 Diplomats.png' where id = 'washington-diplomats' and escudo_url is null;
