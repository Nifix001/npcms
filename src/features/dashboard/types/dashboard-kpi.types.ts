export type DashboardKpiId =
  | "participants"
  | "verified"
  | "schools"
  | "states"
  | "awaitingVerification"
  | "biometrics"
  | "documents"
  | "idCards";

export type DashboardKpiTone =
  | "default"
  | "success"
  | "warning";

export interface DashboardKpi {
  id: DashboardKpiId;
  label: string;
  value: number;
  denominator?: number;
  description: string;
  percentage?: number | null;
  tone: DashboardKpiTone;
}

export interface DashboardComplianceMetric {
  id: string;
  label: string;
  completed: number;
  total: number;
  percentage: number | null;
  description: string;
}