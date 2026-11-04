-- Tequio: contenido de muestra (vecinos, trabajadores, trabajos, ofertas y reseñas).
-- Pégalo en Supabase → SQL Editor → New query → Run. Se puede correr varias veces.
-- Fotos: Unsplash (licencia libre).
--
-- Para borrar todo el contenido de muestra después:
--   delete from auth.users where email like '%.demo@example.com';

-- ---------- Usuarios de muestra (no pueden iniciar sesión) ----------

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
select '00000000-0000-0000-0000-000000000000', u.id::uuid, 'authenticated', 'authenticated', u.email, '', now(),
       now(), now(), '{"provider":"email","providers":["email"]}', '{}',
       '', '', '', '', '', '', '', ''
from (values
  -- trabajadores
  ('a0000000-0000-4000-a000-000000000001', 'rogelio.demo@example.com'),
  ('a0000000-0000-4000-a000-000000000002', 'lupita.demo@example.com'),
  ('a0000000-0000-4000-a000-000000000003', 'chema.demo@example.com'),
  ('a0000000-0000-4000-a000-000000000004', 'resendiz.demo@example.com'),
  ('a0000000-0000-4000-a000-000000000005', 'juancarlos.demo@example.com'),
  ('a0000000-0000-4000-a000-000000000006', 'elarco.demo@example.com'),
  ('a0000000-0000-4000-a000-000000000007', 'martha.demo@example.com'),
  -- vecinos que publican
  ('c0000000-0000-4000-a000-000000000001', 'vecina1.demo@example.com'),
  ('c0000000-0000-4000-a000-000000000002', 'vecino2.demo@example.com'),
  ('c0000000-0000-4000-a000-000000000003', 'vecina3.demo@example.com'),
  ('c0000000-0000-4000-a000-000000000004', 'vecino4.demo@example.com')
) as u(id, email)
on conflict (id) do nothing;

-- ---------- Perfiles de gente de oficio ----------

insert into public.perfiles (id, nombre, oficio, comunidad, anios) values
  ('a0000000-0000-4000-a000-000000000001', 'Rogelio Martínez', 'plomeria', 'Jalpan Centro', 15),
  ('a0000000-0000-4000-a000-000000000002', 'Lupita Hernández', 'electricidad', 'Valle Verde', 8),
  ('a0000000-0000-4000-a000-000000000003', 'Don Chema Olvera', 'carpinteria', 'Tancoyol', 30),
  ('a0000000-0000-4000-a000-000000000004', 'Taller Hermanos Reséndiz', 'mecanica', 'Jalpan Centro', 12),
  ('a0000000-0000-4000-a000-000000000005', 'Juan Carlos Ramírez', 'albanileria', 'Saldiveña', 10),
  ('a0000000-0000-4000-a000-000000000006', 'Herrería El Arco', 'herreria', 'Jalpan Centro', 20),
  ('a0000000-0000-4000-a000-000000000007', 'Martha Ledesma', 'electricidad', 'Jalpan Centro', 5)
on conflict (id) do nothing;

-- ---------- Trabajos publicados ----------

