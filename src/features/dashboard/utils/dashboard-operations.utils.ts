import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

import type {
  DashboardActivityModule,
  DashboardOperationalAlert,
  DashboardOperations,
  DashboardAlertSeverity,
} from "../types/dashboard-operations.types";

export const REGISTRATION_WARNING_DAYS = 7;

export const ACTIVITY_MODULE_LABELS:
  Record<DashboardActivityModule, string> = {
    PARTICIPANTS: "Participants",

    SCHOOLS: "Schools",

    BIOMETRICS: "Biometrics",

    VERIFICATION: "Verification",

    DOCUMENTS: "Documents",

    PHOTOS: "Passport photos",

    IMPORTS: "Data imports",

    EXPORTS: "Data exports",

    ID_CARDS: "ID cards",
  };

const ALERT_SEVERITY_ORDER:
  Record<DashboardAlertSeverity, number> = {
    CRITICAL: 0,

    WARNING: 1,

    INFO: 2,
  };

export function formatOperationalCount(
  count: number
): string {
  return count.toLocaleString("en-NG");
}

export function formatActivityAction(
  action: string
): string {
  const words = action
    .toLowerCase()
    .split("_")
    .filter(Boolean);

  if (words.length === 0) {
    return "Operational activity";
  }

  return words
    .map((word, index) => {
      if (word === "id") {
        return "ID";
      }

      if (word === "qr") {
        return "QR";
      }

      if (index === 0) {
        return (
          word.charAt(0).toUpperCase() +
          word.slice(1)
        );
      }

      return word;
    })
    .join(" ");
}

export function formatActivityTimestamp(
  timestamp: string
): string {
  return new Intl.DateTimeFormat(
    "en-NG",
    {
      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Africa/Lagos",
    }
  ).format(new Date(timestamp));
}

export function formatRelativeActivityTime(
  timestamp: string,

  referenceTime: string
): string {
  const difference = Math.max(
    0,

    Date.parse(referenceTime) -
      Date.parse(timestamp)
  );

  const minutes = Math.floor(
    difference / 60_000
  );

  if (minutes < 1) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes} minute${
      minutes === 1 ? "" : "s"
    } ago`;
  }

  const hours = Math.floor(
    minutes / 60
  );

  if (hours < 24) {
    return `${hours} hour${
      hours === 1 ? "" : "s"
    } ago`;
  }

  const days = Math.floor(
    hours / 24
  );

  return `${days} day${
    days === 1 ? "" : "s"
  } ago`;
}

export function getDashboardOperationalAlerts(
  analytics: DashboardAnalytics | undefined,

  operations: DashboardOperations
): DashboardOperationalAlert[] {
  const alerts: DashboardOperationalAlert[] = [];

  const analyticsMatchesScope =
    analytics !== undefined &&

    analytics.edition.id ===
      operations.editionId &&

    analytics.scope.stateId ===
      operations.stateId;

  if (analytics && analyticsMatchesScope) {
    const pending =
      analytics.participants.awaitingVerification;

    const biometrics =
      analytics.biometrics.nonCompliant;

    const documents =
      analytics.documents.incomplete;

    const cards =
      analytics.idCards.verifiedWithoutCards;

    if (pending > 0) {
      alerts.push({
        id: "VERIFICATION_PENDING",

        severity: "WARNING",

        title:
          "Participants awaiting verification",

        description:
          `${formatOperationalCount(pending)} participants have pending verification or correction requirements.`,

        count: pending,

        href: "/verification",

        scope: "EDITION",
      });
    }

    if (biometrics > 0) {
      alerts.push({
        id: "BIOMETRICS_OUTSTANDING",

        severity: "WARNING",

        title: "Outstanding biometrics",

        description:
          `${formatOperationalCount(biometrics)} participants do not meet biometric compliance requirements.`,

        count: biometrics,

        href: "/biometrics",

        scope: "EDITION",
      });
    }

    if (documents > 0) {
      alerts.push({
        id: "DOCUMENTS_OUTSTANDING",

        severity: "WARNING",

        title:
          "Incomplete registration documents",

        description:
          `${formatOperationalCount(documents)} participants have outstanding document requirements.`,

        count: documents,

        href: "/documents",

        scope: "EDITION",
      });
    }

    if (cards > 0) {
      alerts.push({
        id: "ID_CARDS_OUTSTANDING",

        severity: "INFO",

        title:
          "Verified participants without active ID cards",

        description:
          `${formatOperationalCount(cards)} verified participants do not have an active, unexpired ID card.`,

        count: cards,

        href: "/id-cards",

        scope: "EDITION",
      });
    }
  }

  const registration =
    operations.registration;

  if (
    registration.status ===
      "REGISTRATION_OPEN" &&

    registration.enabled
  ) {
    if (registration.deadlinePassed) {
      alerts.push({
        id: "REGISTRATION_DEADLINE_PASSED",

        severity: "CRITICAL",

        title:
          "Registration deadline has passed",

        description:
          "The registration deadline has passed, but the edition is still configured as open. Review the championship settings.",

        scope: "EDITION",
      });
    } else if (
      registration.daysUntilClosing !== null &&

      registration.daysUntilClosing >= 0 &&

      registration.daysUntilClosing <=
        REGISTRATION_WARNING_DAYS
    ) {
      const days =
        registration.daysUntilClosing;

      alerts.push({
        id: "REGISTRATION_CLOSING",

        severity: "WARNING",

        title: "Registration closing soon",

        description:
          days === 0
            ? "Registration is scheduled to close today."
            : `Registration is scheduled to close in ${days} calendar day${days === 1 ? "" : "s"}.`,

        scope: "EDITION",
      });
    }
  }

  if (
    operations.operations.failedLast24Hours > 0
  ) {
    const count =
      operations.operations.failedLast24Hours;

    alerts.push({
      id: "FAILED_OPERATIONS",

      severity: "WARNING",

      title: "Failed operational activities",

      description:
        `${formatOperationalCount(count)} failed operational audit events were recorded in the last 24 hours.`,

      count,

      href: "/audit-logs",

      scope: "ALL_EDITIONS",
    });
  }

  if (
    operations.operations.criticalLast24Hours > 0
  ) {
    const count =
      operations.operations.criticalLast24Hours;

    alerts.push({
      id: "CRITICAL_OPERATIONS",

      severity: "CRITICAL",

      title: "Critical operational events",

      description:
        `${formatOperationalCount(count)} critical operational audit events were recorded in the last 24 hours.`,

      count,

      href: "/audit-logs",

      scope: "ALL_EDITIONS",
    });
  }

  return alerts.sort(
    (first, second) =>
      ALERT_SEVERITY_ORDER[first.severity] -
      ALERT_SEVERITY_ORDER[second.severity]
  );
}