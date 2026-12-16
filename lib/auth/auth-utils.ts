import { UserRole } from "./auth-types";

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
