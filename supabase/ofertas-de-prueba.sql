-- Tequio: ofertas de prueba para TUS trabajos.
-- Después de publicar un trabajo con tu cuenta, corre esto en el SQL Editor:
-- los trabajadores de muestra (muestra.sql) del mismo oficio te mandan una oferta,
-- y así puedes probar "Aceptar oferta" sin una segunda cuenta.

insert into public.ofertas (trabajo_id, trabajador_id, precio, mensaje)
select t.id, p.id, 300 + floor(random() * 9) * 100, 'Oferta de prueba: puedo ir esta semana.'
from public.trabajos t
join auth.users u on u.id = t.autor_id
join public.perfiles p on p.oficio = t.oficio
where u.email not like '%.demo@example.com'
  and p.id::text like 'a0000000-%'
  and t.estado = 'abierto'
on conflict (trabajo_id, trabajador_id) do nothing;
