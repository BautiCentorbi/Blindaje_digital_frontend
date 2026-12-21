"use client";

import { useEffect, useState } from "react";
import { prepareChime } from "@/lib/chime";
import type { VisitItem } from "@/lib/mocks/visits.mock";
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
          return (
            <div
              key={visit.id}
              className={[
                "pointer-events-auto rounded-[24px] border-2 bg-white p-4 shadow-lg",
                isApproved ? "border-emerald-600" : "border-red-600",
              ].join(" ")}
            >
              <p
                className={[
                  "text-lg font-semibold tracking-[-0.02em]",
                  isApproved ? "text-emerald-800" : "text-red-800",
                ].join(" ")}
              >
                {headlines[visit.status]}
              </p>
              <p className="mt-1 break-words text-base text-[#1f1f24]">
                {describe(visit)}
              </p>
              {visit.decisionNote ? (
                <p className="mt-1 break-words text-base font-medium text-[#1f1f24]">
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
                    className="min-h-12 flex-1 rounded-2xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800"
                  >
                    Registrar ingreso
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => dismissAnswer(visit.id)}
                  className="min-h-12 flex-1 rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]"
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
