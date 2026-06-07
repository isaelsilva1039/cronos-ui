"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Invoice, PageResponse } from "@/types/api";
import { DEFAULT_PAGE_SIZE } from "@/components/ui/pagination";

export interface GenerateInvoiceInput {
  clientId: string;
  from: string;
  to: string;
  issueDate?: string;
  dueDate?: string;
}

export function useInvoices(page = 0) {
  return useQuery({
    queryKey: ["invoices", page],
    queryFn: async () => {
      const { data } = await api.get<PageResponse<Invoice>>("/api/v1/invoices", {
        params: { page, size: DEFAULT_PAGE_SIZE, sort: "issueDate,desc" },
      });
      return data;
    },
  });
}

export function useGenerateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: GenerateInvoiceInput) => {
      const { data } = await api.post<Invoice>("/api/v1/invoices/generate", input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}

export function useRequestNf() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<Invoice>(`/api/v1/invoices/${id}/request-nf`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}

export function useUpdateInvoiceStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Invoice["status"] }) => {
      const { data } = await api.put<Invoice>(`/api/v1/invoices/${id}`, { status });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}

export function useDeleteInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/invoices/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invoices"] }),
  });
}
