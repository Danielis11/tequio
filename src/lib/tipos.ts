export type OficioId =
  | "plomeria"
  | "electricidad"
  | "mecanica"
  | "carpinteria"
  | "albanileria"
  | "herreria";

/** abierto → asignado (se aceptó una oferta) → terminado */
export type EstadoTrabajo = "abierto" | "asignado" | "terminado";
export type EstadoOferta = "pendiente" | "aceptada" | "rechazada";

export interface Trabajo {
  id: string;
  autorId: string;
  oficio: OficioId;
  titulo: string;
  detalle: string;
  lugar: string;
  fotos: string[];
  creado: string;
  ofertas: number;
  estado: EstadoTrabajo;
}

export interface Trabajador {
  id: string;
  nombre: string;
  oficio: OficioId;
  lugar: string;
  anios: number;
  rating: number | null;
  resenas: number;
}

/** pendiente → lo revisa un administrador → aprobado o rechazado */
export type EstadoPerfil = "pendiente" | "aprobado" | "rechazado";

export interface MiPerfil extends Trabajador {
  telefono: string | null;
  estado: EstadoPerfil;
}

/** Lo que ve el administrador de cada perfil de oficio. */
export interface PerfilRevision {
  id: string;
  nombre: string;
  oficio: OficioId;
  comunidad: string;
  anios: number;
  estado: EstadoPerfil;
  creado: string;
  email: string;
  telefono: string | null;
}

/** Una oferta con lo necesario para mostrarla al cliente o al trabajador. */
export interface OfertaDetalle {
  id: string;
  trabajoId: string;
  trabajoTitulo: string;
  trabajoEstado: EstadoTrabajo;
  trabajador: Trabajador;
  precio: number | null;
  mensaje: string;
  estado: EstadoOferta;
  creado: string;
  /** Solo llega si la oferta fue aceptada (o si es la tuya). */
  telefono: string | null;
  resenada: boolean;
}

export interface Usuario {
  id: string;
  email: string;
}

export interface NuevoTrabajo {
  oficio: OficioId;
  titulo: string;
  detalle: string;
  lugar: string;
  fotos: File[];
}

export interface NuevaOferta {
  trabajoId: string;
  precio: number | null;
  mensaje: string;
}

export interface NuevoPerfil {
  nombre: string;
  oficio: OficioId;
  comunidad: string;
  anios: number;
  telefono: string;
}

export interface NuevaResena {
  trabajoId: string;
  trabajadorId: string;
  estrellas: number;
  comentario: string;
}
