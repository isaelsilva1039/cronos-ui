"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PageResponse, Role, UserResponse } from "@/types/api";

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  jobTitle?: string;
  hourlyCost?: number | null;
  roles: Role[];
}

export function useUsers(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["users"],
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const { data } = await api.get<PageResponse<UserResponse>>("/api/v1/users", {
        params: { size: 100, sort: "name,asc" },
      });
      return data;
    },
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateUserInput) => {
      const { data } = await api.post<UserResponse>("/api/v1/users", input);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  });
}

export interface UpdateUserInput {
  name?: string;
  jobTitle?: string;
  hourlyCost?: number | null;
  active?: boolean;
  restrictedAccess?: boolean;
  roles?: Role[];
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateUserInput }) => {
      const { data: res } = await api.put<UserResponse>(`/api/v1/users/${id}`, data);
      return res;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  });
}

export function useDeactivateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/users/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  });
}
