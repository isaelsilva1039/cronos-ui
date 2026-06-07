"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ProjectAccess } from "@/types/api";

/** Matriz de acesso: cada projeto/subprojeto com os colaboradores liberados. */
export function useAccessMatrix() {
  return useQuery({
    queryKey: ["access-matrix"],
    queryFn: async () => {
      const { data } = await api.get<ProjectAccess[]>("/api/v1/projects/access-matrix");
      return data;
    },
  });
}

export function useToggleProjectMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      userId,
      grant,
    }: {
      projectId: string;
      userId: string;
      grant: boolean;
    }) => {
      if (grant) {
        await api.post(`/api/v1/projects/${projectId}/members`, { userId });
      } else {
        await api.delete(`/api/v1/projects/${projectId}/members/${userId}`);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["access-matrix"] });
      qc.invalidateQueries({ queryKey: ["project-members"] });
    },
  });
}
