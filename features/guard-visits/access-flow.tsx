"use client";

import { useEffect, useRef, useState } from "react";
import {
  identifyResident,
  registerResidentMovement,
  type Direction,
  type IdentifiedResident,
} from "@/lib/api/access";
import { getErrorMessage } from "@/lib/api/client";
import { fetchVisitorHistory, type VisitorHistory } from "@/lib/api/visits";
import { restoreFromKnownName } from "@/lib/documents/names";
import type { ScannedDocument } from "@/lib/documents/parse";
import { formatUnit } from "@/lib/units";
import type { VisitItem } from "@/lib/mocks/visits.mock";
import {
  bySchedule,
  describeHistory,
  formatMoment,
  isTooEarly,
} from "@/lib/visits";
import { CloseButton } from "@/shared/ui/close-button";
import { DocumentScanner } from "./document-scanner";
import { useGuardVisits } from "./guard-visits-provider";
import { ManualEntryModal } from "./manual-entry-modal";
import { VisitCompareDialog } from "./visit-compare-dialog";

type Step =
  | { type: "scan" }
  | { type: "arrival"; station: string; document: ScannedDocument }
  | {
      type: "resident";
      residents: IdentifiedResident[];
      document: ScannedDocument;
    }
  | {
      type: "inside";
      visit: VisitItem;
      document: ScannedDocument;
      history: VisitorHistory;
    }
  | { type: "authorized"; visit: VisitItem; document: ScannedDocument }
  | { type: "waiting"; visit: VisitItem; document: ScannedDocument }
  | { type: "rejected"; title?: string; detail: string }
  | { type: "new"; document: ScannedDocument; history: VisitorHistory };

type AccessFlowProps = {
  /** Si ya se leyó en el puesto de la entrada, no hace falta escanear. */
  arrival?: { stationId: number; station: string; document: ScannedDocument };
  onClose: () => void;
};

const secondaryButton =
  "min-h-12 w-full rounded-2xl border border-[#e4e4ea] bg-white px-4 text-sm font-medium text-[#4f4f59]";

const closedReasons: Partial<Record<VisitItem["status"], string>> = {
  expired:
    "Nadie de la casa respondió a tiempo. Para insistir, leé el DNI de nuevo.",
  cancelled: "El pedido se canceló.",
};

