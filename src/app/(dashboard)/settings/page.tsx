"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { useWorkspaceSettings, useUpdateWorkspaceSettings } from "@/features/workspace/use-workspace";
import type { DurationFormat, ThemeMode } from "@/types/api";

const THEME_SWATCHES = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#8b5cf6", "#0f172a"];

export default function SettingsPage() {
  const { data, isLoading } = useWorkspaceSettings();
  const update = useUpdateWorkspaceSettings();

  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("BRL");
  const [durationFormat, setDurationFormat] = useState<DurationFormat>("FULL");
  const [roundingMinutes, setRoundingMinutes] = useState(0);
  const [weekStartsOn, setWeekStartsOn] = useState(1);
  const [requireProject, setRequireProject] = useState(false);
  const [requireDescription, setRequireDescription] = useState(false);
  const [themePrimary, setThemePrimary] = useState("#4f46e5");
  const [themeMode, setThemeMode] = useState<ThemeMode>("LIGHT");

  useEffect(() => {
    if (!data) return;
    setName(data.name);
    setCurrency(data.currency);
    setDurationFormat(data.durationFormat);
    setRoundingMinutes(data.roundingMinutes);
    setWeekStartsOn(data.weekStartsOn);
    setRequireProject(data.requireProject);
    setRequireDescription(data.requireDescription);
    setThemePrimary(data.themePrimary);
    setThemeMode(data.themeMode);
  }, [data]);

  function save(e: React.FormEvent) {
    e.preventDefault();
    update.mutate(
      { name, currency, durationFormat, roundingMinutes, weekStartsOn, requireProject, requireDescription, themePrimary, themeMode },
      {
        onSuccess: () => toast.success("Configurações salvas — o tema é aplicado para todo o workspace"),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="max-w-3xl space-y-6">
    <form onSubmit={save} className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Configurações do workspace</h2>
        <p className="text-sm text-muted-foreground">Definições aplicadas a todos os colaboradores da empresa.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tema (definido pelo admin)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Cor primária</Label>
            <div className="flex flex-wrap items-center gap-2">
              {THEME_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setThemePrimary(c)}
                  className={`h-8 w-8 rounded-full ${themePrimary.toLowerCase() === c ? "ring-2 ring-offset-2 ring-ring" : ""}`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                value={themePrimary}
                onChange={(e) => setThemePrimary(e.target.value)}
                className="h-8 w-12 cursor-pointer rounded border bg-card"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Modo</Label>
            <div className="flex gap-2">
              {(["LIGHT", "DARK"] as ThemeMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setThemeMode(m)}
                  className={`rounded-md border px-4 py-2 text-sm ${themeMode === m ? "border-primary bg-accent" : "bg-card"}`}
                >
                  {m === "LIGHT" ? "Claro" : "Escuro"}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Geral</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Nome do workspace</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Moeda</Label>
            <Input value={currency} maxLength={3} onChange={(e) => setCurrency(e.target.value.toUpperCase())} />
          </div>
          <div className="space-y-2">
            <Label>Formato de duração</Label>
            <select
              value={durationFormat}
              onChange={(e) => setDurationFormat(e.target.value as DurationFormat)}
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="FULL">Completo (hh:mm:ss)</option>
              <option value="COMPACT">Compacto (hh:mm)</option>
              <option value="DECIMAL">Decimal (horas)</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Arredondamento (min)</Label>
            <Input
              type="number"
              min={0}
              max={60}
              value={roundingMinutes}
              onChange={(e) => setRoundingMinutes(Number(e.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label>Início da semana</Label>
            <select
              value={weekStartsOn}
              onChange={(e) => setWeekStartsOn(Number(e.target.value))}
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value={1}>Segunda-feira</option>
              <option value={7}>Domingo</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Regras de apontamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={requireProject} onChange={(e) => setRequireProject(e.target.checked)} />
            Exigir projeto em todo apontamento
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={requireDescription}
              onChange={(e) => setRequireDescription(e.target.checked)}
            />
            Exigir descrição em todo apontamento
          </label>
        </CardContent>
      </Card>

      <Button type="submit" disabled={update.isPending}>
        {update.isPending ? "Salvando..." : "Salvar configurações"}
      </Button>
    </form>
    </div>
  );
}
