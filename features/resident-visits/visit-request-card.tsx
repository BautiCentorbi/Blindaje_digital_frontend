"use client";

import { useState } from "react";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import { VisitNotes } from "@/features/guard-visits/visit-notes";
import { findNoteProblem } from "@/lib/visits";
import { NoteField } from "@/shared/ui/note-field";
import { ExpiryCountdown } from "@/shared/ui/expiry-countdown";

type VisitRequestCardProps = {
  visit: VisitItem;
  onApprove: (note: string) => Promise<boolean>;
  onReject: (note: string) => Promise<boolean>;
};

export function VisitRequestCard({
  visit,
  onApprove,
  onReject,
}: VisitRequestCardProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [note, setNote] = useState("");
  const isBlocked = isBusy || findNoteProblem(note) !== null;

  async function respond(action: (note: string) => Promise<boolean>) {
    setIsBusy(true);
    await action(note);
    setIsBusy(false);
  }

  return (
    <article className="rounded-[24px] border border-violet-200 bg-white p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)]">
      <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#18181b]">
        {visit.visitorName}
      </h3>
      <p className="mt-1 text-sm text-[#666670]">
        Registrada a las {visit.expectedTime}
        {visit.registeredByGuard ? ` por ${visit.registeredByGuard}` : ""}
      </p>
      {visit.expiresAt ? (
        <p className="mt-1 text-sm font-medium text-amber-800">
          <ExpiryCountdown expiresAt={visit.expiresAt} />
        </p>
      ) : null}

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm text-[#1f1f24]">
        <dt className="text-[#666670]">DNI</dt>
        <dd>{visit.documentId}</dd>
        {visit.vehiclePlate ? (
          <>
            <dt className="text-[#666670]">Patente</dt>
            <dd>{visit.vehiclePlate}</dd>
          </>
        ) : null}
        {visit.companions?.length ? (
          <>
            <dt className="text-[#666670]">Viene con</dt>
            <dd>
              {visit.companions.map(({ name, document }, index) => (
                <p key={index}>
                  {name}, DNI {document}
                </p>
              ))}
            </dd>
          </>
        ) : null}
      </dl>
      <VisitNotes visit={visit} />

      <div className="mt-5">
        <NoteField
          label="Mensaje para la guardia (opcional)"
          placeholder="Por ejemplo: que lo deje en la puerta"
          value={note}
          onChange={setNote}
        />
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={isBlocked}
          onClick={() => respond(onApprove)}
          className="min-h-12 rounded-2xl bg-[#6D28D9] px-4 text-sm font-medium text-white transition hover:bg-violet-700 disabled:opacity-60"
        >
          Autorizar ingreso
        </button>
        <button
          type="button"
          disabled={isBlocked}
          onClick={() => respond(onReject)}
          className="min-h-12 rounded-2xl border border-red-200 bg-white px-4 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60"
        >
          Rechazar
        </button>
      </div>
    </article>
  );
}
