import type {
  PHOTO_SELECTION_ERROR_CODES,
  SUPPORTED_PHOTO_MIME_TYPES,
} from "../constants/photo-selection.constants";

export type PhotoSelectionErrorCode =
  (typeof PHOTO_SELECTION_ERROR_CODES)[number];

export type SupportedPhotoMimeType =
  (typeof SUPPORTED_PHOTO_MIME_TYPES)[number];

export type PhotoSelectionMethod =
  | "MULTIPLE_FILES"
  | "FOLDER"
  | "ZIP";

export type PhotoSelectionStatus =
  | "VALID"
  | "INVALID";

export interface PhotoSelectionIssue {
  code: PhotoSelectionErrorCode;

  message: string;
}

export interface PhotoImageMetadata {
  width: number;

  height: number;

  contentType: SupportedPhotoMimeType;
}

export interface SelectedPhoto {
  id: string;

  file: File;

  originalFilename: string;

  matchingKey: string;

  size: number;

  status: PhotoSelectionStatus;

  metadata: PhotoImageMetadata | null;

  issues: PhotoSelectionIssue[];
}

export interface PhotoSelectionSummary {
  totalFiles: number;

  validFiles: number;

  invalidFiles: number;

  duplicateFiles: number;

  totalBytes: number;

  validBytes: number;
}

export interface PhotoSelectionProgress {
  processedFiles: number;

  totalFiles: number;
}

export interface PhotoValidationResult {
  matchingKey: string;

  metadata: PhotoImageMetadata | null;

  issues: PhotoSelectionIssue[];
}