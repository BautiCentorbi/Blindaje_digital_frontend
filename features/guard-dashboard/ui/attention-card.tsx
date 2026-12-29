"use client";

import { useState } from "react";
import { BellRing, CircleCheck, Clock, DoorOpen, ShieldCheck } from "lucide-react";
import type { VisitItem } from "@/entities/visit/visit";
import { RejectForm } from "@/features/guard-visits/reject-form";
import { useGuardVisits } from "@/features/guard-visits/guard-visits-provider";
import { VisitCompareDialog } from "@/features/guard-visits/visit-compare-dialog";
import { VisitDetailModal } from "@/features/guard-visits/visit-detail-modal";
import { VisitNotes } from "@/features/guard-visits/visit-notes";
import { VisitsUnavailable } from "@/features/guard-visits/visits-unavailable";
import { buttonClass } from "@/shared/ui/button-class";
import { EmptyState } from "@/shared/ui/empty-state";
import { ExpiryCountdown } from "@/shared/ui/expiry-countdown";
import { PanelCard } from "@/shared/ui/panel-card";
import { SkeletonRows } from "@/shared/ui/skeleton";
import { useFreshIds } from "@/shared/hooks/use-fresh-ids";
import { Confirmation, useConfirmation } from "./confirmation";
import { groupOpenVisits } from "./panel-visits";

const MAX_SHOWN = 3;

/** Qué le pasó a una visita que ya no se puede rechazar. */
function describeLost({ visitorName, status, decidedBy }: VisitItem) {
  if (status === "rejected") {
    return decidedBy
      ? `${decidedBy} ya rechazó el ingreso de ${visitorName}.`
      : `El ingreso de ${visitorName} ya fue rechazado.`;
  }
  if (status === "expired") return `El pedido de ${visitorName} venció: no puede entrar.`;
  if (status === "cancelled") return `El pedido de ${visitorName} se canceló.`;
  return `El ingreso de ${visitorName} ya se registró.`;
}

