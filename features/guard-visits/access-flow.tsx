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
import type { VisitItem } from "@/entities/visit/visit";
import {
  bySchedule,
  describeHistory,
  findRelatedAnnounced,
  formatMoment,
  formatSchedule,
  isSameName,
  isTooEarly,
  type Relation,
  type RelatedVisit,
} from "@/lib/visits";
import { buttonClass } from "@/shared/ui/button-class";
import { dialogClass, DialogHeader } from "@/shared/ui/dialog";
import { DocumentScanner } from "./document-scanner";
import { useGuardVisits } from "./guard-visits-provider";
import { ManualEntryModal } from "./manual-entry-modal";
import { formatDocument, VisitCompareDialog } from "./visit-compare-dialog";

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
  | {
      type: "related";
      matches: RelatedVisit[];
      document: ScannedDocument;
      history: VisitorHistory;
    }
  | {
      type: "new";
      document: ScannedDocument;
      history: VisitorHistory;
      /** La anunciada de la que se copian los datos para pedir autorización. */
      announced?: VisitItem;
    };

type AccessFlowProps = {
  /** Si ya se leyó en el puesto de la entrada, no hace falta escanear. */
  arrival?: { stationId: number; station: string; document: ScannedDocument };
  onClose: () => void;
};

const secondaryButton = buttonClass("secondary", "w-full");

const relationReasons: Record<Relation, string> = {
  "same-document": "Tiene el mismo DNI, pero está anunciada para más adelante.",
  "similar-document":
    "El DNI es casi igual y el nombre se parece: puede estar mal anotado.",
  "same-name": "El nombre coincide, pero el DNI es otro.",
};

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
    if (waiting) return { type: "waiting", visit: waiting, document };

    const matches = findRelatedAnnounced(
      {
        visitorName: `${document.firstName} ${document.lastName}`,
        documentId: document.documentId,
      },
      list,
    );
    return matches.length > 0
      ? { type: "related", matches, document, history }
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
          <p className="mt-2 text-base leading-6 text-body">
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
            <p className="mt-2 text-base leading-6 text-body">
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
            <p className="mt-2 text-base leading-6 text-body">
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
          <p className="mt-2 text-base leading-6 text-body">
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
          <p className="mt-2 text-base leading-6 text-body">{step.detail}</p>
          <button
            type="button"
            onClick={onClose}
            className={`${secondaryButton} mt-5`}
          >
            Entendido
          </button>
        </StepDialog>
      );

    case "related":
      return (
        <RelatedDialog
          matches={step.matches}
          document={step.document}
          onRequest={(announced) =>
            setStep({
              type: "new",
              document: step.document,
              history: step.history,
              announced,
            })
          }
          onOtherPerson={() =>
            setStep({
              type: "new",
              document: step.document,
              history: step.history,
            })
          }
          onClose={onClose}
        />
      );

    case "new":
      return (
        <ManualEntryModal
          initial={step.document}
          announced={step.announced}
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
      <p className="mt-2 text-base leading-6 text-body">
        {`${document.firstName} ${document.lastName}`.trim()}, DNI{" "}
        {document.documentId}. Leído en {station}.
      </p>
      {error ? (
        <>
          <p role="alert" className="mt-3 text-sm font-medium text-no">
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
        <p role="status" className="mt-5 text-sm text-body">
          Buscando...
        </p>
      )}
    </StepDialog>
  );
}

/** Se parece a una visita anunciada: avisa antes de pedir autorización, sin usarla. */
function RelatedDialog({
  matches,
  document,
  onRequest,
  onOtherPerson,
  onClose,
}: {
  matches: RelatedVisit[];
  document: ScannedDocument;
  onRequest: (announced: VisitItem) => void;
  onOtherPerson: () => void;
  onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState(matches[0].visit.id);
  const { visit, relation } =
    matches.find((match) => match.visit.id === selectedId) ?? matches[0];
  const scannedName = `${document.firstName} ${document.lastName}`.trim();

  return (
    <StepDialog title="Se parece a una visita anunciada" onClose={onClose}>
      {matches.length > 1 ? (
        <fieldset className="mt-2">
          <legend className="text-sm text-muted">¿Cuál es?</legend>
          {matches.map((match) => (
            <label
              key={match.visit.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 wrap-anywhere text-base text-ink"
            >
              <input
                type="radio"
                name="announced"
                checked={match.visit.id === visit.id}
                onChange={() => setSelectedId(match.visit.id)}
                className="h-5 w-5 shrink-0 accent-brand"
              />
              <span className="min-w-0">
                {match.visit.visitorName}, {formatSchedule(match.visit)}
              </span>
            </label>
          ))}
        </fieldset>
      ) : null}

      <p className="mt-2 text-base font-semibold leading-6 text-ink">
        {relationReasons[relation]}
      </p>
      <p className="mt-1 wrap-anywhere text-base leading-6 text-body">
        Anunciada para {formatSchedule(visit)} en {visit.destination},{" "}
        {visit.residentName}.
      </p>

      <dl className="mt-3 divide-y divide-line rounded-control border border-line px-4">
        <Comparison
          label="Nombre"
          announced={visit.visitorName}
          scanned={scannedName}
          isDifferent={!isSameName(visit.visitorName, scannedName)}
        />
        <Comparison
          label="DNI"
          announced={formatDocument(visit.documentId)}
          scanned={formatDocument(document.documentId)}
          isDifferent={visit.documentId !== document.documentId}
        />
        {visit.vehiclePlate ? (
          <div className="py-3">
            <dt className="text-sm text-muted">Patente anunciada</dt>
            <dd className="wrap-anywhere text-lg font-semibold text-ink">
              {visit.vehiclePlate}
            </dd>
          </div>
        ) : null}
      </dl>

      <p className="mt-3 text-sm leading-6 text-muted">
        Para entrar ahora hace falta que la casa lo autorice. La visita
        anunciada queda como está.
      </p>
      <div className="mt-4 grid gap-2">
        <button
          type="button"
          onClick={() => onRequest(visit)}
          className={buttonClass("primary", "w-full", "lg")}
        >
          Pedir autorización a la casa
        </button>
        <button
          type="button"
          onClick={onOtherPerson}
          className={secondaryButton}
        >
          Es otra persona
        </button>
      </div>
    </StepDialog>
  );
}

function Comparison({
  label,
  announced,
  scanned,
  isDifferent,
}: {
  label: string;
  announced: string;
  scanned: string;
  isDifferent: boolean;
}) {
  return (
    <div className="py-3">
      <dt className="flex flex-wrap items-center gap-2 text-sm text-muted">
        {label}
        {isDifferent ? (
          <span className="rounded-control bg-wait-soft px-2 font-semibold text-wait">
            No coincide
          </span>
        ) : (
          <span>Coincide</span>
        )}
      </dt>
      <dd className="mt-1 wrap-anywhere text-base text-ink">
        <p>
          Anunciada: <span className="font-semibold">{announced}</span>
        </p>
        <p>
          Dice el DNI: <span className="font-semibold">{scanned}</span>
        </p>
      </dd>
    </div>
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
      <p className="mt-2 text-base leading-6 text-body">
        Vive en el barrio: no hace falta autorización. Compará la foto del DNI
        con la persona.
      </p>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-no">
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
                <p className="text-sm text-body">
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
          className={buttonClass("danger", "w-full")}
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
          ? secondaryButton
          : buttonClass("success", "w-full", "lg")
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
      className={dialogClass("sm")}
    >
      <DialogHeader titleId="access-title" title={title} onClose={onClose} />
      {children}
    </dialog>
  );
}
