export const REGISTRATION_TREND_PERIODS = [
  7,
  30,
  90,
] as const;

export const REGISTRATION_TREND_GRANULARITIES = [
  "DAILY",
  "WEEKLY",
] as const;

export type RegistrationTrendPeriod =
  (typeof REGISTRATION_TREND_PERIODS)[number];

export type RegistrationTrendGranularity =
  (typeof REGISTRATION_TREND_GRANULARITIES)[number];

export interface RegistrationTrendFilters {
  editionId: string;

  stateId: string | null;

  days: RegistrationTrendPeriod;

  granularity: RegistrationTrendGranularity;
}

export interface RegistrationTrendPoint {
  startDate: string;

  endDate: string;

  registrations: number;
}

export interface RegistrationPeakDay {
  date: string;

  registrations: number;
}

export interface RegistrationTrends {
  editionId: string;

  stateId: string | null;

  timezone: "Africa/Lagos";

  days: RegistrationTrendPeriod;

  granularity: RegistrationTrendGranularity;

  startDate: string;

  endDate: string;

  previousStartDate: string;

  previousEndDate: string;

  totalRegistrations: number;

  previousRegistrations: number;

  averageDailyRegistrations: number;

  growthPercentage: number | null;

  peakDay: RegistrationPeakDay | null;

  series: RegistrationTrendPoint[];

  generatedAt: string;
}

export interface RegistrationChartPoint {
  label: string;

  periodLabel: string;

  registrations: number;
}