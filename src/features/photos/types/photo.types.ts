
export type PhotoUploadMode =
  | "INDIVIDUAL"
  | "BULK";

export type PhotoUploadStatus =
  | "MATCHED"
  | "REPLACEMENT_REQUIRED"
  | "UNMATCHED"
  | "INVALID"
  | "DUPLICATE"
  | "UNAUTHORIZED"
  | "UPLOADED"
  | "FAILED";

export interface StoredPhoto {
  id: string;
  participantId: string;
  registrationId: string;
  stateId: string;

  blob: Blob;

  originalFileName: string;
  contentType: string;
  size: number;

  width: number;
  height: number;

  uploadedBy: string;
  uploadedAt: string;
}

export interface ProcessedPhoto {
  blob: Blob;
  width: number;
  height: number;
  originalFileName: string;
}

export interface PhotoUploadItem {
  id: string;
  fileName: string;

  participantId: string | null;
  registrationId: string | null;
  participantName: string;

  status: PhotoUploadStatus;
  message: string;

  photo: ProcessedPhoto | null;
  expectedReference?: string;
}

export interface PhotoUploadJob {
  id: string;
  fileName: string;

  mode: PhotoUploadMode;

  totalFiles: number;
  successfulFiles: number;
  failedFiles: number;

  status:
    | "COMPLETED"
    | "PARTIALLY_COMPLETED"
    | "FAILED";

  stateId: string | null;

  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string;
}

export const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

export const MAX_ZIP_SIZE = 25 * 1024 * 1024;

export const MAX_ZIP_IMAGES = 100;

export const MAX_TOTAL_IMAGE_BYTES =
  100 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const PHOTO_STATUS_LABELS: Record<
  PhotoUploadStatus,
  string
> = {
  MATCHED: "Matched",
  REPLACEMENT_REQUIRED: "Replacement required",
  UNMATCHED: "Unmatched",
  INVALID: "Invalid image",
  DUPLICATE: "Duplicate",
  UNAUTHORIZED: "Unauthorized",
  UPLOADED: "Uploaded",
  FAILED: "Failed",
};
