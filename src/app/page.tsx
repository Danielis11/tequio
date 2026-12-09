"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChipsOficio } from "@/components/ChipsOficio";
import { PanelActividad, type Pestana } from "@/components/PanelActividad";
import { PanelAdmin } from "@/components/PanelAdmin";
import { PanelCrearPerfil, PanelEntrar } from "@/components/PanelCuenta";
import { PanelPublicar } from "@/components/PanelPublicar";
import { PanelTrabajador } from "@/components/PanelTrabajador";
import { PanelTrabajo } from "@/components/PanelTrabajo";
import { BotonInstalar } from "@/components/Pwa";
import { TarjetaCargando, TarjetaTrabajador, TarjetaTrabajo } from "@/components/Tarjetas";
import { datos } from "@/lib/datos";
import { OFICIOS } from "@/lib/oficios";
import type { MiPerfil, NuevaOferta, NuevoPerfil, NuevoTrabajo, OficioId, Trabajador, Trabajo, Usuario } from "@/lib/tipos";
import { plural } from "@/lib/util";

type Modo = "ayuda" | "oficio";
type PanelId = "publicar" | "trabajo" | "trabajador" | "entrar" | "perfil" | "actividad" | "admin";

const TEXTOS = {
  ayuda: {
    h1: ["Toma una foto.", "Alguien de aquí", "lo arregla."],
    bajada: "Publica lo que necesitas reparar en tu casa, coche o negocio y recibe ofertas de plomeros, electricistas y otros oficios de Jalpan.",
    placeholder: "¿Qué necesitas arreglar?",
    cta: "Publicar trabajo",
    muro: "Trabajos que la gente publicó",
  },
  oficio: {
    h1: ["Tu oficio vale.", "Aquí hay trabajo", "cerca de ti."],
    bajada: "Mira lo que tus vecinos necesitan, manda tu precio y muestra tus trabajos anteriores para que te elijan.",
    placeholder: "Busca personas por nombre, oficio o comunidad",
    cta: "Crear mi perfil",
    muro: "Gente de oficio en la zona",
  },
} as const;

