"use client";

import { useId, useState } from "react";
import { COMUNIDADES } from "@/lib/oficios";
import type { MiPerfil, NuevoPerfil, OficioId } from "@/lib/tipos";
import { ChipsOficio } from "./ChipsOficio";
import { Panel } from "./Panel";

const mensajeDe = (err: unknown, otro: string) => (err instanceof Error ? err.message : otro);

export function PanelEntrar({
  abierto,
  motivo,
  onCerrar,
  onEntrar,
}: {
  abierto: boolean;
  motivo: string;
  onCerrar: () => void;
  onEntrar: (email: string) => Promise<void>;
}) {
  const idForm = useId();
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Escribe un correo válido, como nombre@gmail.com.");
    setEnviando(true);
    setError("");
    try {
      await onEntrar(email.trim());
      setEnviado(true);
    } catch (err) {
      setError(mensajeDe(err, "No se pudo enviar el enlace."));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Panel
      abierto={abierto}
      titulo="Entrar"
      onCerrar={onCerrar}
      pie={
        enviado ? (
          <button className="btn" onClick={onCerrar}>
            Listo
          </button>
        ) : (
          <>
            {error && <span className="error-envio">{error}</span>}
            <button className="btn" form={idForm} type="submit" disabled={enviando}>
              {enviando ? "Enviando…" : "Enviarme el enlace"}
            </button>
          </>
        )
      }
    >
      {enviado ? (
        <p className="aviso-suave">
          Te mandamos un enlace a <b>{email}</b>. Ábrelo desde este mismo navegador para entrar.
        </p>
      ) : (
        <form id={idForm} onSubmit={enviar} noValidate style={{ display: "contents" }}>
          <p className="ayuda-texto">{motivo} Te mandamos un enlace a tu correo; no necesitas contraseña.</p>
          <div className={`campo ${error ? "error" : ""}`}>
            <label htmlFor={`${idForm}-e`}>Correo</label>
            <input id={`${idForm}-e`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </form>
      )}
    </Panel>
  );
}

export function PanelCrearPerfil({
  abierto,
  inicial,
  onCerrar,
  onGuardar,
}: {
  abierto: boolean;
  /** Si ya tiene perfil, el formulario sirve para editarlo. */
  inicial: MiPerfil | null;
  onCerrar: () => void;
  onGuardar: (p: NuevoPerfil) => Promise<void>;
}) {
  const idForm = useId();
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [oficio, setOficio] = useState<OficioId>(inicial?.oficio ?? "plomeria");
  const [comunidad, setComunidad] = useState(inicial?.lugar ?? COMUNIDADES[0]);
  const [anios, setAnios] = useState(inicial ? String(inicial.anios) : "");
  const [telefono, setTelefono] = useState(inicial?.telefono ?? "");
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const faltaNombre = nombre.trim().length < 3;
  const digitos = telefono.replace(/\D/g, "").replace(/^52(?=\d{10}$)/, "");
  const telefonoMal = digitos.length !== 10;
  const accion = inicial ? "Guardar cambios" : "Crear mi perfil";

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setIntento(true);
    if (faltaNombre || telefonoMal) return;
    setEnviando(true);
    setError("");
    try {
      await onGuardar({ nombre: nombre.trim(), oficio, comunidad, anios: Math.max(0, Math.round(Number(anios) || 0)), telefono: digitos });
    } catch (err) {
      setError(mensajeDe(err, "No se pudo guardar tu perfil."));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Panel
      abierto={abierto}
      titulo={inicial ? "Mi perfil" : "Crear mi perfil"}
      onCerrar={onCerrar}
      pie={
        <>
          {error && <span className="error-envio">{error}</span>}
          <button className="btn ghost" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="btn" form={idForm} type="submit" disabled={enviando}>
            {enviando ? "Guardando…" : accion}
          </button>
        </>
      }
    >
      <form id={idForm} onSubmit={enviar} noValidate style={{ display: "contents" }}>
        <p className="ayuda-texto">Con tu perfil apareces en la lista de gente de oficio y puedes mandar ofertas.</p>
        <div className={`campo ${intento && faltaNombre ? "error" : ""}`}>
          <label htmlFor={`${idForm}-n`}>Tu nombre o el de tu taller</label>
          <input id={`${idForm}-n`} type="text" maxLength={60} value={nombre} onChange={(e) => setNombre(e.target.value)} />
          {intento && faltaNombre && <p className="msg-error">Escribe tu nombre para que te reconozcan.</p>}
        </div>
        <div className="campo">
          <span>¿Cuál es tu oficio?</span>
          <div className="opciones">
            <ChipsOficio valor={oficio} onCambio={(o) => o && setOficio(o)} />
          </div>
        </div>
        <div className="dos">
          <div className="campo">
            <label htmlFor={`${idForm}-c`}>¿Dónde trabajas?</label>
            <select id={`${idForm}-c`} value={comunidad} onChange={(e) => setComunidad(e.target.value)}>
              {COMUNIDADES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={`${idForm}-a`}>Años de experiencia</label>
            <input id={`${idForm}-a`} type="number" min={0} max={70} inputMode="numeric" value={anios} onChange={(e) => setAnios(e.target.value)} />
          </div>
        </div>
        <div className={`campo ${intento && telefonoMal ? "error" : ""}`}>
          <label htmlFor={`${idForm}-w`}>
            Tu WhatsApp <small>(solo lo ve quien acepte tu oferta)</small>
          </label>
          <input
            id={`${idForm}-w`}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="10 dígitos, sin el +52"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
          />
          {intento && telefonoMal && <p className="msg-error">Escribe tu número a 10 dígitos, sin el +52.</p>}
        </div>
      </form>
    </Panel>
  );
}
