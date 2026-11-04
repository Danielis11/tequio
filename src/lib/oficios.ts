import type { OficioId } from "./tipos";

interface Oficio {
  nombre: string;
  color: string;
  // trazos SVG (viewBox 0 0 24 24)
  icono: string;
}

export const OFICIOS: Record<OficioId, Oficio> = {
  plomeria: { nombre: "Plomería", color: "var(--plomeria)", icono: '<path d="M4 10h6v4H4zM10 12h6a4 4 0 0 1 4 4v3"/><path d="M20 19v2"/>' },
  electricidad: { nombre: "Electricidad", color: "var(--electricidad)", icono: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>' },
  mecanica: { nombre: "Mecánica", color: "var(--mecanica)", icono: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>' },
  carpinteria: { nombre: "Carpintería", color: "var(--carpinteria)", icono: '<path d="M3 21 14 10M14 10l3-3 4 4-3 3zM6 18l-2-2"/>' },
  albanileria: { nombre: "Albañilería", color: "var(--albanileria)", icono: '<path d="M3 6h8v5H3zM13 6h8v5h-8zM3 13h5v5H3zM10 13h11v5H10z"/>' },
  herreria: { nombre: "Herrería", color: "var(--herreria)", icono: '<path d="M6 3v18M12 3v18M18 3v18M3 8h18M3 16h18"/>' },
};

export const IDS_OFICIO = Object.keys(OFICIOS) as OficioId[];

export const COMUNIDADES = ["Jalpan Centro", "Tancoyol", "Valle Verde", "Saldiveña", "Otra comunidad"];
