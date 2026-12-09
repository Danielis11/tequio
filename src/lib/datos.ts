import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  EstadoOferta,
  EstadoPerfil,
  EstadoTrabajo,
  MiPerfil,
  NuevaOferta,
  NuevaResena,
  NuevoPerfil,
  NuevoTrabajo,
  OfertaDetalle,
  OficioId,
  PerfilRevision,
  Trabajador,
  Trabajo,
  Usuario,
} from "./tipos";
import { blobADataUrl, comprimirImagen } from "./util";

/**
 * Una sola interfaz para la app. Si hay claves de Supabase en .env.local se usa Supabase;
 * si no, un modo demo que guarda todo en este navegador.
 */
export interface Datos {
  modo: "demo" | "supabase";
  trabajos(): Promise<Trabajo[]>;
  trabajadores(): Promise<Trabajador[]>;
  publicar(n: NuevoTrabajo): Promise<Trabajo>;
  ofertar(o: NuevaOferta): Promise<void>;
  miPerfil(): Promise<MiPerfil | null>;
  guardarPerfil(p: NuevoPerfil): Promise<MiPerfil>;
  /** Trabajos que publiqué, en cualquier estado. */
  misTrabajos(): Promise<Trabajo[]>;
  /** Ofertas que me mandaron a mis trabajos. */
  ofertasRecibidas(): Promise<OfertaDetalle[]>;
  /** Ofertas que yo mandé como trabajador. */
  misOfertas(): Promise<OfertaDetalle[]>;
  aceptarOferta(ofertaId: string): Promise<void>;
  terminarTrabajo(trabajoId: string): Promise<void>;
  resenar(r: NuevaResena): Promise<void>;
  sesion(): Promise<Usuario | null>;
  alCambiarSesion(cb: (u: Usuario | null) => void): () => void;
  entrar(email: string): Promise<void>;
  salir(): Promise<void>;
  /** ¿El usuario que entró es administrador? */
  esAdmin(): Promise<boolean>;
  /** Perfiles de oficio para que el administrador los apruebe o rechace (pendientes primero). */
  perfilesPorRevisar(): Promise<PerfilRevision[]>;
  revisarPerfil(perfilId: string, estado: EstadoPerfil): Promise<void>;
}

export const SIN_PERFIL = "Para mandar ofertas necesitas tu perfil de oficio.";

/* ---------------- Supabase ---------------- */

interface FilaTrabajo {
  id: string;
  autor_id: string;
  oficio: OficioId;
  titulo: string;
  detalle: string | null;
  lugar: string;
  fotos: string[];
  creado: string;
  ofertas: number;
  estado: EstadoTrabajo;
}

interface FilaTrabajador {
  id: string;
  nombre: string;
  oficio: OficioId;
  lugar: string | null;
  anios: number;
  rating: number | null;
  resenas: number;
}

interface FilaOferta {
  id: string;
  trabajo_id: string;
  trabajador_id: string;
  precio: number | string | null;
  mensaje: string | null;
  estado: EstadoOferta;
  creado: string;
  trabajo_titulo: string;
  trabajo_estado: EstadoTrabajo;
  nombre: string | null;
  oficio: OficioId | null;
  anios: number | null;
  rating: number | string | null;
  resenas: number | null;
  telefono: string | null;
  resenada: boolean;
}

const aTrabajo = (f: FilaTrabajo): Trabajo => ({
  id: f.id,
  autorId: f.autor_id,
  oficio: f.oficio,
  titulo: f.titulo,
  detalle: f.detalle ?? "",
  lugar: f.lugar,
  fotos: f.fotos ?? [],
  creado: f.creado,
  ofertas: f.ofertas ?? 0,
  estado: f.estado ?? "abierto",
});

const aTrabajador = (f: FilaTrabajador): Trabajador => ({
  id: f.id,
  nombre: f.nombre,
  oficio: f.oficio,
  lugar: f.lugar ?? "Jalpan",
  anios: f.anios ?? 0,
  rating: f.rating === null ? null : Number(f.rating),
  resenas: f.resenas ?? 0,
});

