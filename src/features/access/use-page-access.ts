"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PageAccessResponse, Role } from "@/types/api";

export function usePageAccess() {
  return useQuery({
    queryKey: ["page-access"],
    queryFn: async () => {
      const { data } = await api.get<PageAccessResponse>("/api/v1/workspace/page-access");
      return data;
    },
    staleTime: 60_000,
  });
}

export function useUpdatePageAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (access: Partial<Record<Role, string[]>>) => {
      const { data } = await api.put<PageAccessResponse>("/api/v1/workspace/page-access", {
        access,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["page-access"] }),
  });
}
