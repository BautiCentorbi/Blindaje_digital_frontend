import type { UserRole } from "@/lib/auth/auth-types";
import { isSectionHidden } from "@/lib/features";
import {
  LayoutDashboard,
  ClipboardList,
  Megaphone,
  ShieldCheck,
  UserRound,
  Users,
  BookText,
  ChartColumn,
  Settings,
} from "lucide-react";

const staffNavigation = [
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

const residentNavigation = [
  {
    label: "Mis visitas",
    href: "/residentes",
    icon: UserRound,
  },
  {
    label: "Comunicados",
    href: "/residentes/comunicados",
    icon: Megaphone,
  },
  {
    label: "Mi residencia",
    href: "/residentes/residencia",
    icon: Users,
  },
];

const visibleStaffNavigation = staffNavigation.filter(
  ({ href }) => !isSectionHidden(href),
);

const adminNavigation = [
  { label: "Panel", href: "/administracion", icon: LayoutDashboard },
  { label: "Visitas", href: "/administracion/visitas", icon: UserRound },
  { label: "Reportes", href: "/administracion/reportes", icon: ChartColumn },
  { label: "Bitácora", href: "/administracion/bitacora", icon: BookText },
  {
    label: "Comunicados",
    href: "/administracion/comunicados",
    icon: Megaphone,
  },
  { label: "Tareas", href: "/administracion/tareas", icon: ClipboardList },
  { label: "Usuarios", href: "/administracion/usuarios", icon: Users },
];

export function getNavigation(role?: UserRole) {
  if (role === "resident") return residentNavigation;
  if (role === "admin_global") return adminNavigation;
  return visibleStaffNavigation;
}
