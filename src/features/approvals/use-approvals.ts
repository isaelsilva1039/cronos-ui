"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PageResponse, TimesheetSubmission } from "@/types/api";

export function useApprovals(status?: string) {
  return useQuery({
    queryKey: ["approvals", status],
    queryFn: async () => {
      const { data } = await api.get<PageResponse<TimesheetSubmission>>("/api/v1/approvals", {
        params: { status: status || undefined, size: 100 },
      });
      return data;
    },
  });
}

export function useSubmitTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { periodStart: string; periodEnd: string }) => {
      const { data } = await api.post<TimesheetSubmission>("/api/v1/approvals/submit", input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["approvals"] }),
  });
}

export function useReviewTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, decision, note }: { id: string; decision: "approve" | "reject"; note?: string }) => {
      const { data } = await api.post<TimesheetSubmission>(`/api/v1/approvals/${id}/${decision}`, { note });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["approvals"] }),
  });
}
