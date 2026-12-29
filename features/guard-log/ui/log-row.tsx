import {
  CalendarCheck,
  ClipboardCheck,
  ClipboardList,
  Check,
  Clock,
  type LucideIcon,
  LogIn,
  LogOut,
  MessageCircleQuestion,
  NotebookPen,
  KeyRound,
  UserMinus,
  UserPlus,
  UserX,
  UserCheck,
  UserPen,
  X,
} from "lucide-react";
import { formatUnit } from "@/lib/units";
import type { LogEntry, LogType } from "@/lib/api/log";
import { CreateTaskButton } from "@/features/tasks/create-task-button";

const tones = {
  positive: "bg-ok-soft text-ok",
  neutral: "bg-subtle text-body",
  waiting: "bg-wait-soft text-wait",
  negative: "bg-no-soft text-no",
};

const typeInfo: Record<
  LogType,
  {
    label: string;
    /** Cómo se nombra a quien lo hizo. */
    action: string;
    icon: LucideIcon;
    tone: keyof typeof tones;
  }
> = {
  VISIT_REQUESTED: {
    label: "Pidió ingresar",
    action: "Registró",
    icon: MessageCircleQuestion,
    tone: "waiting",
  },
  VISIT_ANNOUNCED: {
    label: "Visita anunciada",
    action: "Anunció",
    icon: CalendarCheck,
    tone: "neutral",
  },
  VISIT_APPROVED: {
    label: "Visita autorizada",
    action: "Autorizó",
    icon: Check,
    tone: "positive",
  },
  VISIT_REJECTED: {
    label: "Visita rechazada",
    action: "Rechazó",
    icon: X,
    tone: "negative",
  },
  VISIT_CANCELLED: {
    label: "Visita cancelada",
    action: "Canceló",
    icon: X,
    tone: "negative",
  },
  VISIT_UNANSWERED: {
    label: "Nadie respondió a tiempo",
    action: "",
    icon: Clock,
    tone: "negative",
  },
  VISIT_UNUSED: {
    label: "Autorizada, no llegó",
    action: "",
    icon: Clock,
    tone: "neutral",
  },
  VISIT_ENTERED: {
    label: "Ingresó",
    action: "Registró",
    icon: LogIn,
    tone: "positive",
  },
  VISIT_EXITED: {
    label: "Salió",
    action: "Registró",
    icon: LogOut,
    tone: "neutral",
  },
  RESIDENT_ENTERED: {
    label: "Ingresó, residente",
    action: "Registró",
    icon: LogIn,
    tone: "positive",
  },
  RESIDENT_EXITED: {
    label: "Salió, residente",
    action: "Registró",
    icon: LogOut,
    tone: "neutral",
  },
  GUARD_NOTE: {
    label: "Novedad",
    action: "Escribió",
    icon: NotebookPen,
    tone: "waiting",
  },
  ACCOUNT_CREATED: {
    label: "Cuenta creada",
    action: "Creó",
    icon: UserPlus,
    tone: "positive",
  },
  ACCOUNT_SUSPENDED: {
    label: "Cuenta suspendida",
    action: "Suspendió",
    icon: UserX,
    tone: "negative",
  },
  ACCOUNT_REACTIVATED: {
    label: "Cuenta reactivada",
    action: "Reactivó",
    icon: UserCheck,
    tone: "positive",
  },
  ACCOUNT_DELETED: {
    label: "Cuenta eliminada",
    action: "Eliminó",
    icon: UserMinus,
    tone: "negative",
  },
  ACCOUNT_PASSWORD_RESET: {
    label: "Contraseña nueva",
    action: "Generó",
    icon: KeyRound,
    tone: "waiting",
  },
  ACCOUNT_PIN_RESET: {
    label: "PIN nuevo",
    action: "Generó",
    icon: KeyRound,
    tone: "waiting",
  },
  ACCOUNT_UPDATED: {
    label: "Cuenta corregida",
    action: "Corrigió",
    icon: UserPen,
    tone: "waiting",
  },
  ACCOUNT_OWNER_CHANGED: {
    label: "Titular nuevo",
    action: "Cambió",
    icon: UserCheck,
    tone: "waiting",
  },
  TASK_ASSIGNED: {
    label: "Tarea asignada",
    action: "Asignó",
    icon: ClipboardList,
    tone: "waiting",
  },
  TASK_DONE: {
    label: "Tarea hecha",
    action: "Hizo",
    icon: ClipboardCheck,
    tone: "positive",
  },
};

