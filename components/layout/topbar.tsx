"use client";

import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { AccountMenu } from "./account-menu";
import { MobileNavigation } from "./mobile-navigation";

/** Título y descripción por pantalla; vale la ruta más específica. */
const pages: Record<string, [title: string, description: string]> = {
  "/guardia": ["Panel", "Visitas abiertas y últimos movimientos."],
  "/guardia/tareas": ["Tareas", "Lo que te pidió la administración."],
  "/guardia/rondas": ["Rondas", "Control y ejecución de rondas operativas."],
  "/guardia/visitas": ["Visitas", "Validación y seguimiento de visitas."],
  "/guardia/bitacora": [
    "Bitácora",
    "Qué pasó en la puerta, quién lo hizo y cuándo.",
  ],
  "/administracion": ["Panel", "Cómo está el barrio y qué pasó hoy."],
  "/administracion/visitas": ["Visitas", "Consulta de todas las visitas."],
  "/administracion/reportes": ["Reportes", "Cuánto se entra y quiénes vienen seguido."],
  "/administracion/bitacora": [
    "Bitácora",
    "Qué pasó en la puerta, quién lo hizo y cuándo.",
  ],
  "/administracion/comunicados": [
    "Comunicados",
    "Mensajes a las residencias.",
  ],
  "/administracion/tareas": ["Tareas", "Pedidos al personal y cómo salieron."],
  "/administracion/usuarios": [
    "Usuarios",
    "Cuentas de residencias, guardias y supervisores.",
  ],
  "/residentes": ["Mis visitas", "Autorizá quién entra a tu casa."],
  "/residentes/anunciar": ["Anunciar visita", "Autorizá quién entra a tu casa."],
  "/residentes/comunicados": [
    "Comunicados",
    "Mensajes de la administración.",
  ],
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
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
