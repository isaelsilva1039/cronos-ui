"use client";

import { useMemo, useState } from "react";
import { Check, Send, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { formatMinutes } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api";
import { useApprovals, useSubmitTimesheet, useReviewTimesheet } from "@/features/approvals/use-approvals";
import { useUsers } from "@/features/team/use-users";
import { useAuthStore } from "@/stores/auth-store";
import type { SubmissionStatus } from "@/types/api";

const STATUS: Record<SubmissionStatus, { label: string; variant: "default" | "success" | "warning" | "secondary" }> = {
  SUBMITTED: { label: "Em revisão", variant: "warning" },
  APPROVED: { label: "Aprovado", variant: "success" },
  REJECTED: { label: "Rejeitado", variant: "secondary" },
};

function weekRange() {
  const now = new Date();
  const day = (now.getDay() + 6) % 7;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

export default function ApprovalsPage() {
  const roles = useAuthStore((s) => s.user?.roles ?? []);
  const isReviewer = roles.some((r) => ["OWNER", "ADMIN", "MANAGER"].includes(r));

  const [page, setPage] = useState(0);
  const { data, isLoading } = useApprovals(undefined, page);
  const submit = useSubmitTimesheet();
  const review = useReviewTimesheet();
  const { data: users } = useUsers({ enabled: isReviewer });
  const userMap = useMemo(() => new Map((users?.content ?? []).map((u) => [u.id, u])), [users]);

  const wk = useMemo(weekRange, []);
  const [start, setStart] = useState(wk.start);
  const [end, setEnd] = useState(wk.end);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submit.mutate(
      { periodStart: start, periodEnd: end },
      {
        onSuccess: () => toast.success("Planilha enviada para revisão"),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Aprovações</h2>
        <p className="text-sm text-muted-foreground">
          {isReviewer ? "Revise as planilhas enviadas pelo time." : "Envie seu período para revisão do gestor."}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Enviar período para revisão</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="start">Início</Label>
              <Input id="start" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">Fim</Label>
              <Input id="end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
            <Button type="submit" disabled={submit.isPending}>
              <Send className="h-4 w-4" /> Enviar
            </Button>
          </form>
        </CardContent>
      </Card>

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
                  {isReviewer && <TableHead>Colaborador</TableHead>}
                  <TableHead>Período</TableHead>
                  <TableHead>Horas</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.content.length ? (
                  data.content.map((s) => (
                    <TableRow key={s.id}>
                      {isReviewer && <TableCell className="font-medium">{userMap.get(s.userId)?.name ?? "—"}</TableCell>}
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {new Date(s.periodStart).toLocaleDateString("pt-BR")} —{" "}
                        {new Date(s.periodEnd).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell>{formatMinutes(s.totalMinutes)}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS[s.status].variant}>{STATUS[s.status].label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {isReviewer && s.status === "SUBMITTED" ? (
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                review.mutate(
                                  { id: s.id, decision: "approve" },
                                  {
                                    onSuccess: () => toast.success("Aprovado"),
                                    onError: (err) => toast.error(getApiErrorMessage(err)),
                                  },
                                )
                              }
                            >
                              <Check className="h-4 w-4" /> Aprovar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                review.mutate(
                                  { id: s.id, decision: "reject" },
                                  {
                                    onSuccess: () => toast.success("Rejeitado"),
                                    onError: (err) => toast.error(getApiErrorMessage(err)),
                                  },
                                )
                              }
                            >
                              <X className="h-4 w-4" /> Rejeitar
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {s.reviewedAt ? new Date(s.reviewedAt).toLocaleDateString("pt-BR") : "—"}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={isReviewer ? 5 : 4} className="py-8 text-center text-muted-foreground">
                      Nenhum envio ainda.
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
