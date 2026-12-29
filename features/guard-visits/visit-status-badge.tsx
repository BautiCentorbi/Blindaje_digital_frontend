import {
  Ban,
  CircleCheck,
  CircleX,
  Clock,
  House,
  LogOut,
  TimerOff,
  type LucideIcon,
} from "lucide-react";
import type { VisitStatus } from "@/entities/visit/visit";

const statuses: Record<
  VisitStatus,
  { label: string; icon: LucideIcon; style: string }
> = {
  pending: { label: "Pendiente", icon: Clock, style: "bg-wait-soft text-wait" },
  approved: {
    label: "Autorizada",
    icon: CircleCheck,
    style: "bg-ok-soft text-ok-strong",
  },
  checked_in: { label: "En sitio", icon: House, style: "bg-info-soft text-info" },
  checked_out: { label: "Finalizada", icon: LogOut, style: "bg-subtle text-body" },
  expired: { label: "Vencida", icon: TimerOff, style: "bg-subtle text-body" },
  cancelled: { label: "Cancelada", icon: Ban, style: "bg-subtle text-body" },
  rejected: { label: "Rechazada", icon: CircleX, style: "bg-no-soft text-no" },
};

export function VisitStatusBadge({ status }: { status: VisitStatus }) {
  const { label, icon: Icon, style } = statuses[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${style}`}
    >
      <Icon aria-hidden className="h-4 w-4" />
      {label}
    </span>
  );
}
