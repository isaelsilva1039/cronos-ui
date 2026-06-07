"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Client, PageResponse } from "@/types/api";

export interface ClientInput {
  name: string;
  contactEmail?: string;
  contactPhone?: string;
  notes?: string;
}

export function useClients(search?: string) {
  return useQuery({
    queryKey: ["clients", { search }],
    queryFn: async () => {
      const { data } = await api.get<PageResponse<Client>>("/api/v1/clients", {
        params: { search, size: 100, sort: "name,asc" },
      });
      return data;
    },
  });
}

export function useCreateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ClientInput) => {
      const { data } = await api.post<Client>("/api/v1/clients", input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients"] }),
  });
}

export function useDeleteClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/clients/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients"] }),
  });
}
