-- 075 (21 dic 2026): escudos de Wikipedia para 31 de los 46 clubes nuevos del lote 5, como la 071: imagen del
-- artículo del club en Wikipedia en inglés, comprobada a mano, guardada en public/escudos-clubes/<id>.webp (256 px).
-- Aplicar DESPUÉS de desplegar (si no, la imagen da 404 y se pinta el genérico, sin romper nada).
-- Sin escudo (genérico): Messina, Trapani, Carpi, Trento y Germinal Beerschot (solo está el del club refundado o
-- sucesor), Young Fellows (el del club fusionado), Ústí nad Labem (el de ahora, con el patrocinador), Falkirk y Lusail
-- (azul oscuro sin fondo, no se ve), Boston River (no se pudo bajar), Defensor, Tor di Quinto, Crossing Molenbeek,
-- Barmbek-Uhlenhorst y Kőbányai TC (sin imagen).
update futrack.clubes c set escudo_url = '/escudos-clubes/' || v.id || '.webp', escudo_equipo = v.e from (values
('academica', 'wikipedia:File:Académica_de_Coimbra_(football)_logo.svg'),
('alessandria', 'wikipedia:File:US Alessandria Calcio 1912 crest.svg'),
('barnsley', 'wikipedia:File:Barnsley FC.svg'),
('burnley', 'wikipedia:File:Burnley FC Logo.svg'),
('bursaspor', 'wikipedia:File:Bursaspor logo.svg'),
('bury', 'wikipedia:File:Bury FC crest.svg'),
('california-surf', 'wikipedia:File:California Surf Logo.png'),
('cambuur', 'wikipedia:File:SC Cambuur logo.svg'),
('coventry-city', 'wikipedia:File:Coventry City FC crest.svg'),
('darlington', 'wikipedia:File:Darlington FC crest.svg'),
('famalicao', 'wikipedia:File:F.C. Famalicão logo.svg'),
('fc-vaduz', 'wikipedia:File:FC_Vaduz_logo.svg'),
('fc-zwolle', 'wikipedia:File:PEC Zwolle logo.svg'),
('ferencvaros', 'wikipedia:File:Ferencvarosi TC.svg'),
('grasshoppers', 'wikipedia:File:GC Zürich Logo.svg'),
('guangzhou-city', 'wikipedia:File:Guangzhou City F.C.svg'),
('madureira', 'wikipedia:File:Madureira EC (RJ).svg'),
('palestino', 'wikipedia:File:Escudo Oficial Palestino.png'),
('rb-leipzig', 'wikipedia:File:RB Leipzig 2014 logo.svg'),
('rentistas', 'wikipedia:File:C.A. Rentistas.svg'),
('saarbrucken', 'wikipedia:File:1 FC Saarbrucken crest.svg'),
('santiago-wanderers', 'wikipedia:File:Santiago Wanderers logo.png'),
('sporting-cristal', 'wikipedia:File:Escudo de Sporting Cristal 2025.svg'),
('sunderland', 'wikipedia:File:Logo Sunderland.svg'),
('swindon-town', 'wikipedia:File:Swindon Town FC.svg'),
('teplice', 'wikipedia:File:FK Teplice logo.svg'),
('tigres-uanl', 'wikipedia:File:Tigres UANL logo (crest).svg'),
('union-la-calera', 'wikipedia:File:Escudo Union La Calera.png'),
('veracruz', 'wikipedia:File:CD Veracruz logo.svg'),
('watford', 'wikipedia:File:Watford.svg'),
('zeljeznicar', 'wikipedia:File:Zeljeznicar logo.svg')
) as v(id, e) where c.id = v.id;
