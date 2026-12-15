
"use client";

import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";

interface JobHistoryPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function JobHistoryPagination({
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  disabled = false,
}: JobHistoryPaginationProps) {
  const first = total === 0
    ? 0
    : Math.min((page - 1) * pageSize + 1, total);

  const last = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <p className="text-sm text-muted-foreground">
        Showing {first}–{last} of {total} jobs
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous page"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
        </Button>

        <span className="text-sm">
          {page} / {Math.max(1, totalPages)}
        </span>

        <Button
          variant="outline"
          size="icon"
          aria-label="Next page"
          disabled={
            disabled ||
            page >= totalPages
          }
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
