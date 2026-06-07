"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { NAV_ITEMS, GROUP_ORDER } from "@/lib/nav";
import { usePageAccess, useUpdatePageAccess } from "@/features/access/use-page-access";
import { ROLE_LABELS, type Role } from "@/types/api";

const CONFIGURABLE: Role[] = ["MANAGER", "MEMBER"];

export function PageAccessCard() {
  const { data, isLoading } = usePageAccess();
  const update = useUpdatePageAccess();

  // estado local: role -> conjunto de pageKeys liberadas
  const [state, setState] = useState<Record<string, Set<string>>>({});

  useEffect(() => {
    if (!data) return;
    const next: Record<string, Set<string>> = {};
    for (const role of CONFIGURABLE) {
      next[role] = new Set(data.access[role] ?? []);
    }
    setState(next);
  }, [data]);

  function toggle(role: Role, key: string) {
    setState((s) => {
      const set = new Set(s[role] ?? []);
      if (set.has(key)) set.delete(key);
      else set.add(key);
      return { ...s, [role]: set };
    });
  }

  function save() {
    const access: Partial<Record<Role, string[]>> = {};
    for (const role of CONFIGURABLE) {
      access[role] = Array.from(state[role] ?? []);
    }
    update.mutate(access, {
      onSuccess: () => toast.success("Acesso por perfil atualizado"),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  }

  if (isLoading) return <Skeleton className="h-72 w-full" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Acesso por perfil</CardTitle>
        <CardDescription>
          Defina quais telas cada perfil enxerga. Dono e Administrador têm acesso total. O membro
          normalmente só lança e acompanha as próprias horas.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                Tela
              </th>
              {CONFIGURABLE.map((role) => (
                <th
                  key={role}
                  className="p-3 text-center text-xs font-semibold uppercase text-muted-foreground"
                >
                  {ROLE_LABELS[role]}
                </th>
              ))}
            </tr>
          </thead>
          {GROUP_ORDER.map((group) => {
            const items = NAV_ITEMS.filter((i) => i.group === group && !i.adminOnly);
            if (!items.length) return null;
            return (
              <tbody key={group}>
                  <tr className="bg-muted/40">
                    <td colSpan={CONFIGURABLE.length + 1} className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {group}
                    </td>
                  </tr>
                  {items.map((item) => (
                    <tr key={item.key} className="border-b">
                      <td className="p-3 font-medium">{item.label}</td>
                      {CONFIGURABLE.map((role) => (
                        <td key={role} className="p-3 text-center">
                          <input
                            type="checkbox"
                            className="h-4 w-4 cursor-pointer accent-[hsl(var(--primary))]"
                            checked={state[role]?.has(item.key) ?? false}
                            onChange={() => toggle(role, item.key)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
            );
          })}
        </table>
      </CardContent>
      <div className="flex justify-end p-4">
        <Button onClick={save} disabled={update.isPending}>
          {update.isPending ? "Salvando..." : "Salvar acesso"}
        </Button>
      </div>
    </Card>
  );
}
