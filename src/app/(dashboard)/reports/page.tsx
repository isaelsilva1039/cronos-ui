"use client";

import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { formatCurrency, formatMinutes } from "@/lib/utils";
import { useDetailedEntries, useReportSummary } from "@/features/reports/use-reports";
import { useProjects } from "@/features/projects/use-projects";
import { useUsers } from "@/features/team/use-users";
import { useWorkspaceSettings } from "@/features/workspace/use-workspace";
import { useAuthStore } from "@/stores/auth-store";

function monthRange() {
  const n = new Date();
  return {
    from: new Date(n.getFullYear(), n.getMonth(), 1).toISOString(),
    to: new Date(n.getFullYear(), n.getMonth() + 1, 1).toISOString(),
  };
}

export default function ReportsPage() {
  const roles = useAuthStore((s) => s.user?.roles ?? []);
  const isManager = roles.some((r) => ["OWNER", "ADMIN", "MANAGER"].includes(r));

  const [projectId, setProjectId] = useState("");
  const [userId, setUserId] = useState("");
  const [page, setPage] = useState(0);
  const range = useMemo(monthRange, []);

  const filters = {
    from: range.from,
    to: range.to,
    projectId: projectId || undefined,
    userId: isManager ? userId || undefined : undefined,
  };

  const { data: settings } = useWorkspaceSettings();
  const currency = settings?.currency ?? "BRL";
  const { data: projects } = useProjects();
  const { data: users } = useUsers({ enabled: isManager });
  const { data, isLoading } = useDetailedEntries(filters, page);
  const { data: summary } = useReportSummary(filters);

  const projectMap = useMemo(() => new Map((projects?.content ?? []).map((p) => [p.id, p])), [projects]);
  const userMap = useMemo(() => new Map((users?.content ?? []).map((u) => [u.id, u])), [users]);

  const rows = (data?.content ?? []).filter((e) => !e.running);

  const valueOf = (projectId: string, minutes: number, billable: boolean) => {
    if (!billable) return 0;
    const rate = projectMap.get(projectId)?.hourlyRate ?? 0;
    return (minutes / 60) * (rate || 0);
  };

  // KPIs vem do resumo do periodo inteiro (nao apenas da pagina atual)
  const totalCount = data?.totalElements ?? 0;
  const totalMinutes = summary?.totalMinutes ?? 0;
  const totalValue = (summary?.byProject ?? []).reduce(
    (a, p) => a + (p.billableMinutes / 60) * (projectMap.get(p.projectId)?.hourlyRate ?? 0),
    0,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Relatório detalhado</h2>
          <p className="text-sm text-muted-foreground">
            Quem lançou o quê no mês, com duração e valor. {isManager ? "" : "Mostrando apenas seus lançamentos."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setPage(0);
            }}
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
              onChange={(e) => {
                setUserId(e.target.value);
                setPage(0);
              }}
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
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Lançamentos</p>
            <p className="text-2xl font-bold">{totalCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total de horas</p>
            <p className="text-2xl font-bold">{formatMinutes(totalMinutes)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Valor faturável</p>
            <p className="text-2xl font-bold">{formatCurrency(totalValue, currency)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Colaborador</TableHead>
                  <TableHead>Projeto</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Faturável</TableHead>
                  <TableHead className="text-right">Duração</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length ? (
                  rows.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {new Date(e.startedAt).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell className="font-medium">{userMap.get(e.userId)?.name ?? "—"}</TableCell>
                      <TableCell>{projectMap.get(e.projectId)?.name ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{e.description || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={e.billable ? "success" : "secondary"}>{e.billable ? "Sim" : "Não"}</Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatMinutes(e.durationMinutes)}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(valueOf(e.projectId, e.durationMinutes, e.billable), currency)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                      Nenhum lançamento no período.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
          {data && (
            <div className="px-3">
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                totalElements={data.totalElements}
                size={data.size}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
