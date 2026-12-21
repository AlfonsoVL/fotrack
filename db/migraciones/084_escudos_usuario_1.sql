-- 21 dic 2026: escudos que mandó el usuario (primera tanda del listado de clubes sin escudo), en public/escudos-clubes/<id>.webp.
-- Aplicar DESPUÉS de desplegar (las imágenes tienen que estar servidas).
update futrack.clubes c set escudo_url = '/escudos-clubes/' || v.id || '.webp', escudo_equipo = 'usuario' from (values
('america-futebol-clube'), ('barmbek-uhlenhorst'), ('blacktown-city-fc'), ('dynamo-dresden'), ('lanus'), ('lask'), ('marconi-stallions'), ('skn-st-polten'), ('jorge-wilstermann'), ('noroeste'), ('rs-futebol'),
('hebros-harmanli'), ('germinal-beerschot'), ('sao-cristovao-de-futebol-e-regatas'), ('toronto-blizzard'), ('lokeren'),
('asec-mimosas'), ('al-wakrah'), ('lusail'), ('vancouver-whitecaps-nasl'), ('dukla-praga'), ('usti-nad-labem'),
('marsonia'), ('herning-fremad'), ('koge'), ('9-de-octubre'), ('al-ahli'), ('falkirk'), ('cd-mirandes'), ('fc-andorra'), ('linares-deportivo'), ('miami-fc'),
('new-england-revolution'), ('seattle-sounders-nasl'), ('kumu'), ('ac-ajaccio'), ('sc-toulon'), ('uja-alfortville'), ('bradford-city'), ('ascoli'), ('bari'), ('benevento'),
('carpi'), ('fiorenzuola'), ('marsala'), ('messina'), ('modena'), ('pescara'), ('piacenza'), ('rimini'), ('sambenedettese'), ('savona'),
('spezia'), ('trapani'), ('trento'), ('varese'), ('viareggio'), ('us-marocaine'), ('maxaquene'), ('celaya'), ('santos-laguna'), ('toluca'),
('agovv'), ('fortuna-sittard'), ('leca'), ('uniao-de-tomar'), ('lokomotiv-moscu'), ('bsk-borca'), ('basanez'), ('boston-river'), ('defensor'), ('juventud-las-piedras'),
('portuguesa-venezuela'), ('new-jersey-americans'), ('iperzola')
) as v(id) where c.id = v.id and c.escudo_url is null;
