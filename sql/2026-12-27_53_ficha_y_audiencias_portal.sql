-- SQL 53 · Portal del PAS: su nombre y sus audiencias por función (paso 1 de 2)
-- (2026-12-27). No cambia nada de lo que se ve hoy. Se puede volver a correr sin problema.
--
-- El PAS podía leer su fila entera de pas_lista (contacto, respuesta, seguimiento, prioridad) y de pas_eventos
-- (notas, lugar, link), aunque el portal no los muestre. Desde ahora el portal pide estas dos funciones.
--
-- ORDEN: 1) correr este SQL · 2) publicar la app (merge) · 3) correr el SQL 54, que cierra la lectura directa.

begin;

-- 1) Datos del PAS conectado: solo el nombre
create or replace function public.mi_ficha_portal()
returns jsonb language sql stable security definer set search_path = public as $fn$
  select jsonb_build_object('nombre', l.nombre)
    from pas_lista l where l.pas_id::text = (select mi_pas_id()) limit 1
$fn$;
revoke all on function public.mi_ficha_portal() from public, anon;
grant execute on function public.mi_ficha_portal() to authenticated;

-- 2) Próximas mediaciones y audiencias de sus casos (el administrador, de todos): caso, tipo y fecha
create or replace function public.eventos_portal()
returns jsonb language sql stable security definer set search_path = public as $fn$
  select coalesce(jsonb_agg(jsonb_build_object('caso_id', e.caso_id, 'tipo', e.tipo, 'inicio', e.inicio) order by e.inicio), '[]'::jsonb)
    from pas_eventos e
   where e.tipo in ('mediacion', 'audiencia')
     and e.inicio >= now() - interval '2 hours'
     and e.caso_id is not null
     and ((select es_admin()) or e.caso_id in (select m from mis_casos() m))
$fn$;
revoke all on function public.eventos_portal() from public, anon;
grant execute on function public.eventos_portal() to authenticated;

commit;

-- Control: tiene que decir 2
select count(*) as funciones from pg_proc where pronamespace = 'public'::regnamespace and proname in ('mi_ficha_portal', 'eventos_portal');
