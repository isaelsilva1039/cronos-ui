"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Plus, Trash2, Users, Pencil, Lock, Unlock, Archive, ArchiveRestore } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownItem, DropdownSeparator } from "@/components/ui/dropdown";
import { formatCurrency } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api";
import { useProjects, useCreateProject, useUpdateProject, useDeleteProject } from "@/features/projects/use-projects";
import { useClients } from "@/features/clients/use-clients";
import { MembersManager } from "@/features/projects/members-manager";
import type { Project } from "@/types/api";

export default function ProjectsPage() {
  const { data, isLoading } = useProjects();
  const { data: clients } = useClients();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();

  const [open, setOpen] = useState(false);
  const [parentId, setParentId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [membersFor, setMembersFor] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, Project[]>();
    for (const p of data?.content ?? []) {
      const key = p.parentId ?? null;
      const arr = map.get(key) ?? [];
      arr.push(p);
      map.set(key, arr);
    }
    return map;
  }, [data]);

  const clientName = (id?: string | null) =>
    id ? (clients?.content.find((c) => c.id === id)?.name ?? "—") : "—";

  function openCreate(parent: string | null) {
    setParentId(parent);
    setName("");
    setClientId("");
    setHourlyRate("");
    setEditingId(null);
    setOpen(true);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createProject.mutate(
      { name, parentId, clientId: clientId || null, hourlyRate: hourlyRate ? Number(hourlyRate) : null, billable: true },
      {
        onSuccess: () => {
          toast.success(parentId ? "Subprojeto criado" : "Projeto criado");
          if (parentId) setExpanded((m) => ({ ...m, [parentId]: true }));
          setOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  function patch(id: string, dataPatch: Record<string, unknown>, msg: string) {
    updateProject.mutate(
      { id, data: dataPatch },
      {
        onSuccess: () => toast.success(msg),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  function renderRows(parent: string | null, depth: number): React.ReactNode {
    const rows = childrenByParent.get(parent) ?? [];
    return rows.map((p) => {
      const kids = childrenByParent.get(p.id) ?? [];
      const hasKids = kids.length > 0;
      const isOpen = expanded[p.id];
      const archived = p.status === "ARCHIVED";
      return (
        <div key={p.id}>
          <div className="flex items-center gap-2 border-b px-3 py-3 hover:bg-muted/40">
            <div style={{ width: depth * 20 }} />
            <button
              type="button"
              className={hasKids ? "text-muted-foreground" : "invisible"}
              onClick={() => setExpanded((m) => ({ ...m, [p.id]: !m[p.id] }))}
            >
              {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
            <span className="h-2.5 w-2.5 shrink-0" style={{ backgroundColor: p.color || "#6366f1" }} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{p.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {clientName(p.clientId)}
                {p.hourlyRate ? ` · ${formatCurrency(p.hourlyRate)}/h` : ""}
              </p>
            </div>
            {!p.allowTimeEntry && !archived && <Badge variant="warning">Só subprojetos</Badge>}
            <Badge variant={archived ? "secondary" : "default"}>{archived ? "Arquivado" : "Ativo"}</Badge>

            <DropdownMenu>
              <DropdownItem icon={Pencil} onClick={() => { setEditingId(p.id); setMembersFor(null); }}>
                Editar
              </DropdownItem>
              <DropdownItem icon={Plus} onClick={() => openCreate(p.id)}>
                Novo subprojeto
              </DropdownItem>
              <DropdownItem icon={Users} onClick={() => { setMembersFor((c) => (c === p.id ? null : p.id)); setEditingId(null); }}>
                Liberar acesso
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem
                icon={p.allowTimeEntry ? Lock : Unlock}
                onClick={() => patch(p.id, { allowTimeEntry: !p.allowTimeEntry }, p.allowTimeEntry ? "Lançamento direto bloqueado (use subprojetos)" : "Lançamento direto liberado")}
              >
                {p.allowTimeEntry ? "Bloquear lançamento direto" : "Permitir lançamento direto"}
              </DropdownItem>
              <DropdownItem
                icon={archived ? ArchiveRestore : Archive}
                onClick={() => patch(p.id, { status: archived ? "ACTIVE" : "ARCHIVED" }, archived ? "Projeto reativado" : "Projeto arquivado")}
              >
                {archived ? "Reativar" : "Arquivar (desabilitar)"}
              </DropdownItem>
              <DropdownSeparator />
              <DropdownItem
                icon={Trash2}
                destructive
                onClick={() =>
                  deleteProject.mutate(p.id, {
                    onSuccess: () => toast.success("Projeto removido"),
                    onError: (err) => toast.error(getApiErrorMessage(err)),
                  })
                }
              >
                Excluir
              </DropdownItem>
            </DropdownMenu>
          </div>

          {editingId === p.id && (
            <div className="border-b bg-muted/30 px-3 py-3" style={{ paddingLeft: depth * 20 + 36 }}>
              <EditProjectForm
                project={p}
                pending={updateProject.isPending}
                onSave={(d) =>
                  updateProject.mutate(
                    { id: p.id, data: d },
                    {
                      onSuccess: () => { toast.success("Projeto atualizado"); setEditingId(null); },
                      onError: (err) => toast.error(getApiErrorMessage(err)),
                    },
                  )
                }
              />
            </div>
          )}

          {membersFor === p.id && (
            <div className="border-b bg-muted/30 px-3 py-3" style={{ paddingLeft: depth * 20 + 36 }}>
              <MembersManager projectId={p.id} />
            </div>
          )}

          {isOpen && renderRows(p.id, depth + 1)}
        </div>
      );
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Projetos</h2>
          <p className="text-sm text-muted-foreground">
            Projetos, subprojetos (ex.: “Semana 1”), acesso por colaborador e regras de lançamento.
          </p>
        </div>
        <Button onClick={() => openCreate(null)}>
          <Plus className="h-4 w-4" /> Novo projeto
        </Button>
      </div>

      {open && (
        <Card>
          <CardHeader>
            <CardTitle>{parentId ? "Novo subprojeto" : "Novo projeto"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              {!parentId && (
                <div className="space-y-2">
                  <Label htmlFor="client">Cliente</Label>
                  <select
                    id="client"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="flex h-10 w-full border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">Sem cliente</option>
                    {clients?.content.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="rate">Valor/hora (R$)</Label>
                <Input id="rate" type="number" min="0" step="0.01" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} />
              </div>
              <div className="flex items-end gap-2 sm:col-span-3">
                <Button type="submit" disabled={createProject.isPending}>
                  {createProject.isPending ? "Salvando..." : "Salvar"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : data?.content.length ? (
            renderRows(null, 0)
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Nenhum projeto cadastrado.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EditProjectForm({
  project,
  pending,
  onSave,
}: {
  project: Project;
  pending: boolean;
  onSave: (data: { name?: string; hourlyRate?: number | null; billable?: boolean }) => void;
}) {
  const [name, setName] = useState(project.name);
  const [rate, setRate] = useState(project.hourlyRate != null ? String(project.hourlyRate) : "");
  const [billable, setBillable] = useState(project.billable);

  return (
    <form
      className="grid gap-4 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ name, hourlyRate: rate ? Number(rate) : null, billable });
      }}
    >
      <div className="space-y-2">
        <Label>Nome</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label>Valor/hora (R$)</Label>
        <Input type="number" min="0" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} />
      </div>
      <div className="flex items-end gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={billable} onChange={(e) => setBillable(e.target.checked)} /> Faturável
        </label>
      </div>
      <div className="sm:col-span-3">
        <Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar alterações"}</Button>
      </div>
    </form>
  );
}
