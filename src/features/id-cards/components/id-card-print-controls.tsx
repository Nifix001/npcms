"use client";

import {
  useRef,
  useState,
} from "react";

import {
  Download,
  Printer,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { toast } from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  ID_CARD_PRINT_FORMATS,
  ID_CARD_PRINT_FORMAT_LABELS,
  ID_CARD_PRINT_CONFIG,
} from "../constants/id-card-print.constants";

import {
  createIdCardPdfFileName,
} from "../utils/id-card-print-layout";

import type {
  IdCardPrintFormat,
} from "../types/id-card-print.types";

interface IdCardPrintControlsProps {
  cardId: string;

  cardNumber: string;
}

type PrintOperation =
  | "DOWNLOAD"
  | "PRINT";

export function IdCardPrintControls({
  cardId,
  cardNumber,
}: IdCardPrintControlsProps) {
  const [format, setFormat] =
    useState<IdCardPrintFormat>(
      "CR80"
    );

  const [operation, setOperation] =
    useState<PrintOperation | null>(
      null
    );

  const [error, setError] =
    useState<string | null>(null);

  const busyRef = useRef(false);

  const busy = operation !== null;

  async function handleGenerate(
    requestedOperation: PrintOperation
  ) {
    if (busyRef.current) return;

    let printWindow: Window | null =
      null;

    let objectUrl: string | null =
      null;

    // Open the window directly from
    // the user interaction to avoid
    // popup blockers after an await.

    if (
      requestedOperation === "PRINT"
    ) {
      printWindow = window.open(
        "about:blank",
        "_blank"
      );

      if (!printWindow) {
        toast.error(
          "Allow popups or use Download PDF."
        );

        return;
      }

      printWindow.opener = null;

      printWindow.document.title =
        "Preparing NPCMS ID Card";

      printWindow.document.body.textContent =
        "Preparing secure ID card PDF...";
    }

    busyRef.current = true;

    setOperation(requestedOperation);

    setError(null);

    try {
      const response = await fetch(
        ID_CARD_PRINT_CONFIG.ENDPOINT,
        {
          method: "POST",

          credentials: "same-origin",

          cache: "no-store",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            cardId,
            format,
          }),
        }
      );

      if (!response.ok) {
        const result = await response
          .json()
          .catch(() => null);

        throw new Error(
          typeof result?.error ===
            "string"
            ? result.error
            : "Card PDF generation failed."
        );
      }

      if (
        !response.headers
          .get("content-type")
          ?.startsWith(
            "application/pdf"
          )
      ) {
        throw new Error(
          "Invalid PDF response."
        );
      }

      const blob =
        await response.blob();

      if (
        blob.size === 0 ||
        blob.size >
          ID_CARD_PRINT_CONFIG.MAX_PDF_BYTES
      ) {
        throw new Error(
          "Invalid PDF file size."
        );
      }

      objectUrl =
        URL.createObjectURL(blob);

      if (
        requestedOperation ===
        "DOWNLOAD"
      ) {
        const anchor =
          document.createElement("a");

        anchor.href = objectUrl;

        anchor.download =
          createIdCardPdfFileName(
            cardNumber,
            format
          );

        document.body.appendChild(
          anchor
        );

        anchor.click();

        anchor.remove();

        const downloadUrl = objectUrl;

        window.setTimeout(() => {
          URL.revokeObjectURL(
            downloadUrl
          );
        }, 60_000);

        objectUrl = null;

        toast.success(
          "ID card PDF prepared for download."
        );
      } else {
        if (
          !printWindow ||
          printWindow.closed
        ) {
          throw new Error(
            "The print window was closed."
          );
        }

        printWindow.location.replace(
          objectUrl
        );

        const printUrl = objectUrl;

        const viewer = printWindow;

        // Release the temporary URL
        // when the PDF viewer closes.

        const cleanup =
          window.setInterval(() => {
            if (viewer.closed) {
              URL.revokeObjectURL(
                printUrl
              );

              window.clearInterval(
                cleanup
              );
            }
          }, 2000);

        // Bound the lifetime of the URL.

        window.setTimeout(() => {
          URL.revokeObjectURL(
            printUrl
          );

          window.clearInterval(
            cleanup
          );
        }, 30 * 60_000);

        objectUrl = null;

        toast.success(
          "PDF opened. Use the viewer's print button."
        );
      }
    } catch (cause) {
      if (
        printWindow &&
        !printWindow.closed
      ) {
        printWindow.close();
      }

      const message =
        cause instanceof Error
          ? cause.message
          : "Card generation failed.";

      setError(message);

      toast.error(message);
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(
          objectUrl
        );
      }

      busyRef.current = false;

      setOperation(null);
    }
  }

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div>
        <h3 className="font-semibold">
          Print participant ID card
        </h3>

        <p className="text-sm text-muted-foreground">
          Choose the appropriate format
          for your printer.
        </p>
      </div>

      <fieldset
        disabled={busy}
        className="space-y-2"
      >
        <legend className="sr-only">
          PDF print format
        </legend>

        {ID_CARD_PRINT_FORMATS.map(
          (item) => (
            <label
              key={item}
              className="flex cursor-pointer items-start gap-3 rounded-lg border p-3"
            >
              <input
                type="radio"
                name={`print-format-${cardId}`}
                value={item}
                checked={format === item}
                onChange={() =>
                  setFormat(item)
                }
                className="mt-1 accent-green-600"
              />

              <div>
                <p className="text-sm font-medium">
                  {
                    ID_CARD_PRINT_FORMAT_LABELS[
                      item
                    ]
                  }
                </p>

                <p className="text-xs text-muted-foreground">
                  {item === "CR80"
                    ? "Two actual-size card pages"
                    : "Front and back with cutting guides"}
                </p>
              </div>
            </label>
          )
        )}
      </fieldset>

      <div className="space-y-2 rounded-lg bg-muted/50 p-3 text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground">
            Paper size
          </span>

          <span className="font-medium">
            {format === "CR80"
              ? "85.6 × 53.98 mm"
              : "210 × 297 mm"}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground">
            PDF pages
          </span>

          <span className="font-medium">
            {format === "CR80"
              ? 2
              : 1}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground">
            Print scale
          </span>

          <span className="font-medium">
            100% actual size
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />

          {error}
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            void handleGenerate(
              "DOWNLOAD"
            );
          }}
        >
          {operation ===
          "DOWNLOAD" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}

          Download PDF
        </Button>

        <Button
          disabled={busy}
          onClick={() => {
            void handleGenerate(
              "PRINT"
            );
          }}
        >
          {operation === "PRINT" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Printer className="mr-2 h-4 w-4" />
          )}

          Open for printing
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Downloading or printing does not
        create a new card. Always verify
        card validity before official use.
      </p>
    </div>
  );
}