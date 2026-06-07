"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  Timer,
  Receipt,
  FileText,
  UserCog,
  Tags,
  CalendarRange,
  ListChecks,
  CheckSquare,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import type { Role } from "@/types/api";

type NavItem = { href: string; label: string; icon: typeof Users; minRole?: "manager" | "admin" };
type NavGroup = { title: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    title: "Acompanhar",
    items: [
      { href: "/dashboard", label: "Painel", icon: LayoutDashboard },
      { href: "/timesheet", label: "Apontamentos", icon: Timer },
      { href: "/timesheet-week", label: "Planilha semanal", icon: CalendarRange },
      { href: "/reports", label: "Relatório detalhado", icon: ListChecks },
    ],
  },
  {
    title: "Gerenciar",
    items: [
      { href: "/projects", label: "Projetos", icon: FolderKanban },
      { href: "/clients", label: "Clientes", icon: Users },
      { href: "/tags", label: "Etiquetas", icon: Tags },
      { href: "/team", label: "Equipe", icon: UserCog, minRole: "admin" },
    ],
  },
  {
    title: "Financeiro",
    items: [
      { href: "/expenses", label: "Despesas", icon: Receipt },
      { href: "/invoices", label: "Faturas", icon: FileText, minRole: "manager" },
    ],
  },
  {
    title: "Revisão",
    items: [{ href: "/approvals", label: "Aprovações", icon: CheckSquare }],
  },
  {
    title: "Configuração",
    items: [{ href: "/settings", label: "Configurações", icon: Settings, minRole: "admin" }],
  },
];

function allowed(item: NavItem, roles: Role[]): boolean {
  if (!item.minRole) return true;
  const isAdmin = roles.includes("OWNER") || roles.includes("ADMIN");
  const isManager = isAdmin || roles.includes("MANAGER");
  return item.minRole === "admin" ? isAdmin : isManager;
}

export function Sidebar() {
  const pathname = usePathname();
  const roles = useAuthStore((s) => s.user?.roles ?? []);

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r bg-card md:flex">
      <div className="flex h-16 items-center gap-2 border-b px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Cronos" className="h-10 w-10 object-contain" />
        <span className="text-lg font-bold tracking-tight">Cronos</span>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto p-3">
        {groups.map((group) => {
          const items = group.items.filter((i) => allowed(i, roles));
          if (!items.length) return null;
          return (
            <div key={group.title} className="space-y-1">
              <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {group.title}
              </p>
              {items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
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
