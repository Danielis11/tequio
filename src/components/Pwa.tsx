"use client";

import { useEffect, useState } from "react";

/** Registra el service worker. Solo en producción: en desarrollo estorbaría con la recarga automática. */
export function RegistroPwa() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Sin service worker la app funciona igual, solo no abre sin internet.
    });
  }, []);
  return null;
}

export function AvisoSinConexion() {
  const [enLinea, setEnLinea] = useState(true);
  useEffect(() => {
    const actualizar = () => setEnLinea(navigator.onLine);
    actualizar();
    addEventListener("online", actualizar);
    addEventListener("offline", actualizar);
    return () => {
      removeEventListener("online", actualizar);
      removeEventListener("offline", actualizar);
    };
  }, []);
  if (enLinea) return null;
  return (
    <div className="sin-conexion" role="status">
      Sin conexión. Estás viendo lo último que se cargó; para publicar u ofertar necesitas internet.
    </div>
  );
}

// Chrome y Android lo mandan cuando el sitio se puede instalar. No viene en los tipos de TypeScript.
interface EventoInstalar extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const OCULTO = "tequio-instalar-oculto";

export function BotonInstalar() {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [ios, setIos] = useState(false);
  const [visible, setVisible] = useState(false);
  const [guia, setGuia] = useState(false);

  useEffect(() => {
    const instalada =
      matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    let oculto = false;
    try {
      oculto = localStorage.getItem(OCULTO) === "1";
    } catch {}
    if (instalada || oculto) return;

    const esIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIos(esIos);
    setVisible(esIos);

    const alPoder = (e: Event) => {
      e.preventDefault();
      setEvento(e as EventoInstalar);
      setVisible(true);
    };
    const alInstalar = () => setVisible(false);
    addEventListener("beforeinstallprompt", alPoder);
    addEventListener("appinstalled", alInstalar);
    return () => {
      removeEventListener("beforeinstallprompt", alPoder);
      removeEventListener("appinstalled", alInstalar);
    };
  }, []);

  if (!visible) return null;

  const ocultar = () => {
    setVisible(false);
    try {
      localStorage.setItem(OCULTO, "1");
    } catch {}
  };
  const instalar = async () => {
    if (ios) return setGuia((g) => !g);
    if (!evento) return;
    await evento.prompt();
    const { outcome } = await evento.userChoice;
    if (outcome === "accepted") setVisible(false);
    setEvento(null);
  };

  return (
    <aside className="instalar" aria-label="Instalar la app">
      <span className="instalar-icono" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <div className="instalar-texto">
        <b>Instala Tequio en tu celular</b>
        <span>Ábrela desde tu pantalla de inicio, aunque tengas poca señal.</span>
        {guia && (
          <ol className="guia-ios">
            <li>
              Toca el botón <b>Compartir</b> de Safari (el cuadro con la flecha hacia arriba).
            </li>
            <li>
              Elige <b>Agregar a pantalla de inicio</b> y luego <b>Agregar</b>.
            </li>
          </ol>
        )}
      </div>
      <button className="btn" onClick={instalar} aria-expanded={ios ? guia : undefined}>
        {ios ? (guia ? "Entendido" : "Cómo instalar") : "Instalar"}
      </button>
      <button className="cerrar" onClick={ocultar} aria-label="No mostrar otra vez">
        ✕
      </button>
    </aside>
  );
}
