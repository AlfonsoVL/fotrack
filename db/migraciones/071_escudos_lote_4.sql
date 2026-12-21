-- 071 (21 dic 2026): escudos de Wikipedia para 31 de los 44 clubes nuevos del lote 4 (sin la clave de administración
-- para el importador de TheSportsDB), como la 067: imagen del artículo del club en Wikipedia en inglés, comprobada a
-- mano, guardada en public/escudos-clubes/<id>.webp (256 px). escudo_equipo apunta al archivo de origen.
-- Aplicar DESPUÉS de desplegar (si no, la imagen da 404 y se pinta el genérico, sin romper nada).
-- Sin escudo (genérico): Bari, Varese, Rimini, Modena y Fiorenzuola (en Wikipedia solo está el del club refundado),
-- Lodigiani (imagen de 49 px), Herning Fremad (azul oscuro sobre transparente, no se ve), Seattle Sounders de la NASL
-- (solo el rótulo), Viareggio, Iperzola, North Jersey Imperials, RCH y UJA Alfortville (sin imagen de su club).
update futrack.clubes c set escudo_url = '/escudos-clubes/' || v.id || '.webp', escudo_equipo = v.e from (values
('al-nasr-dubai', 'wikipedia:File:Al-Nasr SC (Dubai) logo.svg'),
('amiens', 'wikipedia:File:Amiens SC logo.svg'),
('angers', 'wikipedia:File:Angers Sporting Club de l''Ouest logo.svg'),
('brasiliense', 'wikipedia:File:Brasiliense FC logo.svg'),
('brentford', 'wikipedia:File:Brentford FC crest.svg'),
('chesterfield', 'wikipedia:File:Chesterfield FC crest.svg'),
('chiasso', 'wikipedia:File:FC Chiasso logo.svg'),
('cska-moscu', 'wikipedia:File:PFK CSKA Logo.svg'),
('dinamo-moscu', 'wikipedia:File:Dynamo Moscow logo.svg'),
('domzale', 'wikipedia:File:NK Domzale logo.svg'),
('dunkerque', 'wikipedia:File:USL Dunkerque crest.svg'),
('eintracht-braunschweig', 'wikipedia:File:Eintracht Braunschweig logo.svg'),
('empoli', 'wikipedia:File:Empoli FC crest.svg'),
('figueirense', 'wikipedia:File:Figueirense Futebol Clube logo.svg'),
('ifk-goteborg', 'wikipedia:File:IFK Goteborg logo.svg'),
('memphis-901', 'wikipedia:File:Memphis 901 FC logo.svg'),
('notts-county', 'wikipedia:File:Notts County Logo.svg'),
('olaria', 'wikipedia:File:Olaria Atlético Clube.svg'),
('paris-13-atletico', 'wikipedia:File:Paris 13 Atletico logo.svg'),
('plymouth-argyle', 'wikipedia:File:Plymouth Argyle F.C. logo.svg'),
('sakaryaspor', 'wikipedia:File:Sakaryaspor crest.png'),
('san-antonio-thunder', 'wikipedia:File:San Antonio2 Thunder.png'),
('sepahan', 'wikipedia:File:Sepahan New Logo.svg'),
('slovan-bratislava', 'wikipedia:File:SK Slovan Bratislava logo.svg'),
('southport', 'wikipedia:File:Southport FC crest.svg'),
('spartak-moscu', 'wikipedia:File:FC Spartak Moscow crest.svg'),
('spartak-subotica', 'wikipedia:File:Spartaksubotica.png'),
('treviso', 'wikipedia:File:Treviso FBC 1993 logo.svg'),
('waterford', 'wikipedia:File:Waterford F.C. 2026 crest.svg'),
('zagorje', 'wikipedia:File:NK Zagorje.png'),
('zenit', 'wikipedia:File:FC Zenit Saint Petersburg crest.svg')
) v(id, e) where c.id = v.id and c.escudo_url is null;

-- Refundados: que el importador de TheSportsDB no les ponga el escudo del club de ahora (aplicada ya el 21 dic).
update futrack.clubes set busqueda = null where id in ('bari', 'varese', 'rimini', 'modena') and escudo_url is null;
