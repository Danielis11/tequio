-- Tequio etapa 2: aceptar ofertas, WhatsApp del trabajador y reseñas.
-- Córrelo después de esquema.sql. Se puede correr varias veces.

-- ---------- Estado de cada oferta ----------

alter table public.ofertas add column if not exists estado text not null default 'pendiente'
  check (estado in ('pendiente','aceptada','rechazada'));

-- ---------- WhatsApp del trabajador ----------
-- Tabla aparte para que el teléfono no sea público: solo lo ve el dueño
-- y el cliente que le aceptó una oferta.

create table if not exists public.contactos (
  id uuid primary key references public.perfiles on delete cascade,
  telefono text not null check (telefono ~ '^[0-9]{10}$')
);
alter table public.contactos enable row level security;

drop policy if exists "ver contacto" on public.contactos;
create policy "ver contacto" on public.contactos for select to authenticated using (
  id = auth.uid()
  or exists (
    select 1 from public.ofertas o join public.trabajos t on t.id = o.trabajo_id
    where o.trabajador_id = contactos.id and o.estado = 'aceptada' and t.autor_id = auth.uid()
  )
);
drop policy if exists "guardar mi contacto" on public.contactos;
create policy "guardar mi contacto" on public.contactos for insert to authenticated with check (id = auth.uid());
drop policy if exists "editar mi contacto" on public.contactos;
create policy "editar mi contacto" on public.contactos for update to authenticated using (id = auth.uid());

-- ---------- Ofertas: solo con perfil de oficio y en trabajos abiertos ----------

drop policy if exists "enviar oferta" on public.ofertas;
create policy "enviar oferta" on public.ofertas for insert to authenticated with check (
  trabajador_id = auth.uid()
  and estado = 'pendiente'
  and exists (select 1 from public.perfiles p where p.id = auth.uid() and p.oficio is not null)
  and exists (
    select 1 from public.trabajos t
    where t.id = ofertas.trabajo_id and t.estado = 'abierto' and t.autor_id <> auth.uid()
  )
);

-- ---------- Aceptar una oferta y terminar el trabajo ----------
-- Funciones para que el estado solo cambie en el orden correcto:
-- abierto → asignado (al aceptar) → terminado.

create or replace function public.aceptar_oferta(oferta uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajo uuid;
begin
  select o.trabajo_id into v_trabajo
  from public.ofertas o join public.trabajos t on t.id = o.trabajo_id
  where o.id = oferta and t.autor_id = auth.uid() and t.estado = 'abierto' and o.estado = 'pendiente';

  if v_trabajo is null then
    raise exception 'Esta oferta ya no se puede aceptar.';
  end if;

  update public.ofertas
  set estado = case when id = oferta then 'aceptada' else 'rechazada' end
  where trabajo_id = v_trabajo;

  update public.trabajos set estado = 'asignado' where id = v_trabajo;
end
$$;

create or replace function public.terminar_trabajo(trabajo uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.trabajos set estado = 'terminado'
  where id = trabajo and autor_id = auth.uid() and estado = 'asignado';

  if not found then
    raise exception 'Solo puedes terminar un trabajo que ya tiene a alguien asignado.';
  end if;
end
$$;

revoke execute on function public.aceptar_oferta(uuid), public.terminar_trabajo(uuid) from public, anon;
grant execute on function public.aceptar_oferta(uuid), public.terminar_trabajo(uuid) to authenticated;

-- ---------- Reseñas: solo quien contrató, y cuando ya terminó ----------

drop policy if exists "escribir resena" on public.resenas;
create policy "escribir resena" on public.resenas for insert to authenticated with check (
  autor_id = auth.uid()
  and exists (
    select 1 from public.trabajos t join public.ofertas o on o.trabajo_id = t.id
    where t.id = resenas.trabajo_id and t.autor_id = auth.uid() and t.estado = 'terminado'
      and o.trabajador_id = resenas.trabajador_id and o.estado = 'aceptada'
  )
);

-- ---------- Ofertas con los datos para mostrarlas ----------
-- Usa los permisos de quien consulta: cada quien ve solo las ofertas que mandó
-- o las que recibió, y el teléfono solo aparece si la oferta fue aceptada.

create or replace view public.ofertas_detalle with (security_invoker = true) as
select o.id, o.trabajo_id, o.trabajador_id, o.precio, o.mensaje, o.estado, o.creado,
       t.titulo as trabajo_titulo, t.estado as trabajo_estado, t.autor_id as trabajo_autor,
       w.nombre, w.oficio, w.anios, w.rating, w.resenas,
       c.telefono,
       exists (
         select 1 from public.resenas r where r.trabajo_id = o.trabajo_id and r.autor_id = t.autor_id
       ) as resenada
from public.ofertas o
join public.trabajos t on t.id = o.trabajo_id
left join public.trabajadores w on w.id = o.trabajador_id
left join public.contactos c on c.id = o.trabajador_id;

grant select on public.ofertas_detalle to authenticated;
