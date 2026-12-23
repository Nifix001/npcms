"use client";

import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
} from "lucide-react";

import type {
  BulkPhotoUploadItem,
} from "../types/bulk-photo-upload.types";

import {
  summarizePhotoUploads,
} from "../services/concurrent-photo-upload";

interface Props {
  items: BulkPhotoUploadItem[];
}

export function BulkPhotoUploadProgress({
  items,
}: Props) {
  const summary =
    summarizePhotoUploads(items);

  const processed =
    summary.uploadedFiles +
    summary.failedFiles +
    summary.unconfirmedFiles +
    summary.skippedFiles;

  const percentage =
    summary.totalFiles > 0
      ? Math.round(
          processed /
            summary.totalFiles *
            100
        )
      : 0;

  const stats = [
    {
      label: "Total",

      value: summary.totalFiles,
    },
    {
      label: "Uploaded",

      value: summary.uploadedFiles,
    },
    {
      label: "Processing",

      value: summary.activeFiles,
    },
    {
      label: "Failed",

      value: summary.failedFiles,
    },
    {
      label: "Unconfirmed",

      value: summary.unconfirmedFiles,
    },
    {
      label: "Skipped",

      value: summary.skippedFiles,
    },
  ];

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border p-3"
          >
            <p className="text-xs text-muted-foreground">
              {stat.label}
            </p>

            <p className="text-2xl font-semibold tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>Overall processing progress</span>

          <span>{percentage}%</span>
        </div>

        <div
          role="progressbar"
          aria-label="Overall upload processing"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentage}
          className="h-3 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full bg-primary transition-all"
            style={{
              width: `${percentage}%`,
            }}
          />
        </div>
      </div>

      <div className="max-h-96 divide-y overflow-y-auto rounded-lg border">
        {items.map((item) => (
          <div
            key={item.photoId}
            className="flex items-start gap-3 p-3"
          >
            {item.status === "UPLOADED" ? (
              <CheckCircle2 className="size-5 shrink-0 text-green-600" />
            ) : item.status === "FAILED" ||
              item.status === "UNCONFIRMED" ? (
              <AlertCircle className="size-5 shrink-0 text-amber-600" />
            ) : item.status === "PENDING" ||
              item.status === "SKIPPED" ? (
              <Clock className="size-5 shrink-0 text-muted-foreground" />
            ) : (
              <Loader2 className="size-5 shrink-0 animate-spin text-primary" />
            )}

            <div className="min-w-0 flex-1">
              <p className="break-all text-sm font-medium">
                {item.fileName}
              </p>

              <p className="text-xs text-muted-foreground">
                {item.registrationId}
              </p>

              {item.error && (
                <p className="mt-1 text-xs text-amber-600">
                  {item.error}
                </p>
              )}
            </div>

            <span className="text-xs">
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}