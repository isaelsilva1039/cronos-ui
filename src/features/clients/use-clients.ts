"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Client, PageResponse } from "@/types/api";
import { DEFAULT_PAGE_SIZE } from "@/components/ui/pagination";

export interface ClientInput {
  name: string;
  contactEmail?: string;
  contactPhone?: string;
  notes?: string;
}

/** Sem `page`: lista ampla para selects. Com `page`: paginado para a tela de clientes. */
export function useClients(search?: string, page?: number) {
  const paginated = page !== undefined;
  return useQuery({
    queryKey: ["clients", { search, page }],
    queryFn: async () => {
      const { data } = await api.get<PageResponse<Client>>("/api/v1/clients", {
        params: {
          search,
          page: paginated ? page : 0,
          size: paginated ? DEFAULT_PAGE_SIZE : 100,
          sort: "name,asc",
        },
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
