"use client";

import { useEffect } from "react";
import { hexToHslString } from "@/lib/utils";
import { useWorkspaceSettings } from "@/features/workspace/use-workspace";

/**
 * Aplica o tema do workspace (cor primaria + modo claro/escuro) definido pelo
 * admin. Vale para todos os usuarios do tenant.
 */
export function ThemeApplier() {
  const { data } = useWorkspaceSettings();

  useEffect(() => {
    const root = document.documentElement;
    if (data?.themePrimary) {
      const hsl = hexToHslString(data.themePrimary);
      if (hsl) {
        root.style.setProperty("--primary", hsl);
        root.style.setProperty("--ring", hsl);
      }
    }
    root.classList.toggle("dark", data?.themeMode === "DARK");
  }, [data?.themePrimary, data?.themeMode]);

  return null;
}
