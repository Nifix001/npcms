"use client";

import {
  useState,
} from "react";

import {
  UploadCloud,
  FileCheck,
  Loader2,
  Save,
  Lock,
} from "lucide-react";

import { toast } from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  Input,
} from "@/components/ui/input";

import {
  Checkbox,
} from "@/components/ui/checkbox";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  useAdmin,
} from "@/providers/admin-provider";

import {
  useNPCMSStore,
} from "@/stores/npcms-store";

import {
  validateDocument,
} from "../services/document-validator";

import {
  saveParticipantDocument,
} from "../services/save-participant-document";

import {
  DocumentPreview,
} from "./document-preview";

import {
  DOCUMENT_TYPE_LABELS,
  type DocumentType,
  type ValidatedDocument,
  type DocumentRecord,
} from "../types/document.types";

import type {
  Participant,
} from "@/features/participants/types/participant.types";

interface DocumentUploadProps {
  participant: Participant;
  type: DocumentType;

  onUploaded?: (
    document: DocumentRecord
  ) => void;
}

export function DocumentUpload({
  participant,
  type,
  onUploaded,
}: DocumentUploadProps) {
  const { admin } = useAdmin();

  const documents = useNPCMSStore(
    (state) => state.documents
  );

  const exemptions = useNPCMSStore(
    (state) => state.biometricExemptions
  );

  const [file, setFile] =
    useState<ValidatedDocument | null>(
      null
    );

  const [
    expectedReference,
    setExpectedReference,
  ] = useState("");

  const [replace, setReplace] =
    useState(false);

  const [processing, setProcessing] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const latestDocument = documents.find(
    (item) =>
      item.participantId ===
        participant.id &&
      item.type === type
  );

  const reference =
    type === "SIGNED_REGISTRATION_FORM"
      ? participant.signedForm
      : latestDocument?.reference ?? "";

  const locked =
    type ===
      "BIOMETRIC_EXEMPTION_EVIDENCE" &&
    exemptions.some(
      (item) =>
        item.participantId ===
          participant.id &&
        (
          item.status === "PENDING" ||
          item.status === "APPROVED"
        )
    );

  async function handleFile(
    selected?: File
  ) {
    if (
      !selected ||
      processing ||
      saving ||
      locked
    ) {
      return;
    }

    setFile(null);
    setReplace(false);
    setProcessing(true);

    try {
      const validated =
        await validateDocument(selected);

      setFile(validated);

      setExpectedReference(reference);

      toast.success(
        "Document validated successfully."
      );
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
    if (!file || saving || locked) {
      return;
    }

    setSaving(true);

    try {
      const document =
        await saveParticipantDocument(
          participant.id,
          type,
          file,
          admin,
          expectedReference,
          replace
        );

      toast.success(
        "Document uploaded successfully."
      );

      setFile(null);
      setReplace(false);

      onUploaded?.(document);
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

        <DocumentPreview
          reference={reference}
          participantId={participant.id}
          type={type}
        />

        {locked ? (
          <div className="flex items-start gap-3 rounded-lg bg-amber-500/10 p-4">
            <Lock className="size-5 shrink-0 text-amber-600" />

            <p className="text-sm">
              This evidence is locked because
              the participant has a pending or
              approved biometric exemption.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-4 rounded-xl border-2 border-dashed p-6 text-center">
              <UploadCloud className="mx-auto size-10 text-primary" />

              <p className="font-medium">
                Choose Document
              </p>

              <Input
                type="file"
                aria-label="Choose supporting document"
                accept=".pdf,.jpg,.jpeg,.png"
                disabled={
                  processing || saving
                }
                onChange={(event) => {
                  void handleFile(
                    event.target.files?.[0]
                  );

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
                    {(file.size / 1024).toFixed(1)}
                    {" KB"}
                  </p>
                </div>
              </div>
            )}

            {reference && file && (
              <div className="flex items-start gap-3 rounded-lg bg-amber-500/10 p-4">
                <Checkbox
                  checked={replace}
                  disabled={saving}
                  onCheckedChange={(value) =>
                    setReplace(value === true)
                  }
                  aria-label="Confirm document replacement"
                />

                <p className="text-sm">
                  Confirm replacement of the
                  existing document.

                  {type ===
                    "SIGNED_REGISTRATION_FORM" &&
                    " Participant verification will return to pending."}
                </p>
              </div>
            )}

            <Button
              className="w-full"
              disabled={
                !file ||
                processing ||
                saving ||
                (!!reference && !replace)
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
                  ? "Saving Document..."
                  : "Save Document"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
