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

export function getNavigation(role?: UserRole) {
  return role === "resident" ? residentNavigation : navigation;
}
