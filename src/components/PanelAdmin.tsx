"use client";

import { useCallback, useEffect, useState } from "react";
import { datos } from "@/lib/datos";
import { OFICIOS } from "@/lib/oficios";
import type { EstadoPerfil, PerfilRevision } from "@/lib/tipos";
import { hace, plural } from "@/lib/util";
import { Panel } from "./Panel";

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  /** Se aprobó o rechazó alguien: la página vuelve a cargar la lista de oficios. */
  onCambio: () => void;
  avisar: (txt: string) => void;
}

type Filtro = "pendiente" | "revisados";

const ESTADO = { pendiente: "Por revisar", aprobado: "Aprobado", rechazado: "Rechazado" } as const;
const CHIP = { pendiente: "abierto", aprobado: "asignado", rechazado: "" } as const;

export function PanelAdmin({ abierto, onCerrar, onCambio, avisar }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("pendiente");
  const [perfiles, setPerfiles] = useState<PerfilRevision[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setError("");
    try {
      setPerfiles(await datos.perfilesPorRevisar());
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los perfiles.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (abierto) cargar();
  }, [abierto, cargar]);

  const revisar = async (p: PerfilRevision, estado: EstadoPerfil) => {
    setOcupado(p.id);
    setError("");
    try {
      await datos.revisarPerfil(p.id, estado);
      await cargar();
      onCambio();
      avisar(estado === "aprobado" ? `${p.nombre} ya aparece en la lista.` : estado === "rechazado" ? `Rechazaste a ${p.nombre}.` : `${p.nombre} volvió a revisión.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setOcupado(null);
    }
  };

  const pendientes = perfiles.filter((p) => p.estado === "pendiente");
  const lista = filtro === "pendiente" ? pendientes : perfiles.filter((p) => p.estado !== "pendiente");

  return (
    <Panel
      abierto={abierto}
      titulo="Administrar perfiles"
      onCerrar={onCerrar}
      pie={
        <button className="btn" onClick={onCerrar}>
          Cerrar
        </button>
      }
    >
      <div className="pestanas" role="tablist">
        <button role="tab" aria-selected={filtro === "pendiente"} onClick={() => setFiltro("pendiente")}>
          Por revisar
          {pendientes.length > 0 && <span className="globo">{pendientes.length}</span>}
        </button>
        <button role="tab" aria-selected={filtro === "revisados"} onClick={() => setFiltro("revisados")}>
          Revisados
        </button>
      </div>

      {error && <p className="aviso-error">{error}</p>}

      {cargando ? (
        <div className="esqueleto" style={{ aspectRatio: "auto", height: 160 }} aria-hidden="true" />
      ) : lista.length === 0 ? (
        <div className="vacio">
          <strong>{filtro === "pendiente" ? "No hay perfiles por revisar." : "Todavía no revisas perfiles."}</strong>
          {filtro === "pendiente" && "Cuando alguien cree su perfil de oficio aparecerá aquí."}
        </div>
      ) : (
        <>
          <p className="act-nota">{plural(lista.length, "perfil", "perfiles")}</p>
          {lista.map((p) => (
            <section className="act-item" key={p.id}>
              <div className="act-head">
                <div>
                  <h3>{p.nombre}</h3>
                  <span className="act-meta">
                    {OFICIOS[p.oficio]?.nombre ?? p.oficio} · {p.comunidad || "Sin comunidad"} · {plural(p.anios, "año", "años")} de experiencia
                  </span>
                </div>
                <span className={`estado-chip ${CHIP[p.estado]}`}>{ESTADO[p.estado]}</span>
              </div>
              <p className="act-nota">
                {p.email}
                {p.telefono && ` · WhatsApp ${p.telefono}`} · se registró {hace(p.creado)}
              </p>
              <div className="confirmar">
                {p.estado !== "rechazado" && (
                  <button className="btn ghost" disabled={ocupado === p.id} onClick={() => revisar(p, "rechazado")}>
                    Rechazar
                  </button>
                )}
                {p.estado !== "aprobado" && (
                  <button className="btn ocre" disabled={ocupado === p.id} onClick={() => revisar(p, "aprobado")}>
                    {ocupado === p.id ? "Guardando…" : "Aprobar"}
                  </button>
                )}
              </div>
            </section>
          ))}
        </>
      )}
    </Panel>
  );
}
