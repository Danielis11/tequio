"use client";

import { useCallback, useEffect, useState } from "react";
import { datos } from "@/lib/datos";
import { OFICIOS } from "@/lib/oficios";
import type { MiPerfil, OfertaDetalle, Trabajo, Usuario } from "@/lib/tipos";
import { hace, plural } from "@/lib/util";
import { SelectorEstrellas } from "./Estrellas";
import { Panel } from "./Panel";
import { Calificacion } from "./Tarjetas";

export type Pestana = "trabajos" | "ofertas";

interface Props {
  abierto: boolean;
  pestanaInicial: Pestana;
  usuario: Usuario | null;
  perfil: MiPerfil | null;
  onCerrar: () => void;
  /** Algo cambió (oferta aceptada, reseña…): la página vuelve a cargar el muro. */
  onCambio: () => void;
  avisar: (txt: string) => void;
  onPublicar: () => void;
  onCrearPerfil: () => void;
  onSalir: () => void;
  /** Solo llega si el usuario es administrador. */
  onAdmin?: () => void;
}

const pesos = (n: number | null) => (n === null ? "Precio a convenir" : `$${n.toLocaleString("es-MX")}`);

function enlaceWhatsApp(o: OfertaDetalle) {
  const texto = `Hola ${o.trabajador.nombre.split(" ")[0]}, acepté tu oferta en Tequio para "${o.trabajoTitulo}". ¿Cuándo puedes venir?`;
  return `https://wa.me/52${o.telefono}?text=${encodeURIComponent(texto)}`;
}

const ESTADO_TRABAJO = { abierto: "Recibiendo ofertas", asignado: "En proceso", terminado: "Terminado" } as const;
const ESTADO_OFERTA = { pendiente: "Esperando respuesta", aceptada: "¡Te eligieron!", rechazada: "Eligieron a otra persona" } as const;

