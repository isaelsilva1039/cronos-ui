"use client";

import { PageAccessCard } from "@/components/settings/page-access-card";

export default function AccessPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Acessos por perfil</h2>
        <p className="text-sm text-muted-foreground">
          Defina quais telas cada perfil enxerga. Dono e Administrador têm acesso total. O membro
          normalmente só lança e acompanha as próprias horas.
        </p>
      </div>
      <PageAccessCard />
    </div>
  );
}
