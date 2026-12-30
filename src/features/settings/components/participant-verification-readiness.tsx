import {
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  READINESS_CHECK_LABELS,
} from "../constants/eligibility-settings.constants";

import type {
  ParticipantVerificationReadiness as Readiness,
  VerificationReadinessChecks,
} from "../types/eligibility-settings.types";

interface ParticipantVerificationReadinessProps {
  readiness: Readiness;
}

export function ParticipantVerificationReadiness({
  readiness,
}: ParticipantVerificationReadinessProps) {
  const checks = Object.entries(
    readiness.checks
  ) as [
    keyof VerificationReadinessChecks,
    boolean,
  ][];

  const completed = checks.filter(
    ([, passed]) => passed
  ).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardCheck className="size-5" />
          Verification readiness
        </CardTitle>

        <CardDescription>
          {completed} of {checks.length} requirements
          satisfied.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div
          role="progressbar"
          aria-label="Verification readiness"
          aria-valuemin={0}
          aria-valuemax={checks.length}
          aria-valuenow={completed}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary"
            style={{
              width: `${(completed / checks.length) * 100}%`,
            }}
          />
        </div>

        {checks.map(([key, passed]) => (
          <div
            key={key}
            className="flex items-center justify-between gap-3 border-b pb-3 last:border-b-0"
          >
            <span className="text-sm">
              {READINESS_CHECK_LABELS[key]}
            </span>

            <div className="flex items-center gap-2">
              {passed ? (
                <CheckCircle2
                  className="size-4 text-emerald-600"
                  aria-hidden="true"
                />
              ) : (
                <CircleAlert
                  className="size-4 text-amber-600"
                  aria-hidden="true"
                />
              )}

              <span className="text-xs text-muted-foreground">
                {passed ? "Satisfied" : "Incomplete"}
              </span>
            </div>
          </div>
        ))}

        <div className="rounded-lg border bg-muted/40 p-3">
          <p className="text-sm font-medium">
            {readiness.ready
              ? "Ready for administrator review"
              : "Verification requirements incomplete"}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {readiness.ready
              ? "The assigned state administrator must still review the participant and supporting evidence."
              : "Resolve the outstanding requirements before verifying this participant."}
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          Eligibility policy version{" "}
          {readiness.eligibilityVersion}
        </p>
      </CardContent>
    </Card>
  );
}