/** Con el DNI en la mano: decide si es un residente, una visita ya autorizada o alguien nuevo. */
export function AccessFlow({ arrival, onClose }: AccessFlowProps) {
  const {
    visits,
    getLatest,
    rejectVisit,
    checkInVisit,
    checkOutVisit,
    addManualVisit,
  } = useGuardVisits();
  const [step, setStep] = useState<Step>(
    arrival
      ? {
          type: "arrival",
          station: arrival.station,
          document: arrival.document,
        }
      : { type: "scan" },
  );

  function findArrival(
    document: ScannedDocument,
    history: VisitorHistory,
    list: VisitItem[],
  ): Step {
    const own = list.filter(
      (visit) => visit.documentId === document.documentId,
    );
    const authorized = own
      .filter((visit) => visit.status === "approved" && !isTooEarly(visit))
      .sort(bySchedule)[0];
    if (authorized) return { type: "authorized", visit: authorized, document };

    const waiting = own.find((visit) => visit.status === "pending");
    return waiting
      ? { type: "waiting", visit: waiting, document }
      : { type: "new", document, history };
  }

  async function handleRead(scanned: ScannedDocument) {
    const latest = getLatest();
    // Para un residente no hace falta: si falla, se avisa recién al usarla.
    latest.catch(() => {});
    const [residents, history] = await Promise.all([
      identifyResident(scanned.documentId),
      fetchVisitorHistory(scanned.documentId),
    ]);
    // Si antes se corrigió una "Ñ" a mano, no hay que corregirla de nuevo.
    const document = history.knownNames.reduce(restoreFromKnownName, scanned);
    if (residents.length > 0) {
      setStep({ type: "resident", residents, document });
      return;
    }
    const list = await latest;
    const inside = list.find(
      (visit) =>
        visit.status === "checked_in" &&
        visit.documentId === document.documentId,
    );
    setStep(
      inside
        ? { type: "inside", visit: inside, document, history }
        : findArrival(document, history, list),
    );
  }

  switch (step.type) {
    case "scan":
      return <DocumentScanner onRead={handleRead} onClose={onClose} />;

    case "arrival":
      return (
        <ArrivalDialog
          station={step.station}
          document={step.document}
          onIdentify={handleRead}
          onClose={onClose}
        />
      );

    case "resident":
      return (
        <ResidentDialog
          residents={step.residents}
          documentId={step.document.documentId}
          onReject={() =>
            setStep({
              type: "rejected",
              title: "No es la persona del DNI",
              detail: "No se registró ningún movimiento.",
            })
          }
          onClose={onClose}
        />
      );

    case "inside":
      return (
        <StepDialog
          title={`${step.visit.visitorName} figura adentro`}
          onClose={onClose}
        >
          <p className="mt-2 text-sm leading-6 text-[#666670]">
            Visita a {step.visit.destination}
            {step.visit.entryTime
              ? `, ingresó ${formatMoment(step.visit.entryTime)}`
              : null}
            .
          </p>
          <div className="mt-5 grid gap-2">
            <ActionButton
              onAction={async () => {
                await checkOutVisit(step.visit.id);
                onClose();
              }}
            >
              Registrar salida
            </ActionButton>
            <button
              type="button"
              onClick={() => setStep(findArrival(step.document, step.history, visits))}
              className={secondaryButton}
            >
              Está entrando de nuevo
            </button>
          </div>
        </StepDialog>
      );

    case "authorized":
      return (
        <VisitCompareDialog
          visit={step.visit}
          scanned={step.document}
          stationId={arrival?.stationId}
          onConfirm={(vehicle) => checkInVisit(step.visit.id, vehicle)}
          onReject={async (note) => {
            // Si falló, el motivo aparece arriba en la pantalla.
            if (!(await rejectVisit(step.visit.id, note))) return onClose();
            setStep({
              type: "rejected",
              detail: `${step.visit.visitorName} no puede entrar a ${step.visit.destination}. Le avisamos a la casa.`,
            });
          }}
          onClose={onClose}
        />
      );

    case "waiting": {
      // Puede responder mientras esta ventana está abierta.
      const current = visits.find(({ id }) => id === step.visit.id);
      if (current?.status === "approved") {
        return (
          <StepDialog title="La casa autorizó el ingreso" onClose={onClose}>
            <p className="mt-2 text-sm leading-6 text-[#666670]">
              {current.visitorName} puede entrar a {current.destination}.
            </p>
            <div className="mt-5">
              <ActionButton
                onAction={async () =>
                  setStep({
                    type: "authorized",
                    visit: current,
                    document: step.document,
                  })
                }
              >
                Comparar y registrar ingreso
              </ActionButton>
            </div>
          </StepDialog>
        );
      }
      if (current && current.status !== "pending") {
        return (
          <StepDialog title="No puede entrar" onClose={onClose}>
            <p className="mt-2 text-sm leading-6 text-[#666670]">
              {closedReasons[current.status] ?? "El ingreso fue rechazado."}
            </p>
            <button
              type="button"
              onClick={onClose}
              className={`${secondaryButton} mt-5`}
            >
              Entendido
            </button>
          </StepDialog>
        );
      }
      return (
        <StepDialog title="Falta la respuesta de la casa" onClose={onClose}>
          <p className="mt-2 text-sm leading-6 text-[#666670]">
            El ingreso de {step.visit.visitorName} a {step.visit.destination} ya
            está pedido. Todavía no puede entrar.
          </p>
          <button
            type="button"
            onClick={onClose}
            className={`${secondaryButton} mt-5`}
          >
            Entendido
          </button>
        </StepDialog>
      );
    }

    case "rejected":
      return (
        <StepDialog title={step.title ?? "Ingreso rechazado"} onClose={onClose}>
          <p className="mt-2 text-sm leading-6 text-[#666670]">{step.detail}</p>
          <button
            type="button"
            onClick={onClose}
            className={`${secondaryButton} mt-5`}
          >
            Entendido
          </button>
        </StepDialog>
      );

    case "new":
      return (
        <ManualEntryModal
          initial={step.document}
          stationId={arrival?.stationId}
          history={describeHistory(step.history)}
          onClose={onClose}
          onSubmit={addManualVisit}
        />
      );
  }
}

