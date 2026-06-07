"use client";

import { Button } from "@/components/ui/button";

interface PaginationProps {
  /** Pagina atual (0-based). */
  page: number;
  totalPages: number;
  totalElements: number;
  size: number;
  onPageChange: (page: number) => void;
  className?: string;
}

/**
 * Controle de paginacao server-side. Trabalha com paginas 0-based (igual ao Spring),
 * mas exibe rotulos 1-based para o usuario.
 */
export function Pagination({
  page,
  totalPages,
  totalElements,
  size,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalElements === 0) return null;

  const from = page * size + 1;
  const to = Math.min((page + 1) * size, totalElements);
  const isFirst = page <= 0;
  const isLast = page >= totalPages - 1;

  return (
    <div
      className={`flex flex-col gap-3 border-t border-border px-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${className ?? ""}`}
    >
      <p className="text-muted-foreground">
        Mostrando <span className="font-medium text-foreground">{from}</span>–
        <span className="font-medium text-foreground">{to}</span> de{" "}
        <span className="font-medium text-foreground">{totalElements}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(0)}
          disabled={isFirst}
          aria-label="Primeira pagina"
        >
          «
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={isFirst}
        >
          Anterior
        </Button>
        <span className="px-2 text-muted-foreground">
          {page + 1} / {Math.max(totalPages, 1)}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={isLast}
        >
          Proxima
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(totalPages - 1)}
          disabled={isLast}
          aria-label="Ultima pagina"
        >
          »
        </Button>
      </div>
    </div>
  );
}

export const DEFAULT_PAGE_SIZE = 20;
