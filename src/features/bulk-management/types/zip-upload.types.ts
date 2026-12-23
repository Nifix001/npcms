import type {
  ZIP_UPLOAD_STAGES,
} from "../constants/zip-upload.constants";


export type ZipUploadStage =
  (typeof ZIP_UPLOAD_STAGES)[number];


export interface ZipExtractionProgress {
  stage: ZipUploadStage;

  processedBytes: number;

  totalBytes: number;

  extractedFiles: number;

  skippedFiles: number;

  percentage: number;
}


export interface ZipExtractionIssue {
  filename: string;

  code:
    | "UNSUPPORTED_FILE"
    | "DUPLICATE_FILENAME"
    | "SYSTEM_FILE"
    | "EMPTY_FILE";

  message: string;
}


export interface ZipExtractionResult {
  archiveName: string;

  archiveSize: number;

  files: File[];

  totalExtractedBytes: number;

  skippedFiles: number;

  issues: ZipExtractionIssue[];
}


export interface ZipExtractionOptions {
  signal?: AbortSignal;

  onProgress?: (
    progress: ZipExtractionProgress
  ) => void;
}


export type ZipSelectionStatus =
  | "IDLE"
  | "EXTRACTING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";