const aOferta = (f: FilaOferta): OfertaDetalle => ({
  id: f.id,
  trabajoId: f.trabajo_id,
  trabajoTitulo: f.trabajo_titulo,
  trabajoEstado: f.trabajo_estado,
  trabajador: {
    id: f.trabajador_id,
    nombre: f.nombre ?? "Trabajador",
    oficio: f.oficio ?? "plomeria",
    lugar: "",
    anios: f.anios ?? 0,
    rating: f.rating === null ? null : Number(f.rating),
    resenas: f.resenas ?? 0,
  },
  precio: f.precio === null ? null : Number(f.precio),
  mensaje: f.mensaje ?? "",
  estado: f.estado,
  creado: f.creado,
  telefono: f.telefono,
  resenada: f.resenada,
});

function falla(error: { message: string } | null, que: string): asserts error is null {
  if (!error) return;
  if (/failed to fetch|networkerror|load failed/i.test(error.message)) {
    throw new Error(`No se pudo ${que}: no hay conexión a internet. Intenta de nuevo cuando tengas señal.`);
  }
  throw new Error(`No se pudo ${que}: ${error.message}`);
}

function datosSupabase(sb: SupabaseClient): Datos {
  const usuarioActual = async () => {
    const { data } = await sb.auth.getUser();
    if (!data.user) throw new Error("Necesitas entrar con tu correo.");
    return data.user;
  };
  const idActual = async () => (await sb.auth.getSession()).data.session?.user.id ?? null;

  const ofertasDonde = async (columna: "trabajo_autor" | "trabajador_id") => {
    const id = await idActual();
    if (!id) return [];
    const { data, error } = await sb.from("ofertas_detalle").select("*").eq(columna, id).order("creado", { ascending: false });
    falla(error, "cargar las ofertas");
    return (data as FilaOferta[]).map(aOferta);
  };

  return {
    modo: "supabase",

    async trabajos() {
      const { data, error } = await sb
        .from("trabajos_con_ofertas")
        .select("*")
        .eq("estado", "abierto")
        .order("creado", { ascending: false })
        .limit(60);
      falla(error, "cargar los trabajos");
      return (data as FilaTrabajo[]).map(aTrabajo);
    },

    async trabajadores() {
      const { data, error } = await sb.from("trabajadores").select("*").order("resenas", { ascending: false }).limit(60);
      falla(error, "cargar los perfiles");
      return (data as FilaTrabajador[]).map(aTrabajador);
    },

    async publicar(n) {
      const user = await usuarioActual();
      const fotos: string[] = [];
      for (const archivo of n.fotos) {
        const blob = await comprimirImagen(archivo);
        const ruta = `${user.id}/${crypto.randomUUID()}.jpg`;
        const { error } = await sb.storage.from("fotos").upload(ruta, blob, { contentType: "image/jpeg" });
        falla(error, "subir una foto");
        fotos.push(sb.storage.from("fotos").getPublicUrl(ruta).data.publicUrl);
      }
      const { data, error } = await sb
        .from("trabajos")
        .insert({ oficio: n.oficio, titulo: n.titulo, detalle: n.detalle, lugar: n.lugar, fotos })
        .select()
        .single();
      falla(error, "publicar el trabajo");
      return aTrabajo({ ...(data as FilaTrabajo), ofertas: 0 });
    },

    async ofertar(o) {
      await usuarioActual();
      const { error } = await sb.from("ofertas").insert({ trabajo_id: o.trabajoId, precio: o.precio, mensaje: o.mensaje });
      if (error?.code === "23505") throw new Error("Ya enviaste una oferta para este trabajo.");
      // 42501: la regla de seguridad lo rechazó (sin perfil de oficio o el trabajo ya no está abierto).
      if (error?.code === "42501") throw new Error(`${SIN_PERFIL} Si ya lo tienes, este trabajo ya no recibe ofertas.`);
      falla(error, "enviar la oferta");
    },

    async miPerfil() {
      const id = await idActual();
      if (!id) return null;
      // Se lee de `perfiles` (no de la vista pública) para ver también el perfil que sigue en revisión.
      const leerPerfil = (columnas: string) => sb.from("perfiles").select(columnas).eq("id", id).maybeSingle();
      const [primero, publico, contacto] = await Promise.all([
        leerPerfil("id, nombre, oficio, comunidad, anios, estado"),
        sb.from("trabajadores").select("rating, resenas").eq("id", id).maybeSingle(),
        sb.from("contactos").select("telefono").eq("id", id).maybeSingle(),
      ]);
      // 42703: la columna `estado` no existe porque todavía no se corrió etapa3-admin.sql.
      const perfil = primero.error?.code === "42703" ? await leerPerfil("id, nombre, oficio, comunidad, anios") : primero;
      falla(perfil.error, "cargar tu perfil");
      const p = perfil.data as unknown as { id: string; nombre: string; oficio: OficioId | null; comunidad: string | null; anios: number; estado?: EstadoPerfil } | null;
      if (!p || !p.oficio) return null;
      const r = publico.data as { rating: number | string | null; resenas: number } | null;
      return {
        id: p.id,
        nombre: p.nombre,
        oficio: p.oficio,
        lugar: p.comunidad ?? "Jalpan",
        anios: p.anios ?? 0,
        rating: r?.rating == null ? null : Number(r.rating),
        resenas: r?.resenas ?? 0,
        telefono: contacto.data?.telefono ?? null,
        // Si todavía no se corrió etapa3-admin.sql no hay columna `estado`: se toma como aprobado.
        estado: p.estado ?? "aprobado",
      };
    },

    async guardarPerfil(p) {
      const user = await usuarioActual();
      const { telefono, ...perfil } = p;
      const r1 = await sb.from("perfiles").upsert({ id: user.id, ...perfil });
      falla(r1.error, "guardar tu perfil");
      const r2 = await sb.from("contactos").upsert({ id: user.id, telefono });
      falla(r2.error, "guardar tu WhatsApp");
      // La base de datos decide el estado (un perfil nuevo queda pendiente de revisión).
      const yo = await this.miPerfil();
      return yo ?? { id: user.id, nombre: p.nombre, oficio: p.oficio, lugar: p.comunidad, anios: p.anios, rating: null, resenas: 0, telefono, estado: "pendiente" };
    },

    async misTrabajos() {
      const id = await idActual();
      if (!id) return [];
      const { data, error } = await sb.from("trabajos_con_ofertas").select("*").eq("autor_id", id).order("creado", { ascending: false });
      falla(error, "cargar tus trabajos");
      return (data as FilaTrabajo[]).map(aTrabajo);
    },

    ofertasRecibidas: () => ofertasDonde("trabajo_autor"),
    misOfertas: () => ofertasDonde("trabajador_id"),

    async aceptarOferta(ofertaId) {
      const { error } = await sb.rpc("aceptar_oferta", { oferta: ofertaId });
      falla(error, "aceptar la oferta");
    },

    async terminarTrabajo(trabajoId) {
      const { error } = await sb.rpc("terminar_trabajo", { trabajo: trabajoId });
      falla(error, "marcar el trabajo como terminado");
    },

    async resenar(r) {
      await usuarioActual();
      const { error } = await sb
        .from("resenas")
        .insert({ trabajo_id: r.trabajoId, trabajador_id: r.trabajadorId, estrellas: r.estrellas, comentario: r.comentario });
      if (error?.code === "23505") throw new Error("Ya calificaste este trabajo.");
      falla(error, "guardar la reseña");
    },

    async sesion() {
      const { data } = await sb.auth.getSession();
      const u = data.session?.user;
      return u ? { id: u.id, email: u.email ?? "" } : null;
    },

    alCambiarSesion(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s?.user ? { id: s.user.id, email: s.user.email ?? "" } : null));
      return () => data.subscription.unsubscribe();
    },

    async entrar(email) {
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
      falla(error, "enviar el enlace");
    },

    async salir() {
      // scope "local": cierra la sesión en este navegador aunque no haya internet.
      const { error } = await sb.auth.signOut({ scope: "local" });
      falla(error, "cerrar la sesión");
    },

    async esAdmin() {
      if (!(await idActual())) return false;
      const { data, error } = await sb.rpc("es_admin");
      // Si todavía no se corrió etapa3-admin.sql la función no existe: nadie es administrador.
      if (error) return false;
      return data === true;
    },

    async perfilesPorRevisar() {
      const { data, error } = await sb.rpc("perfiles_por_revisar");
      falla(error, "cargar los perfiles por revisar");
      return (data as (Omit<PerfilRevision, "comunidad"> & { comunidad: string | null })[]).map((f) => ({ ...f, comunidad: f.comunidad ?? "" }));
    },

    async revisarPerfil(perfilId, estado) {
      const { error } = await sb.rpc("revisar_perfil", { perfil: perfilId, nuevo_estado: estado });
      falla(error, "guardar la revisión");
    },
  };
}

