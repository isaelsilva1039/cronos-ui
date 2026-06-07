"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { ThemeApplier } from "@/components/layout/theme-applier";
import { useAuthStore } from "@/stores/auth-store";
import { usePageAccess } from "@/features/access/use-page-access";
import { NAV_ITEMS, allowedPageKeys, isAdminRole } from "@/lib/nav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const roles = useAuthStore((s) => s.user?.roles ?? []);
  const [ready, setReady] = useState(false);

  const { data: access, isLoading: accessLoading } = usePageAccess();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
    } else {
      setReady(true);
    }
  }, [isAuthenticated, router]);

  // bloqueio de acesso por perfil: redireciona telas nao liberadas
  const current = NAV_ITEMS.find(
    (i) => pathname === i.href || pathname.startsWith(i.href + "/"),
  );
  const allowed = allowedPageKeys(roles, access?.access);
  const accessKnown = isAdminRole(roles) || !accessLoading;

  useEffect(() => {
    if (!ready || !accessKnown) return;
    if (current && !allowed.has(current.key)) {
      const fallback = NAV_ITEMS.find((i) => allowed.has(i.key));
      router.replace(fallback ? fallback.href : "/dashboard");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, accessKnown, current?.key, pathname]);

  if (!ready) return null;

  const title = current?.label ?? "Cronos";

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
