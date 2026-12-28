"use client";

import {
  CreditCard,
  Loader2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  IssueIdCardDialog,
} from "./issue-id-card-dialog";

import {
  IdCardPreviewDialog,
} from "./id-card-preview-dialog";

import {
  IdCardEligibilityPanel,
} from "./id-card-eligibility-panel";

import {
  IdCardReissueDialog,
} from "./id-card-reissue-dialog";

import {
  IdCardRevokeDialog,
} from "./id-card-revoke-dialog";

import {
  IdCardLifecycleHistory,
  IdCardLifecycleStatus,
} from "./id-card-lifecycle-history";

import {
  useIdCardEligibility,
} from "../hooks/use-id-card-issuance";

import {
  useParticipantIdCardLifecycle,
} from "../hooks/use-id-card-lifecycle";

interface ParticipantIdCardManagementProps {
  participantId: string;

  participantName: string;

  scopeKey: string;

  canGenerate: boolean;
}

export function ParticipantIdCardManagement(
  props: ParticipantIdCardManagementProps
) {
  return (
    <ParticipantIdCardManagementContent
      key={`${props.scopeKey}:${props.participantId}`}
      {...props}
    />
  );
}

function ParticipantIdCardManagementContent({
  participantId,
  participantName,
  scopeKey,
  canGenerate,
}: ParticipantIdCardManagementProps) {
  const eligibilityQuery =
    useIdCardEligibility(
      scopeKey,
      participantId,
      true
    );

  const lifecycleQuery =
    useParticipantIdCardLifecycle(
      scopeKey,
      participantId
    );

  const lifecycle =
    lifecycleQuery.data;

  const eligibility =
    eligibilityQuery.data;

  const latestCard =
    lifecycle?.cards[0] ?? null;

  const activeCard =
    lifecycle?.cards.find(
      (card) =>
        card.status === "ACTIVE"
    ) ?? null;

  const isLoading =
    eligibilityQuery.isPending ||
    lifecycleQuery.isPending;

  const isError =
    eligibilityQuery.isError ||
    lifecycleQuery.isError;

  const refreshing =
    eligibilityQuery.isFetching ||
    lifecycleQuery.isFetching;

  const eligible =
    eligibility?.eligible === true;

  const canReplace =
    canGenerate &&
    eligible &&
    !refreshing &&
    !isError &&
    latestCard !== null &&
    latestCard.status !==
      "SUPERSEDED";

  const canPreview =
    canGenerate &&
    eligible &&
    !refreshing &&
    !isError &&
    activeCard !== null &&
    eligibility?.existingCardId ===
      activeCard.cardId;

  function refresh() {
    void Promise.all([
      eligibilityQuery.refetch(),

      lifecycleQuery.refetch(),
    ]);
  }

  return (
    <section className="space-y-6 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-muted p-2.5">
            <CreditCard className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Participant ID Card
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Manage issuance, replacement,
              revocation and card history.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={refreshing}
          onClick={refresh}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${
              refreshing
                ? "animate-spin"
                : ""
            }`}
          />

          Refresh
        </Button>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />

          Loading card information...
        </div>
      )}

      {isError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />

          <div>
            <p className="font-medium">
              Unable to load card information
            </p>

            <p className="mt-1">
              {
                eligibilityQuery.error
                  ?.message ??
                lifecycleQuery.error
                  ?.message ??
                "Please try again."
              }
            </p>
          </div>
        </div>
      )}

      {!isLoading &&
        !isError &&
        eligibility &&
        lifecycle && (
          <>
            <IdCardEligibilityPanel
              eligibility={eligibility}
            />

            {latestCard ? (
              <div className="space-y-4 rounded-xl border p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-semibold">
                    Latest ID Card
                  </h3>

                  <IdCardLifecycleStatus
                    status={
                      latestCard.status
                    }
                  />
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    Card number
                  </p>

                  <p className="mt-1 break-all text-lg font-semibold">
                    {
                      latestCard.cardNumber
                    }
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-muted-foreground">
                      Card version
                    </p>

                    <p className="mt-1 font-medium">
                      {String(
                        latestCard.version
                      ).padStart(2, "0")}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted-foreground">
                      Validity ends
                    </p>

                    <p className="mt-1 font-medium">
                      {new Intl.DateTimeFormat(
                        "en-NG",
                        {
                          dateStyle:
                            "medium",

                          timeStyle:
                            "short",

                          timeZone:
                            "Africa/Lagos",
                        }
                      ).format(
                        new Date(
                          latestCard.expiresAt
                        )
                      )}{" "}
                      WAT
                    </p>
                  </div>
                </div>

                {!eligible && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                    This participant does
                    not currently satisfy
                    all ID card eligibility
                    requirements. Card
                    issuance and replacement
                    are unavailable.
                  </div>
                )}

                {canGenerate && (
                  <div className="flex flex-wrap gap-2 border-t pt-4">
                    {canPreview &&
                      activeCard && (
                        <IdCardPreviewDialog
                          cardId={
                            activeCard.cardId
                          }
                        />
                      )}

                    <IdCardReissueDialog
                      card={latestCard}
                      disabled={!canReplace}
                      onReissued={refresh}
                    />

                    {activeCard && (
                      <IdCardRevokeDialog
                        key={
                          activeCard.cardId
                        }
                        card={activeCard}
                        onRevoked={refresh}
                      />
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed p-5">
                <p className="font-medium">
                  No ID card issued
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Issue the first card
                  when the participant
                  satisfies all eligibility
                  requirements.
                </p>

                {canGenerate && (
                  <div className="mt-4">
                    <IssueIdCardDialog
                      participantId={
                        participantId
                      }
                      participantName={
                        participantName
                      }
                      scopeKey={scopeKey}
                      canGenerate={
                        canGenerate
                      }
                      onIssued={refresh}
                    />
                  </div>
                )}
              </div>
            )}

            <IdCardLifecycleHistory
              lifecycle={lifecycle}
            />
          </>
        )}
    </section>
  );
}