/* ---------------- Demo (sin cuenta) ---------------- */

const CLAVE = "tequio-demo-v2";
const USUARIO_DEMO: Usuario = { id: "demo", email: "demo@tequio.local" };
const antes = (horas: number) => new Date(Date.now() - horas * 3600_000).toISOString();

interface OfertaDemo {
  id: string;
  trabajoId: string;
  trabajadorId: string;
  precio: number | null;
  mensaje: string;
  estado: EstadoOferta;
  creado: string;
}

interface ResenaDemo {
  trabajoId: string;
  trabajadorId: string;
  estrellas: number;
  comentario: string;
}

function ejemplo() {
  const t = (x: Omit<Trabajo, "estado">): Trabajo => ({ ...x, estado: "abierto" });
  const trabajos: Trabajo[] = [
    // Uno tuyo, con ofertas, para probar "Mi actividad" sin publicar nada.
    t({ id: "t0", autorId: USUARIO_DEMO.id, oficio: "electricidad", titulo: "Se apagan los focos de la sala", lugar: "Jalpan Centro", creado: antes(20), ofertas: 2, fotos: [], detalle: "Parpadean y luego se apagan solos, sobre todo en la noche." }),
    t({ id: "t1", autorId: "v1", oficio: "plomeria", titulo: "Se gotea el tinaco del techo", lugar: "Jalpan Centro", creado: antes(2), ofertas: 3, fotos: [], detalle: "Gotea por la base desde la semana pasada. Es un tinaco de 1,100 litros." }),
    t({ id: "t2", autorId: "v2", oficio: "electricidad", titulo: "Instalar 4 contactos en la cocina", lugar: "Valle Verde", creado: antes(5), ofertas: 1, fotos: [], detalle: "Cocina nueva, ya tengo los contactos. Falta cablear." }),
    t({ id: "t3", autorId: "v3", oficio: "carpinteria", titulo: "Puerta de madera que ya no cierra", lugar: "Tancoyol", creado: antes(26), ofertas: 0, fotos: [], detalle: "Se hinchó con las lluvias y roza con el piso." }),
    t({ id: "t4", autorId: "v4", oficio: "mecanica", titulo: "Mi camioneta no arranca en frío", lugar: "Jalpan Centro", creado: antes(30), ofertas: 2, fotos: [], detalle: "Nissan 2012, por las mañanas tarda mucho en encender." }),
    t({ id: "t5", autorId: "v5", oficio: "albanileria", titulo: "Aplanado de una barda de 6 metros", lugar: "Saldiveña", creado: antes(52), ofertas: 4, fotos: [], detalle: "Barda de block, ya tengo cemento y arena." }),
    t({ id: "t6", autorId: "v6", oficio: "herreria", titulo: "Reparar portón que se arrastra", lugar: "Jalpan Centro", creado: antes(75), ofertas: 1, fotos: [], detalle: "Se le venció una bisagra al portón de la cochera." }),
  ];
  const trabajadores: Trabajador[] = [
    { id: "p1", nombre: "Rogelio Martínez", oficio: "plomeria", rating: 4.9, resenas: 38, lugar: "Jalpan Centro", anios: 15 },
    { id: "p2", nombre: "Lupita Hernández", oficio: "electricidad", rating: 4.8, resenas: 22, lugar: "Valle Verde", anios: 8 },
    { id: "p3", nombre: "Don Chema Olvera", oficio: "carpinteria", rating: 5.0, resenas: 51, lugar: "Tancoyol", anios: 30 },
    { id: "p4", nombre: "Taller Hermanos Reséndiz", oficio: "mecanica", rating: 4.7, resenas: 64, lugar: "Jalpan Centro", anios: 12 },
    { id: "p5", nombre: "Juan Carlos Ramírez", oficio: "albanileria", rating: 4.6, resenas: 17, lugar: "Saldiveña", anios: 10 },
    { id: "p6", nombre: "Herrería El Arco", oficio: "herreria", rating: 4.8, resenas: 29, lugar: "Jalpan Centro", anios: 20 },
    { id: "p7", nombre: "Martha Ledesma", oficio: "electricidad", rating: null, resenas: 0, lugar: "Jalpan Centro", anios: 5 },
  ];
  const ofertas: OfertaDemo[] = [
    { id: "o1", trabajoId: "t0", trabajadorId: "p2", precio: 450, mensaje: "Puede ser un falso contacto en el apagador. Voy mañana a las 10.", estado: "pendiente", creado: antes(18) },
    { id: "o2", trabajoId: "t0", trabajadorId: "p7", precio: 380, mensaje: "Le reviso el cableado de la sala, hoy en la tarde puedo.", estado: "pendiente", creado: antes(15) },
  ];
  return { trabajos, trabajadores, ofertas, resenas: [] as ResenaDemo[], miPerfil: null as MiPerfil | null };
}

