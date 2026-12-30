export type DashboardAnalyticsScopeType =
  | "NATIONAL"
  | "STATE";

export type DashboardEditionStatus =
  | "DRAFT"
  | "REGISTRATION_OPEN"
  | "REGISTRATION_CLOSED"
  | "COMPLETED"
  | "ARCHIVED";

export interface DashboardAnalyticsFilters {
  editionId: string | null;
  stateId: string | null;
}

export interface DashboardAnalyticsEdition {
  id: string;
  name: string;
  year: number;
  status: DashboardEditionStatus;
}

export interface DashboardAnalyticsScope {
  type: DashboardAnalyticsScopeType;
  stateId: string | null;
  stateName: string | null;
}

export interface DashboardParticipantAnalytics {
  total: number;
  verified: number;
  pending: number;
  correctionRequired: number;
  rejected: number;
  awaitingVerification: number;
  verificationReady: number;
}

export interface DashboardSchoolAnalytics {
  totalActive: number;
  participating: number;
}

export interface DashboardStateAnalytics {
  totalActive: number;
  participating: number;
}

export interface DashboardBiometricAnalytics {
  enrolled: number;
  partial: number;
  exempted: number;
  notEnrolled: number;

  hardwareCompliant: number;
  exemptionCompliant: number;

  compliant: number;
  nonCompliant: number;
}

export interface DashboardDocumentAnalytics {
  passportCompliant: number;
  passportMissing: number;

  formCompliant: number;
  formMissing: number;

  fullyCompliant: number;
  incomplete: number;
}

export interface DashboardIdCardAnalytics {
  active: number;
  participantsWithCards: number;
  verifiedWithoutCards: number;
}

export interface DashboardAnalytics {
  edition: DashboardAnalyticsEdition;

  scope: DashboardAnalyticsScope;

  participants: DashboardParticipantAnalytics;

  schools: DashboardSchoolAnalytics;

  states: DashboardStateAnalytics;

  biometrics: DashboardBiometricAnalytics;

  documents: DashboardDocumentAnalytics;

  idCards: DashboardIdCardAnalytics;

  generatedAt: string;
}

export interface DashboardAnalyticsRates {
  verificationRate: number;

  biometricComplianceRate: number;

  documentComplianceRate: number;

  passportComplianceRate: number;

  registrationFormComplianceRate: number;

  verificationReadinessRate: number;

  idCardCoverageRate: number;
}