export type PhotoAvailabilityFilter =
  | "all"
  | "available"
  | "missing";

export interface PhotoManagementParticipant {
  id: string;
  registrationId: string;
  surname: string;
  firstName: string;
  otherNames: string;
  stateId: string;
  stateUuid: string;
  stateName: string;
  schoolName: string;
  passportPhoto: string;
}

export interface PhotoManagementFilters {
  search: string;
  stateId: string;
  photoFilter: PhotoAvailabilityFilter;
  page: number;
  pageSize: number;
}
