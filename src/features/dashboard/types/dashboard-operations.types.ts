export type DashboardActivityModule =
  | "PARTICIPANTS"
  | "SCHOOLS"
  | "BIOMETRICS"
  | "VERIFICATION"
  | "DOCUMENTS"
  | "PHOTOS"
  | "IMPORTS"
  | "EXPORTS"
  | "ID_CARDS";

export type DashboardActivityOutcome =
  | "SUCCESS"
  | "FAILURE"
  | "DENIED";

export type DashboardActivitySeverity =
  | "INFO"
  | "WARNING"
  | "CRITICAL";

export interface DashboardOperationsFilters {
  editionId: string;
  stateId: string | null;
}

export interface DashboardActivity {
  id: string;

  module: DashboardActivityModule;

  action: string;

  outcome: DashboardActivityOutcome;

  severity: DashboardActivitySeverity;

  stateId: string | null;

  stateName: string | null;

  occurredAt: string;
}

export interface DashboardRegistrationWindow {
  status:
    | "DRAFT"
    | "REGISTRATION_OPEN"
    | "REGISTRATION_CLOSED"
    | "COMPLETED"
    | "ARCHIVED";

  enabled: boolean;

  daysUntilClosing: number | null;

  closesAt: string | null;

  deadlinePassed: boolean;
}

export interface DashboardOperations {
  editionId: string;

  stateId: string | null;

  activityScope: "ALL_EDITIONS";

  activityWindowDays: 7;

  registration: DashboardRegistrationWindow;

  operations: {
    failedLast24Hours: number;

    criticalLast24Hours: number;
  };

  activities: DashboardActivity[];

  generatedAt: string;
}

export type DashboardAlertSeverity =
  | "INFO"
  | "WARNING"
  | "CRITICAL";

export type DashboardAlertId =
  | "VERIFICATION_PENDING"
  | "BIOMETRICS_OUTSTANDING"
  | "DOCUMENTS_OUTSTANDING"
  | "ID_CARDS_OUTSTANDING"
  | "REGISTRATION_CLOSING"
  | "REGISTRATION_DEADLINE_PASSED"
  | "FAILED_OPERATIONS"
  | "CRITICAL_OPERATIONS";

export interface DashboardOperationalAlert {
  id: DashboardAlertId;

  severity: DashboardAlertSeverity;

  title: string;

  description: string;

  count?: number;

  href?: string;

  scope: "EDITION" | "ALL_EDITIONS";
}