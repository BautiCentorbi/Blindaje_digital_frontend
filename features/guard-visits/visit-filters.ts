export const visitFilters = [
  { value: "all", label: "Todas" },
  { value: "announced", label: "Anunciadas" },
  { value: "pending", label: "Pendientes" },
  { value: "active", label: "Activas" },
  { value: "overstayed", label: "Más de 12 h" },
  { value: "checked_out", label: "Finalizadas" },
  { value: "rejected", label: "Sin ingreso" },
] as const;

export type VisitFilter = (typeof visitFilters)[number]["value"];

export const isVisitFilter = (value?: string): value is VisitFilter =>
  visitFilters.some((filter) => filter.value === value);
