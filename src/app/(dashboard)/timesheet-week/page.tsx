"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMinutes } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api";
import { useDetailedEntries } from "@/features/reports/use-reports";
import { useCreateManualEntry } from "@/features/timesheet/use-time-entries";
import { useProjects } from "@/features/projects/use-projects";

function startOfWeek(d: Date) {
  const day = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
}

export default function TimesheetWeekPage() {
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const { data: projects } = useProjects();
  const createEntry = useCreateManualEntry();

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(anchor);
    d.setDate(anchor.getDate() + i);
    return d;
  }), [anchor]);

  const from = anchor.toISOString();
  const to = useMemo(() => {
    const end = new Date(anchor);
    end.setDate(anchor.getDate() + 7);
    return end.toISOString();
  }, [anchor]);

  const { data, isLoading } = useDetailedEntries({ from, to });
  const projectMap = useMemo(() => new Map((projects?.content ?? []).map((p) => [p.id, p])), [projects]);

  // agrega minutos por projeto x dia (indice 0..6)
  const grid = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const e of data?.content ?? []) {
      if (e.running) continue;
      const idx = days.findIndex((d) => d.toDateString() === new Date(e.startedAt).toDateString());
      if (idx < 0) continue;
      const arr = map.get(e.projectId) ?? [0, 0, 0, 0, 0, 0, 0];
      arr[idx] += e.durationMinutes;
      map.set(e.projectId, arr);
    }
    return map;
  }, [data, days]);

  const dayTotals = days.map((_, i) =>
    Array.from(grid.values()).reduce((a, row) => a + row[i], 0),
  );
  const grandTotal = dayTotals.reduce((a, b) => a + b, 0);

  // formulario de nova linha
  const [projectId, setProjectId] = useState("");
  const [hours, setHours] = useState<string[]>(["", "", "", "", "", "", ""]);

  // autosave: ao sair do campo, se houver projeto + horas, lança e limpa a celula
  async function saveCell(i: number) {
    const h = parseFloat((hours[i] || "").replace(",", "."));
    if (!h || h <= 0) return;
    if (!projectId) {
      toast.error("Selecione um projeto antes de lançar");
      return;
    }
    const d = days[i];
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0, 0);
    const end = new Date(start.getTime() + h * 3600 * 1000);
    try {
      await createEntry.mutateAsync({
        projectId,
        startedAt: start.toISOString(),
        endedAt: end.toISOString(),
        billable: true,
      });
      toast.success("Salvo automaticamente");
      setHours((arr) => arr.map((v, j) => (j === i ? "" : v)));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Planilha semanal</h2>
          <p className="text-sm text-muted-foreground">Lance horas por projeto em cada dia da semana.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setAnchor((a) => { const n = new Date(a); n.setDate(a.getDate() - 7); return n; })}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium">
            {days[0].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} —{" "}
            {days[6].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
          </span>
          <Button variant="outline" size="icon" onClick={() => setAnchor((a) => { const n = new Date(a); n.setDate(a.getDate() + 7); return n; })}>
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
                  <th className="p-3 text-left text-xs font-semibold uppercase text-muted-foreground">Projeto</th>
                  {days.map((d, i) => (
                    <th key={i} className="p-3 text-center text-xs font-semibold uppercase text-muted-foreground">
                      {d.toLocaleDateString("pt-BR", { weekday: "short" })}
                      <div className="font-normal">{d.getDate()}</div>
                    </th>
                  ))}
                  <th className="p-3 text-right text-xs font-semibold uppercase text-muted-foreground">Total</th>
                </tr>
              </thead>
              <tbody>
                {(projects?.content ?? []).map((p) => {
                  const row = grid.get(p.id) ?? [0, 0, 0, 0, 0, 0, 0];
                  const rowTotal = row.reduce((a, b) => a + b, 0);
                  return (
                    <tr key={p.id} className="border-b">
                      <td className="p-3 font-medium">
                        {p.parentId ? <span className="text-muted-foreground">↳ </span> : null}
                        {p.name}
                      </td>
                      {row.map((m, i) => (
                        <td key={i} className="p-3 text-center text-muted-foreground">
                          {m ? formatMinutes(m) : "—"}
                        </td>
                      ))}
                      <td className="p-3 text-right font-semibold">{formatMinutes(rowTotal)}</td>
                    </tr>
                  );
                })}
                {!projects?.content.length && (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-muted-foreground">
                      Nenhum projeto cadastrado. Crie um projeto primeiro em “Projetos”.
                    </td>
                  </tr>
                )}

                {/* nova linha */}
                <tr className="bg-muted/30">
                  <td className="p-2">
                    <select
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="">+ Projeto…</option>
                      {projects?.content.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  {days.map((_, i) => (
                    <td key={i} className="p-2">
                      <input
                        value={hours[i]}
                        onChange={(e) => setHours((h) => h.map((v, j) => (j === i ? e.target.value : v)))}
                        onBlur={() => saveCell(i)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        }}
                        placeholder="0"
                        inputMode="decimal"
                        className="h-9 w-16 border border-input bg-card px-2 text-center text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </td>
                  ))}
                  <td className="p-2 text-right text-xs text-muted-foreground">
                    {createEntry.isPending ? "salvando…" : "autosalva"}
                  </td>
                </tr>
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
      <p className="text-xs text-muted-foreground">As horas são lançadas a partir das 09:00 de cada dia.</p>
    </div>
  );
}
