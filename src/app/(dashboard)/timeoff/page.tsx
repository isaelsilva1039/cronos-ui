"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Check, X, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { getApiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useUsers } from "@/features/team/use-users";
import {
  useTimeOff,
  useCreateTimeOff,
  useReviewTimeOff,
  useDeleteTimeOff,
} from "@/features/timeoff/use-timeoff";
import {
  TIME_OFF_TYPE_LABELS,
  TIME_OFF_STATUS_LABELS,
  type TimeOffStatus,
  type TimeOffType,
} from "@/types/api";

const STATUS_STYLE: Record<TimeOffStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  APPROVED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  REJECTED: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
};

function fmtDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export default function TimeOffPage() {
  const user = useAuthStore((s) => s.user);
  const roles = user?.roles ?? [];
  const isReviewer = roles.includes("OWNER") || roles.includes("ADMIN") || roles.includes("MANAGER");

  const [status, setStatus] = useState<TimeOffStatus | "">("");
  const [page, setPage] = useState(0);
  const { data, isLoading } = useTimeOff({ status: status || undefined, page });

  const { data: users } = useUsers({ enabled: isReviewer });
  const userName = useMemo(() => {
    const map = new Map((users?.content ?? []).map((u) => [u.id, u.name]));
    return (id: string) => map.get(id) ?? (id === user?.id ? user?.name : "—");
  }, [users, user]);

  // formulario
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<TimeOffType>("VACATION");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const create = useCreateTimeOff();
  const review = useReviewTimeOff();
  const remove = useDeleteTimeOff();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast.error("Informe as datas");
      return;
    }
    create.mutate(
      { type, startDate, endDate, reason: reason || undefined },
      {
        onSuccess: () => {
          toast.success("Folga solicitada");
          setOpen(false);
          setReason("");
          setStartDate("");
          setEndDate("");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  function decide(id: string, decision: "approve" | "reject") {
    review.mutate(
      { id, decision },
      {
        onSuccess: () => toast.success(decision === "approve" ? "Aprovada" : "Rejeitada"),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  function del(id: string) {
    remove.mutate(id, {
      onSuccess: () => toast.success("Solicitação removida"),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  }

  const items = data?.content ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Folgas</h2>
          <p className="text-sm text-muted-foreground">
            {isReviewer
              ? "Solicitações de férias, atestados e outras folgas da equipe."
              : "Solicite e acompanhe suas folgas."}
          </p>
        </div>
        <Button onClick={() => setOpen((o) => !o)}>
          <Plus className="h-4 w-4" /> Solicitar folga
        </Button>
      </div>

      {open && (
        <Card>
          <CardHeader>
            <CardTitle>Nova solicitação</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Tipo</Label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as TimeOffType)}
                  className="flex h-10 w-full border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {(Object.keys(TIME_OFF_TYPE_LABELS) as TimeOffType[]).map((t) => (
                    <option key={t} value={t}>
                      {TIME_OFF_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="hidden sm:block" />
              <div className="space-y-2">
                <Label>Início</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Fim</Label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Motivo (opcional)</Label>
                <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={create.isPending}>
                  {create.isPending ? "Enviando..." : "Enviar solicitação"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isReviewer && (
        <div className="flex gap-2">
          {(["", "PENDING", "APPROVED", "REJECTED"] as const).map((s) => (
            <button
              key={s || "ALL"}
              onClick={() => {
                setStatus(s);
                setPage(0);
              }}
              className={`border px-3 py-1.5 text-sm ${
                status === s ? "border-primary bg-accent" : "bg-card text-muted-foreground"
              }`}
            >
              {s === "" ? "Todas" : TIME_OFF_STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs uppercase text-muted-foreground">
                  <th className="p-3 text-left">Período</th>
                  <th className="p-3 text-center">Dias</th>
                  <th className="p-3 text-left">Tipo</th>
                  {isReviewer && <th className="p-3 text-left">Colaborador</th>}
                  <th className="p-3 text-left">Motivo</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id} className="border-b">
                    <td className="p-3">
                      {fmtDate(t.startDate)} — {fmtDate(t.endDate)}
                    </td>
                    <td className="p-3 text-center">{t.days}</td>
                    <td className="p-3">{TIME_OFF_TYPE_LABELS[t.type]}</td>
                    {isReviewer && <td className="p-3">{userName(t.userId)}</td>}
                    <td className="p-3 text-muted-foreground">{t.reason || "—"}</td>
                    <td className="p-3 text-center">
                      <span className={`inline-block px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[t.status]}`}>
                        {TIME_OFF_STATUS_LABELS[t.status]}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-end gap-1">
                        {isReviewer && t.status === "PENDING" && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => decide(t.id, "approve")}
                              disabled={review.isPending}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => decide(t.id, "reject")}
                              disabled={review.isPending}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        {t.userId === user?.id && t.status === "PENDING" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => del(t.id)}
                            disabled={remove.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!items.length && (
                  <tr>
                    <td colSpan={isReviewer ? 7 : 6} className="py-8 text-center text-muted-foreground">
                      Nenhuma folga por aqui.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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
