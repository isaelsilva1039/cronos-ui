"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PageResponse, TimeEntry } from "@/types/api";
import { DEFAULT_PAGE_SIZE } from "@/components/ui/pagination";

/** Invalida todas as queries que dependem de apontamentos (lista, planilha, relatorios, painel). */
function invalidateTimeData(qc: QueryClient) {
  qc.invalidateQueries({ queryKey: ["time-entries"] });
  qc.invalidateQueries({ queryKey: ["detailed-entries"] });
  qc.invalidateQueries({ queryKey: ["report-summary"] });
}

export interface StartTimerInput {
  projectId: string;
  taskId?: string | null;
  description?: string;
  billable?: boolean;
  tagIds?: string[];
}

export interface ManualEntryInput {
  projectId: string;
  description?: string;
  startedAt: string;
  endedAt: string;
  billable?: boolean;
  tagIds?: string[];
}

export function useTimeEntries(params?: {
  projectId?: string;
  from?: string;
  to?: string;
  page?: number;
}) {
  const { page = 0, ...filters } = params ?? {};
  return useQuery({
    queryKey: ["time-entries", params],
    queryFn: async () => {
      const { data } = await api.get<PageResponse<TimeEntry>>("/api/v1/time-entries", {
        params: { ...filters, page, size: DEFAULT_PAGE_SIZE },
      });
      return data;
    },
  });
}

export function useRunningTimer() {
  return useQuery({
    queryKey: ["time-entries", "running"],
    queryFn: async () => {
      try {
        const { data } = await api.get<TimeEntry>("/api/v1/time-entries/running");
        return data;
      } catch {
        return null;
      }
    },
    refetchInterval: 30_000,
  });
}

export function useStartTimer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: StartTimerInput) => {
      const { data } = await api.post<TimeEntry>("/api/v1/time-entries/start", input);
      return data;
    },
    onSuccess: () => invalidateTimeData(qc),
  });
}

export function useStopTimer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<TimeEntry>(`/api/v1/time-entries/${id}/stop`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["time-entries"] }),
  });
}

export function useCreateManualEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ManualEntryInput) => {
      const { data } = await api.post<TimeEntry>("/api/v1/time-entries", input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["time-entries"] }),
  });
}

export function useDeleteTimeEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/time-entries/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["time-entries"] }),
  });
}
