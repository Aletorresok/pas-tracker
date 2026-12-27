-- SQL 51 · Portal del PAS: qué datos de sus casos puede ver (paso 1 de 2)
-- (2026-12-27). No cambia nada de lo que se ve hoy. Se puede volver a correr sin problema.
--
-- Hasta ahora el portal pedía la fila entera de pas_casos: no mostraba honorarios ni próxima acción, pero llegaban al
-- navegador. Desde ahora pide esta función, que devuelve solo la lista de abajo.
--
-- ORDEN: 1) correr este SQL · 2) publicar la app (merge) · 3) correr el SQL 52, que cierra la lectura directa.

begin;

-- 1) Casos del PAS conectado (el administrador ve todos), solo con los datos que el portal muestra o usa.
--    Lo que no está en la lista no sale de la base. comision_por_pagar evita mandar las fechas y el estado de los honorarios.
create or replace function public.casos_portal()
returns jsonb language sql stable security definer set search_path = public as $fn$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id,
           'pas_id', c.pas_id,
           'asegurado', c.asegurado,
           'dni_asegurado', c.dni_asegurado,
           'telefono_asegurado', c.telefono_asegurado,
           'patente', c.patente,
           'compania_aseguradora', c.compania_aseguradora,
           'estado', c.estado,
           'origen', c.origen,
           'revisado_en', c.revisado_en,
           'mensaje_cliente', c.mensaje_cliente,
           'fecha_siniestro', c.fecha_siniestro,
           'fecha_derivacion', c.fecha_derivacion,
           'fecha_inicio_reclamo', c.fecha_inicio_reclamo,
           'fecha_reclamo', c.fecha_reclamo,
           'fecha_ultimo_reclamo', c.fecha_ultimo_reclamo,
           'fecha_ultimo_movimiento', c.fecha_ultimo_movimiento,
           'fecha_ofrecimiento', c.fecha_ofrecimiento,
           'fecha_mediacion', c.fecha_mediacion,
           'fecha_aceptacion', c.fecha_aceptacion,
           'fecha_firma', c.fecha_firma,
           'plazo_pago', c.plazo_pago,
           'fecha_pago', c.fecha_pago,
           'fecha_cobro', c.fecha_cobro,
           'monto_ofrecimiento', c.monto_ofrecimiento,
           'monto_acordado', c.monto_acordado,
           'monto_cobro_asegurado', c.monto_cobro_asegurado,
           -- Su comisión: la ve quien ya la tiene cargada
           'monto_comision_pas', c.monto_comision_pas,
           'fecha_pago_comision', c.fecha_pago_comision,
           'pago_comision_id', c.pago_comision_id,
           -- Mismo criterio que comisionPorPagar (utils/metricas.js)
           'comision_por_pagar', coalesce(c.monto_comision_pas, 0) > 0
                                 and c.estado is distinct from 'desistido'
                                 and c.fecha_pago_comision is null
                                 and (c.fecha_cobro_honorarios is not null
                                      or c.estado_honorarios is not distinct from 'COBRADO'
                                      or c.estado is not distinct from 'cobrado')
         ) order by c.created_at desc), '[]'::jsonb)
    from pas_casos c
   where (select es_admin()) or c.pas_id::text = (select mi_pas_id())
$fn$;
revoke all on function public.casos_portal() from public, anon;
grant execute on function public.casos_portal() to authenticated;

-- 2) Ids de los casos del PAS conectado. La usan los permisos de movimientos y agenda, que hasta ahora
--    leían pas_casos con el permiso del PAS (y dejarían de andar al cerrarlo en el SQL 52).
create or replace function public.mis_casos()
returns setof uuid language sql stable security definer set search_path = public as $fn$
  select id from pas_casos where pas_id::text = (select mi_pas_id())
$fn$;
revoke all on function public.mis_casos() from public, anon;
grant execute on function public.mis_casos() to authenticated;

drop policy if exists pas_ve_movimientos on public.acciones;
create policy pas_ve_movimientos on public.acciones
  for select to authenticated using (visible_pas and caso_id in (select m::text from public.mis_casos() m));

drop policy if exists pas_ve_eventos on public.pas_eventos;
create policy pas_ve_eventos on public.pas_eventos
  for select to authenticated using (caso_id in (select m from public.mis_casos() m));

commit;

-- Control: 2 funciones y 2 permisos
select (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('casos_portal', 'mis_casos')) as funciones,
       (select count(*) from pg_policies where schemaname = 'public' and policyname in ('pas_ve_movimientos', 'pas_ve_eventos')) as permisos;
