-- Futrack · importador de Wikidata: qid de clubes y futbolistas; el calendario solo usa futbolistas verificados.
-- Los importados entran con verificado = false y no salen en el álbum ni en retos hasta revisarlos.
alter table futrack.clubes add column if not exists wikidata text unique;

alter table futrack.futbolistas add column if not exists wikidata text unique;

do $$
declare d text; n text;
begin
  d := pg_get_functiondef('futrack.programar_retos(date, int)'::regprocedure);
  n := regexp_replace(d, $r$from futrack\.futbolistas where nivel = nv;$r$, $r$from futrack.futbolistas where nivel = nv and verificado;$r$);
  if n = d then raise exception 'programar_retos: no se encontró el punto de cambio'; end if;
  execute n;
end $$;
