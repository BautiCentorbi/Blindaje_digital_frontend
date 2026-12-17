import { isSectionHidden } from "@/lib/features";
import type { UserRole } from "./auth-types";

export const roleLabels: Record<UserRole, string> = {
  guard: "Guardia",
  resident: "Residente",
  admin_local: "Supervisor",
  admin_global: "Administrador",
};

export function mapBackendRole(backendRole: string): UserRole {
  switch (backendRole?.toUpperCase()) {
    case "GUARD":      return "guard";
    case "RESIDENT":   return "resident";
    case "SUPERVISOR": return "admin_local";
    case "ADMIN":      return "admin_global";
    default:           return "guard";
  }
}

export function getDefaultRouteByRole(role: UserRole): string {
  switch (role) {
    case "guard":
      return "/guardia";
    case "resident":
      return "/residentes";
    case "admin_local":
      return "/guardia/visitas";
    case "admin_global":
      return "/usuarios";
    default:
      return "/login";
  }
}

const STAFF: UserRole[] = ["guard", "admin_local", "admin_global"];

/** Quién puede abrir cada sección, con sus subpáginas. Lo que no figura acá no lo abre nadie. */
const SECTION_ROLES: Record<string, UserRole[]> = {
  "/guardia": STAFF,
  "/ajustes": STAFF,
  "/usuarios": ["admin_global"],
  "/residentes": ["resident"],
};

/** Evita pantallas ajenas; los datos los protege la API, que controla el rol en cada pedido. */
export const canOpen = (role: UserRole, pathname: string) =>
  !isSectionHidden(pathname) &&
  Object.entries(SECTION_ROLES).some(
    ([section, roles]) =>
      (pathname === section || pathname.startsWith(`${section}/`)) &&
      roles.includes(role),
  );
