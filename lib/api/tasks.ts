import { apiFetch } from "./client";

export type TaskStatus = "OPEN" | "DONE";
export type TaskPriority = "HIGH" | "MEDIUM" | "LOW";

export const priorityLabels: Record<TaskPriority, string> = {
  HIGH: "Alta",
  MEDIUM: "Media",
  LOW: "Baja",
};

const PRIORITY_RANK: Record<TaskPriority, number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

/** Mismo orden que la API: urgentes primero, después la que vence antes; sin fecha, al final. */
export function compareOpen(left: Task, right: Task) {
  const rank = PRIORITY_RANK[left.priority] - PRIORITY_RANK[right.priority];
  if (rank !== 0) return rank;
  const due = (task: Task) => (task.dueAt ? Date.parse(task.dueAt) : Infinity);
  if (due(left) !== due(right)) return due(left) < due(right) ? -1 : 1;
  return left.id - right.id;
}

/** Pendiente y con la fecha ya pasada. */
export const isOverdue = (task: Task, now = Date.now()) =>
  task.status === "OPEN" && task.dueAt !== null && Date.parse(task.dueAt) < now;

export type Task = {
  id: number;
  title: string;
  details: string | null;
  priority: TaskPriority;
  /** Dónde, por ejemplo "Residencia 14" o "Portón norte". */
  place: string | null;
  /** Para cuándo tiene que estar hecha. */
  dueAt: string | null;
  /** Texto de la novedad que la originó. */
  note: string | null;
  assigneeId: number;
  assigneeName: string;
  assigneeRole: "GUARD" | "SUPERVISOR";
  createdByName: string;
  status: TaskStatus;
  /** Cómo le fue, escrito por quien la hizo. */
  result: string | null;
  doneAt: string | null;
  createdAt: string;
};

export type Assignee = {
  id: number;
  fullName: string;
  role: "GUARD" | "SUPERVISOR";
};

/** Tareas hechas por página; si llegan menos, no hay más. */
export const DONE_PAGE_SIZE = 20;

export const roleName = (role: Assignee["role"]) =>
  role === "GUARD" ? "guardia" : "supervisor";

/** Las pendientes vienen todas; las hechas, de a páginas a partir de `before`. */
export const fetchTasks = (status: TaskStatus, before?: number) =>
  apiFetch<Task[]>(
    `/api/tasks?status=${status}${before ? `&before=${before}` : ""}`,
  );

export const fetchAssignees = () =>
  apiFetch<Assignee[]>("/api/tasks/assignees");

/** Con el mismo `requestId`, el servidor no la asigna dos veces. */
export const createTask = (input: {
  requestId: string;
  assigneeId: number;
  title: string;
  details: string | null;
  priority: TaskPriority;
  place: string | null;
  dueAt: string | null;
  noteId: number | null;
}) =>
  apiFetch<Task>("/api/tasks", { method: "POST", body: JSON.stringify(input) });

export const completeTask = (id: number, result: string) =>
  apiFetch<Task>(`/api/tasks/${id}/done`, {
    method: "POST",
    body: JSON.stringify({ result }),
  });
