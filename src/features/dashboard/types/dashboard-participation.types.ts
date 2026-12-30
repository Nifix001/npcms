export interface DashboardParticipationFilters {
  editionId: string;
  stateId: string | null;
}

export interface ParticipationSummary {
  totalParticipants: number;

  totalStates: number;

  participatingStates: number;

  statesWithoutParticipants: number;

  activeSchools: number;

  participatingSchools: number;

  sportsRepresented: number;

  sportEntries: number;

  participantsWithSports: number;
}

export interface StateParticipation {
  id: string;

  name: string;

  code: string;

  isActive: boolean;

  participants: number;

  verified: number;

  activeSchools: number;

  participatingSchools: number;
}

export interface SchoolParticipation {
  id: string;

  name: string;

  code: string;

  stateId: string;

  stateName: string;

  isArchived: boolean;

  participants: number;

  verified: number;
}

export interface SportParticipation {
  id: string;

  name: string;

  entries: number;

  participants: number;

  verified: number;
}

export interface DashboardParticipation {
  editionId: string;

  stateId: string | null;

  summary: ParticipationSummary;

  states: StateParticipation[];

  schools: SchoolParticipation[];

  sports: SportParticipation[];

  generatedAt: string;
}

export interface ParticipationRankingPoint {
  id: string;

  name: string;

  participants: number;

  verified: number;
}

export type ParticipationSort =
  | "PARTICIPANTS"
  | "VERIFIED"
  | "VERIFICATION_RATE"
  | "NAME";