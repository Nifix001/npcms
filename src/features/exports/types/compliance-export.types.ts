import type {
  COMPLIANCE_REPORT_TYPES,
  COMPLIANCE_EXPORT_FORMATS,
} from "../constants/compliance-export.constants";

import type {
  ExportConfiguration,
} from "./export-configuration.types";

export type ComplianceReportType =
  (typeof COMPLIANCE_REPORT_TYPES)[number];

export type ComplianceExportFormat =
  (typeof COMPLIANCE_EXPORT_FORMATS)[number];

export type DocumentAvailability =
  "AVAILABLE" | "MISSING";

export interface ComplianceExportRequest {
  configuration: ExportConfiguration & {
    reportType: ComplianceReportType;

    fileFormat: ComplianceExportFormat;
  };

  outstandingOnly: boolean;
}

export interface ParticipantComplianceRow {
  registrationId: string;

  surname: string;

  firstName: string;

  state: string;

  school: string;

  verificationStatus: string;

  biometricStatus: string;

  passportStatus: DocumentAvailability;

  signedFormStatus: DocumentAvailability;

  missingDocuments: string[];
}

export interface ComplianceSummary {
  totalParticipants: number;

  verifiedParticipants: number;

  participantsNotVerified: number;

  passportAvailable: number;

  passportMissing: number;

  signedFormAvailable: number;

  signedFormMissing: number;

  participantsWithMissingDocuments: number;

  participantsWithCompleteDocuments: number;

  verificationRate: number;

  documentCompletionRate: number;

  biometricStatusCounts: Record<string, number>;

  verificationStatusCounts: Record<string, number>;
}

export interface ComplianceExportDataset {
  reportType: ComplianceReportType;

  reportName: string;

  editionName: string;

  stateName: string;

  generatedAt: string;

  outstandingOnly: boolean;

  summary: ComplianceSummary;

  rows: ParticipantComplianceRow[];
}

export interface GeneratedComplianceExport {
  buffer: Buffer;

  fileName: string;

  contentType: string;

  totalRecords: number;
}