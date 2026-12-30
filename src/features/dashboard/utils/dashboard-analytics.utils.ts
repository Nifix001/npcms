import type {
  DashboardAnalytics,
  DashboardAnalyticsRates,
} from "../types/dashboard-analytics.types";

export function calculateDashboardPercentage(
  numerator: number,
  denominator: number
): number {
  if (
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    numerator < 0 ||
    denominator <= 0
  ) {
    return 0;
  }

  const percentage =
    (numerator / denominator) * 100;

  return Math.round(
    Math.min(100, percentage) * 10
  ) / 10;
}

export function formatDashboardNumber(
  value: number
): string {
  return new Intl.NumberFormat(
    "en-NG"
  ).format(value);
}

export function formatDashboardPercentage(
  value: number
): string {
  return new Intl.NumberFormat(
    "en-NG",
    {
      maximumFractionDigits: 1,
    }
  ).format(value) + "%";
}

export function formatDashboardTimestamp(
  value: string
): string {
  return new Intl.DateTimeFormat(
    "en-NG",
    {
      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Africa/Lagos",
    }
  ).format(new Date(value));
}

export function getDashboardAnalyticsRates(
  data: DashboardAnalytics
): DashboardAnalyticsRates {
  const total =
    data.participants.total;

  return {
    verificationRate:
      calculateDashboardPercentage(
        data.participants.verified,
        total
      ),

    biometricComplianceRate:
      calculateDashboardPercentage(
        data.biometrics.compliant,
        total
      ),

    documentComplianceRate:
      calculateDashboardPercentage(
        data.documents.fullyCompliant,
        total
      ),

    passportComplianceRate:
      calculateDashboardPercentage(
        data.documents.passportCompliant,
        total
      ),

    registrationFormComplianceRate:
      calculateDashboardPercentage(
        data.documents.formCompliant,
        total
      ),

    verificationReadinessRate:
      calculateDashboardPercentage(
        data.participants.verificationReady,
        total
      ),

    idCardCoverageRate:
      calculateDashboardPercentage(
        data.idCards.participantsWithCards,
        data.participants.verified
      ),
  };
}