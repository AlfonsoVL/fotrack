-- 21 dic 2026: escudos que mandó el usuario (primera tanda del listado de clubes sin escudo), en public/escudos-clubes/<id>.webp.
-- Aplicar DESPUÉS de desplegar (las imágenes tienen que estar servidas).
update futrack.clubes c set escudo_url = '/escudos-clubes/' || v.id || '.webp', escudo_equipo = 'usuario' from (values
('america-futebol-clube'), ('barmbek-uhlenhorst'), ('blacktown-city-fc'), ('dynamo-dresden'), ('lanus'), ('lask'), ('marconi-stallions'), ('skn-st-polten'), ('jorge-wilstermann'), ('noroeste'), ('rs-futebol'),
('hebros-harmanli'), ('germinal-beerschot'), ('sao-cristovao-de-futebol-e-regatas'), ('toronto-blizzard'), ('lokeren'),
('asec-mimosas'), ('al-wakrah'), ('lusail'), ('vancouver-whitecaps-nasl'), ('dukla-praga'), ('usti-nad-labem')
) as v(id) where c.id = v.id and c.escudo_url is null;
