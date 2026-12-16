"use client";

import { useEffect, useRef, useState } from "react";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import { formatSchedule } from "@/lib/visits";

type VisitCompareDialogProps = {
  visit: VisitItem;
  onConfirm: () => Promise<boolean>;
  onClose: () => void;
};

// Con puntos, como figura en el DNI: es más fácil de comparar a simple vista.
const formatDocument = (document: string) =>
  document.replace(/\B(?=(\d{3})+$)/g, ".");

/** La guardia compara lo que anunció la casa con quien está en la puerta. */
export function VisitCompareDialog({
  visit,
  onConfirm,
  onClose,
}: VisitCompareDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function handleConfirm() {
    setIsSaving(true);
    await onConfirm();
    // Si falló, el motivo aparece arriba en la pantalla.
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="compare-title"
      onClose={onClose}
      className="m-auto max-h-[92dvh] w-[min(560px,calc(100vw-2rem))] overflow-y-auto rounded-[28px] bg-white p-6 text-[#1f1f24] backdrop:bg-[#18181b]/40"
    >
      <h3
        id="compare-title"
        className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]"
      >
        Compará con el documento
      </h3>
      <p className="mt-1 text-sm leading-6 text-[#666670]">
        Va a {visit.destination}, {visit.residentName}. Anunciada por{" "}
        {visit.decidedBy ?? "la residencia"} para {formatSchedule(visit)}.
      </p>

      <dl className="mt-5 divide-y divide-[#efeff4] border-y border-[#efeff4]">
        <Fact label="Nombre" value={visit.visitorName} />
        <Fact label="DNI" value={formatDocument(visit.documentId)} />
        <Fact label="Patente" value={visit.vehiclePlate ?? "No indicada"} />
        {visit.companions?.map((companion, index) => (
          <Fact
            key={index}
            label={`Acompañante ${index + 1}`}
            value={`${companion.name}, DNI ${formatDocument(companion.document)}`}
          />
        ))}
      </dl>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={isSaving}
          onClick={handleConfirm}
          className="min-h-12 rounded-2xl bg-sky-700 px-4 text-sm font-medium text-white transition hover:bg-sky-800 disabled:opacity-60"
        >
          {isSaving ? "Registrando..." : "Coincide, dejar ingresar"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-12 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
        >
          No coincide
        </button>
      </div>
      <p className="mt-4 text-sm leading-6 text-[#666670]">
        Si algo no coincide, no ingresa. Cargá un ingreso nuevo con los datos
        reales y la residencia decide.
      </p>
    </dialog>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] items-baseline gap-3 py-3">
      <dt className="text-sm text-[#666670]">{label}</dt>
      <dd className="text-lg font-semibold tracking-[-0.01em] text-[#18181b]">
        {value}
      </dd>
    </div>
  );
}
