-- 21 dic 2026: escudo del Lodigiani (el «L» con el balón y las rayas azul, blanca y roja, del club de antes de 2005), mandado por el usuario.
update futrack.clubes set escudo_url = '/escudos-clubes/lodigiani.webp', escudo_equipo = 'usuario'
where id = 'lodigiani' and escudo_url is null;
