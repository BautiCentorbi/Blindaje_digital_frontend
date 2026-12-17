"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { roleLabels } from "@/lib/auth/auth-utils";

/** Quién tiene la sesión abierta en este puesto. */
export function CurrentUserCard() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <article className="rounded-[28px] border border-[#e7e7ee] bg-white p-5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.18)] lg:p-6">
      <p className="text-sm font-medium text-[#6D28D9]">
        {roleLabels[user.role]}
      </p>
      <h2 className="mt-1 break-words text-2xl font-semibold tracking-[-0.03em] text-[#18181b]">
        {user.name}
      </h2>
      {user.tenantName ? (
        <p className="mt-2 text-sm text-[#666670]">{user.tenantName}</p>
      ) : null}
    </article>
  );
}
