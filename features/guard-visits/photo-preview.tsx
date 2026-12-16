"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { rotatePhoto } from "@/lib/documents/read";

/** Miniatura que se abre en pantalla completa, para mirar el documento de cerca. */
export function PhotoPreview({ photo, label }: { photo: string; label: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Ampliar ${label}`}
        className="mt-2 block w-full overflow-hidden rounded-2xl bg-[#f4f4f8] outline-none focus-visible:ring-4 focus-visible:ring-violet-500/30"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo}
          alt=""
          className="aspect-[8/5] w-full object-contain transition duration-300 hover:scale-105 motion-reduce:transition-none"
        />
        <span className="block py-2 text-sm font-medium text-[#6D28D9]">
          Ampliar
        </span>
      </button>
      {isOpen ? (
        <PhotoViewer
          photo={photo}
          label={label}
          onClose={() => setIsOpen(false)}
        />
      ) : null}
    </>
  );
}

function PhotoViewer({
  photo,
  label,
  onClose,
}: {
  photo: string;
  label: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [source, setSource] = useState(photo);
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  // Al acercar, arranca por el centro y no por la esquina.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !isZoomed) return;
    frame.scrollTo(
      (frame.scrollWidth - frame.clientWidth) / 2,
      (frame.scrollHeight - frame.clientHeight) / 2,
    );
  }, [isZoomed, source]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onClose={(event) => {
        // Está adentro de otro diálogo: que no se cierre también ese.
        event.stopPropagation();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#101012] text-white transition duration-300 ease-out starting:opacity-0 motion-reduce:transition-none"
    >
      <div className="relative flex h-full flex-col">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-3 top-3 z-10 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-black/70 text-white transition hover:bg-black"
        >
          <X className="h-6 w-6" />
        </button>
        <div
          ref={frameRef}
          className="min-h-0 flex-1 overflow-auto overscroll-contain"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={source}
            alt={label}
            onClick={() => setIsZoomed((zoomed) => !zoomed)}
            className={[
              "transition duration-300 ease-out starting:scale-75 starting:opacity-0 motion-reduce:transition-none",
              isZoomed
                ? "w-[250%] max-w-none cursor-zoom-out"
                : "h-full w-full cursor-zoom-in object-contain",
            ].join(" ")}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 p-3">
          <ViewerButton onClick={() => setIsZoomed((zoomed) => !zoomed)}>
            {isZoomed ? "Alejar" : "Acercar"}
          </ViewerButton>
          <ViewerButton
            onClick={async () => setSource(await rotatePhoto(source))}
          >
            Girar
          </ViewerButton>
        </div>
      </div>
    </dialog>
  );
}

function ViewerButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-12 rounded-2xl bg-white/12 px-3 text-base font-medium text-white transition hover:bg-white/20"
    >
      {children}
    </button>
  );
}
