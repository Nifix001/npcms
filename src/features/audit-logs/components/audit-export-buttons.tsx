"use client";

import { useState } from "react";

import {
  Download,
  FileSpreadsheet,
  LoaderCircle,
} from "lucide-react";

import { toast } from "sonner";

import {
  AUDIT_EXPORT_ENDPOINT,
  AUDIT_EXPORT_LIMITS,
  type AuditExportFormat,
} from "../constants/audit-details.constants";

import type {
  AuditQuery,
} from "../types/audit-query.types";

interface AuditExportButtonsProps {

  query: AuditQuery;

  total: number;

}

export function AuditExportButtons({
  query,
  total,
}: AuditExportButtonsProps) {

  const [pending, setPending] =
    useState<AuditExportFormat | null>(null);

  const exceedsLimit =
    total > AUDIT_EXPORT_LIMITS.MAX_RECORDS;

  const disabled =
    pending !== null ||
    total === 0 ||
    exceedsLimit;

  async function download(
    format: AuditExportFormat
  ) {

    if (disabled) {
      return;
    }

    setPending(format);

    try {

      const response = await fetch(
        AUDIT_EXPORT_ENDPOINT,
        {

          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            query,
            format,
          }),

        }
      );

      if (!response.ok) {

        const result = await response
          .json()
          .catch(() => null);

        throw new Error(
          result?.error ??
          "Audit export failed."
        );

      }

      const blob = await response.blob();

      const url = URL.createObjectURL(blob);

      const disposition =
        response.headers.get(
          "Content-Disposition"
        );

      const filename =
        disposition?.match(
          /filename="([^"]+)"/
        )?.[1] ??
        `NPCMS-Audit-Logs.${format.toLowerCase()}`;

      const anchor =
        document.createElement("a");

      anchor.href = url;

      anchor.download = filename;

      document.body.appendChild(anchor);

      anchor.click();

      anchor.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

      toast.success(
        "Audit export generated."
      );

    } catch (error) {

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to export audit records."
      );

    } finally {

      setPending(null);

    }

  }

  const buttonClass =
    "inline-flex h-10 items-center gap-2 rounded-md " +
    "border px-4 text-sm font-medium hover:bg-muted " +
    "disabled:cursor-not-allowed disabled:opacity-50";

  return (

    <div className="space-y-2">

      <div className="flex flex-wrap gap-2">

        <button
          type="button"
          disabled={disabled}
          onClick={() => download("CSV")}
          className={buttonClass}
        >

          {pending === "CSV" ? (

            <LoaderCircle className="size-4 animate-spin" />

          ) : (

            <Download className="size-4" />

          )}

          Export CSV

        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => download("XLSX")}
          className={buttonClass}
        >

          {pending === "XLSX" ? (

            <LoaderCircle className="size-4 animate-spin" />

          ) : (

            <FileSpreadsheet className="size-4" />

          )}

          Export Excel

        </button>

      </div>

      {exceedsLimit && (

        <p className="text-xs text-muted-foreground">

          Refine your filters to 5,000 records
          or fewer before exporting.

        </p>

      )}

    </div>

  );

}