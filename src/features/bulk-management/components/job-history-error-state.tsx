
"use client";

import {
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";

interface JobHistoryErrorStateProps {
  message?: string;
  onRetry: () => void;
}

export function JobHistoryErrorState({
  message = "Unable to load job history.",
  onRetry,
}: JobHistoryErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-destructive/20 p-6 text-center"
    >
      <AlertCircle className="size-8 text-destructive" />

      <h3 className="font-semibold">
        Something went wrong
      </h3>

      <p className="text-sm text-muted-foreground">
        {message}
      </p>

      <Button
        variant="outline"
        onClick={onRetry}
      >
        <RefreshCw className="mr-2 size-4" />
        Try again
      </Button>
    </div>
  );
}
