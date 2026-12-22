"use client";

import { useState } from "react";

import {
  AlertTriangle,
  Loader2,
  UserPlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type {
  ImportValidationRunResult,
} from "../types/import-validation-run.types";

import {
  BULK_REGISTRATION_LIMITS,
} from "../constants/bulk-registration.constants";

interface BulkRegistrationConfirmationProps {
  validation: ImportValidationRunResult;
  isRegistering: boolean;
  disabled?: boolean;
  onConfirm: () => void;
}

export function BulkRegistrationConfirmation({
  validation,
  isRegistering,
  disabled = false,
  onConfirm,
}: BulkRegistrationConfirmationProps) {
  const [confirmed, setConfirmed] = useState(false);

  const { summary } = validation;

  const ready = summary.readyParticipants;

  const excluded =
    summary.totalParticipants - ready;

  const exceedsLimit =
    ready >
    BULK_REGISTRATION_LIMITS
      .MAX_PARTICIPANTS_PER_TRANSACTION;

  const canRegister =
    validation.jobStatus === "READY" &&
    summary.canProceedToRegistration &&
    ready > 0 &&
    !exceedsLimit &&
    !disabled;

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div>
        <h3 className="flex items-center gap-2 font-semibold">
          <UserPlus className="size-5" />
          Confirm bulk registration
        </h3>

        <p className="mt-1 text-sm text-muted-foreground">
          Review the eligible participants before
          creating their official registration records.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">
            Eligible participants
          </p>

          <p className="mt-1 text-2xl font-semibold text-green-600 dark:text-green-400">
            {ready}
          </p>
        </div>

        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">
            Excluded participants
          </p>

          <p className="mt-1 text-2xl font-semibold">
            {excluded}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
        <AlertTriangle className="size-5 shrink-0 text-amber-600" />

        <div className="space-y-1 text-sm">
          <p className="font-medium">
            Registration creates official records
          </p>

          <p className="text-muted-foreground">
            The server will revalidate eligible
            participants and generate their official
            registration IDs. Invalid, duplicate and
            manual-review records will not be
            automatically registered.
          </p>
        </div>
      </div>

      {exceedsLimit && (
        <p role="alert" className="text-sm text-destructive">
          This import exceeds the current transaction
          limit of{" "}
          {
            BULK_REGISTRATION_LIMITS
              .MAX_PARTICIPANTS_PER_TRANSACTION
          }{" "}
          eligible participants. Split the spreadsheet
          into smaller files and validate again.
        </p>
      )}

      {!canRegister && !exceedsLimit && (
        <p className="text-sm text-muted-foreground">
          Registration is currently unavailable
          for this import.
        </p>
      )}

      <label className="flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm">
        <input
          type="checkbox"
          checked={confirmed}
          disabled={!canRegister || isRegistering}
          onChange={(event) =>
            setConfirmed(event.target.checked)
          }
          className="mt-1 size-4 accent-primary"
        />

        <span>
          I have reviewed the validation results
          and authorize the registration of eligible
          participants.
        </span>
      </label>

      <Button
        type="button"
        className="w-full sm:w-auto"
        disabled={
          !canRegister ||
          !confirmed ||
          isRegistering
        }
        onClick={onConfirm}
      >
        {isRegistering ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Registering participants...
          </>
        ) : (
          <>
            <UserPlus className="mr-2 size-4" />
            Register {ready} participants
          </>
        )}
      </Button>

      {isRegistering && (
        <p
          role="status"
          className="text-xs text-muted-foreground"
        >
          Keep this page open while registration
          completes. Do not upload another spreadsheet
          or change the selected state.
        </p>
      )}
    </section>
  );
}