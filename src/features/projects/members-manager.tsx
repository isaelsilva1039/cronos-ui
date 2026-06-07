"use client";

import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { useUsers } from "@/features/team/use-users";
import {
  useProjectMembers,
  useAddProjectMember,
  useRemoveProjectMember,
} from "./use-project-members";

/**
 * Painel para liberar/remover colaboradores de um projeto ou subprojeto.
 * O acesso e herdado pelos subprojetos.
 */
export function MembersManager({ projectId }: { projectId: string }) {
  const { data: users } = useUsers();
  const { data: memberIds, isLoading } = useProjectMembers(projectId);
  const addMember = useAddProjectMember(projectId);
  const removeMember = useRemoveProjectMember(projectId);

  const members = new Set(memberIds ?? []);

  function toggle(userId: string, checked: boolean) {
    const action = checked ? addMember : removeMember;
    action.mutate(userId, {
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  }

  if (isLoading) {
    return <Skeleton className="h-16 w-full" />;
  }

  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Liberar colaboradores (herdado pelos subprojetos)
      </p>
      <div className="flex flex-wrap gap-3">
        {users?.content
          .filter((u) => u.active)
          .map((u) => {
            const isOwnerOrAdmin = u.roles.includes("OWNER") || u.roles.includes("ADMIN") || u.roles.includes("MANAGER");
            return (
              <label
                key={u.id}
                className="flex items-center gap-2 rounded-md border bg-card px-3 py-1.5 text-sm"
                title={isOwnerOrAdmin ? "Gestores ja acessam todos os projetos" : undefined}
              >
                <input
                  type="checkbox"
                  disabled={isOwnerOrAdmin}
                  checked={isOwnerOrAdmin || members.has(u.id)}
                  onChange={(e) => toggle(u.id, e.target.checked)}
                />
                {u.name}
              </label>
            );
          })}
        {!users?.content.length && (
          <p className="text-sm text-muted-foreground">Nenhum colaborador para liberar.</p>
        )}
      </div>
    </div>
  );
}
