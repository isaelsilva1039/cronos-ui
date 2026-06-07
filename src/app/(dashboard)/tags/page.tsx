"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api";
import { useTags, useCreateTag, useDeleteTag } from "@/features/tags/use-tags";

const SWATCHES = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#3b82f6", "#ec4899", "#14b8a6", "#8b5cf6"];

export default function TagsPage() {
  const { data, isLoading } = useTags();
  const createTag = useCreateTag();
  const deleteTag = useDeleteTag();

  const [name, setName] = useState("");
  const [color, setColor] = useState(SWATCHES[0]);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createTag.mutate(
      { name, color },
      {
        onSuccess: () => {
          toast.success("Etiqueta criada");
          setName("");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Etiquetas</h2>
        <p className="text-sm text-muted-foreground">Classifique os apontamentos com etiquetas coloridas.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nova etiqueta</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="w-56" />
            </div>
            <div className="space-y-2">
              <Label>Cor</Label>
              <div className="flex gap-2">
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-7 w-7 rounded-full ${color === c ? "ring-2 ring-offset-2 ring-ring" : ""}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <Button type="submit" disabled={createTag.isPending}>
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          {isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : data?.length ? (
            <div className="flex flex-wrap gap-2">
              {data.map((t) => (
                <span
                  key={t.id}
                  className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm"
                  style={{ borderColor: t.color ?? undefined }}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.color ?? "#999" }} />
                  {t.name}
                  <button
                    onClick={() =>
                      deleteTag.mutate(t.id, {
                        onSuccess: () => toast.success("Etiqueta removida"),
                        onError: (err) => toast.error(getApiErrorMessage(err)),
                      })
                    }
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma etiqueta ainda.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
