
export interface DashboardStats {
  totalParticipants: number;
  totalSchools: number;
  verifiedParticipants: number;
  pendingParticipants: number;
  rejectedParticipants: number;
}

export interface RegistrationTrend {
  month: string;
  registered: number;
  verified: number;
}

export interface BiometricStats {
  enrolled: number;
  partial: number;
  exempted: number;
  notEnrolled: number;
}

export interface RegistrationSummary {
  id: string;
  name: string;
  participants: number;
  schools?: number;
  verified: number;
  pending: number;
  rejected: number;
}

export type ParticipantStatus =
  | "VERIFIED"
  | "PENDING"
  | "REJECTED"
  | "CORRECTION_REQUIRED";

export interface RecentParticipant {
  id: string;
  registrationId: string;
  fullName: string;
  school: string;
  state: string;
  status: ParticipantStatus;
  registeredAt: string;
}

export type ActivityType =
  | "REGISTRATION"
  | "VERIFICATION"
  | "BIOMETRIC"
  | "IMPORT"
  | "DOCUMENT"
  | "EXPORT";

export interface DashboardActivity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  timestamp: string;
}

export interface DashboardData {
  stats: DashboardStats;
  trends: RegistrationTrend[];
  biometrics: BiometricStats;
  registrationSummary: RegistrationSummary[];
  recentParticipants: RecentParticipant[];
  recentActivities: DashboardActivity[];
}
