import type { UserRole } from "@/lib/auth/auth-types";
import {
  LayoutDashboard,
  ClipboardList,
  ShieldCheck,
  UserRound,
  Users,
  BookText,
  Settings,
} from "lucide-react";

export const navigation = [
  {
    label: "Panel",
    href: "/guardia",
    icon: LayoutDashboard,
  },
  {
    label: "Tareas",
    href: "/guardia/tareas",
    icon: ClipboardList,
  },
  {
    label: "Rondas",
    href: "/guardia/rondas",
    icon: ShieldCheck,
  },
  {
    label: "Visitas",
    href: "/guardia/visitas",
    icon: UserRound,
  },
  {
    label: "Bitácora",
    href: "/guardia/bitacora",
    icon: BookText,
  },
  {
    label: "Ajustes",
    href: "/ajustes",
    icon: Settings,
  },
];

export const residentNavigation = [
  {
    label: "Mis visitas",
    href: "/residentes",
    icon: UserRound,
  },
  {
    label: "Mi residencia",
    href: "/residentes/residencia",
    icon: Users,
  },
];

const usersItem = { label: "Usuarios", href: "/usuarios", icon: Users };

export function getNavigation(role?: UserRole) {
  if (role === "resident") return residentNavigation;
  if (role === "admin_global") return [usersItem, ...navigation];
  // Todavía no está definido qué visitas puede ver un supervisor.
  if (role === "admin_local") {
    return navigation.filter((item) => item.href !== "/guardia/visitas");
  }
  return navigation;
}
