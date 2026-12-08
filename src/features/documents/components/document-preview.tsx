"use client";

import {
  useState,
} from "react";

import {
  FileText,
  Download,
  Eye,
  Loader2,
  FileWarning,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import {
  useParticipantDocument,
} from "../hooks/use-participant-document";

import {
  DOCUMENT_TYPE_LABELS,
  type DocumentType,
} from "../types/document.types";

interface DocumentPreviewProps {
  reference: string;
  participantId: string;
  type: DocumentType;
}

export function DocumentPreview({
  reference,
  participantId,
  type,
}: DocumentPreviewProps) {
  const [open, setOpen] =
    useState(false);

  const {
    document,
    url,
    loading,
    error,
  } = useParticipantDocument(
    reference,
    participantId,
    type
  );

  const title =
    DOCUMENT_TYPE_LABELS[type];

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex items-start gap-3">
        <FileText className="size-7 shrink-0 text-primary" />

        <div className="min-w-0 flex-1">
          <h3 className="font-medium">
            {title}
          </h3>

          {loading ? (
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Loading document...
            </div>
          ) : document ? (
            <>
              <p className="mt-1 break-all text-sm">
                {document.fileName}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {(document.size / 1024).toFixed(1)}
                {" KB"}
              </p>
            </>
          ) : (
            <div className="mt-2 flex items-center gap-2 text-sm text-amber-600">
              <FileWarning className="size-4" />

              {error ||
                "No accessible document uploaded"}
            </div>
          )}
        </div>
      </div>

      {document && url && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOpen(true)}
          >
            <Eye className="mr-2 size-4" />
            Preview
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const link = globalThis.document.createElement("a");
              link.href = url;
              link.download = document.fileName;
              link.click();
            }}
          >
            <Download className="mr-2 size-4" />
            Download
          </Button>
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={setOpen}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {title}
            </DialogTitle>

            <DialogDescription>
              {document?.fileName}
            </DialogDescription>
          </DialogHeader>

          {url && document && (
            <div className="space-y-3">
              {document.contentType ===
              "application/pdf" ? (
                <div className="rounded-lg border bg-muted/30 p-8 text-center">
                  <FileText className="mx-auto mb-4 size-16 text-primary" />

                  <p className="font-medium">
                    PDF Document
                  </p>

                  <p className="mt-2 text-sm text-muted-foreground">
                    Open the document using your
                    browser&apos;s PDF viewer.
                  </p>

                  <Button
                    className="mt-4"
                    onClick={() =>
                      globalThis.open(
                        url,
                        "_blank",
                        "noopener,noreferrer"
                      )
                    }
                  >
                    Open PDF
                  </Button>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={url}
                  alt={title}
                  className="mx-auto max-h-[65vh] w-auto max-w-full rounded-lg object-contain"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
