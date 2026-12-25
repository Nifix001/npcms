"use client";

import {
  getSecureExportDownloadAction,
} from "../actions/secure-export.actions";

import type {
  SecureExportOptions,
  SecureExportResult,
} from "../types/secure-export.types";

import type {
  ExportConfiguration,
} from "../types/export-configuration.types";
import { toast } from "sonner";

export const EXPORT_HISTORY_UPDATED_EVENT =
  "npcms:export-history-updated";

function notifyHistoryUpdated() {
  window.dispatchEvent(
    new Event(
      EXPORT_HISTORY_UPDATED_EVENT
    )
  );
}

export async function requestSecureExport(
  configuration: ExportConfiguration,

  options: SecureExportOptions = {},

  requestId: string = crypto.randomUUID()
): Promise<SecureExportResult> {
  notifyHistoryUpdated();

  try {
    const response = await fetch(
      "/api/exports/generate",
      {
        method: "POST",

        credentials: "same-origin",

        cache: "no-store",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          requestId,
          configuration,
          options,
        }),
      }
    );

    const result =
      await response.json()
        .catch(() => null);

    if (
      !response.ok ||
      !result?.success
    ) {
      throw new Error(
        result?.error ??
          "Report generation failed. Check your export history."
      );
    }

    return result.data as SecureExportResult;
  } finally {
    notifyHistoryUpdated();
  }
}

export async function downloadStoredExport(
  jobId: string
): Promise<void> {
  const result =
    await getSecureExportDownloadAction({
      jobId,
    });

  if (!result.success) {
    throw new Error(result.error);
  }

  const anchor =
    document.createElement("a");

  anchor.href =
    result.data.url;

  anchor.download =
    result.data.fileName;

  anchor.referrerPolicy =
    "no-referrer";

  document.body.appendChild(anchor);

  try {
    anchor.click();
  } finally {
    anchor.remove();
  }
}

function setConfirmed(arg0: boolean) {
  throw new Error("Function not implemented.");
}
