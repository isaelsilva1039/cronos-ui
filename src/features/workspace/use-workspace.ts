"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { WorkspaceSettings } from "@/types/api";

export function useWorkspaceSettings() {
  return useQuery({
    queryKey: ["workspace-settings"],
    queryFn: async () => {
      const { data } = await api.get<WorkspaceSettings>("/api/v1/workspace/settings");
      return data;
    },
    staleTime: 5 * 60_000,
  });
}

export function useUpdateWorkspaceSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<WorkspaceSettings>) => {
      const { data } = await api.put<WorkspaceSettings>("/api/v1/workspace/settings", input);
      return data;
    },
    onSuccess: (data) => qc.setQueryData(["workspace-settings"], data),
  });
}
