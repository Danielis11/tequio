export function hace(iso: string): string {
  const seg = (Date.now() - new Date(iso).getTime()) / 1000;
  if (seg < 60) return "justo ahora";
  const min = Math.floor(seg / 60);
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 2) return "ayer";
  if (d < 30) return `hace ${d} días`;
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short" });
}

export function plural(n: number, uno: string, varios: string) {
  return `${n} ${n === 1 ? uno : varios}`;
}

export function iniciales(nombre: string) {
  return nombre
    .split(" ")
    .filter((p) => p.length > 2)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

/** Reduce la foto antes de subirla: las fotos del celular pesan varios MB. */
export async function comprimirImagen(archivo: File, ladoMax = 1280): Promise<Blob> {
  const bmp = await createImageBitmap(archivo);
  const k = Math.min(1, ladoMax / Math.max(bmp.width, bmp.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(bmp.width * k);
  lienzo.height = Math.round(bmp.height * k);
  lienzo.getContext("2d")!.drawImage(bmp, 0, 0, lienzo.width, lienzo.height);
  bmp.close();
  return new Promise((ok, falla) =>
    lienzo.toBlob((b) => (b ? ok(b) : falla(new Error("No se pudo leer la imagen."))), "image/jpeg", 0.82),
  );
}

export function blobADataUrl(b: Blob): Promise<string> {
  return new Promise((ok, falla) => {
    const r = new FileReader();
    r.onload = () => ok(r.result as string);
    r.onerror = () => falla(r.error);
    r.readAsDataURL(b);
  });
}
