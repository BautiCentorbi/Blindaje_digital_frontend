"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import type { VisitItem } from "@/entities/visit/visit";
import { VisitNotes } from "@/features/guard-visits/visit-notes";
import {
  findNoteProblem,
  formatSchedule,
  type RelatedVisit,
} from "@/lib/visits";
import { buttonClass } from "@/shared/ui/button-class";
import { NoteField } from "@/shared/ui/note-field";
import { ExpiryCountdown } from "@/shared/ui/expiry-countdown";

type VisitRequestCardProps = {
  visit: VisitItem;
  /** Acaba de llegar: se resalta un momento. */
  isFresh: boolean;
  /** Visitas anunciadas por la casa que pueden ser de la misma persona. */
  announced: RelatedVisit[];
  /** Por qué no salió la respuesta. */
  error: React.ReactNode;
  onApprove: (note: string) => Promise<boolean>;
  onReject: (note: string) => Promise<boolean>;
};

export function VisitRequestCard({
  visit,
  isFresh,
  announced,
  error,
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
    <article
      className={`rounded-control border-2 border-wait-line p-4 ${isFresh ? "animate-new" : ""}`}
    >
      <p className="flex items-start gap-2 rounded-control bg-wait-soft px-3 py-2 text-base font-semibold text-wait">
        <Clock aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
        <span className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
          <span>Esperando tu respuesta</span>
          {visit.expiresAt ? (
            <ExpiryCountdown expiresAt={visit.expiresAt} />
          ) : null}
        </span>
      </p>
      <h4 className="mt-3 wrap-anywhere text-2xl font-semibold tracking-[-0.02em] text-ink">
        {visit.visitorName}
      </h4>
      <p className="mt-1 wrap-anywhere text-sm text-muted">
        Registrada a las {visit.expectedTime}
        {visit.registeredByGuard ? ` por ${visit.registeredByGuard}` : ""}
      </p>
      {announced.map(({ visit: match, relation }) => (
        <p
          key={match.id}
          className="mt-3 wrap-anywhere rounded-control bg-subtle px-3 py-2 text-base font-medium text-ink"
        >
          Tenés anunciada a {match.visitorName} para {formatSchedule(match)}.
          {relation === "same-document"
            ? null
            : " El DNI de este pedido es distinto del que anunciaste."}
        </p>
      ))}

      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 wrap-anywhere text-base text-ink">
        <dt className="text-muted">DNI</dt>
        <dd>{visit.documentId}</dd>
        {visit.vehiclePlate ? (
          <>
            <dt className="text-muted">Patente</dt>
            <dd>{visit.vehiclePlate}</dd>
          </>
        ) : null}
        {visit.companions?.length ? (
          <>
            <dt className="text-muted">Viene con</dt>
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

      <div className="mt-4">
        <NoteField
          label="Mensaje para la guardia (opcional)"
          placeholder="Por ejemplo: que lo deje en la puerta"
          value={note}
          onChange={setNote}
        />
      </div>

      {error ? <div className="mt-4">{error}</div> : null}

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={isBlocked}
          onClick={() => respond(onApprove)}
          className={buttonClass("success", "", "lg")}
        >
          Autorizar ingreso
        </button>
        <button
          type="button"
          disabled={isBlocked}
          onClick={() => respond(onReject)}
          className={buttonClass("danger", "", "lg")}
        >
          Rechazar
        </button>
      </div>
    </article>
  );
}
