"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./auth-context";
import { canOpen, getDefaultRouteByRole } from "./auth-utils";

export function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isAllowed = user !== null && canOpen(user.role, pathname);

  useEffect(() => {
    if (isLoading || isAllowed) return;
    router.replace(user ? getDefaultRouteByRole(user.role) : "/login");
  }, [isLoading, isAllowed, user, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f4f6]">
        <div className="text-sm text-[#666670]">Cargando sesión...</div>
      </div>
    );
  }

  // Mientras redirige no se muestra nada de la pantalla ajena.
  if (!isAllowed) return null;

  return <>{children}</>;
}
