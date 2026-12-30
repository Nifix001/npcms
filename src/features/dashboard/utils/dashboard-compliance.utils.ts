import type {
  ComplianceChartPoint,
  DashboardCompliance,
} from "../types/dashboard-compliance.types";

const VERIFICATION_COLORS:
  Record<string, string> = {
    VERIFIED: "#16a34a",

    PENDING: "#d97706",

    PENDING_VERIFICATION: "#d97706",

    REJECTED: "#dc2626",

    CORRECTION_REQUIRED: "#64748b",

    NEEDS_CORRECTION: "#64748b",

    UNDER_REVIEW: "#2563eb",
  };

export function getCompliancePercentage(
  count: number,
  total: number
): number | null {
  if (total <= 0) {
    return null;
  }

  return Math.round(
    (count / total) * 1000
  ) / 10;
}

export function formatCompliancePercentage(
  count: number,
  total: number
): string {
  const percentage =
    getCompliancePercentage(
      count,
      total
    );

  if (percentage === null) {
    return "N/A";
  }

  return `${percentage.toLocaleString(
    "en-NG",
    {
      maximumFractionDigits: 1,
    }
  )}%`;
}

export function formatVerificationStatus(
  status: string
): string {
  return status
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0).toUpperCase() +
        word.slice(1)
    )
    .join(" ");
}

export function getVerificationChartData(
  compliance: DashboardCompliance
): ComplianceChartPoint[] {
  return compliance.verification
    .distribution
    .map((item) => ({
      name:
        formatVerificationStatus(
          item.status
        ),

      value: item.count,

      color:
        VERIFICATION_COLORS[
          item.status
        ] ?? "#64748b",
    }));
}

export function getBiometricChartData(
  compliance: DashboardCompliance
): ComplianceChartPoint[] {
  return [
    {
      name: "Hardware enrolled",

      value:
        compliance.biometrics
          .hardwareEnrolled,

      color: "#16a34a",
    },
    {
      name: "Approved exemptions",

      value:
        compliance.biometrics
          .approvedExemptions,

      color: "#0d9488",
    },
    {
      name: "Other compliant",

      value:
        compliance.biometrics
          .otherCompliant,

      color: "#2563eb",
    },
    {
      name: "Outstanding",

      value:
        compliance.biometrics
          .outstanding,

      color: "#d97706",
    },
  ].filter(
    (item) => item.value > 0
  );
}

export function getComplianceIssues(
  compliance: DashboardCompliance
) {
  return [
    {
      label: "Passport photograph outstanding",

      count:
        compliance.documents
          .passportOutstanding,
    },
    {
      label: "Signed registration form outstanding",

      count:
        compliance.documents
          .formOutstanding,
    },
    {
      label: "Biometric requirements outstanding",

      count:
        compliance.biometrics
          .outstanding,
    },
    {
      label: "Age eligibility requirements outstanding",

      count:
        compliance.totalParticipants -
        compliance.readiness.ageEligible,
    },
    {
      label: "School eligibility requirements outstanding",

      count:
        compliance.totalParticipants -
        compliance.readiness.schoolEligible,
    },
    {
      label: "Sport registration outstanding",

      count:
        compliance.totalParticipants -
        compliance.readiness.sportsCompliant,
    },
  ]
    .filter(
      (item) => item.count > 0
    )
    .sort(
      (first, second) =>
        second.count - first.count
    );
}