"use client";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Fingerprint,
  FileCheck2,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Button,
} from "@/components/ui/button";

import {
  Skeleton,
} from "@/components/ui/skeleton";

import { cn } from "@/lib/utils";

import {
  useDashboardCompliance,
} from "../hooks/use-dashboard-compliance";

import {
  formatCompliancePercentage,
  getVerificationChartData,
  getBiometricChartData,
  getComplianceIssues,
} from "../utils/dashboard-compliance.utils";

import type {
  ComplianceChartPoint,
} from "../types/dashboard-compliance.types";

import {
  ComplianceProgress,
} from "./compliance-progress";

interface LiveDashboardComplianceProps {
  administratorId: string;

  editionId: string;

  stateId: string | null;
}

interface ComplianceDonutProps {
  data: ComplianceChartPoint[];

  total: number;

  compliant: number;

  label: string;
}

function formatCount(
  value: number
): string {
  return value.toLocaleString("en-NG");
}

function ComplianceDonut({
  data,
  total,
  compliant,
  label,
}: ComplianceDonutProps) {
  return (
    <div className="space-y-4">
      {total === 0 ? (
        <div className="flex h-56 flex-col items-center justify-center gap-2 rounded-lg border border-dashed">
          <Users
            className="size-8 text-muted-foreground"
            aria-hidden="true"
          />

          <p className="text-sm text-muted-foreground">
            No participants
          </p>
        </div>
      ) : (
        <div className="relative h-56 min-w-0 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
          >
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="65%"
                outerRadius="88%"
                stroke="none"
                isAnimationActive={false}
              >
                {data.map(
                  (item) => (
                    <Cell
                      key={item.name}
                      fill={item.color}
                    />
                  )
                )}
              </Pie>

              <Tooltip
                formatter={(value) =>
                  formatCount(
                    Number(value ?? 0)
                  )
                }
                contentStyle={{
                  backgroundColor:
                    "var(--popover)",

                  color:
                    "var(--popover-foreground)",

                  border:
                    "1px solid var(--border)",

                  borderRadius: 8,
                }}
                itemStyle={{
                  color:
                    "var(--popover-foreground)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-2xl font-semibold tabular-nums">
              {formatCompliancePercentage(
                compliant,
                total
              )}
            </p>

            <p className="text-xs text-muted-foreground">
              {label}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {data.map((item) => (
          <div
            key={item.name}
            className="flex items-center gap-3"
          >
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor:
                  item.color,
              }}
              aria-hidden="true"
            />

            <p className="flex-1 text-sm">
              {item.name}
            </p>

            <p className="text-sm font-medium tabular-nums">
              {formatCount(
                item.value
              )}
            </p>

            <p className="w-16 text-right text-xs text-muted-foreground tabular-nums">
              {formatCompliancePercentage(
                item.value,
                total
              )}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ComplianceLoading() {
  return (
    <div
      role="status"
      aria-label="Loading compliance analytics"
      className="grid gap-4 lg:grid-cols-2"
    >
      {Array.from(
        { length: 4 },
        (_, index) => (
          <Card key={index}>
            <CardContent className="space-y-4 py-6">
              <Skeleton className="h-6 w-48" />

              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        )
      )}
    </div>
  );
}

export function LiveDashboardCompliance({
  administratorId,
  editionId,
  stateId,
}: LiveDashboardComplianceProps) {
  const query =
    useDashboardCompliance(
      administratorId,
      {
        editionId,

        stateId,
      }
    );

  const compliance =
    query.data;

  const validResponse =
    compliance !== undefined &&
    compliance.editionId === editionId &&
    compliance.stateId === stateId;

  return (
    <section
      aria-label="Verification and compliance analytics"
      className="space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">
            Verification and compliance
          </h2>

          <p className="text-sm text-muted-foreground">
            Monitor participant eligibility,
            biometric enrolment and mandatory
            registration requirements.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={query.isFetching}
          onClick={() => {
            void query.refetch();
          }}
        >
          <RefreshCw
            className={cn(
              "size-4",

              query.isFetching &&
                "animate-spin"
            )}
            aria-hidden="true"
          />

          Refresh compliance
        </Button>
      </div>

      {query.isPending ? (
        <ComplianceLoading />
      ) : query.isError ||
        !compliance ||
        !validResponse ? (
        <Card>
          <CardContent
            role="alert"
            className="flex flex-col items-center gap-3 py-12 text-center"
          >
            <AlertCircle
              className="size-8 text-destructive"
              aria-hidden="true"
            />

            <p className="font-medium">
              Compliance analytics unavailable
            </p>

            <p className="text-sm text-muted-foreground">
              The latest compliance statistics
              could not be retrieved.
            </p>

            <Button
              type="button"
              variant="outline"
              disabled={query.isFetching}
              onClick={() => {
                void query.refetch();
              }}
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {compliance.readiness
            .verifiedWithGaps > 0 && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4"
            >
              <AlertTriangle
                className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />

              <div className="space-y-1">
                <p className="font-medium">
                  Verification consistency warning
                </p>

                <p className="text-sm text-muted-foreground">
                  {formatCount(
                    compliance.readiness
                      .verifiedWithGaps
                  )}{" "}
                  verified participant(s) no longer
                  satisfy all current readiness
                  requirements. Review the affected
                  records through the authorized
                  verification workflow.
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />

                  Verification status
                </CardTitle>

                <CardDescription>
                  Current participant verification
                  distribution.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <ComplianceDonut
                  data={
                    getVerificationChartData(
                      compliance
                    )
                  }
                  total={
                    compliance.totalParticipants
                  }
                  compliant={
                    compliance.verification
                      .verified
                  }
                  label="Verified"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Fingerprint
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />

                  Biometric compliance
                </CardTitle>

                <CardDescription>
                  Valid hardware enrolments and
                  documented approved exemptions.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <ComplianceDonut
                  data={
                    getBiometricChartData(
                      compliance
                    )
                  }
                  total={
                    compliance.totalParticipants
                  }
                  compliant={
                    compliance.biometrics
                      .compliant
                  }
                  label="Compliant"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileCheck2
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />

                  Document compliance
                </CardTitle>

                <CardDescription>
                  Mandatory participant
                  registration documents.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <ComplianceProgress
                  label="Passport photographs"

                  count={
                    compliance.documents
                      .passportCompliant
                  }

                  total={
                    compliance.totalParticipants
                  }
                />

                <ComplianceProgress
                  label="Signed registration forms"

                  count={
                    compliance.documents
                      .formCompliant
                  }

                  total={
                    compliance.totalParticipants
                  }

                  description="Current uploaded registration form evidence."
                />

                <ComplianceProgress
                  label="All mandatory documents"

                  count={
                    compliance.documents
                      .fullyCompliant
                  }

                  total={
                    compliance.totalParticipants
                  }
                />

                <div className="rounded-lg border bg-muted/30 p-3">
                  <p className="text-sm font-medium">
                    {formatCount(
                      compliance.documents
                        .outstanding
                    )}{" "}
                    participants have outstanding
                    document requirements.
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Uploaded forms still require
                    authorized human review of
                    their official signatures.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardCheck
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />

                  Verification readiness
                </CardTitle>

                <CardDescription>
                  Completion of mandatory
                  eligibility and registration
                  requirements.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <ComplianceProgress
                  label="Age eligibility"

                  count={
                    compliance.readiness
                      .ageEligible
                  }

                  total={
                    compliance.totalParticipants
                  }
                />

                <ComplianceProgress
                  label="School eligibility"

                  count={
                    compliance.readiness
                      .schoolEligible
                  }

                  total={
                    compliance.totalParticipants
                  }
                />

                <ComplianceProgress
                  label="Sport registration"

                  count={
                    compliance.readiness
                      .sportsCompliant
                  }

                  total={
                    compliance.totalParticipants
                  }
                />

                <ComplianceProgress
                  label="Overall verification readiness"

                  count={
                    compliance.readiness
                      .ready
                  }

                  total={
                    compliance.totalParticipants
                  }
                />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>
                  Verification workload
                </CardTitle>

                <CardDescription>
                  Readiness does not automatically
                  approve a participant.
                </CardDescription>
              </CardHeader>

              <CardContent className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-lg border p-4">
                  <CheckCircle2
                    className="size-5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />

                  <p className="text-2xl font-semibold tabular-nums">
                    {formatCount(
                      compliance.readiness
                        .readyForReview
                    )}
                  </p>

                  <p className="text-sm font-medium">
                    Ready but not verified
                  </p>

                  <p className="text-xs text-muted-foreground">
                    Subject to the assigned state
                    administrator&apos;s review workflow.
                  </p>
                </div>

                <div className="space-y-2 rounded-lg border p-4">
                  <AlertTriangle
                    className="size-5 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />

                  <p className="text-2xl font-semibold tabular-nums">
                    {formatCount(
                      compliance.readiness
                        .notReady
                    )}
                  </p>

                  <p className="text-sm font-medium">
                    Requirements outstanding
                  </p>

                  <p className="text-xs text-muted-foreground">
                    Participants with at least one
                    incomplete readiness requirement.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  Outstanding requirements
                </CardTitle>

                <CardDescription>
                  Requirements ranked by the
                  number of affected participants.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {compliance.totalParticipants === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No participants in the
                    selected scope.
                  </p>
                ) : getComplianceIssues(
                    compliance
                  ).length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-6 text-center">
                    <CheckCircle2
                      className="size-8 text-emerald-600"
                      aria-hidden="true"
                    />

                    <p className="text-sm font-medium">
                      No outstanding requirements
                      in these categories
                    </p>
                  </div>
                ) : (
                  getComplianceIssues(
                    compliance
                  ).map((issue) => (
                    <ComplianceProgress
                      key={issue.label}

                      label={issue.label}

                      count={issue.count}

                      total={
                        compliance.totalParticipants
                      }

                      tone="warning"
                    />
                  ))
                )}

                <p className="border-t pt-3 text-xs text-muted-foreground">
                  A participant may appear in
                  multiple outstanding requirement
                  categories. These counts should
                  not be added together.
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <p>
              Based on{" "}
              {formatCount(
                compliance.totalParticipants
              )}{" "}
              non-archived participants.
            </p>

            <p>
              Updated{" "}
              {new Intl.DateTimeFormat(
                "en-NG",
                {
                  dateStyle: "medium",

                  timeStyle: "short",

                  timeZone: "Africa/Lagos",
                }
              ).format(
                new Date(
                  compliance.generatedAt
                )
              )}{" "}
              WAT
            </p>
          </div>
        </>
      )}
    </section>
  );
}