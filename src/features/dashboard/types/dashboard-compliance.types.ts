export interface DashboardComplianceFilters {
  editionId: string;

  stateId: string | null;
}

export interface VerificationDistribution {
  status: string;

  count: number;
}

export interface DashboardVerificationCompliance {
  verified: number;

  notVerified: number;

  distribution: VerificationDistribution[];
}

export interface DashboardBiometricCompliance {
  compliant: number;

  hardwareEnrolled: number;

  approvedExemptions: number;

  otherCompliant: number;

  outstanding: number;
}

export interface DashboardDocumentCompliance {
  passportCompliant: number;

  passportOutstanding: number;

  formCompliant: number;

  formOutstanding: number;

  fullyCompliant: number;

  outstanding: number;
}

export interface DashboardReadinessCompliance {
  ready: number;

  notReady: number;

  readyForReview: number;

  verifiedWithGaps: number;

  ageEligible: number;

  schoolEligible: number;

  sportsCompliant: number;
}

export interface DashboardCompliance {
  editionId: string;

  stateId: string | null;

  totalParticipants: number;

  verification: DashboardVerificationCompliance;

  biometrics: DashboardBiometricCompliance;

  documents: DashboardDocumentCompliance;

  readiness: DashboardReadinessCompliance;

  generatedAt: string;
}

export interface ComplianceChartPoint {
  name: string;

  value: number;

  color: string;
}