const accountTypes: Record<string, string> = {
  RESIDENT: "Residencia",
  GUARD: "Guardia",
  SUPERVISOR: "Supervisor",
  STATION: "Puesto de lectura",
  ADMIN: "Administrador",
};

const roleNames: Record<string, string> = {
  GUARD: "guardia",
  SUPERVISOR: "supervisor",
  ADMIN: "administrador",
  RESIDENT: "residente",
};

function getContext({
  residence,
  unit,
  vehiclePlate,
  companionCount,
  accountRole,
}: LogEntry) {
  // En las cuentas de personal no hay residencia: se dice el tipo.
  const account =
    accountRole && accountRole !== "RESIDENT" ? accountTypes[accountRole] : null;
  return [
    account,
    residence,
    unit ? formatUnit(unit) : null,
    vehiclePlate ? `Patente ${vehiclePlate.toUpperCase()}` : null,
    companionCount > 0
      ? `${companionCount} ${companionCount === 1 ? "acompañante" : "acompañantes"}`
      : null,
  ]
    .filter(Boolean)
    .join(", ");
}

export function LogRow({ entry }: { entry: LogEntry }) {
  const { label, action, icon: Icon, tone } = typeInfo[entry.type];
  const isNote = entry.type === "GUARD_NOTE";
  const isTask = entry.type.startsWith("TASK_");
  const role = entry.actorRole ? roleNames[entry.actorRole] : undefined;

  return (
    <li className="flex gap-3 py-4">
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-control ${tones[tone]}`}
      >
        <Icon aria-hidden className="h-5 w-5" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-muted">
            {label}
            {entry.important ? (
              <span className="ml-2 rounded-full bg-wait-soft px-2 py-0.5 text-xs font-semibold text-wait">
                {entry.actorRole === "ADMIN"
                  ? "Aviso a los guardias"
                  : "Importante"}
              </span>
            ) : null}
          </p>
          <time
            dateTime={entry.occurredAt}
            className="shrink-0 text-sm tabular-nums text-muted"
          >
            {new Date(entry.occurredAt).toLocaleTimeString("es-AR", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            })}
          </time>
        </div>
        {isNote || isTask ? (
          <p className="whitespace-pre-line break-words text-base text-ink">
            {entry.note}
          </p>
        ) : (
          <>
            <p className="break-words text-base font-semibold text-ink">
              {entry.personName}
            </p>
            <p className="mt-0.5 break-words text-sm text-muted">
              {getContext(entry)}
            </p>
          </>
        )}
        {entry.type === "TASK_ASSIGNED" ? (
          <p className="mt-0.5 break-words text-sm text-body">
            Para: {entry.personName}
          </p>
        ) : null}
        {entry.actorName ? (
          <p className="mt-0.5 break-words text-sm text-body">
            {action}: {entry.actorName}
            {role ? ` (${role})` : null}
          </p>
        ) : null}
        {isNote ? <CreateTaskButton note={entry} /> : null}
        {entry.note && !isNote && !isTask ? (
          <p className="mt-2 break-words rounded-control bg-subtle px-3 py-2 text-sm text-ink">
            {entry.type.startsWith("ACCOUNT_")
              ? entry.note
              : `${entry.type === "VISIT_REJECTED" ? "Motivo" : "Nota"}: ${entry.note}`}
          </p>
        ) : null}
      </div>
    </li>
  );
}
