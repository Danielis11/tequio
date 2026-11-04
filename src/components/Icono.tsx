import { OFICIOS } from "@/lib/oficios";
import type { OficioId } from "@/lib/tipos";

export function IconoOficio({ oficio, tam = 44 }: { oficio: OficioId; tam?: number }) {
  return (
    <svg
      width={tam}
      height={tam}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      // Los trazos son constantes de OFICIOS, no texto del usuario.
      dangerouslySetInnerHTML={{ __html: OFICIOS[oficio].icono }}
    />
  );
}

export function EtiquetaOficio({ oficio }: { oficio: OficioId }) {
  return (
    <span className="oficio-tag">
      <span className="dot" />
      {OFICIOS[oficio].nombre}
    </span>
  );
}
