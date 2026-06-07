"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Expense, PageResponse } from "@/types/api";
import { DEFAULT_PAGE_SIZE } from "@/components/ui/pagination";

export interface ExpenseInput {
  projectId?: string | null;
  description: string;
  amount: number;
  date: string;
  category?: string;
  billable?: boolean;
}

export function useExpenses(page = 0) {
  return useQuery({
    queryKey: ["expenses", page],
    queryFn: async () => {
      const { data } = await api.get<PageResponse<Expense>>("/api/v1/expenses", {
        params: { page, size: DEFAULT_PAGE_SIZE, sort: "date,desc" },
      });
      return data;
    },
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ExpenseInput) => {
      const { data } = await api.post<Expense>("/api/v1/expenses", input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/expenses/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["expenses"] }),
  });
}