insert into public.trabajos (id, autor_id, oficio, titulo, detalle, lugar, fotos, creado) values
  ('b0000000-0000-4000-a000-000000000001', 'c0000000-0000-4000-a000-000000000001', 'plomeria',
   'Se gotea la tubería debajo del fregadero',
   'Gotea por la unión del tubo desde hace una semana. Ya puse una cubeta pero se llena en la noche.',
   'Jalpan Centro',
   array['https://images.unsplash.com/photo-1596394723269-b2cbca4e6313?w=1000&q=70&auto=format&fit=crop',
         'https://images.unsplash.com/photo-1526898943670-92bfa9f94c12?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '2 hours'),
  ('b0000000-0000-4000-a000-000000000002', 'c0000000-0000-4000-a000-000000000002', 'electricidad',
   'Instalar 4 contactos en la cocina',
   'Cocina nueva, ya tengo los contactos y el cable. Falta ranurar y conectar.',
   'Valle Verde',
   array['https://images.unsplash.com/photo-1762330464388-de535963b42e?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '5 hours'),
  ('b0000000-0000-4000-a000-000000000003', 'c0000000-0000-4000-a000-000000000003', 'carpinteria',
   'Puerta de madera que ya no cierra',
   'Se hinchó con las lluvias y roza con el piso. Hay que cepillarla y ajustar las bisagras.',
   'Tancoyol',
   array['https://images.unsplash.com/photo-1544641724-73f0d1bee38b?w=1000&q=70&auto=format&fit=crop',
         'https://images.unsplash.com/photo-1503898362-59e068e7f9d8?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '26 hours'),
  ('b0000000-0000-4000-a000-000000000004', 'c0000000-0000-4000-a000-000000000004', 'mecanica',
   'Mi camioneta tarda mucho en arrancar en frío',
   'Nissan 2012. En las mañanas le tengo que dar marcha varias veces. Ya en caliente prende bien.',
   'Jalpan Centro',
   array['https://images.unsplash.com/photo-1625047509248-ec889cbff17f?w=1000&q=70&auto=format&fit=crop',
         'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '30 hours'),
  ('b0000000-0000-4000-a000-000000000005', 'c0000000-0000-4000-a000-000000000001', 'electricidad',
   'Se bota la pastilla cuando prendo el microondas',
   'Pasa casi siempre que uso el microondas y la plancha al mismo tiempo. Creo que hay que revisar la caja.',
   'Jalpan Centro',
   array['https://images.unsplash.com/photo-1635335874521-7987db781153?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '40 hours'),
  ('b0000000-0000-4000-a000-000000000006', 'c0000000-0000-4000-a000-000000000002', 'albanileria',
   'Aplanado de una barda de 6 metros',
   'Barda de block de 2 metros de alto. Ya tengo cemento y arena.',
   'Saldiveña',
   array['https://images.unsplash.com/photo-1581235056461-a5ddd534455e?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '52 hours'),
  ('b0000000-0000-4000-a000-000000000007', 'c0000000-0000-4000-a000-000000000003', 'herreria',
   'Portón de la cochera se arrastra',
   'Se venció una bisagra y ya no corre bien. También quisiera que le pongan un pasador nuevo.',
   'Jalpan Centro',
   array['https://images.unsplash.com/photo-1576169510450-fd0392650023?w=1000&q=70&auto=format&fit=crop',
         'https://images.unsplash.com/photo-1580047750144-2c7790adf461?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '3 days'),
  ('b0000000-0000-4000-a000-000000000008', 'c0000000-0000-4000-a000-000000000004', 'plomeria',
   'Llave del lavabo que no deja de gotear',
   'Ya le cambié el empaque y sigue igual. Puede que sea mejor cambiar toda la llave.',
   'Valle Verde',
   array['https://images.unsplash.com/photo-1562159937-194305937c6a?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '3 days 4 hours'),
  ('b0000000-0000-4000-a000-000000000009', 'c0000000-0000-4000-a000-000000000001', 'carpinteria',
   'Arreglar cajones de una cómoda',
   'Dos cajones se salen del riel y uno tiene el fondo roto.',
   'Jalpan Centro',
   array['https://images.unsplash.com/photo-1544691560-fc2053d97726?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '4 days'),
  ('b0000000-0000-4000-a000-000000000010', 'c0000000-0000-4000-a000-000000000002', 'mecanica',
   'Rechinan los frenos de mi carro',
   'Rechinan al frenar desde hace dos semanas, sobre todo en bajada.',
   'Tancoyol',
   array['https://images.unsplash.com/photo-1696494561430-de087dd0bd69?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '5 days'),
  ('b0000000-0000-4000-a000-000000000011', 'c0000000-0000-4000-a000-000000000003', 'electricidad',
   'Cambiar apagadores de toda la casa',
   'Son 9 apagadores viejos. Ya compré los nuevos.',
   'Valle Verde',
   array['https://images.unsplash.com/photo-1556217994-22de7face210?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '6 days'),
  ('b0000000-0000-4000-a000-000000000012', 'c0000000-0000-4000-a000-000000000004', 'herreria',
   'Soldar la reja de una ventana',
   'Se despegó un tramo de la reja de la ventana del frente.',
   'Saldiveña',
   array['https://images.unsplash.com/photo-1587780843696-044a14ea63ae?w=1000&q=70&auto=format&fit=crop'],
   now() - interval '8 days')
on conflict (id) do nothing;

-- ---------- Ofertas ----------

insert into public.ofertas (trabajo_id, trabajador_id, precio, mensaje, creado) values
  ('b0000000-0000-4000-a000-000000000001', 'a0000000-0000-4000-a000-000000000001', 350, 'Puedo ir hoy en la tarde. Incluye el cople nuevo.', now() - interval '1 hour'),
  ('b0000000-0000-4000-a000-000000000002', 'a0000000-0000-4000-a000-000000000002', 1200, 'Lo hago en un día. El precio incluye ranurar y resanar.', now() - interval '4 hours'),
  ('b0000000-0000-4000-a000-000000000002', 'a0000000-0000-4000-a000-000000000007', 1000, 'Puedo el sábado temprano.', now() - interval '3 hours'),
  ('b0000000-0000-4000-a000-000000000004', 'a0000000-0000-4000-a000-000000000004', null, 'Tráigala al taller para revisar bujías y marcha. La revisión no cuesta.', now() - interval '28 hours'),
  ('b0000000-0000-4000-a000-000000000005', 'a0000000-0000-4000-a000-000000000002', 450, 'Seguro es una pastilla de menos amperaje. Le reviso la caja.', now() - interval '38 hours'),
  ('b0000000-0000-4000-a000-000000000005', 'a0000000-0000-4000-a000-000000000007', 400, 'Puedo ir mañana a las 10.', now() - interval '36 hours'),
  ('b0000000-0000-4000-a000-000000000006', 'a0000000-0000-4000-a000-000000000005', 2800, 'Dos días de trabajo, yo llevo la revolvedora.', now() - interval '50 hours'),
  ('b0000000-0000-4000-a000-000000000007', 'a0000000-0000-4000-a000-000000000006', 900, 'Bisagra reforzada y pasador nuevo, todo incluido.', now() - interval '2 days'),
  ('b0000000-0000-4000-a000-000000000008', 'a0000000-0000-4000-a000-000000000001', 250, 'Sin la llave nueva. Si quiere se la consigo.', now() - interval '3 days'),
  ('b0000000-0000-4000-a000-000000000010', 'a0000000-0000-4000-a000-000000000004', 700, 'Cambio de balatas delanteras, mano de obra y piezas.', now() - interval '4 days'),
  ('b0000000-0000-4000-a000-000000000011', 'a0000000-0000-4000-a000-000000000007', 540, 'A 60 por apagador.', now() - interval '5 days'),
  ('b0000000-0000-4000-a000-000000000012', 'a0000000-0000-4000-a000-000000000006', 350, 'Lo soldamos ahí mismo, llevo planta.', now() - interval '7 days')
on conflict (trabajo_id, trabajador_id) do nothing;

-- ---------- Reseñas ----------
-- Solo se insertan la primera vez (no tienen una clave única para detectar repetidas).

insert into public.resenas (trabajador_id, autor_id, estrellas, comentario)
select r.trabajador::uuid, r.autor::uuid, r.estrellas, r.comentario
from (values
  ('a0000000-0000-4000-a000-000000000001', 'c0000000-0000-4000-a000-000000000002', 5, 'Llegó a la hora y dejó todo limpio.'),
  ('a0000000-0000-4000-a000-000000000001', 'c0000000-0000-4000-a000-000000000003', 5, 'Muy buen precio.'),
  ('a0000000-0000-4000-a000-000000000001', 'c0000000-0000-4000-a000-000000000004', 4, 'Buen trabajo, tardó un poco en llegar.'),
  ('a0000000-0000-4000-a000-000000000002', 'c0000000-0000-4000-a000-000000000001', 5, 'Me explicó todo lo que hizo.'),
  ('a0000000-0000-4000-a000-000000000002', 'c0000000-0000-4000-a000-000000000004', 5, 'Muy profesional.'),
  ('a0000000-0000-4000-a000-000000000003', 'c0000000-0000-4000-a000-000000000001', 5, 'La puerta quedó como nueva.'),
  ('a0000000-0000-4000-a000-000000000003', 'c0000000-0000-4000-a000-000000000002', 5, 'Trabajo fino, se nota la experiencia.'),
  ('a0000000-0000-4000-a000-000000000004', 'c0000000-0000-4000-a000-000000000003', 4, 'Encontraron la falla rápido.'),
  ('a0000000-0000-4000-a000-000000000004', 'c0000000-0000-4000-a000-000000000001', 5, 'Honestos, no me cobraron de más.'),
  ('a0000000-0000-4000-a000-000000000005', 'c0000000-0000-4000-a000-000000000003', 4, 'Quedó bien el aplanado.'),
  ('a0000000-0000-4000-a000-000000000006', 'c0000000-0000-4000-a000-000000000002', 5, 'El portón ya corre solito.'),
  ('a0000000-0000-4000-a000-000000000006', 'c0000000-0000-4000-a000-000000000004', 5, 'Rápidos y cumplidos.')
) as r(trabajador, autor, estrellas, comentario)
where not exists (select 1 from public.resenas where autor_id::text like 'c0000000-%');
