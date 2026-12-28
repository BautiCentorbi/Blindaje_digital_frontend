import { apiFetch } from "./client";

export type TaskStatus = "OPEN" | "DONE";

export type Task = {
  id: number;
  title: string;
  details: string | null;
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
  noteId: number | null;
}) =>
  apiFetch<Task>("/api/tasks", { method: "POST", body: JSON.stringify(input) });

export const completeTask = (id: number, result: string) =>
  apiFetch<Task>(`/api/tasks/${id}/done`, {
    method: "POST",
    body: JSON.stringify({ result }),
  });
