import type {
  BULK_PHOTO_UPLOAD_STATUSES,
} from "../constants/bulk-photo-upload.constants";

import type {
  MatchedPhoto,
} from "./photo-matching.types";

export type BulkPhotoUploadStatus =
  (typeof BULK_PHOTO_UPLOAD_STATUSES)[number];

export interface PreparedPassportPhoto {
  blob: Blob;

  fileName: string;

  contentType: "image/jpeg";

  sizeBytes: number;

  width: number;

  height: number;

  sha256: string;
}

export interface BulkPhotoUploadItem {
  photoId: string;

  participantId: string;

  registrationId: string;

  fileName: string;

  status: BulkPhotoUploadStatus;

  documentId: string | null;

  error: string | null;
}

export interface BulkPhotoUploadSummary {
  totalFiles: number;

  pendingFiles: number;

  activeFiles: number;

  uploadedFiles: number;

  failedFiles: number;

  unconfirmedFiles: number;

  skippedFiles: number;
}

export interface BulkPhotoUploadContext {
  stateId: string;

  editionId: string;

  importJobId: string | null;
}

export interface ConcurrentPhotoUploadOptions {
  matches: MatchedPhoto[];

  upload: (
    match: MatchedPhoto,

    prepared: PreparedPassportPhoto,

    onFinalizing: () => void
  ) => Promise<{
    documentId: string;
  }>;

  onUpdate: (
    item: BulkPhotoUploadItem
  ) => void;

  signal?: AbortSignal;
}