/** Busca de quién es el DNI que leyó el puesto; si falla, permite reintentar. */
function ArrivalDialog({
  station,
  document,
  onIdentify,
  onClose,
}: {
  station: string;
  document: ScannedDocument;
  onIdentify: (document: ScannedDocument) => Promise<void>;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const onIdentifyRef = useRef(onIdentify);
  useEffect(() => {
    onIdentifyRef.current = onIdentify;
  });

  useEffect(() => {
    let active = true;
    onIdentifyRef.current(document).catch((cause) => {
      if (active) setError(getErrorMessage(cause));
    });
    return () => {
      active = false;
    };
  }, [document, attempt]);

  return (
    <StepDialog title="Hay alguien en la entrada" onClose={onClose}>
      <p className="mt-2 text-sm leading-6 text-[#666670]">
        {`${document.firstName} ${document.lastName}`.trim()}, DNI{" "}
        {document.documentId}. Leído en {station}.
      </p>
      {error ? (
        <>
          <p role="alert" className="mt-3 text-sm font-medium text-red-700">
            {error}
          </p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setAttempt((current) => current + 1);
            }}
            className={`${secondaryButton} mt-5`}
          >
            Reintentar
          </button>
        </>
      ) : (
        <p role="status" className="mt-5 text-sm text-[#4f4f59]">
          Buscando...
        </p>
      )}
    </StepDialog>
  );
}

function ResidentDialog({
  residents,
  documentId,
  onReject,
  onClose,
}: {
  residents: IdentifiedResident[];
  documentId: string;
  onReject: () => void;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);

  async function register(memberId: number, direction: Direction) {
    setError(null);
    try {
      await registerResidentMovement(memberId, documentId, direction);
      onClose();
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  }

  return (
    <StepDialog title={residents[0].fullName} onClose={onClose}>
      <p className="mt-2 text-sm leading-6 text-[#666670]">
        Vive en el barrio: no hace falta autorización. Compará la foto del DNI
        con la persona.
      </p>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
      <div className="mt-5 grid gap-2">
        {residents.map(({ memberId, unit, residence, lastMovement }) => {
          const place = unit ? formatUnit(unit) : residence;
          const isInside = lastMovement?.direction === "ENTRY";
          // Primero lo más probable; igual puede elegir lo otro si faltó registrar algo.
          const directions: Direction[] = isInside
            ? ["EXIT", "ENTRY"]
            : ["ENTRY", "EXIT"];
          return (
            <div key={memberId} className="grid gap-2 pb-2">
              {lastMovement ? (
                <p className="text-sm text-[#4f4f59]">
                  {place}: {isInside ? "ingresó" : "salió"}{" "}
                  {formatMoment(lastMovement.occurredAt)}.
                </p>
              ) : null}
              {directions.map((direction, index) => (
                <ActionButton
                  key={direction}
                  isSecondary={index > 0}
                  onAction={() => register(memberId, direction)}
                >
                  {direction === "ENTRY"
                    ? `Registrar ingreso a ${place}`
                    : `Registrar salida de ${place}`}
                </ActionButton>
              ))}
            </div>
          );
        })}
        <button
          type="button"
          onClick={onReject}
          className="min-h-12 w-full rounded-2xl px-4 text-sm font-medium text-red-700 underline"
        >
          No es la persona
        </button>
      </div>
    </StepDialog>
  );
}

function ActionButton({
  onAction,
  isSecondary = false,
  children,
}: {
  onAction: () => Promise<void>;
  isSecondary?: boolean;
  children: React.ReactNode;
}) {
  const [isBusy, setIsBusy] = useState(false);

  return (
    <button
      type="button"
      disabled={isBusy}
      onClick={async () => {
        setIsBusy(true);
        await onAction();
        setIsBusy(false);
      }}
      className={
        isSecondary
          ? `${secondaryButton} disabled:opacity-60`
          : "min-h-12 w-full rounded-2xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:opacity-60"
      }
    >
      {children}
    </button>
  );
}

function StepDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="access-title"
      onClose={onClose}
      className="m-auto w-[min(460px,calc(100vw-2rem))] rounded-[28px] bg-white p-6 text-[#1f1f24] backdrop:bg-[#18181b]/40"
    >
      <div className="flex items-start justify-between gap-4">
        <h3
          id="access-title"
          className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]"
        >
          {title}
        </h3>
        <CloseButton onClick={onClose} />
      </div>
      {children}
    </dialog>
  );
}
