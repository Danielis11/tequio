-- Tequio: esquema de la base de datos.
-- Pégalo completo en Supabase → SQL Editor → New query → Run.

-- ---------- Tablas ----------

create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null check (char_length(nombre) between 3 and 60),
  oficio text check (oficio in ('plomeria','electricidad','mecanica','carpinteria','albanileria','herreria')),
  comunidad text,
  anios int not null default 0 check (anios between 0 and 70),
  creado timestamptz not null default now()
);

create table public.trabajos (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null default auth.uid() references auth.users on delete cascade,
  oficio text not null check (oficio in ('plomeria','electricidad','mecanica','carpinteria','albanileria','herreria')),
  titulo text not null check (char_length(titulo) between 3 and 70),
  detalle text not null default '',
  lugar text not null,
  fotos text[] not null default '{}' check (cardinality(fotos) between 1 and 4),
  estado text not null default 'abierto' check (estado in ('abierto','asignado','terminado')),
  creado timestamptz not null default now()
);
create index trabajos_creado_idx on public.trabajos (creado desc);

create table public.ofertas (
  id uuid primary key default gen_random_uuid(),
  trabajo_id uuid not null references public.trabajos on delete cascade,
  trabajador_id uuid not null default auth.uid() references auth.users on delete cascade,
  precio numeric(10,2) check (precio >= 0),
  mensaje text not null default '',
  creado timestamptz not null default now(),
  unique (trabajo_id, trabajador_id)
);

create table public.resenas (
  id uuid primary key default gen_random_uuid(),
  trabajador_id uuid not null references public.perfiles on delete cascade,
  autor_id uuid not null default auth.uid() references auth.users on delete cascade,
  trabajo_id uuid references public.trabajos on delete set null,
  estrellas int not null check (estrellas between 1 and 5),
  comentario text not null default '',
  creado timestamptz not null default now(),
  unique (trabajo_id, autor_id)
);

-- ---------- Seguridad (RLS) ----------

alter table public.perfiles enable row level security;
alter table public.trabajos enable row level security;
alter table public.ofertas enable row level security;
alter table public.resenas enable row level security;

-- Perfiles: solo tienen datos públicos, así que cualquiera los ve; cada quien edita el suyo.
create policy "ver perfiles" on public.perfiles for select using (true);
create policy "crear mi perfil" on public.perfiles for insert to authenticated with check (id = auth.uid());
create policy "editar mi perfil" on public.perfiles for update to authenticated using (id = auth.uid());

-- Trabajos: cualquiera los ve; solo el autor los crea, edita o borra.
create policy "ver trabajos" on public.trabajos for select using (true);
create policy "publicar trabajo" on public.trabajos for insert to authenticated with check (autor_id = auth.uid());
create policy "editar mi trabajo" on public.trabajos for update to authenticated using (autor_id = auth.uid());
create policy "borrar mi trabajo" on public.trabajos for delete to authenticated using (autor_id = auth.uid());

-- Ofertas: las ve quien la mandó y el dueño del trabajo. No puedes ofertar en tu propio trabajo.
create policy "ver ofertas" on public.ofertas for select to authenticated using (
  trabajador_id = auth.uid()
  or exists (select 1 from public.trabajos t where t.id = trabajo_id and t.autor_id = auth.uid())
);
create policy "enviar oferta" on public.ofertas for insert to authenticated with check (
  trabajador_id = auth.uid()
  and not exists (select 1 from public.trabajos t where t.id = trabajo_id and t.autor_id = auth.uid())
);
create policy "retirar mi oferta" on public.ofertas for delete to authenticated using (trabajador_id = auth.uid());

-- Reseñas: públicas; cada quien escribe las suyas y no se califica a sí mismo.
create policy "ver resenas" on public.resenas for select using (true);
create policy "escribir resena" on public.resenas for insert to authenticated with check (
  autor_id = auth.uid() and trabajador_id <> auth.uid()
);

-- ---------- Vistas públicas ----------
-- Usan los permisos de quien consulta (security_invoker). El conteo de ofertas sale
-- de una función que solo devuelve el número, sin dejar ver el contenido de las ofertas.

create function public.conteo_ofertas(trabajo uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.ofertas where trabajo_id = trabajo
$$;

create view public.trabajos_con_ofertas with (security_invoker = true) as
select t.id, t.autor_id, t.oficio, t.titulo, t.detalle, t.lugar, t.fotos, t.estado, t.creado,
       public.conteo_ofertas(t.id) as ofertas
from public.trabajos t;

create view public.trabajadores with (security_invoker = true) as
select p.id, p.nombre, p.oficio, p.comunidad as lugar, p.anios,
       round(avg(r.estrellas)::numeric, 1) as rating,
       count(r.id)::int as resenas
from public.perfiles p
left join public.resenas r on r.trabajador_id = p.id
where p.oficio is not null
group by p.id;

grant select on public.trabajos_con_ofertas, public.trabajadores to anon, authenticated;

-- ---------- Fotos (Storage) ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Cada usuario sube solo dentro de su carpeta: fotos/<su id>/archivo.jpg
create policy "subir mis fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "borrar mis fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
