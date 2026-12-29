"use client";

import { useState } from "react";
import type { LogGroup } from "@/lib/api/log";
import { useAuth } from "@/lib/auth/auth-context";
import { FilterChips } from "@/shared/ui/filter-chips";
import { ThumbBar } from "@/shared/ui/thumb-bar";
import { GuardNoteButton } from "./guard-note-button";
import { LogList } from "./log-list";

const filters: { value: LogGroup | "all"; label: string }[] = [
  { value: "all", label: "Todo" },
  { value: "access", label: "Ingresos y egresos" },
  { value: "requests", label: "Pedidos y respuestas" },
  { value: "notes", label: "Novedades" },
  { value: "tasks", label: "Tareas" },
];
const ACCOUNTS = { value: "accounts" as const, label: "Cuentas" };

export function GuardLogView() {
  const [group, setGroup] = useState<LogGroup>();
  const { user } = useAuth();
  const shown =
    user?.role === "admin_global" ? [...filters, ACCOUNTS] : filters;

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <ThumbBar className="md:w-fit">
        <GuardNoteButton className="min-h-14 md:min-h-12" />
      </ThumbBar>

      <FilterChips
        label="Filtrar registros"
        options={shown}
        active={group ?? "all"}
        onChange={(value) => setGroup(value === "all" ? undefined : value)}
      />

      {/* Con otra clave empieza de cero: no mezcla registros de dos filtros. */}
      <LogList key={group ?? "all"} group={group} />
    </section>
  );
}
