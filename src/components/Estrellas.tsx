"use client";

const TEXTOS = ["Malo", "Regular", "Bueno", "Muy bueno", "Excelente"];

export function SelectorEstrellas({ valor, onCambio }: { valor: number; onCambio: (n: number) => void }) {
  return (
    <div className="estrellas-input" role="radiogroup" aria-label="Calificación">
      {TEXTOS.map((t, i) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={valor === i + 1}
          aria-label={`${i + 1} de 5: ${t}`}
          className={i < valor ? "llena" : ""}
          onClick={() => onCambio(i + 1)}
        >
          ★
        </button>
      ))}
      <span className="estrellas-texto">{valor ? TEXTOS[valor - 1] : "Elige de 1 a 5"}</span>
    </div>
  );
}
