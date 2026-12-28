"use client";

import { useEffect, useRef, useState } from "react";
import type { VisitItem } from "@/entities/visit/visit";
import { VisitCard } from "@/features/guard-visits/visit-card";
import { VisitDetailModal } from "@/features/guard-visits/visit-detail-modal";
import {
  fetchVisitorVisits,
  type FrequentVisitor,
  type ReportPeriod,
} from "@/lib/api/admin";
import { getErrorMessage } from "@/lib/api/client";
import { CloseButton } from "@/shared/ui/close-button";

type VisitorVisitsDialogProps = {
  visitor: FrequentVisitor;
  days: ReportPeriod;
  onClose: () => void;
};

/** La tarjeta en modo consulta no ofrece registrar ni rechazar nada. */
const noAction = async () => false;

export function VisitorVisitsDialog({ visitor, days, onClose }: VisitorVisitsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [visits, setVisits] = useState<VisitItem[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const selected = visits?.find(({ id }) => id === selectedId) ?? null;

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  useEffect(() => {
    let active = true;
    fetchVisitorVisits(visitor.document, days)
      .then((found) => {
        if (!active) return;
        setVisits(found.visits);
        setHasMore(found.hasMore);
      })
      .catch((cause) => {
        if (active) setError(getErrorMessage(cause));
      });
    return () => {
      active = false;
    };
  }, [visitor.document, days, attempt]);

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby="visitor-visits-title"
        onClose={onClose}
        className="m-auto max-h-[92dvh] w-[min(672px,calc(100vw-2rem))] overflow-y-auto rounded-[28px] bg-white p-6 text-[#1f1f24] backdrop:bg-[#18181b]/40"
      >
        <div className="sticky -top-6 z-10 -mx-6 -mt-6 flex items-start justify-between gap-4 bg-white px-6 pb-2 pt-6">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#6D28D9]">
              Visitas de los últimos {days} días
            </p>
            <h3
              id="visitor-visits-title"
              className="mt-2 break-words text-2xl font-semibold tracking-[-0.03em] text-[#18181b]"
            >
              {visitor.name}
            </h3>
          </div>

          <CloseButton onClick={() => dialogRef.current?.close()} />
        </div>

        {error ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm font-medium text-red-700">
              {error}
            </p>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setAttempt((value) => value + 1);
              }}
              className="min-h-11 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59] transition hover:border-violet-200 hover:text-[#6D28D9]"
            >
              Reintentar
            </button>
          </div>
        ) : visits === null ? (
          <p role="status" className="mt-4 text-sm text-[#666670]">
            Cargando visitas...
          </p>
        ) : visits.length === 0 ? (
          <p className="mt-4 text-sm text-[#666670]">No hay visitas en este período.</p>
        ) : (
          <div className="mt-4 grid gap-3">
            {hasMore ? (
              <p className="text-sm text-[#666670]">
                Se muestran las {visits.length} más recientes.
              </p>
            ) : null}
            {visits.map((visit) => (
              <div key={visit.id}>
                {/* La tarjeta nombra solo al titular. */}
                {visit.documentId !== visitor.document ? (
                  <p className="mb-1 wrap-anywhere text-sm font-medium text-[#4f4f59]">
                    Vino como acompañante de {visit.visitorName}
                  </p>
                ) : null}
                <VisitCard
                  visit={visit}
                  isReadOnly
                  onReject={noAction}
                  onCheckIn={noAction}
                  onCheckOut={noAction}
                  onView={setSelectedId}
                />
              </div>
            ))}
          </div>
        )}
      </dialog>

      {/* Afuera de la otra ventana: así cerrar el detalle no la cierra también. */}
      {selected ? (
        <VisitDetailModal visit={selected} onClose={() => setSelectedId(null)} />
      ) : null}
    </>
  );
}
