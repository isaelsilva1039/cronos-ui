"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PageResponse, Project } from "@/types/api";

export interface ProjectInput {
  name: string;
  clientId?: string | null;
  parentId?: string | null;
  color?: string;
  billable?: boolean;
  hourlyRate?: number | null;
  budgetHours?: number | null;
}

export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data } = await api.get<PageResponse<Project>>("/api/v1/projects", {
        params: { size: 100, sort: "name,asc" },
      });
      return data;
    },
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ProjectInput) => {
      const { data } = await api.post<Project>("/api/v1/projects", input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<ProjectInput> & { status?: string; allowTimeEntry?: boolean } }) => {
      const { data: res } = await api.put<Project>(`/api/v1/projects/${id}`, data);
      return res;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/projects/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects"] }),
  });
}
