"use client";

import { useState } from "react";
import { Plus, Pencil, Shield, KeyRound, Power } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatCurrency } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api";
import { useUsers, useCreateUser, useUpdateUser } from "@/features/team/use-users";
import { useAccessMatrix, useToggleProjectMember } from "@/features/projects/use-access";
import { ProjectAccessTree } from "@/components/access/project-access-tree";
import { ROLE_LABELS, type Role, type UserResponse } from "@/types/api";

const ASSIGNABLE_ROLES: Role[] = ["ADMIN", "MANAGER", "MEMBER"];

function isAdminLike(u: UserResponse) {
  return u.roles.includes("OWNER") || u.roles.includes("ADMIN");
}

function isManager(u: UserResponse) {
  return u.roles.includes("MANAGER");
}

/** Acesso total = OWNER/ADMIN, ou MANAGER sem restricao por projeto. */
function hasFullAccess(u: UserResponse) {
  return isAdminLike(u) || (isManager(u) && !u.restrictedAccess);
}

export default function TeamPage() {
  const { data, isLoading } = useUsers();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [accessId, setAccessId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Equipe</h2>
          <p className="text-sm text-muted-foreground">
            Perfis, permissoes e quem pode acessar cada projeto.
          </p>
        </div>
        <Button onClick={() => setCreating((v) => !v)}>
          <Plus className="h-4 w-4" /> Novo colaborador
        </Button>
      </div>

      {creating && <CreateUserCard onDone={() => setCreating(false)} pending={createUser.isPending} create={createUser.mutate} />}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (
            <div className="divide-y">
              {data?.content.map((u) => (
                <div key={u.id}>
                  <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                      {u.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {u.name}{" "}
                        {!u.active && <span className="text-xs font-normal text-muted-foreground">(inativo)</span>}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {u.email}
                        {u.jobTitle ? ` · ${u.jobTitle}` : ""}
                        {u.hourlyCost ? ` · custo ${formatCurrency(u.hourlyCost)}/h` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map((r) => (
                        <Badge key={r} variant={r === "OWNER" ? "default" : "secondary"}>
                          {ROLE_LABELS[r]}
                        </Badge>
                      ))}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingId((cur) => (cur === u.id ? null : u.id));
                        setAccessId(null);
                      }}
                    >
                      <Pencil className="h-4 w-4" /> Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setAccessId((cur) => (cur === u.id ? null : u.id));
                        setEditingId(null);
                      }}
                    >
                      <Shield className="h-4 w-4" /> Acesso
                    </Button>
                    {!u.roles.includes("OWNER") && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title={u.active ? "Desativar" : "Reativar"}
                        onClick={() =>
                          updateUser.mutate(
                            { id: u.id, data: { active: !u.active } },
                            {
                              onSuccess: () => toast.success(u.active ? "Colaborador desativado" : "Colaborador reativado"),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            },
                          )
                        }
                      >
                        <Power className={cn("h-4 w-4", u.active ? "text-destructive" : "text-emerald-600")} />
                      </Button>
                    )}
                  </div>

                  {editingId === u.id && (
                    <div className="border-t bg-muted/30 px-4 py-4">
                      <EditUserForm user={u} pending={updateUser.isPending} onSave={(d) =>
                        updateUser.mutate(
                          { id: u.id, data: d },
                          {
                            onSuccess: () => {
                              toast.success("Perfil atualizado");
                              setEditingId(null);
                            },
                            onError: (err) => toast.error(getApiErrorMessage(err)),
                          },
                        )
                      } />
                    </div>
                  )}

                  {accessId === u.id && (
                    <div className="border-t bg-muted/30 px-4 py-4">
                      <UserAccessPanel user={u} />
                    </div>
                  )}
                </div>
              ))}
              {!data?.content.length && (
                <p className="py-8 text-center text-sm text-muted-foreground">Nenhum colaborador.</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CreateUserCard({
  create,
  pending,
  onDone,
}: {
  create: ReturnType<typeof useCreateUser>["mutate"];
  pending: boolean;
  onDone: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("MEMBER");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Novo colaborador</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4 sm:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !email.trim() || password.length < 8) {
              toast.error("Preencha nome, e-mail e senha (min. 8 caracteres)");
              return;
            }
            create(
              { name, email, password, roles: [role] },
              {
                onSuccess: () => {
                  toast.success("Colaborador adicionado");
                  onDone();
                },
                onError: (err) => toast.error(getApiErrorMessage(err)),
              },
            );
          }}
        >
          <div className="space-y-2">
            <Label>Nome</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label>E-mail</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label>Senha</Label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label>Perfil</Label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {ASSIGNABLE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-4">
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando..." : "Adicionar"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function EditUserForm({
  user,
  pending,
  onSave,
}: {
  user: UserResponse;
  pending: boolean;
  onSave: (data: { name?: string; jobTitle?: string; hourlyCost?: number | null; roles?: Role[] }) => void;
}) {
  const [name, setName] = useState(user.name);
  const [jobTitle, setJobTitle] = useState(user.jobTitle ?? "");
  const [hourlyCost, setHourlyCost] = useState(user.hourlyCost != null ? String(user.hourlyCost) : "");
  const [role, setRole] = useState<Role>(user.roles.includes("OWNER") ? "OWNER" : (user.roles[0] ?? "MEMBER"));
  const isOwner = user.roles.includes("OWNER");

  return (
    <form
      className="grid gap-4 sm:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          name,
          jobTitle,
          hourlyCost: hourlyCost ? Number(hourlyCost) : null,
          roles: isOwner ? undefined : [role],
        });
      }}
    >
      <div className="space-y-2">
        <Label>Nome</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label>Cargo</Label>
        <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Ex.: Desenvolvedor" />
      </div>
      <div className="space-y-2">
        <Label>Custo/hora (R$)</Label>
        <Input type="number" min="0" step="0.01" value={hourlyCost} onChange={(e) => setHourlyCost(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label>Perfil</Label>
        <select
          value={role}
          disabled={isOwner}
          onChange={(e) => setRole(e.target.value as Role)}
          className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        >
          {(isOwner ? (["OWNER"] as Role[]) : ASSIGNABLE_ROLES).map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : "Salvar alteracoes"}
        </Button>
      </div>
    </form>
  );
}