/** Quien está en la puerta o esperando respuesta: lo primero que hay que atender. */
export function AttentionCard() {
  const {
    visits,
    isLoaded,
    isLoading,
    unconfirmedRejectionIds,
    checkInVisit,
    rejectVisit,
  } = useGuardVisits();
  const { atDoor, unanswered } = groupOpenVisits(visits);
  const waiting = [...atDoor, ...unanswered];
  const freshIds = useFreshIds(
    waiting.map(({ id }) => id),
    isLoaded,
  );
  const [comparing, setComparing] = useState<VisitItem | null>(null);
  const [rejecting, setRejecting] = useState<VisitItem | null>(null);
  /** Rechazos enviándose: mientras sale uno se puede estar escribiendo otro. */
  const [sendingIds, setSendingIds] = useState<string[]>([]);
  /** Motivos que no salieron, por visita: su formulario puede haberse cerrado. */
  const [unsentNotes, setUnsentNotes] = useState<Record<string, string>>({});
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useConfirmation();
  const [showsAll, setShowsAll] = useState(false);
  const viewing = visits.find(({ id }) => id === viewingId);
  // Van primero quienes ya pueden entrar: ninguno de ellos queda escondido.
  const shownCount = Math.max(MAX_SHOWN, atDoor.length);
  // La fila donde se está escribiendo no sale de la vista aunque otra pase adelante.
  const shown = showsAll
    ? waiting
    : waiting.filter(
        ({ id }, index) => index < shownCount || id === rejecting?.id,
      );
  // Cambió de estado mientras se escribía: se dice qué pasó en vez de borrarlo sin más.
  const lost =
    rejecting && !sendingIds.includes(rejecting.id) && !waiting.some(({ id }) => id === rejecting.id)
      ? (visits.find(({ id }) => id === rejecting.id) ?? rejecting)
      : null;
  // Sin respuesta del servidor no se sabe si el rechazo llegó: solo se dice cómo quedó.
  const isUnconfirmed = lost !== null && unconfirmedRejectionIds.includes(lost.id);

  return (
    <PanelCard
      id="atencion"
      title="Para atender ahora"
      description="En la puerta o esperando respuesta de la casa."
      icon={BellRing}
      count={waiting.length}
      needsAttention={waiting.length > 0}
    >
      <Confirmation message={confirmation} />
      {lost ? (
        <div role="alert" className="mt-3 rounded-control bg-wait-soft p-3">
          <p className="wrap-anywhere text-base font-semibold text-wait">
            {!isUnconfirmed
              ? `${describeLost(lost)} Tu rechazo no se envió.`
              : lost.status === "rejected" && lost.decidedBy === "La guardia"
                ? `El ingreso de ${lost.visitorName} quedó rechazado.`
                : describeLost(lost)}
          </p>
          <button
            type="button"
            onClick={() => setRejecting(null)}
            className={buttonClass("secondary", "mt-3 w-full sm:w-auto")}
          >
            Entendido
          </button>
        </div>
      ) : null}

      {!isLoaded && waiting.length === 0 ? (
        isLoading ? (
          <SkeletonRows label="Cargando visitas..." />
        ) : (
          <VisitsUnavailable />
        )
      ) : waiting.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Nadie está esperando en la puerta">
          Cuando llegue alguien, tocá Leer DNI.
        </EmptyState>
      ) : (
        <ul className="mt-4 space-y-3">
          {shown.map((visit) => {
            const isApproved = visit.status === "approved";
            const StatusIcon = isApproved ? CircleCheck : Clock;
            const isSending = sendingIds.includes(visit.id);
            return (
              <li
                key={visit.id}
                className={`rounded-control border-2 p-4 ${freshIds.has(visit.id) ? "animate-new" : ""} ${isApproved ? "border-ok" : "border-wait-line"}`}
              >
                <p
                  className={`flex items-start gap-2 rounded-control px-3 py-2 text-base font-semibold ${isApproved ? "bg-ok-soft text-ok-strong" : "bg-wait-soft text-wait"}`}
                >
                  <StatusIcon aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
                  <span className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
                    <span>
                      {isApproved
                        ? "Autorizada, falta registrar el ingreso"
                        : "Esperando a la residencia"}
                    </span>
                    {!isApproved && visit.expiresAt ? (
                      <ExpiryCountdown expiresAt={visit.expiresAt} />
                    ) : null}
                  </span>
                </p>

                <p className="mt-3 wrap-anywhere text-xl font-semibold tracking-[-0.02em] text-ink">
                  {visit.visitorName}
                </p>
                <p className="mt-0.5 wrap-anywhere text-base text-body">
                  Va a {visit.destination}, {visit.residentName}
                </p>
                {isApproved && visit.decidedBy ? (
                  <p className="mt-0.5 wrap-anywhere text-sm text-muted">
                    Autorizó: {visit.decidedBy}
                  </p>
                ) : null}
                <VisitNotes visit={visit} />

                {rejecting?.id === visit.id ? (
                  <RejectForm
                    initialNote={unsentNotes[visit.id]}
                    onReject={async (note) => {
                      setSendingIds((ids) => [...ids, visit.id]);
                      // Si falló, el porqué aparece arriba en la pantalla y lo escrito
                      // vuelve al abrir de nuevo este rechazo.
                      const done = await rejectVisit(visit.id, note);
                      setUnsentNotes((notes) => ({
                        ...notes,
                        [visit.id]: done ? "" : note,
                      }));
                      if (done) {
                        setRejecting((current) =>
                          current?.id === visit.id ? null : current,
                        );
                      }
                      setSendingIds((ids) => ids.filter((id) => id !== visit.id));
                    }}
                    onBack={() => setRejecting(null)}
                  />
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {isApproved ? (
                      <button
                        type="button"
                        aria-label={`Validar ingreso de ${visit.visitorName}`}
                        disabled={isSending}
                        onClick={() => setComparing(visit)}
                        className={buttonClass("success", "w-full sm:w-auto sm:flex-1")}
                      >
                        <DoorOpen aria-hidden className="h-5 w-5" />
                        Validar ingreso
                      </button>
                    ) : null}
                    <button
                      type="button"
                      aria-label={`Rechazar a ${visit.visitorName}`}
                      disabled={isSending}
                      onClick={() => setRejecting(visit)}
                      className={buttonClass("danger", "flex-1 sm:flex-none")}
                    >
                      {isSending ? "Rechazando..." : "Rechazar"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Detalle de ${visit.visitorName}`}
                      onClick={() => setViewingId(visit.id)}
                      className={buttonClass("ghost", "flex-1 sm:flex-none")}
                    >
                      Detalle
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {waiting.length > shownCount ? (
        <button
          type="button"
          aria-expanded={showsAll}
          onClick={() => setShowsAll((shown) => !shown)}
          className={buttonClass("ghost", "mt-3 w-full")}
        >
          {showsAll ? "Ver menos" : `Ver todas (${waiting.length})`}
        </button>
      ) : null}

      {/* Las ventanas quedan acá: la fila se va en cuanto cambia el estado de la visita. */}
      {comparing ? (
        <VisitCompareDialog
          key={comparing.id}
          visit={comparing}
          onConfirm={async (vehicle) => {
            const done = await checkInVisit(comparing.id, vehicle);
            if (done) {
              setConfirmation(`Ingreso registrado: ${comparing.visitorName}.`);
            }
            return done;
          }}
          onReject={async (note) => {
            await rejectVisit(comparing.id, note);
            setComparing(null);
          }}
          onClose={() => setComparing(null)}
        />
      ) : null}
      {viewing ? (
        <VisitDetailModal
          key={viewing.id}
          visit={viewing}
          onClose={() => setViewingId(null)}
        />
      ) : null}
    </PanelCard>
  );
}