type Estado = ReturnType<typeof ejemplo>;

function datosDemo(): Datos {
  let estado: Estado | null = null;
  const leer = (): Estado => {
    if (estado) return estado;
    try {
      const crudo = localStorage.getItem(CLAVE);
      estado = crudo ? (JSON.parse(crudo) as Estado) : ejemplo();
    } catch {
      estado = ejemplo();
    }
    return estado;
  };
  const guardar = () => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado));
    } catch {
      // Sin espacio o sin acceso: los datos viven solo hasta recargar.
    }
  };

  const detalle = (s: Estado, o: OfertaDemo): OfertaDetalle => {
    const t = s.trabajos.find((x) => x.id === o.trabajoId)!;
    const w = s.trabajadores.find((x) => x.id === o.trabajadorId)!;
    return {
      id: o.id,
      trabajoId: t.id,
      trabajoTitulo: t.titulo,
      trabajoEstado: t.estado,
      trabajador: { ...w },
      precio: o.precio,
      mensaje: o.mensaje,
      estado: o.estado,
      creado: o.creado,
      // En el modo demo nadie registró WhatsApp.
      telefono: o.trabajadorId === USUARIO_DEMO.id ? (s.miPerfil?.telefono ?? null) : null,
      resenada: s.resenas.some((r) => r.trabajoId === t.id),
    };
  };
  const ordenar = (a: { creado: string }, b: { creado: string }) => b.creado.localeCompare(a.creado);

  return {
    modo: "demo",
    // Copias, para que la app no comparta objetos con el estado guardado.
    async trabajos() {
      return leer().trabajos.filter((t) => t.estado === "abierto").map((t) => ({ ...t }));
    },
    async trabajadores() {
      return leer().trabajadores.map((p) => ({ ...p }));
    },
    async publicar(n) {
      const fotos = await Promise.all(n.fotos.map(async (f) => blobADataUrl(await comprimirImagen(f, 800))));
      const t: Trabajo = { id: crypto.randomUUID(), autorId: USUARIO_DEMO.id, oficio: n.oficio, titulo: n.titulo, detalle: n.detalle, lugar: n.lugar, fotos, creado: new Date().toISOString(), ofertas: 0, estado: "abierto" };
      leer().trabajos.unshift(t);
      guardar();
      return { ...t };
    },
    async ofertar(o) {
      const s = leer();
      if (!s.miPerfil) throw new Error(SIN_PERFIL);
      const t = s.trabajos.find((x) => x.id === o.trabajoId);
      if (!t || t.estado !== "abierto") throw new Error("Este trabajo ya no recibe ofertas.");
      if (t.autorId === USUARIO_DEMO.id) throw new Error("No puedes ofertar en tu propio trabajo.");
      if (s.ofertas.some((x) => x.trabajoId === t.id && x.trabajadorId === USUARIO_DEMO.id)) throw new Error("Ya enviaste una oferta para este trabajo.");
      s.ofertas.push({ id: crypto.randomUUID(), trabajoId: t.id, trabajadorId: USUARIO_DEMO.id, precio: o.precio, mensaje: o.mensaje, estado: "pendiente", creado: new Date().toISOString() });
      t.ofertas++;
      guardar();
    },
    async miPerfil() {
      const p = leer().miPerfil;
      // En el modo demo no hay administrador: tu perfil queda aprobado.
      return p ? { ...p, estado: "aprobado" } : null;
    },
    async guardarPerfil(p) {
      const s = leer();
      const anterior = s.trabajadores.find((x) => x.id === USUARIO_DEMO.id);
      const yo: MiPerfil = { id: USUARIO_DEMO.id, nombre: p.nombre, oficio: p.oficio, lugar: p.comunidad, anios: p.anios, rating: anterior?.rating ?? null, resenas: anterior?.resenas ?? 0, telefono: p.telefono, estado: "aprobado" };
      const publico: Trabajador = { id: yo.id, nombre: yo.nombre, oficio: yo.oficio, lugar: yo.lugar, anios: yo.anios, rating: yo.rating, resenas: yo.resenas };
      s.trabajadores = [publico, ...s.trabajadores.filter((x) => x.id !== yo.id)];
      s.miPerfil = yo;
      guardar();
      return { ...yo };
    },
    async misTrabajos() {
      return leer().trabajos.filter((t) => t.autorId === USUARIO_DEMO.id).map((t) => ({ ...t }));
    },
    async ofertasRecibidas() {
      const s = leer();
      const mios = new Set(s.trabajos.filter((t) => t.autorId === USUARIO_DEMO.id).map((t) => t.id));
      return s.ofertas.filter((o) => mios.has(o.trabajoId)).sort(ordenar).map((o) => detalle(s, o));
    },
    async misOfertas() {
      const s = leer();
      return s.ofertas.filter((o) => o.trabajadorId === USUARIO_DEMO.id).sort(ordenar).map((o) => detalle(s, o));
    },
    async aceptarOferta(ofertaId) {
      const s = leer();
      const o = s.ofertas.find((x) => x.id === ofertaId);
      const t = o && s.trabajos.find((x) => x.id === o.trabajoId);
      if (!o || !t || t.autorId !== USUARIO_DEMO.id || t.estado !== "abierto" || o.estado !== "pendiente") {
        throw new Error("Esta oferta ya no se puede aceptar.");
      }
      s.ofertas.forEach((x) => {
        if (x.trabajoId === t.id) x.estado = x.id === o.id ? "aceptada" : "rechazada";
      });
      t.estado = "asignado";
      guardar();
    },
    async terminarTrabajo(trabajoId) {
      const t = leer().trabajos.find((x) => x.id === trabajoId);
      if (!t || t.estado !== "asignado") throw new Error("Solo puedes terminar un trabajo que ya tiene a alguien asignado.");
      t.estado = "terminado";
      guardar();
    },
    async resenar(r) {
      const s = leer();
      if (s.resenas.some((x) => x.trabajoId === r.trabajoId)) throw new Error("Ya calificaste este trabajo.");
      s.resenas.push({ ...r });
      const w = s.trabajadores.find((x) => x.id === r.trabajadorId);
      if (w) {
        w.rating = Math.round((((w.rating ?? 0) * w.resenas + r.estrellas) / (w.resenas + 1)) * 10) / 10;
        w.resenas++;
      }
      guardar();
    },
    async sesion() {
      return USUARIO_DEMO;
    },
    alCambiarSesion() {
      return () => {};
    },
    async entrar() {},
    async salir() {},
    async esAdmin() {
      return false;
    },
    async perfilesPorRevisar() {
      return [];
    },
    async revisarPerfil() {},
  };
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Supabase ahora la llama "publishable key"; los proyectos viejos usan la "anon key".
const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const datos: Datos = url && clave ? datosSupabase(createClient(url, clave)) : datosDemo();