function UserAccessPanel({ user }: { user: UserResponse }) {
  const { data: matrix, isLoading } = useAccessMatrix();
  const toggle = useToggleProjectMember();
  const updateUser = useUpdateUser();

  // OWNER/ADMIN: acesso total fixo
  if (isAdminLike(user)) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <KeyRound className="h-4 w-4" />
        {ROLE_LABELS[user.roles.includes("OWNER") ? "OWNER" : "ADMIN"]} tem acesso a todos os
        projetos e subprojetos.
      </p>
    );
  }

  const manager = isManager(user);

  function setRestricted(restricted: boolean) {
    updateUser.mutate(
      { id: user.id, data: { restrictedAccess: restricted } },
      { onError: (err) => toast.error(getApiErrorMessage(err)) },
    );
  }

  return (
    <div className="space-y-3">
      {manager && (
        <label className="flex items-center gap-2 border bg-card px-3 py-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[hsl(var(--primary))]"
            checked={user.restrictedAccess}
            disabled={updateUser.isPending}
            onChange={(e) => setRestricted(e.target.checked)}
          />
          <span>
            Restringir este gerente a projetos específicos
            <span className="block text-xs text-muted-foreground">
              Desmarcado, o gerente vê e gerencia todos os projetos.
            </span>
          </span>
        </label>
      )}

      {manager && !user.restrictedAccess ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <KeyRound className="h-4 w-4" />
          Gerente com acesso a todos os projetos e subprojetos.
        </p>
      ) : isLoading ? (
        <Skeleton className="h-20 w-full" />
      ) : (
        <>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Liberar projetos e subprojetos para {user.name}
          </p>
          <ProjectAccessTree
            items={matrix ?? []}
            userId={user.id}
            onToggle={(projectId, grant) =>
              toggle.mutate(
                { projectId, userId: user.id, grant },
                { onError: (err) => toast.error(getApiErrorMessage(err)) },
              )
            }
          />
        </>
      )}
    </div>
  );
}
