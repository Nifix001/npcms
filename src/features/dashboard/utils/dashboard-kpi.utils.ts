import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

import type {
  DashboardKpi,
  DashboardComplianceMetric,
} from "../types/dashboard-kpi.types";

import {
  calculateDashboardPercentage,
  formatDashboardNumber,
} from "./dashboard-analytics.utils";

export function getNullablePercentage(
  completed: number,
  total: number
): number | null {
  if (total <= 0) {
    return null;
  }

  return calculateDashboardPercentage(
    completed,
    total
  );
}

export function getDashboardKpis(
  analytics: DashboardAnalytics
): DashboardKpi[] {
  const {
    participants,
    schools,
    states,
    biometrics,
    documents,
    idCards,
    scope,
  } = analytics;

  const total = participants.total;

  const metrics: DashboardKpi[] = [
    {
      id: "participants",
      label: "Total participants",
      value: total,
      description:
        "Registered in the selected championship",
      tone: "default",
    },
    {
      id: "verified",
      label: "Verified participants",
      value: participants.verified,
      percentage: getNullablePercentage(
        participants.verified,
        total
      ),
      description:
        "Approved by assigned state administrators",
      tone: "success",
    },
    {
      id: "schools",
      label: "Participating schools",
      value: schools.participating,
      description:
        `${formatDashboardNumber(
          schools.totalActive
        )} non-archived schools in scope`,
      tone: "default",
    },
    {
      id: "awaitingVerification",
      label: "Awaiting verification",
      value: participants.awaitingVerification,
      description:
        `${formatDashboardNumber(
          participants.pending
        )} pending · ${formatDashboardNumber(
          participants.correctionRequired
        )} corrections`,
      tone:
        participants.awaitingVerification > 0
          ? "warning"
          : "default",
    },
    {
      id: "biometrics",
      label: "Biometric compliant",
      value: biometrics.compliant,
      percentage: getNullablePercentage(
        biometrics.compliant,
        total
      ),
      description:
        "Valid hardware evidence or approved exemption",
      tone: "success",
    },
    {
      id: "documents",
      label: "Document compliant",
      value: documents.fullyCompliant,
      percentage: getNullablePercentage(
        documents.fullyCompliant,
        total
      ),
      description:
        "Passport and signed registration form",
      tone: "success",
    },
    {
      id: "idCards",
      label: "Active ID cards",
      value: idCards.active,
      percentage: getNullablePercentage(
        idCards.participantsWithCards,
        participants.verified
      ),
      description:
        "Card coverage among verified participants",
      tone: "default",
    },
  ];

  if (scope.type === "NATIONAL") {
    metrics.splice(3, 0, {
      id: "states",
      label: "Participating states",
      value: states.participating,
      denominator: states.totalActive,
      description:
        "States and FCT represented in registrations",
      tone: "default",
    });
  }

  return metrics;
}

export function getDashboardComplianceMetrics(
  analytics: DashboardAnalytics
): DashboardComplianceMetric[] {
  const total =
    analytics.participants.total;

  const metrics = [
    {
      id: "verification",
      label: "Participant verification",
      completed:
        analytics.participants.verified,
      total,
      description:
        "Participants approved by state administrators",
    },
    {
      id: "biometrics",
      label: "Biometric compliance",
      completed:
        analytics.biometrics.compliant,
      total,
      description:
        "Valid biometric evidence or approved exemption",
    },
    {
      id: "documents",
      label: "Document compliance",
      completed:
        analytics.documents.fullyCompliant,
      total,
      description:
        "Participants with both mandatory documents",
    },
    {
      id: "idCards",
      label: "ID card coverage",
      completed:
        analytics.idCards.participantsWithCards,
      total:
        analytics.participants.verified,
      description:
        "Verified participants with active, unexpired cards",
    },
  ];

  return metrics.map((metric) => ({
    ...metric,

    percentage: getNullablePercentage(
      metric.completed,
      metric.total
    ),
  }));
}