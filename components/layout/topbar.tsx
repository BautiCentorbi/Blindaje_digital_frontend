"use client";

import { Bell } from "lucide-react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { AccountMenu } from "./account-menu";
import { MobileNavigation } from "./mobile-navigation";
import { AUTOMATIC_DETECTIONS } from "@/lib/features";
import { useAuth } from "@/lib/auth/auth-context";
import { useGuardVisits } from "@/features/guard-visits/guard-visits-provider";

/** Título y descripción por pantalla; vale la ruta más específica. */
const pages: Record<string, [title: string, description: string]> = {
  "/guardia": ["Panel", "Visitas abiertas y últimos movimientos."],
  "/guardia/tareas": ["Tareas", "Seguimiento y gestión de tareas asignadas."],
  "/guardia/rondas": ["Rondas", "Control y ejecución de rondas operativas."],
  "/guardia/visitas": ["Visitas", "Validación y seguimiento de visitas."],
  "/guardia/bitacora": [
    "Bitácora",
    "Qué pasó en la puerta, quién lo hizo y cuándo.",
  ],
  "/administracion": ["Panel", "Cómo está el barrio y qué pasó hoy."],
  "/administracion/visitas": ["Visitas", "Consulta de todas las visitas."],
  "/administracion/bitacora": [
    "Bitácora",
    "Qué pasó en la puerta, quién lo hizo y cuándo.",
  ],
  "/administracion/usuarios": [
    "Usuarios",
    "Cuentas de residencias, guardias y supervisores.",
  ],
  "/residentes": ["Mis visitas", "Autorizá quién entra a tu casa."],
  "/residentes/anunciar": ["Anunciar visita", "Autorizá quién entra a tu casa."],
  "/residentes/residencia": [
    "Mi residencia",
    "Quiénes pueden autorizar en tu casa.",
  ],
  "/ajustes": ["Ajustes", "Configuración general del sistema."],
};

function getPage(pathname: string) {
  const [route] = Object.keys(pages)
    .filter((path) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((left, right) => right.length - left.length);
  return pages[route] ?? ["Blindaje Digital", "Visitas e ingresos del barrio."];
}

export function Topbar() {
  const pathname = usePathname();
  const [title, description] = getPage(pathname);
  const { user } = useAuth();
  const { openDetectionsModal, pendingDetectionsCount } = useGuardVisits();

  return (
    <header className="sticky top-0 z-30 border-b border-[#e8e8ef]/80 bg-[#f4f4f6]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-20 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <MobileNavigation />

          <div className="min-w-0">
            <motion.h1
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="truncate text-2xl font-semibold tracking-[-0.03em] text-[#18181b]"
            >
              {title}
            </motion.h1>
            <p className="truncate text-sm text-[#666670]">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {AUTOMATIC_DETECTIONS && user?.role === "guard" ? (
          <button
            type="button"
            onClick={openDetectionsModal}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#e4e4ea] bg-white text-[#4c4c56] transition hover:border-violet-200 hover:text-[#6D28D9]"
            aria-label="Abrir revisiones automáticas"
          >
            <Bell className="h-5 w-5" />
            {pendingDetectionsCount > 0 ? (
              <span className="absolute right-2 top-2 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#6D28D9] px-1 text-[10px] font-semibold text-white">
                {pendingDetectionsCount}
              </span>
            ) : (
              <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-[#6D28D9]" />
            )}
          </button>
          ) : null}

          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
