import {
  Users,
  ShieldCheck,
  School,
  MapPin,
  Clock,
  Fingerprint,
  Files,
  CreditCard,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { cn } from "@/lib/utils";

import type {
  DashboardKpi,
} from "../types/dashboard-kpi.types";

import {
  formatDashboardNumber,
  formatDashboardPercentage,
} from "../utils/dashboard-analytics.utils";

const KPI_ICONS = {
  participants: Users,
  verified: ShieldCheck,
  schools: School,
  states: MapPin,
  awaitingVerification: Clock,
  biometrics: Fingerprint,
  documents: Files,
  idCards: CreditCard,
};

const TONE_CLASSES = {
  default:
    "bg-primary/10 text-primary",

  success:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",

  warning:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

interface DashboardKpiCardProps {
  metric: DashboardKpi;
}

export function DashboardKpiCard({
  metric,
}: DashboardKpiCardProps) {
  const Icon = KPI_ICONS[metric.id];

  return (
    <Card className="h-full gap-3">
      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {metric.label}
        </CardTitle>

        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            TONE_CLASSES[metric.tone]
          )}
        >
          <Icon
            className="size-5"
            aria-hidden="true"
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
            {formatDashboardNumber(
              metric.value
            )}
          </span>

          {metric.denominator !== undefined && (
            <span className="text-sm text-muted-foreground">
              / {formatDashboardNumber(
                metric.denominator
              )}
            </span>
          )}
        </div>

        {metric.percentage !== undefined && (
          <p className="text-sm font-medium tabular-nums">
            {metric.percentage === null
              ? "Not applicable"
              : formatDashboardPercentage(
                  metric.percentage
                )}
          </p>
        )}

        <p className="text-xs leading-relaxed text-muted-foreground">
          {metric.description}
        </p>
      </CardContent>
    </Card>
  );
}