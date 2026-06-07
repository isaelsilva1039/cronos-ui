"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PageResponse, ReportSummary, TimeEntry } from "@/types/api";
import { DEFAULT_PAGE_SIZE } from "@/components/ui/pagination";

export interface ReportFilters {
  from?: string;
  to?: string;
  projectId?: string;
  userId?: string;
}

export function useReportSummary(filters: ReportFilters) {
  return useQuery({
    queryKey: ["report-summary", filters],
    queryFn: async () => {
      const { data } = await api.get<ReportSummary>("/api/v1/reports/summary", {
        params: filters,
      });
      return data;
    },
  });
}

/**
 * Apontamentos detalhados (quem lancou o que) com filtros.
 * Passe `page` para paginar (relatorio). Sem `page`, traz o periodo inteiro (planilha semanal).
 */
export function useDetailedEntries(filters: ReportFilters, page?: number) {
  const paginated = page !== undefined;
  return useQuery({
    queryKey: ["detailed-entries", filters, page],
    queryFn: async () => {
      const { data } = await api.get<PageResponse<TimeEntry>>("/api/v1/time-entries", {
        params: paginated
          ? { ...filters, page, size: DEFAULT_PAGE_SIZE }
          : { ...filters, size: 200 },
      });
      return data;
    },
  });
}
