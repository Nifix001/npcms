import type {
  SchoolFormValues,
} from "../schemas/school.schema";

export interface School extends SchoolFormValues {
  id: string;
  schoolCode: string;

  createdAt: string;
  updatedAt: string;
  createdBy: string;

  deletedAt: string | null;
}

export interface SchoolStatistics {
  totalParticipants: number;
  verifiedParticipants: number;
  pendingParticipants: number;
  rejectedParticipants: number;
}
