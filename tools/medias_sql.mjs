// Genera la migración 018 a partir de src/data/medias.js: columna futbolistas.media, sus valores y el marco
// (futrack._rareza_jugador) sacado de esa media. Uso: node tools/medias_sql.mjs > db/migraciones/018_medias_a_mano.sql
import { readFileSync } from 'node:fs';
import { MEDIAS } from '../src/data/medias.js';

const m017 = readFileSync(new URL('../db/migraciones/017_rareza_por_calidad.sql', import.meta.url), 'utf8');
const ini = m017.indexOf('create or replace function futrack._rareza_jugador');
const fin = m017.indexOf('$$;', m017.indexOf('$$', ini) + 2) + 3;
const formula = m017.slice(ini, fin).replace('futrack._rareza_jugador', 'futrack._rareza_formula');

const valores = Object.entries(MEDIAS).map(([id, m]) => `('${id.replace(/'/g, "''")}', ${m})`).join(',\n  ');
console.log(`-- Media de cada futbolista puesta a mano (3 dic 2026). La fórmula automática (partidos con la selección y
-- clubes grandes) premiaba a quien había pasado por muchos clubes: Haaland salía bronce y Raúl, Kaká o Benzema
-- plata, mientras Morata o Quaresma salían oro. Ahora el marco sale de esta media (oro desde 86, plata 81-85,
-- bronce hasta 80; nivel Leyenda, siempre leyenda) y en el juego los atributos se ajustan a ella.
-- Generada con: node tools/medias_sql.mjs (de src/data/medias.js).

alter table futrack.futbolistas add column if not exists media smallint check (media between 1 and 99);

update futrack.futbolistas f set media = v.media from (values
  ${valores}
) v(id, media) where f.id = v.id;

-- La fórmula de antes queda para los futbolistas sin media.
${formula}

create or replace function futrack._rareza_jugador(p_id text) returns text language sql stable as $$
  select case when f.nivel = 'leyenda' then 'leyenda'
    when f.media is not null then case when f.media >= 86 then 'oro' when f.media >= 81 then 'plata' else 'bronce' end
    else futrack._rareza_formula(f.id) end
  from futrack.futbolistas f where f.id = p_id
$$;

-- Cromos ya conseguidos: su color pasa al de la nueva media.
update futrack.cromos c set rareza = futrack._rareza_jugador(c.futbolista_id)
where c.rareza is distinct from futrack._rareza_jugador(c.futbolista_id);
`);