export function PanelActividad({ abierto, pestanaInicial, usuario, perfil, onCerrar, onCambio, avisar, onPublicar, onCrearPerfil, onSalir, onAdmin }: Props) {
  const [pestana, setPestana] = useState<Pestana>(pestanaInicial);
  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);
  const [recibidas, setRecibidas] = useState<OfertaDetalle[]>([]);
  const [mias, setMias] = useState<OfertaDetalle[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setError("");
    try {
      const [t, r, m] = await Promise.all([datos.misTrabajos(), datos.ofertasRecibidas(), datos.misOfertas()]);
      setTrabajos(t);
      setRecibidas(r);
      setMias(m);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar tu actividad.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (abierto) cargar();
  }, [abierto, cargar]);

  /** Corre una acción, recarga y avisa. Los errores se muestran arriba de la lista. */
  const accion = async (id: string, fn: () => Promise<void>, exito: string) => {
    setOcupado(id);
    setError("");
    try {
      await fn();
      setConfirmando(null);
      await cargar();
      onCambio();
      avisar(exito);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar.");
    } finally {
      setOcupado(null);
    }
  };

  const pendientes = recibidas.filter((o) => o.estado === "pendiente").length;

  return (
    <Panel
      abierto={abierto}
      titulo="Mi actividad"
      onCerrar={onCerrar}
      pie={
        <>
          {datos.modo === "supabase" && usuario && <span className="pie-correo">{usuario.email}</span>}
          {datos.modo === "supabase" && (
            <button className="btn ghost" onClick={onSalir}>
              Cerrar sesión
            </button>
          )}
          {onAdmin && (
            <button className="btn ghost" onClick={onAdmin}>
              Revisar perfiles
            </button>
          )}
          <button className="btn" onClick={onCerrar}>
            Cerrar
          </button>
        </>
      }
    >
      <div className="pestanas" role="tablist">
        <button role="tab" aria-selected={pestana === "trabajos"} onClick={() => setPestana("trabajos")}>
          Mis trabajos
          {pendientes > 0 && <span className="globo">{pendientes}</span>}
        </button>
        <button role="tab" aria-selected={pestana === "ofertas"} onClick={() => setPestana("ofertas")}>
          Mis ofertas
        </button>
      </div>

      {error && <p className="aviso-error">{error}</p>}

      {cargando ? (
        <div className="esqueleto" style={{ aspectRatio: "auto", height: 160 }} aria-hidden="true" />
      ) : pestana === "trabajos" ? (
        trabajos.length === 0 ? (
          <div className="vacio">
            <strong>Todavía no publicas trabajos.</strong>
            Toma fotos de lo que necesitas arreglar y recibe ofertas.
            <br />
            <button className="btn" onClick={onPublicar}>
              Publicar trabajo
            </button>
          </div>
        ) : (
          trabajos.map((t) => {
            const ofertas = recibidas.filter((o) => o.trabajoId === t.id);
            const elegida = ofertas.find((o) => o.estado === "aceptada");
            return (
              <section className="act-item" key={t.id}>
                <div className="act-head">
                  <div>
                    <h3>{t.titulo}</h3>
                    <span className="act-meta">
                      {t.lugar}, {hace(t.creado)}
                    </span>
                  </div>
                  <span className={`estado-chip ${t.estado}`}>{ESTADO_TRABAJO[t.estado]}</span>
                </div>

                {t.estado === "abierto" &&
                  (ofertas.length === 0 ? (
                    <p className="act-nota">Aún no hay ofertas. Cuando alguien te mande una, aparecerá aquí.</p>
                  ) : (
                    <ul className="lista-ofertas">
                      {ofertas.map((o) => (
                        <li key={o.id} className="oferta-fila">
                          <div className="oferta-quien">
                            <b>{o.trabajador.nombre}</b>
                            <Calificacion p={o.trabajador} />
                          </div>
                          <span className="precio">{pesos(o.precio)}</span>
                          {o.mensaje && <p className="oferta-msg">{o.mensaje}</p>}
                          {confirmando === o.id ? (
                            <div className="confirmar">
                              <span>Las demás ofertas se cerrarán.</span>
                              <button className="btn ghost" onClick={() => setConfirmando(null)}>
                                No
                              </button>
                              <button
                                className="btn ocre"
                                disabled={ocupado === o.id}
                                onClick={() =>
                                  accion(o.id, () => datos.aceptarOferta(o.id), `Elegiste a ${o.trabajador.nombre}. Ya puedes escribirle.`)
                                }
                              >
                                {ocupado === o.id ? "Aceptando…" : "Sí, aceptar"}
                              </button>
                            </div>
                          ) : (
                            <button className="btn" onClick={() => setConfirmando(o.id)}>
                              Aceptar oferta
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  ))}

                {elegida && (
                  <div className="elegida">
                    <p>
                      Elegiste a <b>{elegida.trabajador.nombre}</b> por {pesos(elegida.precio).toLowerCase()}.
                    </p>
                    {elegida.telefono ? (
                      <a className="btn wa" href={enlaceWhatsApp(elegida)} target="_blank" rel="noopener noreferrer">
                        Escribir por WhatsApp
                      </a>
                    ) : (
                      <p className="act-nota">
                        {datos.modo === "demo" ? "En el modo demo no hay números de WhatsApp." : "Esta persona no registró su WhatsApp."}
                      </p>
                    )}

                    {t.estado === "asignado" && (
                      <button
                        className="btn ghost borde"
                        disabled={ocupado === t.id}
                        onClick={() => accion(t.id, () => datos.terminarTrabajo(t.id), "Trabajo terminado. Ahora puedes calificarlo.")}
                      >
                        {ocupado === t.id ? "Guardando…" : "Ya quedó, marcar como terminado"}
                      </button>
                    )}

                    {t.estado === "terminado" &&
                      (elegida.resenada ? (
                        <p className="act-nota">Ya calificaste este trabajo. Gracias por ayudar a tus vecinos a elegir.</p>
                      ) : (
                        <FormResena
                          oferta={elegida}
                          ocupado={ocupado === `r-${t.id}`}
                          onEnviar={(estrellas, comentario) =>
                            accion(
                              `r-${t.id}`,
                              () => datos.resenar({ trabajoId: t.id, trabajadorId: elegida.trabajador.id, estrellas, comentario }),
                              "Reseña publicada.",
                            )
                          }
                        />
                      ))}
                  </div>
                )}
              </section>
            );
          })
        )
      ) : !perfil ? (
        <div className="vacio">
          <strong>Aún no tienes perfil de oficio.</strong>
          Créalo para mandar ofertas y aparecer en la lista de gente de oficio.
          <br />
          <button className="btn" onClick={onCrearPerfil}>
            Crear mi perfil
          </button>
        </div>
      ) : perfil.estado !== "aprobado" ? (
        <div className="vacio">
          <strong>{perfil.estado === "pendiente" ? "Tu perfil está en revisión." : "Tu perfil no fue aprobado."}</strong>
          {perfil.estado === "pendiente"
            ? "Un administrador lo revisará pronto. Cuando lo apruebe aparecerás en la lista y podrás mandar ofertas."
            : "Corrige tus datos y guárdalo de nuevo para que lo vuelvan a revisar."}
          <br />
          <button className="btn" onClick={onCrearPerfil}>
            {perfil.estado === "pendiente" ? "Ver mi perfil" : "Corregir mi perfil"}
          </button>
        </div>
      ) : mias.length === 0 ? (
        <div className="vacio">
          <strong>Todavía no mandas ofertas.</strong>
          Busca en el muro trabajos de {OFICIOS[perfil.oficio].nombre.toLowerCase()} y manda tu precio.
          <br />
          <button className="btn" onClick={onCerrar}>
            Ver trabajos
          </button>
        </div>
      ) : (
        <>
          {!perfil.telefono && (
            <p className="aviso-error">
              Agrega tu WhatsApp en tu perfil para que te puedan contactar cuando te elijan.{" "}
              <button className="enlace" onClick={onCrearPerfil}>
                Editar mi perfil
              </button>
            </p>
          )}
          {mias.map((o) => (
            <section className="act-item" key={o.id}>
              <div className="act-head">
                <div>
                  <h3>{o.trabajoTitulo}</h3>
                  <span className="act-meta">
                    Tu oferta: {pesos(o.precio).toLowerCase()}, {hace(o.creado)}
                  </span>
                </div>
                <span className={`estado-chip oferta-${o.estado}`}>{ESTADO_OFERTA[o.estado]}</span>
              </div>
              {o.estado === "aceptada" && (
                <p className="act-nota">
                  {o.trabajoEstado === "terminado"
                    ? "El cliente marcó el trabajo como terminado."
                    : "El cliente puede escribirte por WhatsApp para ponerse de acuerdo."}
                </p>
              )}
            </section>
          ))}
          <p className="act-nota">{plural(mias.filter((o) => o.estado === "aceptada").length, "trabajo ganado", "trabajos ganados")}.</p>
        </>
      )}
    </Panel>
  );
}

function FormResena({
  oferta,
  ocupado,
  onEnviar,
}: {
  oferta: OfertaDetalle;
  ocupado: boolean;
  onEnviar: (estrellas: number, comentario: string) => void;
}) {
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState("");
  const [intento, setIntento] = useState(false);

  return (
    <form
      className="form-resena"
      onSubmit={(e) => {
        e.preventDefault();
        setIntento(true);
        if (estrellas) onEnviar(estrellas, comentario.trim());
      }}
    >
      <h4>¿Cómo le fue a {oferta.trabajador.nombre.split(" ")[0]}?</h4>
      <SelectorEstrellas valor={estrellas} onCambio={setEstrellas} />
      {intento && !estrellas && <p className="msg-error">Elige cuántas estrellas le das.</p>}
      <textarea
        aria-label="Comentario"
        placeholder="¿Llegó a tiempo? ¿Quedó bien el trabajo? (opcional)"
        maxLength={280}
        value={comentario}
        onChange={(e) => setComentario(e.target.value)}
      />
      <button className="btn ocre" type="submit" disabled={ocupado}>
        {ocupado ? "Publicando…" : "Publicar reseña"}
      </button>
    </form>
  );
}
