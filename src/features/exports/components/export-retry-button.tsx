"use client";

import {
  useRef,
  useState,
} from "react";

import {
  RotateCcw,
  Loader2,
  AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import {
  getExportRetryConfigurationAction,
} from "../actions/export-retry.actions";

import {
  requestSecureExport,
  downloadStoredExport,
} from "../utils/secure-export-client";

import {
  EXPORT_REPORT_LABELS,
} from "../constants/export.constants";

import type {
  ExportReportType,
  ExportFileFormat,
} from "../types/export-job.types";

interface Props {
  jobId: string;
  reportType: ExportReportType;
  fileFormat: ExportFileFormat;
}

export function ExportRetryButton({
  jobId,
  reportType,
  fileFormat,
}: Props) {
  const [open, setOpen] =
    useState(false);

  const [isGenerating, setIsGenerating] =
    useState(false);

  const busyRef = useRef(false);

  async function handleRetry() {
    if (busyRef.current) {
      return;
    }

    busyRef.current = true;
    setIsGenerating(true);

    try {
      const result =
        await getExportRetryConfigurationAction({
          jobId,
        });

      if (!result.success) {
        throw new Error(result.error);
      }

      const generated =
        await requestSecureExport(
          result.data.configuration,
          result.data.options
        );

      toast.success(
        "Report regenerated successfully."
      );

      setOpen(false);

      try {
        await downloadStoredExport(
          generated.jobId
        );
      } catch {
        toast.info(
          "Report generated. Download it from Export History."
        );
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to regenerate report."
      );
    } finally {
      busyRef.current = false;
      setIsGenerating(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!busyRef.current) {
          setOpen(value);
        }
      }}
    >
      <DialogTrigger>
        <Button
          type="button"
          variant="outline"
          size="sm"
        >
          <RotateCcw className="mr-2 size-4" />

          Regenerate
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Regenerate Report
          </DialogTitle>

          <DialogDescription>
            Create a new report using the
            previous report configuration.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Report
              </span>

              <span className="text-right font-medium">
                {
                  EXPORT_REPORT_LABELS[
                    reportType
                  ]
                }
              </span>
            </div>

            <div className="flex justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Format
              </span>

              <span className="font-medium">
                {fileFormat}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />

            <p className="text-xs leading-relaxed text-amber-700 dark:text-amber-400">
              The new report will contain current
              database records. The previous report
              and its history will remain unchanged.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isGenerating}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>

          <Button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleRetry()}
          >
            {isGenerating ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <RotateCcw className="mr-2 size-4" />
            )}

            {isGenerating
              ? "Regenerating..."
              : "Regenerate Report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}