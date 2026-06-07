"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMinutes } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api";
import { useDetailedEntries } from "@/features/reports/use-reports";
import {
  useCreateManualEntry,
  useDeleteTimeEntry,
} from "@/features/timesheet/use-time-entries";
import { useProjects } from "@/features/projects/use-projects";
import type { TimeEntry } from "@/types/api";

function startOfWeek(d: Date) {
  const day = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
}

/** Minutos -> string de horas decimais (ex.: 90 -> "1.5", 60 -> "1"). */
function minutesToHours(m: number): string {
  if (!m) return "";
  const h = m / 60;
  return Number.isInteger(h) ? String(h) : h.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export default function TimesheetWeekPage() {
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const { data: projects } = useProjects();
  const createEntry = useCreateManualEntry();
  const deleteEntry = useDeleteTimeEntry();

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(anchor);
        d.setDate(anchor.getDate() + i);
        return d;
      }),
    [anchor],
  );

  const from = anchor.toISOString();
  const to = useMemo(() => {
    const end = new Date(anchor);
    end.setDate(anchor.getDate() + 7);
    return end.toISOString();
  }, [anchor]);

  const { data, isLoading } = useDetailedEntries({ from, to });

  // entradas por celula projeto x dia
  const cellEntries = useMemo(() => {
    const map = new Map<string, TimeEntry[]>();
    for (const e of data?.content ?? []) {
      if (e.running) continue;
      const idx = days.findIndex(
        (d) => d.toDateString() === new Date(e.startedAt).toDateString(),
      );
      if (idx < 0) continue;
      const key = `${e.projectId}:${idx}`;
      const arr = map.get(key) ?? [];
      arr.push(e);
      map.set(key, arr);
    }
    return map;
  }, [data, days]);

  // ref sempre com os dados mais recentes (evita usar cache velho dentro do save async)
  const cellEntriesRef = useRef(cellEntries);
  cellEntriesRef.current = cellEntries;

  const cellMinutes = (projectId: string, idx: number) =>
    (cellEntries.get(`${projectId}:${idx}`) ?? []).reduce((a, e) => a + e.durationMinutes, 0);

  const dayTotals = days.map((_, i) =>
    (projects?.content ?? []).reduce((a, p) => a + cellMinutes(p.id, i), 0),
  );
  const grandTotal = dayTotals.reduce((a, b) => a + b, 0);

  // rascunho de edicao por celula (so existe enquanto o usuario digita)
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  async function saveCell(projectId: string, idx: number) {
    const key = `${projectId}:${idx}`;
    const raw = draft[key];
    if (raw === undefined) return; // nada foi digitado
    // usa os dados mais recentes para encontrar (e remover) o que ja existe nesse dia
    const existing = cellEntriesRef.current.get(key) ?? [];
    const currentMinutes = existing.reduce((a, e) => a + e.durationMinutes, 0);
    const h = parseFloat((raw || "").replace(",", "."));
    const newMinutes = !raw || isNaN(h) || h <= 0 ? 0 : Math.round(h * 60);

    // sem mudanca real e sem duplicatas -> apenas descarta o rascunho
    if (newMinutes === currentMinutes && existing.length <= 1) {
      setDraft((d) => {
        const { [key]: _, ...rest } = d;
        return rest;
      });
      return;
    }

    setSavingKey(key);
    try {
      // substitui: remove os lancamentos anteriores dessa celula
      for (const e of existing) {
        await deleteEntry.mutateAsync(e.id);
      }
      if (newMinutes > 0) {
        const d = days[idx];
        const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0, 0);
        const end = new Date(start.getTime() + newMinutes * 60 * 1000);
        await createEntry.mutateAsync({
          projectId,
          startedAt: start.toISOString(),
          endedAt: end.toISOString(),
          billable: true,
        });
      }
      toast.success("Salvo");
      setDraft((dd) => {
        const { [key]: _, ...rest } = dd;
        return rest;
      });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSavingKey(null);
    }
  }

  const projectRows = projects?.content ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Planilha semanal</h2>
          <p className="text-sm text-muted-foreground">
            Lance horas por projeto em cada dia. O valor lançado fica salvo e visível.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() =>
              setAnchor((a) => {
                const n = new Date(a);
                n.setDate(a.getDate() - 7);
                return n;
              })
            }
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium">
            {days[0].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} —{" "}
            {days[6].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() =>
              setAnchor((a) => {
                const n = new Date(a);
                n.setDate(a.getDate() + 7);
                return n;
              })
            }
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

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
                <tr className="border-b">
                  <th className="p-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                    Projeto
                  </th>
                  {days.map((d, i) => (
                    <th
                      key={i}
                      className="p-3 text-center text-xs font-semibold uppercase text-muted-foreground"
                    >
                      {d.toLocaleDateString("pt-BR", { weekday: "short" })}
                      <div className="font-normal">{d.getDate()}</div>
                    </th>
                  ))}
                  <th className="p-3 text-right text-xs font-semibold uppercase text-muted-foreground">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {projectRows.map((p) => {
                  const locked = p.allowTimeEntry === false;
                  const rowTotal = days.reduce((a, _, i) => a + cellMinutes(p.id, i), 0);
                  return (
                    <tr key={p.id} className="border-b">
                      <td className="p-3 font-medium">
                        {p.parentId ? <span className="text-muted-foreground">↳ </span> : null}
                        {p.name}
                        {locked && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            (lançar no subprojeto)
                          </span>
                        )}
                      </td>
                      {days.map((_, i) => {
                        const key = `${p.id}:${i}`;
                        const savedMin = cellMinutes(p.id, i);
                        const value = draft[key] ?? minutesToHours(savedMin);
                        const hasValue = savedMin > 0;
                        return (
                          <td key={i} className="p-2 text-center">
                            <input
                              value={value}
                              disabled={locked || savingKey === key}
                              onChange={(e) =>
                                setDraft((d) => ({ ...d, [key]: e.target.value }))
                              }
                              onBlur={() => saveCell(p.id, i)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                              }}
                              placeholder="—"
                              inputMode="decimal"
                              title={hasValue ? `${formatMinutes(savedMin)} lançado` : "Sem lançamento"}
                              className={`h-9 w-16 border bg-card px-2 text-center text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                                hasValue
                                  ? "border-primary/40 font-semibold text-foreground"
                                  : "border-input text-muted-foreground"
                              }`}
                            />
                          </td>
                        );
                      })}
                      <td className="p-3 text-right font-semibold">
                        {rowTotal ? formatMinutes(rowTotal) : "—"}
                      </td>
                    </tr>
                  );
                })}
                {!projectRows.length && (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-muted-foreground">
                      Nenhum projeto cadastrado. Crie um projeto primeiro em “Projetos”.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t bg-muted/40 font-semibold">
                  <td className="p-3">Total</td>
                  {dayTotals.map((m, i) => (
                    <td key={i} className="p-3 text-center">
                      {m ? formatMinutes(m) : "—"}
                    </td>
                  ))}
                  <td className="p-3 text-right">{formatMinutes(grandTotal)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Digite as horas (ex.: 1.5) e saia do campo para salvar. Editar uma célula substitui o
        lançamento daquele dia — sem duplicar.
      </p>
    </div>
  );
}
