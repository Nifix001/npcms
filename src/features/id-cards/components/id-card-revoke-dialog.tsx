"use client";

import {
  useRef,
  useState,
} from "react";

import {
  ShieldX,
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
  ID_CARD_REVOCATION_REASONS,
  ID_CARD_LIFECYCLE_MESSAGES,
} from "../constants/id-card-lifecycle.constants";

import {
  useRevokeParticipantIdCard,
} from "../hooks/use-id-card-lifecycle";

import type {
  IdCardLifecycleCard,
} from "../types/id-card-lifecycle.types";

interface IdCardRevokeDialogProps {
  card: IdCardLifecycleCard;

  onRevoked?: () => void;
}

export function IdCardRevokeDialog({
  card,
  onRevoked,
}: IdCardRevokeDialogProps) {
  const [open, setOpen] =
    useState(false);

  const [reason, setReason] =
    useState("");

  const [details, setDetails] =
    useState("");

  const [confirmed, setConfirmed] =
    useState(false);

  const submittingRef =
    useRef(false);

  const mutation =
    useRevokeParticipantIdCard();

  const selectedReason =
    ID_CARD_REVOCATION_REASONS.find(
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

  function handleOpenChange(
    nextOpen: boolean
  ) {
    if (submittingRef.current) {
      return;
    }

    setOpen(nextOpen);

    if (!nextOpen) {
      setReason("");

      setDetails("");

      setConfirmed(false);

      mutation.reset();
    }
  }

  async function handleRevoke() {
    if (
      submittingRef.current ||
      !validReason ||
      !confirmed ||
      card.status !== "ACTIVE"
    ) {
      return;
    }

    submittingRef.current = true;

    try {
      const result =
        await mutation.mutateAsync({
          cardId:
            card.cardId,

          reason:
            combinedReason,
        });

      toast.success(
        result.status === "EXPIRED"
          ? ID_CARD_LIFECYCLE_MESSAGES
              .EXPIRED
          : ID_CARD_LIFECYCLE_MESSAGES
              .REVOKED
      );

      setOpen(false);

      setReason("");

      setDetails("");

      setConfirmed(false);

      mutation.reset();

      onRevoked?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to revoke ID card."
      );
    } finally {
      submittingRef.current = false;
    }
  }

  if (card.status !== "ACTIVE") {
    return null;
  }

  return (
    <>
      <Button
        variant="outline"
        className="border-red-200 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
        onClick={() => setOpen(true)}
      >
        <ShieldX className="mr-2 h-4 w-4" />

        Revoke Card
      </Button>

      <Dialog
        open={open}
        onOpenChange={handleOpenChange}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Revoke Participant ID Card
            </DialogTitle>

            <DialogDescription>
              Permanently invalidate this
              card and its QR credential.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/40 p-4">
              <p className="text-xs text-muted-foreground">
                Card number
              </p>

              <p className="mt-1 break-all font-semibold">
                {card.cardNumber}
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="revocation-reason"
                className="text-sm font-medium"
              >
                Revocation reason
              </label>

              <select
                id="revocation-reason"
                value={reason}
                disabled={mutation.isPending}
                onChange={(event) =>
                  setReason(
                    event.target.value
                  )
                }
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">
                  Select a reason
                </option>

                {ID_CARD_REVOCATION_REASONS.map(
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
                htmlFor="revocation-details"
                className="text-sm font-medium"
              >
                Additional details
              </label>

              <textarea
                id="revocation-details"
                rows={4}
                maxLength={450}
                value={details}
                disabled={mutation.isPending}
                onChange={(event) =>
                  setDetails(
                    event.target.value
                  )
                }
                className="w-full resize-none rounded-md border bg-background p-3 text-sm"
                placeholder="Provide additional context."
              />
            </div>

            <div className="flex gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />

              <p>
                This action cannot be
                reversed. The participant
                will require a replacement
                card before using an
                active ID card again.
              </p>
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
                className="mt-1 h-4 w-4 accent-red-700"
              />

              <span>
                I confirm that this ID card
                should be permanently
                invalidated.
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
              variant="destructive"
              disabled={
                !confirmed ||
                !validReason ||
                mutation.isPending
              }
              onClick={handleRevoke}
            >
              {mutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}

              Revoke Card
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}