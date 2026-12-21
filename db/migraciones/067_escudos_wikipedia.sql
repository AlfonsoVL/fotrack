-- 067 (21 dic 2026): escudos reales de 59 clubes sin escudo: 28 antiguos que TheSportsDB no tiene o confunde
-- con otro club y los 31 nuevos del lote 3 (sin la clave de administración para el importador de TheSportsDB).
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

-- Clubes nuevos del lote 3
update futrack.clubes set escudo_url = '/escudos-clubes/ac-monza.webp', escudo_equipo = 'wikipedia:File:AC Monza logo (2021).svg' where id = 'ac-monza' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/afc-bournemouth.webp', escudo_equipo = 'wikipedia:File:AFC Bournemouth (2013).svg' where id = 'afc-bournemouth' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/al-duhail.webp', escudo_equipo = 'wikipedia:File:Al-Duhail SC (logo).svg' where id = 'al-duhail' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/al-qadsiah.webp', escudo_equipo = 'wikipedia:File:QAD LOGO.png' where id = 'al-qadsiah' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/cd-lugo.webp', escudo_equipo = 'wikipedia:File:CD Lugo logo.svg' where id = 'cd-lugo' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/chennaiyin.webp', escudo_equipo = 'wikipedia:File:Chennaiyin FC logo.svg' where id = 'chennaiyin' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/cobh-ramblers.webp', escudo_equipo = 'wikipedia:File:Cobh Ramblers FC logo.svg' where id = 'cobh-ramblers' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/de-graafschap.webp', escudo_equipo = 'wikipedia:File:Logo Betaald Voetbal De Graafschap.svg' where id = 'de-graafschap' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/fc-cartagena.webp', escudo_equipo = 'wikipedia:File:FC Cartagena logo.svg' where id = 'fc-cartagena' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/fc-sion.webp', escudo_equipo = 'wikipedia:File:FC Sion.svg' where id = 'fc-sion' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/kerala-blasters.webp', escudo_equipo = 'wikipedia:File:Kerala Blasters FC logo.svg' where id = 'kerala-blasters' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/mantova.webp', escudo_equipo = 'wikipedia:File:Mantova 1911 crest.svg' where id = 'mantova' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/mypa.webp', escudo_equipo = 'wikipedia:File:Myllykosken Pallo -47 logo.svg' where id = 'mypa' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/nk-zagreb.webp', escudo_equipo = 'wikipedia:File:NK Zagreb.svg' where id = 'nk-zagreb' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/novara.webp', escudo_equipo = 'wikipedia:File:Novara FC crest.svg' where id = 'novara' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/panathinaikos.webp', escudo_equipo = 'wikipedia:File:Panathinaikos F.C. logo.svg' where id = 'panathinaikos' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/persib-bandung.webp', escudo_equipo = 'wikipedia:File:Persib Bandung Crest.svg' where id = 'persib-bandung' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/perugia.webp', escudo_equipo = 'wikipedia:File:Ac Perugia logo.svg' where id = 'perugia' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/portuguesa.webp', escudo_equipo = 'wikipedia:File:Associação Portuguesa de Desportos.svg' where id = 'portuguesa' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/qpr.webp', escudo_equipo = 'wikipedia:File:Queens Park Rangers crest.svg' where id = 'qpr' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/rangers.webp', escudo_equipo = 'wikipedia:File:Rangers FC.svg' where id = 'rangers' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/ravenna.webp', escudo_equipo = 'wikipedia:File:Ravenna FC logo.svg' where id = 'ravenna' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/sabail.webp', escudo_equipo = 'wikipedia:File:Səbail Futbol Klubu (logo).svg' where id = 'sabail' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/salernitana.webp', escudo_equipo = 'wikipedia:File:US Salernitana 1919 logo.svg' where id = 'salernitana' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/sd-ponferradina.webp', escudo_equipo = 'wikipedia:File:SD Ponferradina emblem.svg' where id = 'sd-ponferradina' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/shanghai-port.webp', escudo_equipo = 'wikipedia:File:Shanghai Port F.C.svg' where id = 'shanghai-port' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/sharjah.webp', escudo_equipo = 'wikipedia:File:Sharjah FC New Logo.svg' where id = 'sharjah' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/sochaux.webp', escudo_equipo = 'wikipedia:File:FC Sochaux-Montbeliard logo.svg' where id = 'sochaux' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/valenciennes.webp', escudo_equipo = 'wikipedia:File:Valenciennes FC.svg' where id = 'valenciennes' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/venezia.webp', escudo_equipo = 'wikipedia:File:Venezia FC crest.svg' where id = 'venezia' and escudo_url is null;
update futrack.clubes set escudo_url = '/escudos-clubes/vitoria-setubal.webp', escudo_equipo = 'wikipedia:File:Vitória F.C. logo.svg' where id = 'vitoria-setubal' and escudo_url is null;
