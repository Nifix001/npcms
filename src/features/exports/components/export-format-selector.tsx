"use client";

import {
  CheckCircle2,
  FileSpreadsheet,
  FileText,
} from "lucide-react";

import { cn } from "@/lib/utils";

type ExportFormat = "xlsx" | "csv";

interface ExportFormatSelectorProps {
  value: ExportFormat;
  onChange: (value: ExportFormat) => void;
  disabled?: boolean;
}

const formats = [
  {
    value: "xlsx",
    title: "Microsoft Excel",
    description: "Formatted spreadsheet (.xlsx)",
    icon: FileSpreadsheet,
  },
  {
    value: "csv",
    title: "CSV",
    description: "Comma-separated values (.csv)",
    icon: FileText,
  },
] as const;

export function ExportFormatSelector({
  value,
  onChange,
  disabled = false,
}: ExportFormatSelectorProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold">
        Export format
      </h3>

      <div className="grid gap-3 sm:grid-cols-2">
        {formats.map((format) => {
          const Icon = format.icon;
          const selected = value === format.value;

          return (
            <button
              key={format.value}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onChange(format.value)}
              className={cn(
                "flex items-center gap-3 rounded-xl",
                "border p-4 text-left transition-all",
                "hover:border-primary/60",
                "disabled:cursor-not-allowed",
                "disabled:opacity-50",
                selected
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border bg-card"
              )}
            >
              <div className="rounded-lg bg-primary/10 p-3">
                <Icon className="size-6 text-primary" />
              </div>

              <div className="flex-1">
                <p className="text-sm font-semibold">
                  {format.title}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {format.description}
                </p>
              </div>

              {selected && (
                <CheckCircle2 className="size-5 text-primary" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}