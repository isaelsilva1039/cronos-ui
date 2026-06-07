"use client";

import { useMemo, useState } from "react";
import { Clock, DollarSign, TrendingUp, Wallet, FolderKanban } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { AreaChart, DonutChart, BarList } from "@/components/charts/charts";
import { formatCurrency, formatMinutes } from "@/lib/utils";
import { useReportSummary } from "@/features/reports/use-reports";
import { useProjects } from "@/features/projects/use-projects";
import { useUsers } from "@/features/team/use-users";
import { useWorkspaceSettings } from "@/features/workspace/use-workspace";
import { useAuthStore } from "@/stores/auth-store";

type Preset = "7d" | "30d" | "month" | "week";

function rangeFor(preset: Preset): { from: string; to: string } {
  const now = new Date();
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();
  let start: Date;
  if (preset === "week") {
    const day = (now.getDay() + 6) % 7; // segunda = 0
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  } else if (preset === "month") {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  } else {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (preset === "7d" ? 6 : 29));
  }
  return { from: start.toISOString(), to };
}

const PRESETS: { key: Preset; label: string }[] = [
  { key: "week", label: "Esta semana" },
  { key: "month", label: "Este mês" },
  { key: "7d", label: "7 dias" },
  { key: "30d", label: "30 dias" },
];

export default function DashboardPage() {
  const roles = useAuthStore((s) => s.user?.roles ?? []);
  const isManager = roles.some((r) => ["OWNER", "ADMIN", "MANAGER"].includes(r));

  const [preset, setPreset] = useState<Preset>("month");
  const [projectId, setProjectId] = useState("");
  const [userId, setUserId] = useState("");

  const range = useMemo(() => rangeFor(preset), [preset]);
  const { data: settings } = useWorkspaceSettings();
  const currency = settings?.currency ?? "BRL";

  const { data: report, isLoading } = useReportSummary({
    from: range.from,
    to: range.to,
    projectId: projectId || undefined,
    userId: isManager ? userId || undefined : undefined,
  });
  const { data: projects } = useProjects();
  const { data: users } = useUsers({ enabled: isManager });

  const projectMap = useMemo(
    () => new Map((projects?.content ?? []).map((p) => [p.id, p])),
    [projects],
  );
  const userMap = useMemo(() => new Map((users?.content ?? []).map((u) => [u.id, u])), [users]);

  const total = report?.totalMinutes ?? 0;
  const billable = report?.billableMinutes ?? 0;
  const billablePct = total ? Math.round((billable / total) * 100) : 0;

  const revenue = useMemo(() => {
    if (!report) return 0;
    return report.byProject.reduce((acc, ph) => {
      const rate = projectMap.get(ph.projectId)?.hourlyRate ?? 0;
      return acc + (ph.billableMinutes / 60) * (rate || 0);
    }, 0);
  }, [report, projectMap]);

  const cards = [
    { label: "Horas no período", value: formatMinutes(total), icon: Clock },
    { label: "Horas faturáveis", value: formatMinutes(billable), icon: DollarSign },
    { label: "% faturável", value: `${billablePct}%`, icon: TrendingUp },
    { label: "Receita estimada", value: formatCurrency(revenue, currency), icon: Wallet },
    { label: "Projetos com horas", value: String(report?.byProject.length ?? 0), icon: FolderKanban },
  ];

  const dailyData = (report?.byDay ?? []).map((d) => ({
    label: new Date(d.day).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
    value: Math.round((d.totalMinutes / 60) * 10) / 10,
  }));

  const topProjects = (report?.byProject ?? []).slice(0, 6).map((ph) => ({
    label: projectMap.get(ph.projectId)?.name ?? "Projeto",
    value: formatMinutes(ph.totalMinutes),
    pct: total ? (ph.totalMinutes / total) * 100 : 0,
  }));

  const topUsers = (report?.byUser ?? []).slice(0, 6).map((uh) => ({
    label: userMap.get(uh.userId)?.name ?? "Colaborador",
    value: formatMinutes(uh.totalMinutes),
    pct: total ? (uh.totalMinutes / total) * 100 : 0,
  }));

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border bg-card p-1">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPreset(p.key)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                preset === p.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="h-9 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">Todos os projetos</option>
          {projects?.content.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {isManager && (
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Todo o time</option>
            {users?.content.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        )}
        {report?.scopedToUser && <Badge variant="secondary">Somente seus dados</Badge>}
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{c.label}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">{c.value}</div>}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Gráficos */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Horas por dia</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-48 w-full" /> : <AreaChart data={dailyData} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Faturável x não faturável</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            {isLoading ? (
              <Skeleton className="h-40 w-40 rounded-full" />
            ) : (
              <>
                <DonutChart
                  segments={[
                    { value: billable, color: "hsl(var(--primary))" },
                    { value: Math.max(0, total - billable), color: "hsl(var(--muted-foreground))" },
                  ]}
                  centerValue={`${billablePct}%`}
                  centerLabel="faturável"
                />
                <div className="flex gap-4 text-sm">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Faturável
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground" /> Não fat.
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top projetos</CardTitle>
          </CardHeader>
          <CardContent>{isLoading ? <Skeleton className="h-40 w-full" /> : <BarList items={topProjects} />}</CardContent>
        </Card>
        {!report?.scopedToUser && (
          <Card>
            <CardHeader>
              <CardTitle>Top colaboradores</CardTitle>
            </CardHeader>
            <CardContent>{isLoading ? <Skeleton className="h-40 w-full" /> : <BarList items={topUsers} />}</CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
