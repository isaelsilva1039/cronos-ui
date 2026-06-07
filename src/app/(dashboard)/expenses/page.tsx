"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { formatCurrency } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api";
import { useExpenses, useCreateExpense, useDeleteExpense } from "@/features/expenses/use-expenses";
import { useProjects } from "@/features/projects/use-projects";

export default function ExpensesPage() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useExpenses(page);
  const { data: projects } = useProjects();
  const createExpense = useCreateExpense();
  const deleteExpense = useDeleteExpense();

  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [projectId, setProjectId] = useState("");
  const [billable, setBillable] = useState(false);

  const projectName = (id?: string | null) =>
    id ? (projects?.content.find((p) => p.id === id)?.name ?? "—") : "—";

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim() || !amount) return;
    createExpense.mutate(
      {
        description,
        amount: Number(amount),
        date,
        projectId: projectId || null,
        billable,
      },
      {
        onSuccess: () => {
          toast.success("Despesa registrada");
          setDescription("");
          setAmount("");
          setProjectId("");
          setBillable(false);
          setOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  const total = data?.content.reduce((acc, e) => acc + e.amount, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Despesas</h2>
          <p className="text-sm text-muted-foreground">
            Total: <span className="font-semibold">{formatCurrency(total)}</span>
          </p>
        </div>
        <Button onClick={() => setOpen((v) => !v)}>
          <Plus className="h-4 w-4" /> Nova despesa
        </Button>
      </div>

      {open && (
        <Card>
          <CardHeader>
            <CardTitle>Nova despesa</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="desc">Descricao</Label>
                <Input id="desc" value={description} onChange={(e) => setDescription(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Valor (R$)</Label>
                <Input
                  id="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="date">Data</Label>
                <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="project">Projeto</Label>
                <select
                  id="project"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Sem projeto</option>
                  {projects?.content.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-2">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={billable} onChange={(e) => setBillable(e.target.checked)} />
                  Faturavel
                </label>
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={createExpense.isPending}>
                  {createExpense.isPending ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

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
                  <TableHead>Descricao</TableHead>
                  <TableHead>Projeto</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Faturavel</TableHead>
                  <TableHead className="text-right">Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.content.length ? (
                  data.content.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="font-medium">{e.description}</TableCell>
                      <TableCell className="text-muted-foreground">{projectName(e.projectId)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(e.date).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell>{formatCurrency(e.amount)}</TableCell>
                      <TableCell>
                        <Badge variant={e.billable ? "success" : "secondary"}>
                          {e.billable ? "Sim" : "Nao"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            deleteExpense.mutate(e.id, {
                              onSuccess: () => toast.success("Despesa removida"),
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
                      Nenhuma despesa registrada.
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
