"use client";

import { useMemo, useState } from "react";
import { ChevronRight, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProjectAccess } from "@/types/api";

interface Props {
  items: ProjectAccess[];
  userId: string;
  onToggle: (projectId: string, grant: boolean) => void;
}

interface TreeNode extends ProjectAccess {
  children: TreeNode[];
  depth: number;
}

function buildTree(items: ProjectAccess[]): TreeNode[] {
  const byId = new Map<string, TreeNode>();
  items.forEach((p) => byId.set(p.id, { ...p, children: [], depth: 0 }));
  const roots: TreeNode[] = [];
  for (const node of byId.values()) {
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  const sortRec = (nodes: TreeNode[], depth: number) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name));
    nodes.forEach((n) => {
      n.depth = depth;
      sortRec(n.children, depth + 1);
    });
  };
  sortRec(roots, 0);
  return roots;
}

/** conta quantos descendentes (incluindo o proprio) estao liberados para o usuario */
function grantStats(node: TreeNode, userId: string): { granted: number; total: number } {
  let granted = node.memberIds.includes(userId) ? 1 : 0;
  let total = 1;
  for (const c of node.children) {
    const s = grantStats(c, userId);
    granted += s.granted;
    total += s.total;
  }
  return { granted, total };
}

function matches(node: TreeNode, q: string): boolean {
  if (!q) return true;
  if (node.name.toLowerCase().includes(q)) return true;
  return node.children.some((c) => matches(c, q));
}

export function ProjectAccessTree({ items, userId, onToggle }: Props) {
  const roots = useMemo(() => buildTree(items), [items]);
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const q = query.trim().toLowerCase();

  function toggleCollapse(id: string) {
    setCollapsed((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  if (!items.length) {
    return <p className="text-sm text-muted-foreground">Nenhum projeto cadastrado.</p>;
  }

  function renderNode(node: TreeNode): React.ReactNode {
    if (!matches(node, q)) return null;
    const hasChildren = node.children.length > 0;
    const isCollapsed = collapsed.has(node.id) && !q; // busca sempre abre
    const granted = node.memberIds.includes(userId);
    const stats = hasChildren ? grantStats(node, userId) : null;

    return (
      <div key={node.id}>
        <div
          className={cn(
            "flex items-center gap-2 border-b py-2 pr-2",
            granted && "bg-accent/40",
          )}
          style={{ paddingLeft: node.depth * 20 + 8 }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleCollapse(node.id)}
              className="text-muted-foreground hover:text-foreground"
              aria-label={isCollapsed ? "Expandir" : "Recolher"}
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          ) : (
            <span className="inline-block w-4" />
          )}

          <label className="flex flex-1 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[hsl(var(--primary))]"
              checked={granted}
              onChange={(e) => onToggle(node.id, e.target.checked)}
            />
            <span className={cn(node.depth === 0 && "font-medium")}>{node.name}</span>
          </label>

          {stats && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {stats.granted}/{stats.total}
            </span>
          )}
        </div>

        {hasChildren && !isCollapsed && (
          <div>{node.children.map((c) => renderNode(c))}</div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar projeto ou subprojeto..."
          className="h-9 w-full border border-input bg-card pl-8 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <div className="max-h-[420px] overflow-y-auto border">
        {roots.map((r) => renderNode(r))}
      </div>
      <p className="text-xs text-muted-foreground">
        Liberar um projeto pai concede acesso automático aos seus subprojetos.
      </p>
    </div>
  );
}
