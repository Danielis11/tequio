-- Tequio etapa 3: un administrador aprueba los perfiles de oficio nuevos.
-- Córrelo después de etapa2.sql. Se puede correr varias veces.
--
-- Al final de este archivo hay una línea para volverte administrador:
-- cambia el correo por el tuyo antes de correrlo.

-- ---------- Administradores ----------

create table if not exists public.admins (
  id uuid primary key references auth.users on delete cascade
);
alter table public.admins enable row level security;
-- Sin políticas: nadie la lee ni la cambia desde la app, solo con es_admin().

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where id = auth.uid())
$$;

revoke execute on function public.es_admin() from public;
grant execute on function public.es_admin() to anon, authenticated;

-- ---------- Estado de cada perfil ----------
-- pendiente: recién creado, no aparece en la lista ni puede mandar ofertas.
-- aprobado: lo revisó un administrador.
-- rechazado: el administrador no lo aceptó.

alter table public.perfiles add column if not exists estado text not null default 'pendiente'
  check (estado in ('pendiente','aprobado','rechazado'));

-- Los perfiles que ya existían antes de este cambio quedan aprobados una sola vez.
do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'perfiles_estado') then
    update public.perfiles set estado = 'aprobado' where estado = 'pendiente';
  end if;
end
$$;

-- Un usuario no puede aprobarse a sí mismo. Si cambia su oficio, o corrige un perfil
-- rechazado, vuelve a revisión.
-- Desde el SQL Editor (sin usuario) sí se puede poner cualquier estado.
create or replace function public.perfiles_estado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or public.es_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.estado := 'pendiente';
  elsif new.oficio is distinct from old.oficio or old.estado = 'rechazado' then
    new.estado := 'pendiente';
  else
    new.estado := old.estado;
  end if;
  return new;
end
$$;

drop trigger if exists perfiles_estado on public.perfiles;
create trigger perfiles_estado before insert or update on public.perfiles
  for each row execute function public.perfiles_estado();

-- ---------- Solo los aprobados aparecen en la lista ----------

create or replace view public.trabajadores with (security_invoker = true) as
select p.id, p.nombre, p.oficio, p.comunidad as lugar, p.anios,
       round(avg(r.estrellas)::numeric, 1) as rating,
       count(r.id)::int as resenas
from public.perfiles p
left join public.resenas r on r.trabajador_id = p.id
where p.oficio is not null and p.estado = 'aprobado'
group by p.id;

grant select on public.trabajadores to anon, authenticated;

-- ---------- Solo los aprobados mandan ofertas ----------

drop policy if exists "enviar oferta" on public.ofertas;
create policy "enviar oferta" on public.ofertas for insert to authenticated with check (
  trabajador_id = auth.uid()
  and estado = 'pendiente'
  and exists (select 1 from public.perfiles p where p.id = auth.uid() and p.oficio is not null and p.estado = 'aprobado')
  and exists (
    select 1 from public.trabajos t
    where t.id = ofertas.trabajo_id and t.estado = 'abierto' and t.autor_id <> auth.uid()
  )
);

-- ---------- Funciones del administrador ----------

create or replace function public.perfiles_por_revisar()
returns table (id uuid, nombre text, oficio text, comunidad text, anios int, estado text, creado timestamptz, email text, telefono text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede ver esto.';
  end if;
  return query
    select p.id, p.nombre, p.oficio, p.comunidad, p.anios, p.estado, p.creado, u.email::text, c.telefono
    from public.perfiles p
    join auth.users u on u.id = p.id
    left join public.contactos c on c.id = p.id
    where p.oficio is not null
    order by (p.estado = 'pendiente') desc, p.creado desc;
end
$$;

create or replace function public.revisar_perfil(perfil uuid, nuevo_estado text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede aprobar perfiles.';
  end if;
  if nuevo_estado not in ('pendiente','aprobado','rechazado') then
    raise exception 'Estado no válido.';
  end if;
  update public.perfiles set estado = nuevo_estado where id = perfil;
  if not found then
    raise exception 'Ese perfil ya no existe.';
  end if;
end
$$;

revoke execute on function public.perfiles_por_revisar(), public.revisar_perfil(uuid, text) from public, anon;
grant execute on function public.perfiles_por_revisar(), public.revisar_perfil(uuid, text) to authenticated;

-- ---------- Volverte administrador ----------
-- Primero entra una vez a la app con tu correo (para que exista tu usuario),
-- luego cambia el correo de abajo y corre solo esta línea.

-- insert into public.admins (id) select id from auth.users where email = 'tu-correo@ejemplo.com' on conflict do nothing;
