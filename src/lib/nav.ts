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
  Plane,
  ShieldCheck,
} from "lucide-react";
import type { Role } from "@/types/api";

export type PageKey =
  | "dashboard"
  | "timesheet"
  | "timesheet-week"
  | "reports"
  | "projects"
  | "clients"
  | "tags"
  | "team"
  | "expenses"
  | "invoices"
  | "approvals"
  | "timeoff"
  | "access"
  | "settings";

export interface NavItem {
  key: PageKey;
  href: string;
  label: string;
  icon: typeof Users;
  group: string;
  /** Telas exclusivas de OWNER/ADMIN: nao aparecem na matriz de acesso por perfil. */
  adminOnly?: boolean;
}

/** Metadados das telas. As chaves batem com o backend (PageAccessService.ALL_PAGES). */
export const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", href: "/dashboard", label: "Painel", icon: LayoutDashboard, group: "Acompanhar" },
  { key: "timesheet", href: "/timesheet", label: "Apontamentos", icon: Timer, group: "Acompanhar" },
  { key: "timesheet-week", href: "/timesheet-week", label: "Planilha semanal", icon: CalendarRange, group: "Acompanhar" },
  { key: "reports", href: "/reports", label: "Relatório detalhado", icon: ListChecks, group: "Acompanhar" },
  { key: "projects", href: "/projects", label: "Projetos", icon: FolderKanban, group: "Gerenciar" },
  { key: "clients", href: "/clients", label: "Clientes", icon: Users, group: "Gerenciar" },
  { key: "tags", href: "/tags", label: "Etiquetas", icon: Tags, group: "Gerenciar" },
  { key: "team", href: "/team", label: "Equipe", icon: UserCog, group: "Gerenciar" },
  { key: "expenses", href: "/expenses", label: "Despesas", icon: Receipt, group: "Financeiro" },
  { key: "invoices", href: "/invoices", label: "Faturas", icon: FileText, group: "Financeiro" },
  { key: "approvals", href: "/approvals", label: "Aprovações", icon: CheckSquare, group: "Revisão" },
  { key: "timeoff", href: "/timeoff", label: "Folgas", icon: Plane, group: "Revisão" },
  { key: "access", href: "/access", label: "Acessos", icon: ShieldCheck, group: "Configuração", adminOnly: true },
  { key: "settings", href: "/settings", label: "Configurações", icon: Settings, group: "Configuração", adminOnly: true },
];

export const GROUP_ORDER = ["Acompanhar", "Gerenciar", "Financeiro", "Revisão", "Configuração"];

export const PAGE_LABEL: Record<string, string> = Object.fromEntries(
  NAV_ITEMS.map((i) => [i.key, i.label]),
);

export function isAdminRole(roles: Role[]): boolean {
  return roles.includes("OWNER") || roles.includes("ADMIN");
}

/**
 * Telas que o usuario pode acessar.
 * OWNER/ADMIN: todas. MANAGER/MEMBER: definidas pela config do workspace.
 */
export function allowedPageKeys(
  roles: Role[],
  access: Partial<Record<Role, string[]>> | undefined,
): Set<PageKey> {
  if (isAdminRole(roles)) {
    return new Set(NAV_ITEMS.map((i) => i.key));
  }
  const adminOnly = new Set(NAV_ITEMS.filter((i) => i.adminOnly).map((i) => i.key));
  const set = new Set<PageKey>();
  if (access) {
    for (const role of roles) {
      for (const key of access[role] ?? []) {
        if (!adminOnly.has(key as PageKey)) set.add(key as PageKey);
      }
    }
  }
  // dashboard sempre disponivel para qualquer usuario autenticado
  set.add("dashboard");
  return set;
}
