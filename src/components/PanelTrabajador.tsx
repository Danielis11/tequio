"use client";

import { OFICIOS } from "@/lib/oficios";
import type { Trabajador } from "@/lib/tipos";
import { plural } from "@/lib/util";
import { IconoOficio } from "./Icono";
import { Panel } from "./Panel";
import { Avatar, Calificacion } from "./Tarjetas";

interface Props {
  abierto: boolean;
  persona: Trabajador | null;
  onCerrar: () => void;
  onPedir: (p: Trabajador) => void;
}

export function PanelTrabajador({ abierto, persona: p, onCerrar, onPedir }: Props) {
  return (
    <Panel
      abierto={abierto}
      titulo="Perfil"
      onCerrar={onCerrar}
      estilo={p ? ({ "--c": OFICIOS[p.oficio].color } as React.CSSProperties) : undefined}
      pie={
        p && (
          <>
            <button className="btn ghost" onClick={onCerrar}>
              Cerrar
            </button>
            <button className="btn ocre" onClick={() => onPedir(p)}>
              Publicar trabajo de {OFICIOS[p.oficio].nombre.toLowerCase()}
            </button>
          </>
        )
      }
    >
      {p && (
        <div className="detalle" style={{ display: "contents" }}>
          <div className="perfil-top" style={{ padding: 0 }}>
            <Avatar p={p} />
            <div>
              <h3>{p.nombre}</h3>
              <Calificacion p={p} />
            </div>
          </div>
          <div className="portafolio" style={{ padding: 0 }} aria-hidden="true">
            {[1, 0.85, 0.7, 0.55, 0.45, 0.35].map((o) => (
              <span key={o} style={{ "--o": o } as React.CSSProperties}>
                <IconoOficio oficio={p.oficio} tam={26} />
              </span>
            ))}
          </div>
          <dl className="datos">
            <div>
              <dt>Oficio</dt>
              <dd>{OFICIOS[p.oficio].nombre}</dd>
            </div>
            <div>
              <dt>Experiencia</dt>
              <dd>{plural(p.anios, "año", "años")}</dd>
            </div>
            <div>
              <dt>Zona</dt>
              <dd>{p.lugar}</dd>
            </div>
            <div>
              <dt>Reseñas</dt>
              <dd>{p.resenas}</dd>
            </div>
          </dl>
          <p className="aviso-suave">
            Publica tu trabajo con el oficio de {OFICIOS[p.oficio].nombre.toLowerCase()} y {p.nombre.split(" ")[0]} podrá mandarte su precio.
          </p>
        </div>
      )}
    </Panel>
  );
}
