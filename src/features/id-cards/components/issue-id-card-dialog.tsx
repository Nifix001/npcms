"use client";

import {
  useRef,
  useState,
} from "react";

import {
  CreditCard,
  Loader2,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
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
  useIdCardEligibility,
  useIssueParticipantIdCard,
} from "../hooks/use-id-card-issuance";

import {
  IdCardEligibilityPanel,
} from "./id-card-eligibility-panel";

import {
  ID_CARD_ISSUANCE_MESSAGES,
} from "../constants/id-card-issuance.constants";

import type {
  IdCardIssuanceResult,
} from "../types/id-card-issuance.types";

interface IssueIdCardDialogProps {
  participantId: string;

  participantName: string;

  scopeKey: string;

  canGenerate: boolean;

  onIssued?: (
    result: IdCardIssuanceResult
  ) => void;
}

export function IssueIdCardDialog(
  props: IssueIdCardDialogProps
) {
  return (
    <IssueIdCardDialogContent
      key={`${props.scopeKey}:${props.participantId}`}
      {...props}
    />
  );
}

function IssueIdCardDialogContent({
  participantId,
  participantName,
  scopeKey,
  canGenerate,
  onIssued,
}: IssueIdCardDialogProps) {
  const [open, setOpen] =
    useState(false);

  const [confirmed, setConfirmed] =
    useState(false);

  const [result, setResult] =
    useState<IdCardIssuanceResult | null>(
      null
    );

  const [submissionError, setSubmissionError] =
    useState<string | null>(null);

  const requestIdRef =
    useRef<string | null>(null);

  const submittingRef =
    useRef(false);

  const eligibilityQuery =
    useIdCardEligibility(
      scopeKey,
      participantId,
      open && canGenerate
    );

  const issueMutation =
    useIssueParticipantIdCard(scopeKey);

  const eligibility =
    eligibilityQuery.data;

  const busy =
    issueMutation.isPending;

  function handleOpenChange(
    nextOpen: boolean
  ) {
    if (
      submittingRef.current ||
      busy
    ) {
      return;
    }

    setOpen(nextOpen);

    if (!nextOpen) {
      setConfirmed(false);

      setResult(null);

      setSubmissionError(null);

      issueMutation.reset();
    }
  }

  async function handleIssue() {
    if (
      !canGenerate ||
      !confirmed ||
      !eligibility?.eligible ||
      eligibilityQuery.isFetching ||
      submittingRef.current
    ) {
      return;
    }

    submittingRef.current = true;

    setSubmissionError(null);

    if (!requestIdRef.current) {
      requestIdRef.current =
        crypto.randomUUID();
    }

    let issuedCard: IdCardIssuanceResult;

    try {
      issuedCard =
        await issueMutation.mutateAsync({
          participantId,

          requestId:
            requestIdRef.current,
        });

      setResult(issuedCard);

      requestIdRef.current = null;

      toast.success(
        issuedCard.reused
          ? ID_CARD_ISSUANCE_MESSAGES.EXISTING
          : ID_CARD_ISSUANCE_MESSAGES.SUCCESS
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "ID card issuance could not be completed.";

      setSubmissionError(message);

      toast.error(message);

      void eligibilityQuery.refetch();

      return;
    } finally {
      submittingRef.current = false;
    }

    onIssued?.(issuedCard);
  }

  if (!canGenerate) {
    return null;
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
          />
        }
      >
        <CreditCard className="mr-2 h-4 w-4" />

        Issue ID Card
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {result
              ? "ID card ready"
              : "Issue participant ID card"}
          </DialogTitle>

          <DialogDescription>
            {participantName}
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-5 text-center dark:border-green-900 dark:bg-green-950/30">
              <CheckCircle2 className="h-10 w-10 text-green-600" />

              <h3 className="font-semibold">
                {result.reused
                  ? "Existing card retrieved"
                  : "ID card issued successfully"}
              </h3>

              <p className="text-sm text-muted-foreground">
                The official ID card and secure
                QR credential are ready.
              </p>
            </div>

            <div className="space-y-3 rounded-lg border p-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Card number
                </p>

                <p className="break-all font-mono text-sm font-semibold">
                  {result.cardNumber}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Card version
                </p>

                <p className="text-sm font-medium">
                  Version {result.version}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">
                  Valid until
                </p>

                <p className="text-sm font-medium">
                  {new Intl.DateTimeFormat(
                    "en-GB",
                    {
                      dateStyle: "long",

                      timeStyle: "short",

                      timeZone:
                        "Africa/Lagos",
                    }
                  ).format(
                    new Date(result.expiresAt)
                  )}{" "}
                  WAT
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                onClick={() =>
                  handleOpenChange(false)
                }
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <>
            {eligibilityQuery.isPending && (
              <div className="flex items-center justify-center gap-2 py-12">
                <Loader2 className="h-5 w-5 animate-spin" />

                <p className="text-sm text-muted-foreground">
                  Checking eligibility...
                </p>
              </div>
            )}

            {eligibilityQuery.isError && (
              <div className="space-y-3 rounded-lg border p-4">
                <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-5 w-5" />

                  <p className="text-sm">
                    {
                      eligibilityQuery.error
                        .message
                    }
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void eligibilityQuery.refetch();
                  }}
                  disabled={
                    eligibilityQuery.isFetching
                  }
                >
                  <RefreshCw className="mr-2 h-4 w-4" />

                  Retry
                </Button>
              </div>
            )}

            {eligibility &&
              !eligibilityQuery.isError && (
                <>
                  <IdCardEligibilityPanel
                    eligibility={eligibility}
                  />

                  {eligibility.eligible && (
                    <label className="flex items-start gap-3 rounded-lg border p-3">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        disabled={busy}
                        onChange={(event) =>
                          setConfirmed(
                            event.target.checked
                          )
                        }
                        className="mt-1 h-4 w-4 accent-green-600"
                      />

                      <span className="text-sm">
                        I confirm that I want
                        to issue or retrieve the
                        official ID card for
                        this participant.
                      </span>
                    </label>
                  )}
                </>
              )}

            {submissionError && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
              >
                {submissionError}
              </p>
            )}

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  handleOpenChange(false)
                }
              >
                Cancel
              </Button>

              <Button
                disabled={
                  busy ||
                  !confirmed ||
                  !eligibility?.eligible ||
                  eligibilityQuery.isFetching ||
                  eligibilityQuery.isError
                }
                onClick={() => {
                  void handleIssue();
                }}
              >
                {busy ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="mr-2 h-4 w-4" />
                )}

                {busy
                  ? "Processing..."
                  : eligibility?.existingCardId
                    ? "Retrieve Existing Card"
                    : "Issue ID Card"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}