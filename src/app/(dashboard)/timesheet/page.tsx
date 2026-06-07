"use client";

import { useState } from "react";
import { Play, Square, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { TagPicker, TagBadges } from "@/components/ui/tag-picker";
import { formatMinutes } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api";
import { useProjects } from "@/features/projects/use-projects";
import {
  useTimeEntries,
  useRunningTimer,
  useStartTimer,
  useStopTimer,
  useDeleteTimeEntry,
} from "@/features/timesheet/use-time-entries";

export default function TimesheetPage() {
  const [page, setPage] = useState(0);
  const { data: projects } = useProjects();
  const { data: entries, isLoading } = useTimeEntries({ page });
  const { data: running } = useRunningTimer();
  const startTimer = useStartTimer();
  const stopTimer = useStopTimer();
  const deleteEntry = useDeleteTimeEntry();

  const [projectId, setProjectId] = useState("");
  const [description, setDescription] = useState("");
  const [tagIds, setTagIds] = useState<string[]>([]);

  const projectName = (id: string) =>
    projects?.content.find((p) => p.id === id)?.name ?? "Projeto";

  function handleStart(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId) {
      toast.error("Selecione um projeto");
      return;
    }
    startTimer.mutate(
      { projectId, description: description || undefined, tagIds: tagIds.length ? tagIds : undefined },
      {
        onSuccess: () => {
          toast.success("Timer iniciado");
          setDescription("");
          setTagIds([]);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  function handleStop() {
    if (!running) return;
    stopTimer.mutate(running.id, {
      onSuccess: () => toast.success("Timer finalizado"),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Apontamentos</h2>
        <p className="text-sm text-muted-foreground">Registre suas horas por projeto.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{running ? "Timer em andamento" : "Iniciar timer"}</CardTitle>
        </CardHeader>
        <CardContent>
          {running ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-medium">{projectName(running.projectId)}</p>
                <p className="text-sm text-muted-foreground">
                  {running.description || "Sem descricao"} · iniciado{" "}
                  {new Date(running.startedAt).toLocaleTimeString("pt-BR")}
                </p>
              </div>
              <Button variant="destructive" onClick={handleStop} disabled={stopTimer.isPending}>
                <Square className="h-4 w-4" /> Parar
              </Button>
            </div>
          ) : (
            <form onSubmit={handleStart} className="grid gap-4 sm:grid-cols-[200px_1fr_auto] sm:items-end">
              <div className="space-y-2 sm:col-span-3">
                <Label>Etiquetas</Label>
                <TagPicker selected={tagIds} onChange={setTagIds} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="project">Projeto</Label>
                <select
                  id="project"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Selecione...</option>
                  {projects?.content.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc">Descricao</Label>
                <Input
                  id="desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="No que voce esta trabalhando?"
                />
              </div>
              <Button type="submit" disabled={startTimer.isPending}>
                <Play className="h-4 w-4" /> Iniciar
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ultimos apontamentos</CardTitle>
        </CardHeader>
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
                  <TableHead>Projeto</TableHead>
                  <TableHead>Descricao</TableHead>
                  <TableHead>Inicio</TableHead>
                  <TableHead>Duracao</TableHead>
                  <TableHead>Faturavel</TableHead>
                  <TableHead className="text-right">Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries?.content.length ? (
                  entries.content.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{projectName(t.projectId)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {t.description || "—"}
                        <TagBadges tagIds={t.tagIds} className="mt-1" />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(t.startedAt).toLocaleString("pt-BR")}
                      </TableCell>
                      <TableCell>
                        {t.running ? (
                          <Badge variant="warning">Em andamento</Badge>
                        ) : (
                          formatMinutes(t.durationMinutes)
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={t.billable ? "success" : "secondary"}>
                          {t.billable ? "Sim" : "Nao"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            deleteEntry.mutate(t.id, {
                              onSuccess: () => toast.success("Apontamento removido"),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            })
                          }
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                      Nenhum apontamento ainda.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
          {entries && (
            <div className="px-3">
              <Pagination
                page={entries.page}
                totalPages={entries.totalPages}
                totalElements={entries.totalElements}
                size={entries.size}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
