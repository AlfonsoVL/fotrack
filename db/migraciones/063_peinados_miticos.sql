-- Peinados míticos del retrato (20 dic 2026): a algunos futbolistas del catálogo se les pone el peinado por el que se les
-- recuerda (piezas nuevas de public/jugadores/, tools/preparar_peinados.py). Mismo cambio en db/aspecto/aspecto_futbolistas.py.
-- Aplicar después de desplegar el código: con el código de antes, un peinado desconocido sale como calvo.
update futrack.futbolistas f set avatar = coalesce(f.avatar, '{}'::jsonb) || jsonb_build_object('pelo', v.pelo) from (values
('ronaldo-nazario','media-luna'),
('roberto-baggio','coletita'),
('diego-maradona','rizos-80'),
('carles-puyol','melena-rizada'),
('fernando-redondo','melena-lisa'),
('gabriel-batistuta','melena-lisa'),
('gareth-bale','mono-alto')
) v(id, pelo) where f.id = v.id;
