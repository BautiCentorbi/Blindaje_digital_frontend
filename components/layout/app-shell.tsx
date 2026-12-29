"use client";

import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-app text-ink lg:grid lg:grid-cols-[248px_1fr]">
      <Sidebar />

      <div className="min-w-0">
        <Topbar />

        <main className="px-4 pb-6 pt-4 sm:px-6 sm:pb-8 sm:pt-6 lg:px-8 lg:pb-10 lg:pt-6 max-md:has-[[data-thumb-bar]]:pb-28">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}