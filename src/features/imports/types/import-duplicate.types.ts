
import type {
  ImportValidationIssue,
} from "./import-validation.types";

import type {
  ValidatedImportParticipant,
} from "./validated-registration.types";

export interface ImportDuplicateCandidate {
  candidateId: number;

  participantRef: string;

  rowNumber: number;

  schoolId: string;

  admissionNumber: string;

  surname: string;

  firstName: string;

  dateOfBirth: string;

  nin: string | null;
}

export interface DatabaseDuplicateMatch {
  candidateId: number;

  admissionNumberExists: boolean;

  ninExists: boolean;

  possibleIdentityMatch: boolean;
}

export interface ImportDuplicateFinding {
  candidateId: number;

  issue: ImportValidationIssue;
}

export interface ImportDuplicateSummary {
  totalParticipants: number;

  validParticipants: number;

  invalidParticipants: number;

  duplicateParticipants: number;

  participantsRequiringReview: number;
}

export interface ImportDuplicateResult {
  participants: ValidatedImportParticipant[];

  issues: ImportValidationIssue[];

  summary: ImportDuplicateSummary;
}
