import type {
  PHOTO_MATCH_STATUSES,
  PHOTO_MATCH_METHODS,
} from "../constants/photo-matching.constants";

import type {
  SelectedPhoto,
} from "./photo-selection.types";

export type PhotoMatchStatus =
  (typeof PHOTO_MATCH_STATUSES)[number];

export type PhotoMatchMethod =
  (typeof PHOTO_MATCH_METHODS)[number];

export interface PhotoMatchingContextInput {
  stateId: string;

  editionId: string;

  importJobId?: string | null;
}

export interface PhotoParticipantCandidate {
  id: string;

  stateId: string;

  editionId: string;

  registrationId: string;

  fullName: string;

  schoolName: string;

  hasExistingPhoto: boolean;

  currentPhotoDocumentId: string | null;
}

export interface PhotoImportMapping {
  participantId: string;

  filename: string;
}

export interface PhotoMatchingImportJob {
  id: string;

  fileName: string;

  status: "COMPLETED" | "PARTIALLY_COMPLETED";

  createdAt: string;
}

export interface PhotoMatchingContextData {
  stateId: string;

  editionId: string;

  importJobId: string | null;

  participants: PhotoParticipantCandidate[];

  mappings: PhotoImportMapping[];

  importJobs: PhotoMatchingImportJob[];
}

export interface MatchedPhoto {
  photo: SelectedPhoto;

  participant: PhotoParticipantCandidate | null;

  status: PhotoMatchStatus;

  method: PhotoMatchMethod | null;

  replaceExistingPhoto: boolean;

  message: string | null;
}

export interface PhotoMatchingSummary {
  totalFiles: number;

  matchedFiles: number;

  unmatchedFiles: number;

  conflictingFiles: number;

  existingPhotoFiles: number;

  readyFiles: number;
}