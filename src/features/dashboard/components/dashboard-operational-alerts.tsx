import Link from "next/link";

import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  FileWarning,
  Fingerprint,
  ShieldAlert,
} from "lucide-react";

import type {
  LucideIcon,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { cn } from "@/lib/utils";

import type {
  DashboardAlertId,
  DashboardAlertSeverity,
  DashboardOperationalAlert,
} from "../types/dashboard-operations.types";

const ALERT_ICONS:
  Record<DashboardAlertId, LucideIcon> = {
    VERIFICATION_PENDING: ShieldAlert,

    BIOMETRICS_OUTSTANDING: Fingerprint,

    DOCUMENTS_OUTSTANDING: FileWarning,

    ID_CARDS_OUTSTANDING: CreditCard,

    REGISTRATION_CLOSING: CalendarClock,

    REGISTRATION_DEADLINE_PASSED:
      CalendarClock,

    FAILED_OPERATIONS: AlertTriangle,

    CRITICAL_OPERATIONS: AlertCircle,
  };

const ALERT_STYLES:
  Record<DashboardAlertSeverity, string> = {
    CRITICAL:
      "border-destructive/30 bg-destructive/5",

    WARNING:
      "border-amber-500/30 bg-amber-500/5",

    INFO:
      "border-border bg-muted/30",
  };

const ICON_STYLES:
  Record<DashboardAlertSeverity, string> = {
    CRITICAL:
      "text-destructive",

    WARNING:
      "text-amber-600 dark:text-amber-400",

    INFO:
      "text-muted-foreground",
  };

interface DashboardOperationalAlertsProps {
  alerts: DashboardOperationalAlert[];

  participantAnalyticsAvailable: boolean;
}

export function DashboardOperationalAlerts({
  alerts,

  participantAnalyticsAvailable,
}: DashboardOperationalAlertsProps) {
  const criticalCount = alerts.filter(
    (alert) =>
      alert.severity === "CRITICAL"
  ).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>
            Operational alerts
          </CardTitle>

          {criticalCount > 0 && (
            <span className="rounded-md bg-destructive/10 px-2 py-1 text-xs font-medium text-destructive">
              {criticalCount} critical
            </span>
          )}
        </div>

        <CardDescription>
          Outstanding compliance requirements,
          deadlines and operational issues.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {!participantAnalyticsAvailable && (
          <div
            role="status"
            className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-muted-foreground"
          >
            Participant compliance alerts are
            temporarily unavailable. Other
            operational alerts remain visible.
          </div>
        )}

        {alerts.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
            <CheckCircle2
              className="size-9 text-muted-foreground"
              aria-hidden="true"
            />

            <p className="font-medium">
              {participantAnalyticsAvailable
                ? "No outstanding dashboard alerts"
                : "No available operational alerts"}
            </p>

            <p className="text-xs text-muted-foreground">
              {participantAnalyticsAvailable
                ? "No issues were identified by the current dashboard checks."
                : "Participant compliance statistics could not be checked."}
            </p>
          </div>
        ) : (
          alerts.map((alert) => {
            const Icon =
              ALERT_ICONS[alert.id];

            return (
              <div
                key={alert.id}
                className={cn(
                  "rounded-lg border p-3",

                  ALERT_STYLES[
                    alert.severity
                  ]
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-background p-2">
                    <Icon
                      className={cn(
                        "size-4",

                        ICON_STYLES[
                          alert.severity
                        ]
                      )}

                      aria-hidden="true"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium">
                        {alert.title}
                      </p>

                      {alert.count !==
                        undefined && (
                        <span className="rounded-md border bg-background px-1.5 py-0.5 text-xs font-medium tabular-nums">
                          {alert.count.toLocaleString(
                            "en-NG"
                          )}
                        </span>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {alert.description}
                    </p>

                    <p className="text-[11px] text-muted-foreground">
                      {alert.scope === "EDITION"
                        ? "Selected championship edition"
                        : "All editions · selected geographical scope"}
                    </p>

                    {alert.href && (
                      <Link
                        href={alert.href}
                        className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary hover:underline"
                      >
                        Open management module

                        <ArrowUpRight
                          className="size-3"
                          aria-hidden="true"
                        />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}