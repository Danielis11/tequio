-- Tequio: arreglo para la advertencia "Security Definer View".
-- Solo para proyectos donde ya se corrió una versión anterior de esquema.sql.
-- Las vistas pasan a usar los permisos de quien consulta (security_invoker).

-- El conteo de ofertas sale de una función que solo devuelve el número,
-- sin dejar ver el contenido de las ofertas.
create or replace function public.conteo_ofertas(trabajo uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.ofertas where trabajo_id = trabajo
$$;

create or replace view public.trabajos_con_ofertas with (security_invoker = true) as
select t.id, t.autor_id, t.oficio, t.titulo, t.detalle, t.lugar, t.fotos, t.estado, t.creado,
       public.conteo_ofertas(t.id) as ofertas
from public.trabajos t;

-- Los perfiles solo tienen datos públicos (nombre, oficio, comunidad, años).
drop policy if exists "ver mi perfil" on public.perfiles;
create policy "ver perfiles" on public.perfiles for select using (true);

alter view public.trabajadores set (security_invoker = true);
