-- SQL 54 · Portal del PAS: cierra la lectura directa de pas_lista y pas_eventos (paso 2 de 2)
-- (2026-12-27). Correr SOLO con el SQL 53 corrido y la app nueva ya publicada. El administrador no cambia.

do $fn$
begin
  if to_regprocedure('public.mi_ficha_portal()') is null or to_regprocedure('public.eventos_portal()') is null then
    raise exception 'Falta correr el SQL 53';
  end if;
  drop policy if exists pas_ve_su_ficha on public.pas_lista;
  drop policy if exists pas_ve_eventos on public.pas_eventos;
end $fn$;

-- Control: en las dos tablas tiene que quedar solo admin_todo
select tablename, policyname from pg_policies where schemaname = 'public' and tablename in ('pas_lista', 'pas_eventos') order by 1, 2;

-- ── PARA VOLVER ATRÁS ──────────────────────────────────────────────────────
-- create policy pas_ve_su_ficha on public.pas_lista
--   for select to authenticated using (pas_id::text = (select public.mi_pas_id()));
-- create policy pas_ve_eventos on public.pas_eventos
--   for select to authenticated using (caso_id in (select m from public.mis_casos() m));
