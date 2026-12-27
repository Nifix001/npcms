"use client";

import {
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Fingerprint,
} from "lucide-react";

import {
  ID_CARD_ELIGIBILITY_CHECKS,
  ID_CARD_ELIGIBILITY_LABELS,
  ID_CARD_ELIGIBILITY_MESSAGES,
} from "../constants/id-card-issuance.constants";

import type {
  IdCardEligibility,
} from "../types/id-card-issuance.types";

interface IdCardEligibilityPanelProps {
  eligibility: IdCardEligibility;
}

export function IdCardEligibilityPanel({
  eligibility,
}: IdCardEligibilityPanelProps) {
  const completed =
    ID_CARD_ELIGIBILITY_CHECKS.filter(
      (check) => eligibility.checks[check]
    ).length;

  const total =
    ID_CARD_ELIGIBILITY_CHECKS.length;

  const percentage = Math.round(
    (completed / total) * 100
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">
            Participant eligibility
          </h3>

          <p className="text-sm text-muted-foreground">
            {completed} of {total} requirements satisfied
          </p>
        </div>

        <span
          className={
            eligibility.eligible
              ? "rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-950 dark:text-green-300"
              : "rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300"
          }
        >
          {eligibility.eligible
            ? "Eligible"
            : "Not eligible"}
        </span>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Eligibility requirements"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-green-600 transition-all duration-300"
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>

      <div className="divide-y rounded-lg border">
        {ID_CARD_ELIGIBILITY_CHECKS.map(
          (check) => {
            const passed =
              eligibility.checks[check];

            return (
              <div
                key={check}
                className="flex items-start gap-3 p-3"
              >
                {passed ? (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-green-600"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                    aria-hidden="true"
                  />
                )}

                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    {
                      ID_CARD_ELIGIBILITY_LABELS[
                        check
                      ]
                    }
                  </p>

                  <span className="sr-only">
                    {passed
                      ? "Requirement satisfied"
                      : "Requirement outstanding"}
                  </span>

                  {!passed && (
                    <p className="text-xs text-muted-foreground">
                      {
                        ID_CARD_ELIGIBILITY_MESSAGES[
                          check
                        ]
                      }
                    </p>
                  )}
                </div>
              </div>
            );
          }
        )}
      </div>

      {eligibility.checks.biometrics && (
        <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3">
          <Fingerprint className="h-5 w-5 shrink-0" />

          <div>
            <p className="text-sm font-medium">
              Biometric eligibility
            </p>

            <p className="text-xs text-muted-foreground">
              {eligibility.biometricBasis ===
              "HARDWARE"
                ? "Both hardware thumbprints captured"
                : "Approved biometric exemption"}
            </p>
          </div>
        </div>
      )}

      {eligibility.existingCardId && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900 dark:bg-green-950/40">
          <ShieldCheck className="h-5 w-5 shrink-0 text-green-600" />

          <p className="text-sm text-green-800 dark:text-green-300">
            An active ID card already exists.
            The existing card will be reused.
          </p>
        </div>
      )}

      <div className="rounded-lg border p-3">
        <p className="text-xs text-muted-foreground">
          Card validity ends
        </p>

        <p className="mt-1 text-sm font-medium">
          {new Intl.DateTimeFormat("en-GB", {
            dateStyle: "long",

            timeStyle: "short",

            timeZone: "Africa/Lagos",
          }).format(
            new Date(eligibility.expiresAt)
          )}{" "}
          WAT
        </p>
      </div>
    </div>
  );
}