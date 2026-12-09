"use client";
/* eslint-disable @next/next/no-img-element -- fotos de Supabase Storage o data URLs */

import { useId, useState } from "react";
import { OFICIOS } from "@/lib/oficios";
import type { NuevaOferta, Trabajo, Usuario } from "@/lib/tipos";
import { hace } from "@/lib/util";
import { EtiquetaOficio, IconoOficio } from "./Icono";
import { Panel } from "./Panel";

interface Props {
  abierto: boolean;
  trabajo: Trabajo | null;
  usuario: Usuario | null;
  tienePerfil: boolean;
  /** Tiene perfil pero un administrador aún no lo aprueba (o lo rechazó). */
  perfilEnRevision: boolean;
  onCerrar: () => void;
  onOfertar: (o: NuevaOferta) => Promise<void>;
  onCrearPerfil: () => void;
}

export function PanelTrabajo({ abierto, trabajo: t, usuario, tienePerfil, perfilEnRevision, onCerrar, onOfertar, onCrearPerfil }: Props) {
  const idForm = useId();
  const [foto, setFoto] = useState(0);
  const [precio, setPrecio] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const esMio = !!t && !!usuario && t.autorId === usuario.id;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!t) return;
    const n = precio ? Number(precio) : null;
    if (n !== null && (!Number.isFinite(n) || n < 0)) return setError("Escribe el precio solo con números.");
    setEnviando(true);
    setError("");
    try {
      await onOfertar({ trabajoId: t.id, precio: n, mensaje: mensaje.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar la oferta.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Panel
      abierto={abierto}
      titulo="Trabajo publicado"
      onCerrar={onCerrar}
      estilo={t ? ({ "--c": OFICIOS[t.oficio].color } as React.CSSProperties) : undefined}
      pie={
        t && (
          <>
            {error && <span className="error-envio">{error}</span>}
            <button className="btn ghost" onClick={onCerrar}>
              Cerrar
            </button>
            {!esMio &&
              !perfilEnRevision &&
              (tienePerfil ? (
                <button className="btn ocre" form={idForm} type="submit" disabled={enviando}>
                  {enviando ? "Enviando…" : "Enviar oferta"}
                </button>
              ) : (
                <button className="btn ocre" onClick={onCrearPerfil}>
                  Crear mi perfil
                </button>
              ))}
          </>
        )
      }
    >
      {t && (
        <div className="detalle" style={{ display: "contents" }}>
          <div className="detalle-foto">
            {t.fotos[foto] ? (
              <img src={t.fotos[foto]} alt={`Foto ${foto + 1} del trabajo`} crossOrigin="anonymous" />
            ) : (
              <div className="foto" style={{ height: "100%" }}>
                <div className="ilus">
                  <IconoOficio oficio={t.oficio} tam={64} />
                </div>
              </div>
            )}
          </div>
          {t.fotos.length > 1 && (
            <div className="galeria">
              {t.fotos.map((f, i) => (
                <button key={f.slice(-40) + i} aria-pressed={i === foto} aria-label={`Ver foto ${i + 1}`} onClick={() => setFoto(i)}>
                  <img src={f} alt="" crossOrigin="anonymous" />
                </button>
              ))}
            </div>
          )}
          <EtiquetaOficio oficio={t.oficio} />
          <h3>{t.titulo}</h3>
          <p>{t.detalle || "Sin detalles extra."}</p>
          <dl className="datos">
            <div>
              <dt>Lugar</dt>
              <dd>{t.lugar}</dd>
            </div>
            <div>
              <dt>Publicado</dt>
              <dd>{hace(t.creado)}</dd>
            </div>
            <div>
              <dt>Ofertas</dt>
              <dd>{t.ofertas}</dd>
            </div>
            <div>
              <dt>Fotos</dt>
              <dd>{t.fotos.length}</dd>
            </div>
          </dl>

          {esMio ? (
            <p className="aviso-suave">Este es tu trabajo. Las ofertas que te manden están en Mi actividad.</p>
          ) : perfilEnRevision ? (
            <p className="aviso-suave">Tu perfil de oficio está en revisión. Cuando un administrador lo apruebe podrás mandar ofertas.</p>
          ) : !tienePerfil ? (
            <p className="aviso-suave">
              ¿Puedes hacerlo? Para mandar ofertas necesitas tu perfil de oficio, así el cliente sabe quién eres y cómo contactarte.
            </p>
          ) : (
            <form id={idForm} className="caja-oferta" onSubmit={enviar}>
              <h4>¿Puedes hacerlo?</h4>
              <div className="campo">
                <label htmlFor={`${idForm}-p`}>
                  Tu precio <small>(MXN, opcional)</small>
                </label>
                <input id={`${idForm}-p`} type="number" min={0} inputMode="numeric" placeholder="Ej. 450" value={precio} onChange={(e) => setPrecio(e.target.value)} />
              </div>
              <div className="campo">
                <label htmlFor={`${idForm}-m`}>Mensaje</label>
                <textarea id={`${idForm}-m`} placeholder="Cuándo puedes ir y qué incluye tu precio" value={mensaje} onChange={(e) => setMensaje(e.target.value)} />
              </div>
            </form>
          )}
        </div>
      )}
    </Panel>
  );
}