export default function Inicio() {
  const [modo, setModo] = useState<Modo>("ayuda");
  const [filtro, setFiltro] = useState<OficioId | null>(null);
  const [busqueda, setBusqueda] = useState("");

  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [perfil, setPerfil] = useState<MiPerfil | null>(null);
  const [esAdmin, setEsAdmin] = useState(false);
  const [nuevaId, setNuevaId] = useState<string | null>(null);
  const [pestana, setPestana] = useState<Pestana>("trabajos");

  const [panel, setPanel] = useState<PanelId | null>(null);
  const [aperturas, setAperturas] = useState(0);
  const [trabajoSel, setTrabajoSel] = useState<Trabajo | null>(null);
  const [personaSel, setPersonaSel] = useState<Trabajador | null>(null);
  const [oficioPublicar, setOficioPublicar] = useState<OficioId>("plomeria");
  const [motivoEntrar, setMotivoEntrar] = useState("");

  const [aviso, setAviso] = useState<{ txt: string; n: number } | null>(null);
  const [conBorde, setConBorde] = useState(false);

  /* ---------- carga ---------- */
  // `silencioso`: recarga sin mostrar el esqueleto (por ejemplo, después de aceptar una oferta).
  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    setErrorCarga("");
    try {
      const [t, p] = await Promise.all([datos.trabajos(), datos.trabajadores()]);
      setTrabajos(t);
      setTrabajadores(p);
    } catch (err) {
      setErrorCarga(err instanceof Error ? err.message : "No se pudo cargar.");
    } finally {
      setCargando(false);
    }
  }, []);

  const [sesionLista, setSesionLista] = useState(false);
  useEffect(() => {
    cargar();
    datos.sesion().then((u) => {
      setUsuario(u);
      setSesionLista(true);
    });
    return datos.alCambiarSesion(setUsuario);
  }, [cargar]);

  useEffect(() => {
    datos
      .miPerfil()
      .then(setPerfil)
      .catch(() => setPerfil(null));
    datos.esAdmin().then(setEsAdmin);
  }, [usuario]);

  // Sin botón público: si el correo que entró es de un administrador, la revisión se abre sola
  // (una vez por visita). Después se vuelve a abrir desde "Mi actividad".
  const adminAbierto = useRef(false);
  useEffect(() => {
    if (!esAdmin || adminAbierto.current) return;
    adminAbierto.current = true;
    abrir("admin");
  }, [esAdmin]);

  useEffect(() => {
    const f = () => setConBorde(scrollY > 8);
    addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3400);
    return () => clearTimeout(t);
  }, [aviso]);
  const avisar = (txt: string) => setAviso({ txt, n: Date.now() });

  /* ---------- título animado al cambiar de lado ---------- */
  const [modoTitulo, setModoTitulo] = useState<Modo>("ayuda");
  const [fase, setFase] = useState<"" | "saliendo" | "entrando">("");
  useEffect(() => {
    if (modo === modoTitulo) return;
    setFase("saliendo");
    const t = setTimeout(() => {
      setModoTitulo(modo);
      setFase("entrando");
      setTimeout(() => setFase(""), 20);
    }, 260);
    return () => clearTimeout(t);
  }, [modo, modoTitulo]);

  /* ---------- paneles ---------- */
  const abrir = (p: PanelId) => {
    setAperturas((n) => n + 1);
    setPanel(p);
  };
  const cerrar = useCallback(() => setPanel(null), []);

  const necesitaSesion = (motivo: string) => {
    if (datos.modo === "demo" || usuario) return false;
    setMotivoEntrar(motivo);
    abrir("entrar");
    return true;
  };

  const abrirPublicar = (oficio?: OficioId) => {
    if (necesitaSesion("Para publicar un trabajo, entra con tu correo.")) return;
    setOficioPublicar(oficio ?? filtro ?? "plomeria");
    abrir("publicar");
  };
  const abrirCrearPerfil = () => {
    if (necesitaSesion("Para crear tu perfil, entra con tu correo.")) return;
    abrir("perfil");
  };
  const abrirActividad = (p: Pestana) => {
    if (necesitaSesion("Entra para ver tus trabajos y tus ofertas.")) return;
    setPestana(p);
    abrir("actividad");
  };

  const publicar = async (n: NuevoTrabajo) => {
    const t = await datos.publicar(n);
    setTrabajos((ts) => [t, ...ts]);
    setNuevaId(t.id);
    setModo("ayuda");
    setFiltro(null);
    setBusqueda("");
    cerrar();
    setTimeout(() => document.getElementById("muro")?.scrollIntoView({ behavior: "smooth", block: "start" }), 350);
    avisar("Trabajo publicado. Los oficios de la zona ya pueden verlo.");
  };

  const ofertar = async (o: NuevaOferta) => {
    if (necesitaSesion("Para enviar una oferta, entra con tu correo.")) return;
    await datos.ofertar(o);
    setTrabajos((ts) => ts.map((t) => (t.id === o.trabajoId ? { ...t, ofertas: t.ofertas + 1 } : t)));
    cerrar();
    avisar("Oferta enviada. Te avisaremos si la aceptan.");
  };

  const guardarPerfil = async (p: NuevoPerfil) => {
    const yo = await datos.guardarPerfil(p);
    const eraNuevo = !perfil;
    setPerfil(yo);
    // Solo los perfiles aprobados aparecen en la lista pública.
    setTrabajadores((ps) => (yo.estado === "aprobado" ? [yo, ...ps.filter((x) => x.id !== yo.id)] : ps.filter((x) => x.id !== yo.id)));
    setModo("oficio");
    cerrar();
    avisar(
      yo.estado === "pendiente"
        ? "Perfil enviado. Un administrador lo revisará antes de que puedas mandar ofertas."
        : eraNuevo
          ? "Perfil creado. Ya puedes mandar ofertas."
          : "Perfil guardado.",
    );
  };

  // Accesos directos del ícono instalado: /?accion=publicar o /?accion=actividad
  const accionInicial = useRef(false);
  useEffect(() => {
    if (!sesionLista || accionInicial.current) return;
    accionInicial.current = true;
    const accion = new URLSearchParams(location.search).get("accion");
    if (!accion) return;
    history.replaceState(null, "", location.pathname);
    if (accion === "publicar") abrirPublicar();
    if (accion === "actividad") abrirActividad("trabajos");
  });

  const ctaOficio = perfil ? "Ver mis ofertas" : TEXTOS.oficio.cta;
  const accionCta = () => (modo === "ayuda" ? abrirPublicar() : perfil ? abrirActividad("ofertas") : abrirCrearPerfil());

  const entrar = (email: string) => datos.entrar(email);

  const salir = async () => {
    try {
      await datos.salir();
      setPerfil(null);
      setEsAdmin(false);
      cerrar();
      avisar("Cerraste sesión.");
    } catch (err) {
      avisar(err instanceof Error ? err.message : "No se pudo cerrar la sesión.");
    }
  };

  /* ---------- muro ---------- */
  const q = busqueda.trim().toLowerCase();
  const visibles = useMemo(() => {
    const coincide = (oficio: OficioId, texto: string) =>
      (!filtro || oficio === filtro) && (!q || texto.toLowerCase().includes(q) || OFICIOS[oficio].nombre.toLowerCase().includes(q));
    return modo === "ayuda"
      ? trabajos.filter((t) => coincide(t.oficio, `${t.titulo} ${t.lugar}`))
      : trabajadores.filter((p) => coincide(p.oficio, `${p.nombre} ${p.lugar}`));
  }, [modo, trabajos, trabajadores, filtro, q]);

  const t = TEXTOS[modo];
  const tt = TEXTOS[modoTitulo];
  const n = visibles.length;
  const hayFiltros = !!filtro || !!q;

  let contenidoMuro: React.ReactNode;
  if (cargando) {
    contenidoMuro = (["plomeria", "electricidad", "carpinteria", "mecanica", "albanileria", "herreria"] as OficioId[]).map(
      (o, i) => <TarjetaCargando key={o} oficio={o} i={i} />,
    );
  } else if (errorCarga) {
    contenidoMuro = (
      <div className="vacio">
        <strong>No se pudo cargar el muro.</strong>
        {errorCarga}
        <br />
        <button className="btn" onClick={() => cargar()}>
          Volver a cargar
        </button>
      </div>
    );
  } else if (!n) {
    contenidoMuro = (
      <div className="vacio">
        <strong>{hayFiltros ? "No hay resultados con ese filtro." : modo === "ayuda" ? "Todavía no hay trabajos publicados." : "Todavía no hay perfiles."}</strong>
        {modo === "ayuda" ? "Publica tu trabajo y deja que los oficios te encuentren." : "Crea tu perfil y sé de los primeros en la lista."}
        <br />
        <button className="btn" onClick={accionCta}>
          {modo === "ayuda" ? t.cta : ctaOficio}
        </button>
      </div>
    );
  } else if (modo === "ayuda") {
    contenidoMuro = (visibles as Trabajo[]).map((x) => (
      <TarjetaTrabajo
        key={x.id}
        t={x}
        nueva={x.id === nuevaId}
        onAbrir={() => {
          setTrabajoSel(x);
          abrir("trabajo");
        }}
      />
    ));
  } else {
    contenidoMuro = (visibles as Trabajador[]).map((x) => (
      <TarjetaTrabajador
        key={x.id}
        p={x}
        onAbrir={() => {
          setPersonaSel(x);
          abrir("trabajador");
        }}
      />
    ));
  }

  return (
    <>
      <header className={`top ${conBorde ? "scrolled" : ""}`}>
        <div className="wrap">
          <a href="#" className="logo" aria-label="Tequio, inicio">
            <span className="logo-mark" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            tequio
          </a>
          <nav aria-label="Principal">
            <a href="#muro" onClick={() => setModo("ayuda")}>
              Trabajos
            </a>
            <a href="#muro" onClick={() => setModo("oficio")}>
              Oficios
            </a>
            <a href="#como">Cómo funciona</a>
          </nav>
          <div className="actions">
            {datos.modo === "demo" || usuario ? (
              <>
                <button className="btn ghost" onClick={() => abrirActividad("trabajos")}>
                  Mi actividad
                </button>
                {datos.modo === "supabase" && (
                  <button className="btn ghost" onClick={salir} title={usuario?.email}>
                    Salir
                  </button>
                )}
              </>
            ) : (
                <button
                  className="btn ghost"
                  onClick={() => {
                    setMotivoEntrar("Entra para publicar trabajos y mandar ofertas.");
                    abrir("entrar");
                  }}
                >
                  Entrar
                </button>
            )}
            <button className="btn solo-escritorio" onClick={() => abrirPublicar()}>
              Publicar trabajo
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero wrap">
          <div className="modo" data-modo={modo} role="group" aria-label="¿Qué buscas?">
            <span className="pill" aria-hidden="true" />
            <button aria-pressed={modo === "ayuda"} onClick={() => setModo("ayuda")}>
              Necesito ayuda
            </button>
            <button aria-pressed={modo === "oficio"} onClick={() => setModo("oficio")}>
              Ofrezco mi oficio
            </button>
          </div>

          <h1 className={fase}>
            {tt.h1.map((l) => (
              <span className="linea-h" key={l}>
                <span>{l}</span>
              </span>
            ))}
          </h1>
          <p className="bajada">{tt.bajada}</p>

          <form className="buscador" role="search" onSubmit={(e) => e.preventDefault()}>
            <label>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input type="search" autoComplete="off" placeholder={t.placeholder} aria-label={t.placeholder} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </label>
            <button className="btn ocre" type="button" onClick={accionCta}>
              {modo === "ayuda" ? t.cta : ctaOficio}
            </button>
          </form>

          <div className="filtros" aria-label="Filtrar por oficio">
            <ChipsOficio valor={filtro} onCambio={setFiltro} conTodos />
          </div>
        </section>

        <div className="wrap">
          <BotonInstalar />
        </div>

        <section className="wrap" id="muro" aria-live="polite" aria-busy={cargando}>
          <div className="muro-head">
            <h2>{t.muro}</h2>
            {!cargando && !errorCarga && (
              <p>{modo === "ayuda" ? `${plural(n, "trabajo", "trabajos")} en Jalpan y alrededores` : plural(n, "perfil", "perfiles")}</p>
            )}
          </div>
          <div className="grid">{contenidoMuro}</div>
        </section>

        <section className="wrap pasos" id="como">
          <h2>Así se arregla algo en Jalpan</h2>
          <ol>
            <li>
              <h3>Toma fotos y publica</h3>
              <p>Muestra lo que hay que arreglar y di en qué comunidad estás. Es gratis.</p>
            </li>
            <li>
              <h3>Recibe ofertas</h3>
              <p>Plomeros, electricistas y otros oficios de la zona te mandan su precio y cuándo pueden ir.</p>
            </li>
            <li>
              <h3>Elige y califica</h3>
              <p>Revisa sus trabajos anteriores, elige al que te convenza y al final deja tu reseña.</p>
            </li>
          </ol>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <span>
            <b>tequio</b> — trabajo entre vecinos de la Sierra Gorda
          </span>
          {datos.modo === "demo" ? (
            <span className="nota-demo">Modo demo: lo que publiques se guarda solo en este navegador.</span>
          ) : (
            <span>Proyecto escolar · Jalpan de Serra, Qro.</span>
          )}
        </div>
      </footer>

      <button className="btn ocre fab" onClick={() => abrirPublicar()}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Publicar trabajo
      </button>

      <div className={`velo ${panel ? "abierto" : ""}`} onClick={cerrar} />

      <PanelPublicar
        key={`pub-${aperturas}`}
        abierto={panel === "publicar"}
        onCerrar={cerrar}
        onPublicar={publicar}
        oficioInicial={oficioPublicar}
        textoInicial={modo === "ayuda" ? busqueda.trim() : ""}
      />
      <PanelTrabajo
        key={`tra-${aperturas}`}
        abierto={panel === "trabajo"}
        trabajo={trabajoSel}
        usuario={usuario}
        tienePerfil={!!perfil}
        perfilEnRevision={!!perfil && perfil.estado !== "aprobado"}
        onCerrar={cerrar}
        onOfertar={ofertar}
        onCrearPerfil={abrirCrearPerfil}
      />
      <PanelTrabajador abierto={panel === "trabajador"} persona={personaSel} onCerrar={cerrar} onPedir={(p) => abrirPublicar(p.oficio)} />
      <PanelEntrar key={`ent-${aperturas}`} abierto={panel === "entrar"} motivo={motivoEntrar} onCerrar={cerrar} onEntrar={entrar} />
      <PanelCrearPerfil key={`per-${aperturas}`} abierto={panel === "perfil"} inicial={perfil} onCerrar={cerrar} onGuardar={guardarPerfil} />
      <PanelActividad
        key={`act-${aperturas}`}
        abierto={panel === "actividad"}
        pestanaInicial={pestana}
        usuario={usuario}
        perfil={perfil}
        onCerrar={cerrar}
        onCambio={() => cargar(true)}
        avisar={avisar}
        onPublicar={() => abrirPublicar()}
        onCrearPerfil={abrirCrearPerfil}
        onSalir={salir}
        onAdmin={esAdmin ? () => abrir("admin") : undefined}
      />
      <PanelAdmin key={`adm-${aperturas}`} abierto={panel === "admin"} onCerrar={cerrar} onCambio={() => cargar(true)} avisar={avisar} />

      <div className={`toast ${aviso ? "visible" : ""}`} role="status">
        <span className="ok" aria-hidden="true">
          ✓
        </span>
        <span>{aviso?.txt}</span>
      </div>
    </>
  );
}
