"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";
import { usePageAccess } from "@/features/access/use-page-access";
import { NAV_ITEMS, GROUP_ORDER, allowedPageKeys } from "@/lib/nav";

export function Sidebar() {
  const pathname = usePathname();
  const roles = useAuthStore((s) => s.user?.roles ?? []);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggle = useUiStore((s) => s.toggleSidebar);
  const { data: access } = usePageAccess();

  const allowed = allowedPageKeys(roles, access?.access);
  const visible = NAV_ITEMS.filter((i) => allowed.has(i.key));

  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col border-r bg-card transition-[width] duration-200 md:flex",
        collapsed ? "w-16" : "w-64",
      )}
    >
      <div className={cn("flex h-16 items-center border-b", collapsed ? "justify-center px-2" : "gap-2 px-5")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Cronos" className="h-10 w-10 shrink-0 object-contain" />
        {!collapsed && <span className="flex-1 text-lg font-bold tracking-tight">Cronos</span>}
        {!collapsed && (
          <button
            onClick={toggle}
            className="text-muted-foreground hover:text-foreground"
            title="Colapsar menu"
            aria-label="Colapsar menu"
          >
            <PanelLeftClose className="h-5 w-5" />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          onClick={toggle}
          className="flex h-10 items-center justify-center border-b text-muted-foreground hover:text-foreground"
          title="Expandir menu"
          aria-label="Expandir menu"
        >
          <PanelLeft className="h-5 w-5" />
        </button>
      )}

      <nav className={cn("flex-1 overflow-y-auto", collapsed ? "space-y-2 p-2" : "space-y-5 p-3")}>
        {GROUP_ORDER.map((group) => {
          const items = visible.filter((i) => i.group === group);
          if (!items.length) return null;
          return (
            <div key={group} className="space-y-1">
              {!collapsed && (
                <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {group}
                </p>
              )}
              {items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 text-sm font-medium transition-colors",
                      collapsed && "justify-center px-0",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && item.label}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
