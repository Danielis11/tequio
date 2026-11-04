"use client";
/* eslint-disable @next/next/no-img-element -- vistas previas locales (blob:) */

import { useEffect, useId, useRef, useState } from "react";
import { COMUNIDADES } from "@/lib/oficios";
import type { NuevoTrabajo, OficioId } from "@/lib/tipos";
import { ChipsOficio } from "./ChipsOficio";
import { Panel } from "./Panel";

const MAX_FOTOS = 4;

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  onPublicar: (n: NuevoTrabajo) => Promise<void>;
  oficioInicial: OficioId;
  textoInicial: string;
}

export function PanelPublicar({ abierto, onCerrar, onPublicar, oficioInicial, textoInicial }: Props) {
  const idForm = useId();
  const [fotos, setFotos] = useState<{ archivo: File; url: string }[]>([]);
  const [oficio, setOficio] = useState<OficioId>(oficioInicial);
  const [titulo, setTitulo] = useState(textoInicial);
  const [detalle, setDetalle] = useState("");
  const [lugar, setLugar] = useState(COMUNIDADES[0]);
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState("");
  const [encima, setEncima] = useState(false);
  // En celular se ofrece la cámara directo; en computadora, arrastrar o elegir archivo.
  const [tactil, setTactil] = useState(false);
  useEffect(() => setTactil(matchMedia("(pointer: coarse)").matches), []);

  // Libera las vistas previas cuando se cierra el formulario.
  const fotosRef = useRef(fotos);
  fotosRef.current = fotos;
  useEffect(() => () => fotosRef.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  const agregar = (lista: FileList | null) => {
    if (!lista) return;
    const nuevas = [...lista]
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, MAX_FOTOS - fotos.length)
      .map((archivo) => ({ archivo, url: URL.createObjectURL(archivo) }));
    setFotos((f) => [...f, ...nuevas]);
  };
  const alElegir = (e: React.ChangeEvent<HTMLInputElement>) => {
    agregar(e.target.files);
    e.target.value = "";
  };
  const quitar = (i: number) => {
    URL.revokeObjectURL(fotos[i].url);
    setFotos((f) => f.filter((_, j) => j !== i));
  };

  const faltanFotos = fotos.length === 0;
  const faltaTitulo = titulo.trim().length < 3;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setIntento(true);
    if (faltanFotos || faltaTitulo) return;
    setEnviando(true);
    setErrorEnvio("");
    try {
      await onPublicar({ oficio, titulo: titulo.trim(), detalle: detalle.trim(), lugar, fotos: fotos.map((f) => f.archivo) });
    } catch (err) {
      setErrorEnvio(err instanceof Error ? err.message : "No se pudo publicar. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Panel
      abierto={abierto}
      titulo="Publicar trabajo"
      onCerrar={onCerrar}
      pie={
        <>
          {errorEnvio && <span className="error-envio">{errorEnvio}</span>}
          <button className="btn ghost" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="btn" form={idForm} type="submit" disabled={enviando}>
            {enviando ? "Publicando…" : "Publicar trabajo"}
          </button>
        </>
      }
    >
      <form id={idForm} onSubmit={enviar} noValidate style={{ display: "contents" }}>
        <div className={`campo ${intento && faltanFotos ? "error" : ""}`}>
          <span>
            Fotos <small>(hasta {MAX_FOTOS})</small>
          </span>
          {fotos.length < MAX_FOTOS && tactil && (
            <div className="fuentes-foto">
              <label className="fuente-foto">
                <input type="file" accept="image/*" capture="environment" onChange={alElegir} />
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                Tomar foto
              </label>
              <label className="fuente-foto">
                <input type="file" accept="image/*" multiple onChange={alElegir} />
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <path d="m3 16 5-5 4 4 3-3 6 6" />
                  <circle cx="16" cy="9" r="1.5" />
                </svg>
                Elegir de la galería
              </label>
            </div>
          )}
          {fotos.length < MAX_FOTOS && !tactil && (
            <label
              className={`soltar ${encima ? "encima" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setEncima(true);
              }}
              onDragLeave={() => setEncima(false)}
              onDrop={(e) => {
                e.preventDefault();
                setEncima(false);
                agregar(e.dataTransfer.files);
              }}
            >
              <input type="file" accept="image/*" multiple onChange={alElegir} />
              <b>Toca para subir fotos</b> o arrástralas aquí.
              <br />
              Que se vea bien el problema.
            </label>
          )}
          {fotos.length > 0 && (
            <div className="miniaturas">
              {fotos.map((f, i) => (
                <div className="mini" key={f.url}>
                  <img src={f.url} alt={`Foto ${i + 1}`} />
                  <button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={() => quitar(i)}>
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
          {intento && faltanFotos && <p className="msg-error">Agrega al menos una foto del trabajo.</p>}
        </div>

        <div className="campo">
          <span>¿Qué oficio necesitas?</span>
          <div className="opciones">
            <ChipsOficio valor={oficio} onCambio={(o) => o && setOficio(o)} />
          </div>
        </div>

        <div className={`campo ${intento && faltaTitulo ? "error" : ""}`}>
          <label htmlFor={`${idForm}-t`}>¿Qué hay que hacer?</label>
          <input
            id={`${idForm}-t`}
            type="text"
            maxLength={70}
            placeholder="Ej. Se gotea el tinaco del techo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
          {intento && faltaTitulo && <p className="msg-error">Escribe en una frase qué necesitas.</p>}
        </div>

        <div className="campo">
          <label htmlFor={`${idForm}-d`}>
            Detalles <small>(opcional)</small>
          </label>
          <textarea
            id={`${idForm}-d`}
            placeholder="Desde cuándo pasa, medidas, material que ya tienes…"
            value={detalle}
            onChange={(e) => setDetalle(e.target.value)}
          />
        </div>

        <div className="campo">
          <label htmlFor={`${idForm}-l`}>¿Dónde?</label>
          <select id={`${idForm}-l`} value={lugar} onChange={(e) => setLugar(e.target.value)}>
            {COMUNIDADES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </form>
    </Panel>
  );
}
