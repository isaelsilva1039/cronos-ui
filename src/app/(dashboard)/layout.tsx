"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { ThemeApplier } from "@/components/layout/theme-applier";
import { useAuthStore } from "@/stores/auth-store";

const TITLES: Record<string, string> = {
  "/dashboard": "Painel",
  "/timesheet": "Apontamentos",
  "/reports": "Relatório detalhado",
  "/projects": "Projetos",
  "/clients": "Clientes",
  "/team": "Equipe",
  "/tags": "Etiquetas",
  "/expenses": "Despesas",
  "/invoices": "Faturas",
  "/approvals": "Aprovações",
  "/settings": "Configurações",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
    } else {
      setReady(true);
    }
  }, [isAuthenticated, router]);

  if (!ready) return null;

  const title =
    Object.entries(TITLES).find(([key]) => pathname.startsWith(key))?.[1] ?? "Cronos";

  return (
    <div className="flex h-screen overflow-hidden">
      <ThemeApplier />
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar title={title} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
