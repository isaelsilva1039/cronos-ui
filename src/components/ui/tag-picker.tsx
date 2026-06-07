"use client";

import { useTags } from "@/features/tags/use-tags";

interface TagPickerProps {
  selected: string[];
  onChange: (ids: string[]) => void;
  className?: string;
}

/** Seletor de etiquetas reutilizavel: chips clicaveis com a cor da etiqueta. */
export function TagPicker({ selected, onChange, className }: TagPickerProps) {
  const { data: tags } = useTags();

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((t) => t !== id) : [...selected, id]);
  }

  if (!tags?.length) {
    return (
      <p className={`text-xs text-muted-foreground ${className ?? ""}`}>
        Nenhuma etiqueta criada. Crie em “Etiquetas”.
      </p>
    );
  }

  return (
    <div className={`flex flex-wrap gap-1.5 ${className ?? ""}`}>
      {tags.map((t) => {
        const active = selected.includes(t.id);
        const color = t.color || "#6366f1";
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => toggle(t.id)}
            className="inline-flex items-center gap-1.5 border px-2 py-1 text-xs transition-colors"
            style={
              active
                ? { backgroundColor: color, borderColor: color, color: "#fff" }
                : { borderColor: color, color }
            }
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: active ? "#fff" : color }}
            />
            {t.name}
          </button>
        );
      })}
    </div>
  );
}

/** Exibicao somente-leitura das etiquetas de um item (badges coloridos). */
export function TagBadges({ tagIds, className }: { tagIds: string[]; className?: string }) {
  const { data: tags } = useTags();
  if (!tagIds?.length || !tags?.length) return null;
  const byId = new Map(tags.map((t) => [t.id, t]));
  return (
    <div className={`flex flex-wrap gap-1 ${className ?? ""}`}>
      {tagIds.map((id) => {
        const t = byId.get(id);
        if (!t) return null;
        const color = t.color || "#6366f1";
        return (
          <span
            key={id}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px]"
            style={{ borderColor: color, color, borderWidth: 1 }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
            {t.name}
          </span>
        );
      })}
    </div>
  );
}
