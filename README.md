# Tequio

Plataforma para Jalpan de Serra, Qro.: la gente publica fotos de lo que necesita arreglar y los oficios de la zona (plomería, electricidad, mecánica, carpintería, albañilería, herrería) mandan su oferta. También funciona al revés: cada trabajador crea su perfil para que lo encuentren.

Proyecto escolar hecho con **Next.js 15** y **Supabase**.

## Correrlo en tu computadora

```bash
npm install
npm run dev
```

Abre http://localhost:3000.

Sin configurar nada, la app corre en **modo demo**: trae datos de ejemplo y lo que publiques se guarda solo en tu navegador. Sirve para presentar el diseño sin internet ni cuenta.

## Conectar Supabase (datos reales)

1. Crea una cuenta gratis en https://supabase.com y un proyecto nuevo (región: la más cercana, por ejemplo *East US*).
2. En el proyecto ve a **SQL Editor → New query** y corre, en este orden, cada archivo de la carpeta `supabase/` (pega todo el contenido y dale **Run**):
   1. [`esquema.sql`](supabase/esquema.sql): tablas, permisos y espacio para fotos.
   2. [`etapa2.sql`](supabase/etapa2.sql): aceptar ofertas, WhatsApp del trabajador y reseñas.
   3. [`muestra.sql`](supabase/muestra.sql) *(opcional)*: trabajos, trabajadores y reseñas de ejemplo.
   4. [`ofertas-de-prueba.sql`](supabase/ofertas-de-prueba.sql) *(opcional)*: después de publicar algo con tu cuenta, los trabajadores de ejemplo te mandan ofertas para que pruebes aceptarlas.
3. Ve a **Authentication → URL Configuration** y en *Site URL* pon `http://localhost:3000`. Cuando lo publiques en internet, agrega también esa dirección en *Redirect URLs*.
4. Usa el botón **Connect → Framework → Next.js** y copia las dos líneas de la pestaña `.env.local`.
5. En esta carpeta copia `.env.local.example` como `.env.local` y pega ahí las dos claves.
6. Reinicia `npm run dev`. Abajo en la página ya no debe aparecer el aviso de "Modo demo".

Para entrar, la app manda un enlace a tu correo (sin contraseña). Ábrelo en el mismo navegador donde lo pediste.

> La clave *publishable* (o *anon*) es pública a propósito: la seguridad la ponen las reglas (RLS) de los archivos SQL. **Nunca** pongas la clave *secret* o *service_role* en `.env.local`.

## Cómo funciona un trabajo

1. Un vecino **publica** un trabajo con fotos. Queda *recibiendo ofertas* en el muro.
2. La gente de oficio (con perfil y WhatsApp) **manda su oferta** con precio y mensaje.
3. En **Mi actividad → Mis trabajos**, el vecino **acepta** una oferta. Las demás se cierran, el trabajo sale del muro y aparece el botón para escribirle por **WhatsApp**.
4. Cuando quedó, lo marca como **terminado** y deja una **reseña** de 1 a 5 estrellas.
5. El trabajador ve en **Mi actividad → Mis ofertas** si lo eligieron.

## Cómo está organizado

| Carpeta / archivo | Qué hay |
|---|---|
| `src/app/page.tsx` | La página principal: el interruptor de los dos lados, el muro y los paneles |
| `src/components/` | Tarjetas, paneles (publicar, detalle, perfil, entrar, mi actividad) y chips de oficio |
| `src/lib/datos.ts` | Toda la comunicación con Supabase, o el modo demo si no hay claves |
| `src/lib/oficios.ts` | Lista de oficios (nombre, color, ícono) y comunidades |
| `src/app/globals.css` | Colores, tipografía y estilos |
| `supabase/esquema.sql` | Tablas: `perfiles`, `trabajos`, `ofertas`, `resenas` y las vistas públicas |
| `supabase/etapa2.sql` | Estado de las ofertas, tabla `contactos` (WhatsApp), funciones para aceptar y terminar |

## Siguientes etapas

- Portafolio con fotos reales en el perfil del trabajador.
- Página propia para cada trabajo, para compartir el enlace.
- Publicarlo en Vercel.
