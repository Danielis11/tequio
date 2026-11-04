import { IDS_OFICIO, OFICIOS } from "@/lib/oficios";
import type { OficioId } from "@/lib/tipos";

interface Props {
  valor: OficioId | null;
  onCambio: (o: OficioId | null) => void;
  conTodos?: boolean;
}

export function ChipsOficio({ valor, onCambio, conTodos }: Props) {
  return (
    <>
      {conTodos && (
        <button type="button" className="chip" aria-pressed={!valor} onClick={() => onCambio(null)}>
          Todos
        </button>
      )}
      {IDS_OFICIO.map((k) => (
        <button
          key={k}
          type="button"
          className="chip"
          style={{ "--c": OFICIOS[k].color } as React.CSSProperties}
          aria-pressed={valor === k}
          onClick={() => onCambio(k)}
        >
          <span className="dot" />
          {OFICIOS[k].nombre}
        </button>
      ))}
    </>
  );
}
