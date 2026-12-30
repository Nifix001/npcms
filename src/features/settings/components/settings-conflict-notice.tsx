"use client";

import {
  AlertTriangle,
  RefreshCw,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

interface SettingsConflictNoticeProps {
  isRefreshing: boolean;
  onReload: () => void;
}

export function SettingsConflictNotice({
  isRefreshing,
  onReload,
}: SettingsConflictNoticeProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-lg border
        border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row
        sm:items-start"
    >
      <AlertTriangle
        className="size-5 shrink-0 text-amber-600
          dark:text-amber-400"
      />

      <div className="flex-1 space-y-2">
        <p className="text-sm font-semibold">
          Settings version conflict
        </p>

        <p className="text-sm text-muted-foreground">
          The current platform settings may have changed
          since you started editing, or your request
          conflicts with an earlier update.
        </p>

        <p className="text-xs text-muted-foreground">
          Reload the latest configuration before
          submitting another update.
        </p>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRefreshing}
          onClick={onReload}
        >
          {isRefreshing ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}

          {isRefreshing
            ? "Reloading..."
            : "Reload latest settings"}
        </Button>
      </div>
    </div>
  );
}