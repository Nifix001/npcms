"use client";

import Link from "next/link";

import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Camera,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type {
  BulkRegistrationResult,
} from "../types/bulk-registration.types";

import {
  BULK_REGISTRATION_STATUS_LABELS,
} from "../constants/bulk-registration.constants";

interface BulkRegistrationResultsProps {
  result: BulkRegistrationResult;
  canUploadPhotos: boolean;
}

export function BulkRegistrationResults({
  result,
  canUploadPhotos,
}: BulkRegistrationResultsProps) {
  const {
    jobId,
    status,
    totalParticipants,
    importedParticipants,
    failedParticipants,
    skippedParticipants,
  } = result;

  const successPercentage =
    totalParticipants > 0
      ? Math.round(
          (importedParticipants / totalParticipants) * 100
        )
      : 0;

  const importedWidth =
    totalParticipants > 0
      ? (importedParticipants / totalParticipants) * 100
      : 0;

  const failedWidth =
    totalParticipants > 0
      ? (failedParticipants / totalParticipants) * 100
      : 0;

  const skippedWidth =
    totalParticipants > 0
      ? (skippedParticipants / totalParticipants) * 100
      : 0;

  const stats = [
    {
      label: "Total participants",
      value: totalParticipants,
      className: "text-foreground",
    },
    {
      label: "Successfully registered",
      value: importedParticipants,
      className: "text-green-600 dark:text-green-400",
    },
    {
      label: "Failed registrations",
      value: failedParticipants,
      className: "text-destructive",
    },
    {
      label: "Skipped participants",
      value: skippedParticipants,
      className: "text-amber-600 dark:text-amber-400",
    },
  ];

  return (
    <section
      aria-label="Bulk registration results"
      className="space-y-5 rounded-lg border p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {status === "COMPLETED" ? (
            <CheckCircle2 className="size-8 shrink-0 text-green-600" />
          ) : status === "PARTIALLY_COMPLETED" ? (
            <AlertTriangle className="size-8 shrink-0 text-amber-600" />
          ) : (
            <XCircle className="size-8 shrink-0 text-destructive" />
          )}

          <div>
            <h3 className="font-semibold">
              {BULK_REGISTRATION_STATUS_LABELS[status]}
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              {importedParticipants} of{" "}
              {totalParticipants} participants registered.
            </p>
          </div>
        </div>

        <Badge
          variant={
            status === "FAILED"
              ? "destructive"
              : status === "COMPLETED"
                ? "default"
                : "outline"
          }
        >
          {status.replaceAll("_", " ")}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border p-3"
          >
            <p className="text-xs text-muted-foreground">
              {stat.label}
            </p>

            <p
              className={`mt-1 text-2xl font-semibold tabular-nums ${stat.className}`}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>Registration success rate</span>

          <span className="font-medium">
            {successPercentage}%
          </span>
        </div>

        <div
          className="flex h-3 overflow-hidden rounded-full bg-muted"
          role="img"
          aria-label={`${importedParticipants} registered, ${failedParticipants} failed, ${skippedParticipants} skipped`}
        >
          <div
            className="bg-green-600"
            style={{ width: `${importedWidth}%` }}
          />

          <div
            className="bg-destructive"
            style={{ width: `${failedWidth}%` }}
          />

          <div
            className="bg-amber-500"
            style={{ width: `${skippedWidth}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-green-600" />
            Registered
          </span>

          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-destructive" />
            Failed
          </span>

          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-amber-500" />
            Skipped
          </span>
        </div>
      </div>

      {(failedParticipants > 0 ||
        skippedParticipants > 0) && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
          <p className="font-medium">
            Some participants were not registered
          </p>

          <p className="mt-1 text-muted-foreground">
            Review the validation results and import
            history before correcting and submitting
            the outstanding records in a new import.
            Do not resubmit participants who have
            already been registered.
          </p>
        </div>
      )}

      <div className="rounded-md bg-muted/40 p-3">
        <p className="text-xs text-muted-foreground">
          Import job reference
        </p>

        <p className="mt-1 break-all font-mono text-xs">
          {jobId}
        </p>
      </div>

      {importedParticipants > 0 && (
        <div className="space-y-3 border-t pt-4">
          <h4 className="font-medium">
            Next steps
          </h4>

          <p className="text-sm text-muted-foreground">
            Successfully registered participants
            have been assigned official registration
            IDs. Their available passport filename
            mappings have also been preserved.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/participants"
              className="inline-flex h-9 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
            >
              View participants
            </Link>

            {canUploadPhotos && (
              <Link
                href={`/photo-uploads?importJobId=${encodeURIComponent(jobId)}`}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Camera className="size-4" />
                Continue to passport uploads
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}