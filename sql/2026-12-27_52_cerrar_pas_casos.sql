-- SQL 52 · Portal del PAS: cierra la lectura directa de pas_casos (paso 2 de 2)
-- (2026-12-27). Correr SOLO con el SQL 51 corrido y la app nueva ya publicada: con la app vieja, el portal queda sin casos.
--
-- El PAS deja de poder leer la tabla, también consultando la base por fuera de la app. Sigue pudiendo derivar casos
-- (permiso pas_deriva_casos) y ve los suyos por la función casos_portal. El administrador no cambia.

do $fn$
begin
  if to_regprocedure('public.casos_portal()') is null then
    raise exception 'Falta correr el SQL 51';
  end if;
  drop policy if exists pas_ve_sus_casos on public.pas_casos;
end $fn$;

-- Control: tienen que quedar admin_todo y pas_deriva_casos
select policyname, cmd from pg_policies where schemaname = 'public' and tablename = 'pas_casos' order by 1;

-- ── PARA VOLVER ATRÁS ──────────────────────────────────────────────────────
-- create policy pas_ve_sus_casos on public.pas_casos
--   for select to authenticated using (pas_id::text = (select public.mi_pas_id()));
