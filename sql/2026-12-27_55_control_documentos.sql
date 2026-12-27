-- SQL 55 · Control de documentación por caso (2026-12-27)
-- La app de la compu mira la carpeta de cada caso y guarda acá el resultado, para verlo en el celular con su fecha.
-- Solo cantidades por tipo ({"DNI": 2, "FOTOS": 5}): nunca nombres de archivos ni el número de CBU.
-- Va en una tabla aparte, que solo lee el administrador: el PAS no la ve.
-- No borra ni cambia datos. Se puede volver a correr. Correrlo antes de publicar el cambio.

-- 1) Resultado de la última revisión de cada caso
create table if not exists public.control_documentos (
  caso_id            uuid primary key references public.pas_casos(id) on delete cascade,
  carpeta_encontrada boolean not null default false,
  tipos              jsonb not null default '{}'::jsonb,
  sin_clasificar     integer not null default 0,
  revisado_en        timestamptz not null default now()
);
alter table public.control_documentos enable row level security;
revoke all on public.control_documentos from anon;
grant select, insert, update, delete on public.control_documentos to authenticated;
drop policy if exists admin_todo on public.control_documentos;
create policy admin_todo on public.control_documentos
  for all to authenticated using ((select public.es_admin())) with check ((select public.es_admin()));

-- 2) El cliente también puede subir la constancia de CBU y el escrito firmado (misma función del SQL 11, con dos tipos más)
create or replace function public.autorizar_subida_cliente(p_patente text, p_dni text, p_caso_id uuid, p_tipo text, p_nombre text)
returns text language plpgsql security definer set search_path = public as $fn$
declare
  v_ruta text;
begin
  if not cliente_es_dueno(p_patente, p_dni, p_caso_id) then
    raise exception 'no_autorizado';
  end if;
  if p_tipo not in ('DNI', 'LICENCIA', 'CEDULA', 'FOTOS', 'ESCRITO', 'DENUNCIA', 'CERTIFICADO', 'PRESUPUESTO', 'CBU', 'OTRO') then
    raise exception 'tipo_invalido';
  end if;
  if (select count(*) from pas_subidas_cliente where caso_id = p_caso_id and creado > now() - interval '1 day') >= 40 then
    raise exception 'demasiadas_subidas';
  end if;
  v_ruta := p_caso_id::text || '/' || replace(gen_random_uuid()::text, '-', '') || '_'
            || left(regexp_replace(coalesce(nullif(p_nombre, ''), 'archivo'), '[^A-Za-z0-9._-]+', '_', 'g'), 60);
  insert into pas_subidas_cliente (caso_id, tipo, nombre_original, ruta) values (p_caso_id, p_tipo, left(p_nombre, 200), v_ruta);
  return v_ruta;
end $fn$;

-- 3) La vista del cliente muestra "Ya lo tenemos" con lo que hay en la carpeta (misma función del SQL 19, suma el control)
create or replace function public.extras_cliente(p_patente text, p_dni text, p_caso_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  v_tenemos jsonb;
  v_evento  jsonb;
begin
  if not cliente_es_dueno(p_patente, p_dni, p_caso_id) then
    return null;
  end if;
  select coalesce(documentacion, '{}'::jsonb) into v_tenemos from pas_casos where id = p_caso_id;
  v_tenemos := v_tenemos || coalesce((select jsonb_object_agg(t, true) from control_documentos d, jsonb_object_keys(d.tipos) t
                                       where d.caso_id = p_caso_id), '{}'::jsonb);
  select jsonb_build_object('tipo', tipo, 'inicio', inicio, 'link', link, 'lugar', lugar) into v_evento
    from pas_eventos
   where caso_id = p_caso_id and inicio >= now() - interval '2 hours' and tipo in ('mediacion', 'audiencia')
   order by inicio limit 1;
  return jsonb_build_object(
    'enviados', coalesce((select jsonb_agg(jsonb_build_object('tipo', tipo, 'nombre', nombre_original, 'creado', creado) order by creado desc)
                            from pas_subidas_cliente where caso_id = p_caso_id and estado in ('subida', 'guardada')), '[]'::jsonb),
    'tenemos', v_tenemos,
    'proximo_evento', v_evento);
end $fn$;

-- Control: tiene que devolver una fila con true, true y true
select to_regclass('public.control_documentos') is not null as tabla,
       (select prosrc like '%CBU%' from pg_proc where proname = 'autorizar_subida_cliente') as sube_cbu,
       (select prosrc like '%control_documentos%' from pg_proc where proname = 'extras_cliente') as extras;
