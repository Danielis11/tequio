/* eslint-disable @next/next/no-img-element -- las fotos vienen de Supabase Storage o son data URLs */
import { OFICIOS } from "@/lib/oficios";
import type { OficioId, Trabajador, Trabajo } from "@/lib/tipos";
import { hace, iniciales, plural } from "@/lib/util";
import { EtiquetaOficio, IconoOficio } from "./Icono";

const color = (c: string) => ({ "--c": c }) as React.CSSProperties;

/** Tarjeta "fantasma" mientras carga el muro: misma forma que la real, con el ícono de un oficio. */
export function TarjetaCargando({ oficio, i }: { oficio: OficioId; i: number }) {
  return (
    <div className="card cargando" style={{ ...color(OFICIOS[oficio].color), "--i": i } as React.CSSProperties} aria-hidden="true">
      <div className="foto">
        <span className="flota">
          <IconoOficio oficio={oficio} tam={40} />
        </span>
      </div>
      <div className="card-body">
        <span className="hueso corto" />
        <span className="hueso" />
        <span className="hueso medio" />
        <div className="meta">
          <span className="hueso chico" />
          <span className="hueso chico" />
        </div>
      </div>
    </div>
  );
}

export function TarjetaTrabajo({ t, nueva, onAbrir }: { t: Trabajo; nueva?: boolean; onAbrir: () => void }) {
  return (
    <button className={`card ${nueva ? "nueva" : ""}`} style={color(OFICIOS[t.oficio].color)} onClick={onAbrir}>
      <div className="foto">
        {t.fotos[0] ? (
          <img src={t.fotos[0]} alt="" loading="lazy" crossOrigin="anonymous" />
        ) : (
          <div className="ilus">
            <IconoOficio oficio={t.oficio} />
          </div>
        )}
        {t.fotos.length > 1 && <span className="n-fotos">{t.fotos.length} fotos</span>}
      </div>
      <div className="card-body">
        <EtiquetaOficio oficio={t.oficio} />
        <h3>{t.titulo}</h3>
        <div className="meta">
          <span>
            {t.lugar}, {hace(t.creado)}
          </span>
          {t.ofertas ? (
            <span className="ofertas">{plural(t.ofertas, "oferta", "ofertas")}</span>
          ) : (
            <span className="ofertas cero">Sin ofertas aún</span>
          )}
        </div>
      </div>
    </button>
  );
}

export function Calificacion({ p }: { p: Trabajador }) {
  if (p.rating === null) return <span className="estrellas">Nuevo en Tequio</span>;
  return (
    <span className="estrellas">
      <b>★ {p.rating.toFixed(1)}</b> ({plural(p.resenas, "reseña", "reseñas")})
    </span>
  );
}

export function Avatar({ p }: { p: Trabajador }) {
  return <span className="avatar">{iniciales(p.nombre) || p.nombre[0]}</span>;
}

export function TarjetaTrabajador({ p, onAbrir }: { p: Trabajador; onAbrir: () => void }) {
  return (
    <button className="card" style={color(OFICIOS[p.oficio].color)} onClick={onAbrir}>
      <div className="perfil-top">
        <Avatar p={p} />
        <div>
          <h3>{p.nombre}</h3>
          <Calificacion p={p} />
        </div>
      </div>
      <div className="portafolio" aria-hidden="true">
        {[1, 0.8, 0.6].map((o) => (
          <span key={o} style={{ "--o": o } as React.CSSProperties}>
            <IconoOficio oficio={p.oficio} tam={22} />
          </span>
        ))}
      </div>
      <div className="card-body">
        <EtiquetaOficio oficio={p.oficio} />
        <div className="meta">
          <span>{p.lugar}</span>
          <span>{plural(p.anios, "año", "años")} de oficio</span>
        </div>
      </div>
    </button>
  );
}
