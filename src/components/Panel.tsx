"use client";

import { useEffect, useId, useRef, useState } from "react";

interface Props {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  pie?: React.ReactNode;
  children: React.ReactNode;
  estilo?: React.CSSProperties;
}

/** Panel lateral (en celular sale desde abajo). `onCerrar` debe ser estable. */
export function Panel({ abierto, titulo, onCerrar, pie, children, estilo }: Props) {
  const ref = useRef<HTMLElement>(null);
  const idTitulo = useId();
  // Un instante de retraso para que la transición de entrada se vea aunque el panel recién se haya montado.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!abierto) return setVisible(false);
    const t = setTimeout(() => setVisible(true), 20);
    return () => clearTimeout(t);
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    const anterior = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>("input, textarea, select, .btn")?.focus(), 350);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    addEventListener("keydown", tecla);
    return () => {
      clearTimeout(t);
      removeEventListener("keydown", tecla);
      anterior?.focus();
    };
  }, [abierto, onCerrar]);

  return (
    <aside
      ref={ref}
      className={`panel ${visible ? "abierto" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={idTitulo}
      inert={!abierto}
      style={estilo}
    >
      <div className="panel-head">
        <h2 id={idTitulo}>{titulo}</h2>
        <button className="cerrar" onClick={onCerrar} aria-label="Cerrar">
          ✕
        </button>
      </div>
      <div className="panel-body">{children}</div>
      {pie && <div className="panel-foot">{pie}</div>}
    </aside>
  );
}
