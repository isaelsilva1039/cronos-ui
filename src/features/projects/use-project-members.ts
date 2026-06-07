"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

/** IDs dos colaboradores liberados em um projeto/subprojeto. */
export function useProjectMembers(projectId: string | null) {
  return useQuery({
    queryKey: ["project-members", projectId],
    enabled: !!projectId,
    queryFn: async () => {
      const { data } = await api.get<string[]>(`/api/v1/projects/${projectId}/members`);
      return data;
    },
  });
}

export function useAddProjectMember(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await api.post(`/api/v1/projects/${projectId}/members`, { userId });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project-members", projectId] }),
  });
}

export function useRemoveProjectMember(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await api.delete(`/api/v1/projects/${projectId}/members/${userId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project-members", projectId] }),
  });
}
