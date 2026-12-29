"use client";

import { useEffect, useState } from "react";
import { CircleCheck, CircleX, TimerOff } from "lucide-react";
import { prepareChime } from "@/lib/chime";
import { buttonClass } from "@/shared/ui/button-class";
import type { VisitItem } from "@/entities/visit/visit";
import { useGuardVisits } from "./guard-visits-provider";
import { VisitCompareDialog } from "./visit-compare-dialog";

const headlines: Partial<Record<VisitItem["status"], string>> = {
  approved: "Ingreso autorizado",
  rejected: "Ingreso rechazado",
  expired: "Nadie respondió",
  cancelled: "Pedido cancelado",
};

function describe(visit: VisitItem) {
  const trip = `${visit.visitorName}, a ${visit.destination}.`;
  if (visit.status === "approved") return `${trip} Autorizó ${visit.decidedBy}.`;
  if (visit.status === "rejected") return `${trip} Rechazó ${visit.decidedBy}.`;
  if (visit.status === "cancelled") return `${trip} No puede entrar.`;
  return `${trip} El pedido venció y no puede entrar.`;
}

/** Avisa en cualquier pantalla de la guardia cuando una casa responde un pedido. */
export function AnswerAlerts() {
  const { visits, answeredIds, dismissAnswer, checkInVisit, rejectVisit } =
    useGuardVisits();
  const [arriving, setArriving] = useState<VisitItem | null>(null);

  useEffect(() => {
    window.addEventListener("pointerdown", prepareChime, { once: true });
    return () => window.removeEventListener("pointerdown", prepareChime);
  }, []);

  // Si otra guardia ya registró el ingreso, el aviso deja de hacer falta.
  const answers = answeredIds
    .map((id) => visits.find((visit) => visit.id === id))
    .filter((visit) => visit !== undefined)
    .filter((visit) => headlines[visit.status]);

  return (
    <>
      <div
        aria-live="assertive"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] mx-auto flex max-h-dvh w-full max-w-lg flex-col gap-2 overflow-y-auto p-4"
      >
        {answers.map((visit) => {
          const isApproved = visit.status === "approved";
          const isRejected = visit.status === "rejected";
          const Icon = isApproved ? CircleCheck : isRejected ? CircleX : TimerOff;
          return (
            <div
              key={visit.id}
              className={[
                "pointer-events-auto animate-enter rounded-card border-2 bg-surface p-4 shadow-raised",
                isApproved
                  ? "border-ok"
                  : isRejected
                    ? "border-no"
                    : "border-edge",
              ].join(" ")}
            >
              <p
                className={[
                  "flex items-center gap-2 rounded-control px-3 py-2 text-lg font-semibold tracking-[-0.02em]",
                  isApproved
                    ? "bg-ok-soft text-ok-strong"
                    : isRejected
                      ? "bg-no-soft text-no"
                      : "bg-subtle text-body",
                ].join(" ")}
              >
                <Icon aria-hidden className="h-5 w-5 shrink-0" />
                {headlines[visit.status]}
              </p>
              <p className="mt-2 break-words text-base text-ink">
                {describe(visit)}
              </p>
              {visit.decisionNote ? (
                <p className="mt-1 break-words text-base font-semibold text-ink">
                  “{visit.decisionNote}”
                </p>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {isApproved ? (
                  <button
                    type="button"
                    onClick={() => {
                      setArriving(visit);
                      dismissAnswer(visit.id);
                    }}
                    className={buttonClass("success", "flex-auto")}
                  >
                    Registrar ingreso
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => dismissAnswer(visit.id)}
                  className={buttonClass("secondary", "flex-auto")}
                >
                  {isApproved ? "Más tarde" : "Entendido"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {arriving ? (
        <VisitCompareDialog
          key={arriving.id}
          visit={arriving}
          onConfirm={(vehicle) => checkInVisit(arriving.id, vehicle)}
          onReject={async (note) => {
            await rejectVisit(arriving.id, note);
            setArriving(null);
          }}
          onClose={() => setArriving(null)}
        />
      ) : null}
    </>
  );
}
