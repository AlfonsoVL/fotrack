-- 13 dic 2026: aviso nuevo «Empieza tu partido» (liga-partido; partidos de la jornada escalonados). Quien ya había
-- elegido sus tipos y tenía puesto «Empieza la jornada» (liga-directo) lo recibe también; se puede quitar en Ajustes.
update futrack.push_suscripciones set tipos = array_append(tipos, 'liga-partido')
  where tipos is not null and 'liga-directo' = any(tipos) and not ('liga-partido' = any(tipos));
