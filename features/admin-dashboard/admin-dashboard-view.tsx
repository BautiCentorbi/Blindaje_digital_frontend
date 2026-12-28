"use client";

import { useEffect, useState } from "react";
import { GuardNoteButton } from "@/features/guard-log/ui/guard-note-button";
import {
  adminPushMessages,
  NotificationsCard,
} from "@/features/household/notifications-card";
import { LogPreview } from "@/features/guard-log/ui/log-preview";
import { useLiveLog } from "@/features/guard-log/use-live-log";
import { fetchAdminSummary, type AdminSummary } from "@/lib/api/admin";
import { getErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { PanelCard } from "@/shared/ui/panel-card";
import { LiveVisitsTiles } from "./live-visits-tiles";
import { WeekEntriesChart } from "./week-entries-chart";

const LOG_LINK = { href: "/administracion/bitacora", label: "Ver bitácora" };

/** Panel de la administración. Cada sección es una PanelCard: para sumar una, se agrega a la grilla. */
export function AdminDashboardView() {
  const { user } = useAuth();
  const log = useLiveLog();
  const notes = useLiveLog("notes");
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Cada hecho nuevo de la bitácora cambia los números del día.
  const latestEntryId = log.entries[0]?.id;
  useEffect(() => {
    let active = true;
    fetchAdminSummary()
      .then((next) => {
        if (!active) return;
        setSummary(next);
        setError(null);
      })
      .catch((cause) => {
        if (active) setError(getErrorMessage(cause));
      });
    return () => {
      active = false;
    };
  }, [latestEntryId]);

  return (
    <section className="space-y-4 lg:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
          {user?.tenantName ?? "Tu barrio"}, ahora
        </h2>
        <GuardNoteButton isSecondary className="w-full sm:w-auto" />
      </div>

      <NotificationsCard messages={adminPushMessages} />

      <LiveVisitsTiles />

      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}

      <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-2">
        {summary ? (
          <>
            <PanelCard eyebrow="Movimiento" title="Ingresos de los últimos 7 días">
              <WeekEntriesChart week={summary.week} />
              <p className="mt-4 text-sm text-[#666670]">
                Cuenta visitas y residentes.
              </p>
            </PanelCard>

            <div className="grid gap-4 sm:grid-cols-2 lg:gap-6">
              <PanelCard eyebrow="Hoy" title="En la puerta" link={LOG_LINK}>
                <FactList
                  facts={[
                    ["Ingresos", summary.today.entries],
                    ["Salidas", summary.today.exits],
                    ["Rechazos", summary.today.rejected],
                    ["Pedidos sin respuesta", summary.today.unanswered],
                    ["Novedades", summary.today.notes],
                  ]}
                />
              </PanelCard>
              <PanelCard
                eyebrow="Usuarios"
                title="Cuentas activas"
                link={{ href: "/administracion/usuarios", label: "Administrar" }}
              >
                <FactList
                  facts={[
                    ["Residencias", summary.accounts.residences],
                    ["Sin estrenar", summary.accounts.residencesWithoutPeople],
                    ["Guardias", summary.accounts.guards],
                    ["Supervisores", summary.accounts.supervisors],
                  ]}
                />
                {summary.accounts.residencesWithoutPeople > 0 ? (
                  <p className="mt-3 text-sm leading-6 text-[#4f4f59]">
                    Las casas sin estrenar todavía no pueden autorizar visitas:
                    nadie entró con su cuenta.
                  </p>
                ) : null}
              </PanelCard>
            </div>
          </>
        ) : null}

        <PanelCard eyebrow="Novedades" title="Lo que anotó el personal" link={LOG_LINK}>
          <LogPreview {...pickPreview(notes)} emptyMessage="Todavía no hay novedades." />
        </PanelCard>
        <PanelCard eyebrow="Bitácora" title="Últimos movimientos" link={LOG_LINK}>
          <LogPreview {...pickPreview(log)} />
        </PanelCard>
      </div>
    </section>
  );
}

const pickPreview = ({
  entries,
  isLoading,
  error,
}: ReturnType<typeof useLiveLog>) => ({ entries, isLoading, error });

function FactList({ facts }: { facts: [label: string, value: number][] }) {
  return (
    <dl className="mt-4 divide-y divide-[#efeff4]">
      {facts.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-3 py-2">
          <dt className="text-sm text-[#4f4f59]">{label}</dt>
          <dd className="text-lg font-semibold tabular-nums text-[#18181b]">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
