"use client";

import {
  useRef,
  useState,
} from "react";

import { useQueryClient } from "@tanstack/react-query";

import { AlertCircle } from "lucide-react";

import { useAdmin } from "@/providers/admin-provider";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  hasPermission,
} from "@/features/authorization/utils/permissions";

import {
  importJobKeys,
} from "@/features/bulk-management/hooks/use-import-jobs";

import {
  executeBulkRegistrationAction,
} from "../actions/bulk-registration.actions";

import {
  BULK_REGISTRATION_LIMITS,
} from "../constants/bulk-registration.constants";

import type {
  ImportValidationRunInput,
} from "../schemas/import-validation-run.schema";

import type {
  ImportValidationRunResult,
} from "../types/import-validation-run.types";

import type {
  BulkRegistrationResult,
  BulkRegistrationRequest,
} from "../types/bulk-registration.types";

import {
  BulkRegistrationConfirmation,
} from "./bulk-registration-confirmation";

import {
  BulkRegistrationResults,
} from "./bulk-registration-results";

interface BulkRegistrationPanelProps {
  validation: ImportValidationRunResult;

  input: ImportValidationRunInput;

  disabled?: boolean;

  onBusyChange: (busy: boolean) => void;

  onComplete: (result: BulkRegistrationResult) => void;
}

export function BulkRegistrationPanel({
  validation,
  input,
  disabled = false,
  onBusyChange,
  onComplete,
}: BulkRegistrationPanelProps) {
  const { admin } = useAdmin();

  const queryClient = useQueryClient();

  const busyRef = useRef(false);

  const [isRegistering, setIsRegistering] =
    useState(false);

  const [result, setResult] =
    useState<BulkRegistrationResult | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const canRegister =
    hasPermission(
      admin.role,
      PERMISSIONS.IMPORTS_CREATE
    ) &&
    hasPermission(
      admin.role,
      PERMISSIONS.PARTICIPANTS_CREATE
    );

  const canUploadPhotos = hasPermission(
    admin.role,
    PERMISSIONS.PHOTOS_UPLOAD
  );

  async function handleRegistration() {
    if (
      busyRef.current ||
      disabled ||
      !canRegister ||
      result ||
      validation.jobStatus !== "READY" ||
      !validation.summary.canProceedToRegistration ||
      validation.summary.readyParticipants === 0
    ) {
      return;
    }

    setError(null);

    if (
      validation.stateId !== input.registration.stateId ||
      validation.editionId !== input.registration.editionId ||
      validation.summary.totalParticipants !==
        input.registration.participants.length
    ) {
      setError(
        "The registration context has changed. Validate the spreadsheet again."
      );

      return;
    }

    if (
      validation.summary.readyParticipants >
      BULK_REGISTRATION_LIMITS
        .MAX_PARTICIPANTS_PER_TRANSACTION
    ) {
      setError(
        "This import exceeds the current registration transaction limit."
      );

      return;
    }

    const request: BulkRegistrationRequest = {
      jobId: validation.jobId,
      input,
    };

    const serialized = JSON.stringify(request);

    const requestBytes = new TextEncoder().encode(
      JSON.stringify(serialized)
    ).byteLength;

    if (
      requestBytes >
      BULK_REGISTRATION_LIMITS.MAX_REQUEST_BYTES
    ) {
      setError(
        "The registration request is too large. Split the spreadsheet into smaller batches."
      );

      return;
    }

    busyRef.current = true;

    setIsRegistering(true);

    onBusyChange(true);

    try {
      const response =
        await executeBulkRegistrationAction(
          serialized
        );

      if (!response.success) {
        setError(response.error);

        return;
      }

      if (
        response.data.jobId !== validation.jobId ||
        response.data.totalParticipants !==
          validation.summary.totalParticipants
      ) {
        setError(
          "Registration results could not be confirmed. Review the import history before retrying."
        );

        return;
      }

      setResult(response.data);

      onComplete(response.data);
    } catch {
      setError(
        "The registration response could not be confirmed. Check the import history. Retrying this same job is safe, but do not create a new import until its status is known."
      );
    } finally {
      busyRef.current = false;

      setIsRegistering(false);

      onBusyChange(false);

      void queryClient.invalidateQueries({
        queryKey: importJobKeys.all(admin.id),
      });

      // Refresh participant and dashboard queries
      // after the registration attempt.
      void queryClient.invalidateQueries();
    }
  }

  if (result) {
    return (
      <BulkRegistrationResults
        result={result}
        canUploadPhotos={canUploadPhotos}
      />
    );
  }

  if (!canRegister) {
    return (
      <div className="rounded-lg border p-3 text-sm text-muted-foreground">
        You do not have permission to execute
        bulk participant registration.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
        >
          <AlertCircle className="size-5 shrink-0" />

          <div className="space-y-1">
            <p>{error}</p>

            <p className="text-xs">
              Review the import history before
              starting another import.
            </p>
          </div>
        </div>
      )}

      <BulkRegistrationConfirmation
        validation={validation}
        isRegistering={isRegistering}
        disabled={disabled}
        onConfirm={() => void handleRegistration()}
      />
    </div>
  );
}