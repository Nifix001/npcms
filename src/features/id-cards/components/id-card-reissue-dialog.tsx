"use client";

import {
  useRef,
  useState,
} from "react";

import {
  RefreshCw,
  Loader2,
  AlertTriangle,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

import {
  ID_CARD_REPLACEMENT_REASONS,
  ID_CARD_LIFECYCLE_MESSAGES,
} from "../constants/id-card-lifecycle.constants";

import {
  useReissueParticipantIdCard,
} from "../hooks/use-id-card-lifecycle";

import type {
  IdCardLifecycleCard,
  IdCardReissuanceResult,
} from "../types/id-card-lifecycle.types";

interface IdCardReissueDialogProps {
  card: IdCardLifecycleCard;

  disabled?: boolean;

  onReissued?: (
    result: IdCardReissuanceResult
  ) => void;
}

export function IdCardReissueDialog(
  props: IdCardReissueDialogProps
) {
  return (
    <IdCardReissueDialogContent
      key={props.card.cardId}
      {...props}
    />
  );
}

function IdCardReissueDialogContent({
  card,
  disabled = false,
  onReissued,
}: IdCardReissueDialogProps) {
  const [open, setOpen] =
    useState(false);

  const [reason, setReason] =
    useState("");

  const [details, setDetails] =
    useState("");

  const [confirmed, setConfirmed] =
    useState(false);

  const requestIdRef =
    useRef<string | null>(null);

  const submittingRef =
    useRef(false);

  const mutation =
    useReissueParticipantIdCard();

  const selectedReason =
    ID_CARD_REPLACEMENT_REASONS.find(
      (item) =>
        item.value === reason
    );

  const combinedReason =
    selectedReason
      ? [
          selectedReason.label,
          details.trim(),
        ]
          .filter(Boolean)
          .join(": ")
      : "";

  const validReason =
    Boolean(selectedReason) &&

    combinedReason.length <= 500 &&

    (
      reason !== "OTHER" ||
      details.trim().length > 0
    );

  function resetForm() {
    setReason("");

    setDetails("");

    setConfirmed(false);

    requestIdRef.current = null;

    mutation.reset();
  }

  function handleOpenChange(
    nextOpen: boolean
  ) {
    if (submittingRef.current) {
      return;
    }

    if (!nextOpen) {
      resetForm();
    }

    setOpen(nextOpen);
  }

  async function handleReissue() {
    if (
      submittingRef.current ||
      !validReason ||
      !confirmed ||
      disabled
    ) {
      return;
    }

    submittingRef.current = true;

    requestIdRef.current ??=
      crypto.randomUUID();

    try {
      const result =
        await mutation.mutateAsync({
          cardId:
            card.cardId,

          requestId:
            requestIdRef.current,

          reason:
            combinedReason,
        });

      toast.success(
        result.reused
          ? ID_CARD_LIFECYCLE_MESSAGES
              .REUSED
          : ID_CARD_LIFECYCLE_MESSAGES
              .REISSUED
      );

      resetForm();

      setOpen(false);

      onReissued?.(result);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to replace ID card."
      );
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <>
      <Button
        variant="outline"
        disabled={
          disabled ||
          card.status === "SUPERSEDED"
        }
        onClick={() => setOpen(true)}
      >
        <RefreshCw className="mr-2 h-4 w-4" />

        Replace Card
      </Button>

      <Dialog
        open={open}
        onOpenChange={handleOpenChange}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Replace Participant ID Card
            </DialogTitle>

            <DialogDescription>
              Issue a new card with a new
              QR credential.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/40 p-4">
              <p className="text-xs text-muted-foreground">
                Current card
              </p>

              <p className="mt-1 break-all font-semibold">
                {card.cardNumber}
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Version {card.version}
                {" · "}
                {card.status}
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="replacement-reason"
                className="text-sm font-medium"
              >
                Replacement reason
              </label>

              <select
                id="replacement-reason"
                value={reason}
                disabled={mutation.isPending}
                onChange={(event) => {
                  setReason(
                    event.target.value
                  );

                  requestIdRef.current =
                    null;
                }}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">
                  Select a reason
                </option>

                {ID_CARD_REPLACEMENT_REASONS.map(
                  (item) => (
                    <option
                      key={item.value}
                      value={item.value}
                    >
                      {item.label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="replacement-details"
                className="text-sm font-medium"
              >
                Additional details
              </label>

              <textarea
                id="replacement-details"
                rows={4}
                maxLength={450}
                value={details}
                disabled={mutation.isPending}
                onChange={(event) => {
                  setDetails(
                    event.target.value
                  );

                  requestIdRef.current =
                    null;
                }}
                placeholder="Explain why a replacement is required."
                className="w-full resize-none rounded-md border bg-background p-3 text-sm"
              />

              <p className="text-right text-xs text-muted-foreground">
                {details.length}/450
              </p>
            </div>

            <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />

              <div>
                <p className="font-semibold">
                  Important
                </p>

                <p className="mt-1">
                  The previous card cannot
                  be reactivated. A new
                  card number and QR
                  credential will be
                  generated.
                </p>
              </div>
            </div>

            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={confirmed}
                disabled={mutation.isPending}
                onChange={(event) =>
                  setConfirmed(
                    event.target.checked
                  )
                }
                className="mt-1 h-4 w-4 accent-green-700"
              />

              <span>
                I understand that the
                previous card will remain
                invalid after replacement.
              </span>
            </label>

            {mutation.isError && (
              <p
                role="alert"
                className="text-sm text-destructive"
              >
                {mutation.error.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={mutation.isPending}
              onClick={() =>
                handleOpenChange(false)
              }
            >
              Cancel
            </Button>

            <Button
              disabled={
                !validReason ||
                !confirmed ||
                mutation.isPending ||
                disabled
              }
              onClick={handleReissue}
            >
              {mutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}

              Issue Replacement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}