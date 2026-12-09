"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  UploadCloud,
  FileCheck,
  Loader2,
  Save,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { useAdmin } from "@/providers/admin-provider";

import { validateDocument } from "../services/document-validator";
import { uploadParticipantDocument } from "../services/participant-document-upload";
import { createSupabaseDocumentReference } from "../services/document-reference";

import {
  DOCUMENT_TYPE_LABELS,
  type DocumentType,
  type ValidatedDocument,
} from "../types/document.types";

import { DocumentPreview } from "./document-preview";

interface DocumentUploadProps {
  participantId: string;
  type: DocumentType;
  currentDocumentId?: string | null;
  evidenceCount?: number;
  onUploaded?: (reference: string) => void;
}

export function DocumentUpload({
  participantId,
  type,
  currentDocumentId = null,
  evidenceCount,
  onUploaded,
}: DocumentUploadProps) {
  const { admin } = useAdmin();
  const queryClient = useQueryClient();

  const [file, setFile] =
    useState<ValidatedDocument | null>(null);

  const [expectedCurrentDocumentId, setExpectedCurrentDocumentId] =
    useState<string | null>(null);

  const [replace, setReplace] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);

  const isSignedForm =
    type === "SIGNED_REGISTRATION_FORM";

  const reference =
    isSignedForm && currentDocumentId
      ? createSupabaseDocumentReference(currentDocumentId)
      : "";

  async function handleFile(selected?: File) {
    if (!selected || processing || saving) return;

    setFile(null);
    setReplace(false);
    setProcessing(true);

    try {
      const validated = await validateDocument(selected);

      setFile(validated);

      // Capture the current document ID at selection time.
      // The database checks it again during finalization.
      setExpectedCurrentDocumentId(currentDocumentId);

      toast.success("Document validated successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Invalid document."
      );
    } finally {
      setProcessing(false);
    }
  }

  async function handleSave() {
    if (!file || saving) return;

    if (
      isSignedForm &&
      expectedCurrentDocumentId &&
      !replace
    ) {
      toast.error("Confirm replacement of the existing form.");
      return;
    }

    setSaving(true);

    try {
      const result = await uploadParticipantDocument({
        participantId,
        type,
        fileName: file.fileName,
        contentType: file.contentType,
        blob: file.blob,
        ...(isSignedForm && expectedCurrentDocumentId
          ? {
              expectedCurrentDocumentId:
                expectedCurrentDocumentId,
            }
          : {}),
      });

      onUploaded?.(result.reference);

      toast.success(
        isSignedForm
          ? "Signed registration form uploaded successfully."
          : "Exemption evidence uploaded successfully."
      );

      setFile(null);
      setReplace(false);
      setExpectedCurrentDocumentId(null);

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "document-management-participants",
            admin.id,
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: [
            "document-management-summary",
            admin.id,
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: [
            "document-management-participant",
            admin.id,
            participantId,
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: [
            "participant-document-history",
            admin.id,
            participantId,
          ],
        }),
      ]);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to upload document."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="shadow-none">
      <CardContent className="space-y-5 p-5">
        <div>
          <h2 className="text-lg font-semibold">
            {DOCUMENT_TYPE_LABELS[type]}
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Upload a supporting PDF or image.
          </p>
        </div>

        {isSignedForm ? (
          <DocumentPreview
            reference={reference}
            participantId={participantId}
            type={type}
          />
        ) : (
          <div className="rounded-lg border bg-muted/30 p-4">
            {evidenceCount !== undefined && (
              <p className="text-sm font-medium">
                {evidenceCount} current evidence file(s)
              </p>
            )}

            <p className="text-sm text-muted-foreground">
              Multiple supporting files are allowed. New uploads
              will not replace existing evidence.
            </p>
          </div>
        )}

        <div className="space-y-4 rounded-xl border-2 border-dashed p-6 text-center">
          <UploadCloud className="mx-auto size-10 text-primary" />

          <p className="font-medium">
            Choose Document
          </p>

          <Input
            type="file"
            aria-label="Choose supporting document"
            accept=".pdf,.jpg,.jpeg,.png"
            disabled={processing || saving}
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />

          <p className="text-xs text-muted-foreground">
            PDF, JPG or PNG. Maximum 10 MB.
          </p>
        </div>

        {file && (
          <div className="flex items-center gap-3 rounded-lg border p-3">
            <FileCheck className="size-6 shrink-0 text-emerald-600" />

            <div className="min-w-0">
              <p className="break-all text-sm font-medium">
                {file.fileName}
              </p>

              <p className="text-xs text-muted-foreground">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
        )}

        {isSignedForm && expectedCurrentDocumentId && file && (
          <div className="flex items-start gap-3 rounded-lg bg-amber-500/10 p-4">
            <Checkbox
              checked={replace}
              disabled={saving}
              onCheckedChange={(value) =>
                setReplace(value === true)
              }
              aria-label="Confirm signed form replacement"
            />

            <p className="text-sm">
              Confirm replacement of the existing signed
              registration form. The previous version will
              remain in document history.
            </p>
          </div>
        )}

        <Button
          className="w-full"
          disabled={
            !file ||
            processing ||
            saving ||
            (
              isSignedForm &&
              !!expectedCurrentDocumentId &&
              !replace
            )
          }
          onClick={handleSave}
        >
          {processing || saving ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Save className="mr-2 size-4" />
          )}

          {processing
            ? "Validating Document..."
            : saving
              ? "Uploading to Secure Storage..."
              : "Save Document"}
        </Button>
      </CardContent>
    </Card>
  );
}
