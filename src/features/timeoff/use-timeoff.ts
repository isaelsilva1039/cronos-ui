"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PageResponse, TimeOff, TimeOffStatus, TimeOffType } from "@/types/api";
import { DEFAULT_PAGE_SIZE } from "@/components/ui/pagination";

export interface CreateTimeOffInput {
  type: TimeOffType;
  startDate: string;
  endDate: string;
  reason?: string;
}

export function useTimeOff(params: { status?: TimeOffStatus; page: number }) {
  return useQuery({
    queryKey: ["time-off", params],
    queryFn: async () => {
      const { data } = await api.get<PageResponse<TimeOff>>("/api/v1/time-off", {
        params: {
          status: params.status || undefined,
          page: params.page,
          size: DEFAULT_PAGE_SIZE,
        },
      });
      return data;
    },
  });
}

export function useCreateTimeOff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateTimeOffInput) => {
      const { data } = await api.post<TimeOff>("/api/v1/time-off", input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["time-off"] }),
  });
}

export function useReviewTimeOff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      decision,
      note,
    }: {
      id: string;
      decision: "approve" | "reject";
      note?: string;
    }) => {
      const { data } = await api.post<TimeOff>(`/api/v1/time-off/${id}/${decision}`, { note });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["time-off"] }),
  });
}

export function useDeleteTimeOff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/time-off/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["time-off"] }),
  });
}
