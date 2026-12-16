"use client";

import { useEffect } from "react";

/**
 * Cubre fallas al cargar o mostrar una pantalla. Recarga en vez de reintentar:
 * tras publicar una versión nueva, los archivos de la anterior ya no existen.
 */
export default function ErrorPage({ error }: { error: Error }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f4f4f6] p-6">
      <div className="max-w-sm">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
          No pudimos cargar esta pantalla
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#666670]">
          Puede ser la conexión o que haya una versión nueva de la app. Lo que
          ya guardaste no se pierde.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 min-h-12 w-full rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700"
        >
          Volver a cargar
        </button>
      </div>
    </main>
  );
}
