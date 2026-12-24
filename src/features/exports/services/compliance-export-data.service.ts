import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  validateExportConfiguration,
} from "./export-configuration.service";

import {
  COMPLIANCE_EXPORT_LIMITS,
  COMPLIANCE_DOCUMENT_TYPES,
  COMPLIANCE_REPORT_LABELS,
} from "../constants/compliance-export.constants";

import type {
  ComplianceExportRequest,
  ComplianceExportDataset,
  ParticipantComplianceRow,
  ComplianceSummary,
} from "../types/compliance-export.types";

import type {
  Database,
} from "@/types/database.types";

type Participant = Pick<
  Database["public"]["Tables"]["participants"]["Row"],
  | "id"
  | "registration_id"
  | "surname"
  | "first_name"
  | "state_id"
  | "school_id"
  | "verification_status"
  | "biometric_status"
>;

interface DocumentAvailabilityRecord {
  passport: boolean;

  signedForm: boolean;
}

function chunk<T>(
  values: T[],
  size: number
): T[][] {
  const batches: T[][] = [];

  for (
    let index = 0;
    index < values.length;
    index += size
  ) {
    batches.push(
      values.slice(index, index + size)
    );
  }

  return batches;
}

function unique(
  values: string[]
): string[] {
  return [...new Set(values)];
}

function nigeriaDateBoundary(
  date: string,
  nextDay = false
): string {
  const value = new Date(
    `${date}T00:00:00+01:00`
  );

  if (nextDay) {
    value.setUTCDate(
      value.getUTCDate() + 1
    );
  }

  return value.toISOString();
}

function calculateRate(
  numerator: number,
  denominator: number
): number {
  if (denominator === 0) {
    return 0;
  }

  return Number(
    (
      numerator /
      denominator *
      100
    ).toFixed(2)
  );
}

function calculateSummary(
  rows: ParticipantComplianceRow[]
): ComplianceSummary {
  const summary: ComplianceSummary = {
    totalParticipants: rows.length,

    verifiedParticipants: 0,

    participantsNotVerified: 0,

    passportAvailable: 0,

    passportMissing: 0,

    signedFormAvailable: 0,

    signedFormMissing: 0,

    participantsWithMissingDocuments: 0,

    participantsWithCompleteDocuments: 0,

    verificationRate: 0,

    documentCompletionRate: 0,

    biometricStatusCounts: {},

    verificationStatusCounts: {},
  };

  for (const row of rows) {
    if (
      row.verificationStatus ===
      "VERIFIED"
    ) {
      summary.verifiedParticipants += 1;
    } else {
      summary.participantsNotVerified += 1;
    }

    if (
      row.passportStatus === "AVAILABLE"
    ) {
      summary.passportAvailable += 1;
    } else {
      summary.passportMissing += 1;
    }

    if (
      row.signedFormStatus === "AVAILABLE"
    ) {
      summary.signedFormAvailable += 1;
    } else {
      summary.signedFormMissing += 1;
    }

    if (row.missingDocuments.length > 0) {
      summary.participantsWithMissingDocuments += 1;
    } else {
      summary.participantsWithCompleteDocuments += 1;
    }

    summary.biometricStatusCounts[
      row.biometricStatus
    ] =
      (
        summary.biometricStatusCounts[
          row.biometricStatus
        ] ?? 0
      ) + 1;

    summary.verificationStatusCounts[
      row.verificationStatus
    ] =
      (
        summary.verificationStatusCounts[
          row.verificationStatus
        ] ?? 0
      ) + 1;
  }

  summary.verificationRate =
    calculateRate(
      summary.verifiedParticipants,
      summary.totalParticipants
    );

  summary.documentCompletionRate =
    calculateRate(
      summary.participantsWithCompleteDocuments,
      summary.totalParticipants
    );

  return summary;
}

export async function getComplianceExportData(
  request: ComplianceExportRequest
): Promise<ComplianceExportDataset> {
  await authorizeAction(
    PERMISSIONS.EXPORTS_CREATE
  );

  await authorizeAction(
    PERMISSIONS.PARTICIPANTS_VIEW
  );

  const reportType =
    request.configuration.reportType;

  if (
    reportType === "VERIFICATION"
  ) {
    await authorizeAction(
      PERMISSIONS.VERIFICATION_VIEW
    );
  }

  if (
    reportType === "BIOMETRIC_COMPLIANCE"
  ) {
    await authorizeAction(
      PERMISSIONS.BIOMETRICS_VIEW
    );
  }

  // Document information is included in all
  // reports except biometric-only reports.
  if (
    reportType !== "BIOMETRIC_COMPLIANCE"
  ) {
    await authorizeAction(
      PERMISSIONS.DOCUMENTS_VIEW
    );

    await authorizeAction(
      PERMISSIONS.BIOMETRICS_VIEW
    );
  }

  const configuration =
    await validateExportConfiguration(
      request.configuration
    );

  const {
    editionId,
    stateId,
    filters,
  } = configuration;

  const supabase =
    await createClient();

  const {
    PAGE_SIZE,
    REFERENCE_BATCH_SIZE,
    MAX_PARTICIPANTS,
    MAX_DOCUMENT_RECORDS,
  } = COMPLIANCE_EXPORT_LIMITS;

  // ==========================================
  // 1. CHAMPIONSHIP METADATA
  // ==========================================

  const {
    data: edition,
    error: editionError,
  } = await supabase
    .from("championship_editions")
    .select("id,name,year")
    .eq("id", editionId)
    .single();

  if (editionError) {
    handleDatabaseError(editionError);
  }

  if (!edition) {
    throw new BulkManagementError(
      "Championship edition unavailable.",
      "NOT_FOUND"
    );
  }

  let stateName =
    "All authorized states";

  if (stateId) {
    const { data, error } =
      await supabase
        .from("states")
        .select("name")
        .eq("id", stateId)
        .single();

    if (error) {
      handleDatabaseError(error);
    }

    if (!data) {
      throw new BulkManagementError(
        "State unavailable.",
        "NOT_FOUND"
      );
    }

    stateName = data.name;
  }

  // ==========================================
  // 2. PARTICIPANT RECORDS
  // ==========================================

  const participants: Participant[] = [];

  let cursor: string | null = null;

  let scannedParticipants = 0;

  while (true) {
    let query = supabase
      .from("participants")
      .select(`
        id,
        registration_id,
        surname,
        first_name,
        state_id,
        school_id,
        verification_status,
        biometric_status
      `)
      .eq("edition_id", editionId)
      .is("deleted_at", null);

    if (stateId) {
      query = query.eq(
        "state_id",
        stateId
      );
    }

    if (filters.schoolId) {
      query = query.eq(
        "school_id",
        filters.schoolId
      );
    }

    if (filters.gender) {
      query = query.eq(
        "gender",
        filters.gender
      );
    }

    if (filters.verificationStatus) {
      query = query.eq(
        "verification_status",
        filters.verificationStatus
      );
    }

    if (filters.dateFrom) {
      query = query.gte(
        "created_at",
        nigeriaDateBoundary(
          filters.dateFrom
        )
      );
    }

    if (filters.dateTo) {
      query = query.lt(
        "created_at",
        nigeriaDateBoundary(
          filters.dateTo,
          true
        )
      );
    }

    if (cursor) {
      query = query.gt(
        "id",
        cursor
      );
    }

    const { data, error } =
      await query
        .order("id")
        .limit(PAGE_SIZE);

    if (error) {
      handleDatabaseError(error);
    }

    const records = data ?? [];

    scannedParticipants += records.length;

    if (
      scannedParticipants >
      MAX_PARTICIPANTS
    ) {
      throw new BulkManagementError(
        "This report exceeds the 5,000-participant limit. Select a narrower report scope.",
        "VALIDATION_ERROR"
      );
    }

    participants.push(
      ...records.filter(
        (participant) => {
          if (!filters.biometricStatus) {
            return true;
          }

          return (
            String(
              participant.biometric_status
            ) === filters.biometricStatus
          );
        }
      )
    );

    if (records.length < PAGE_SIZE) {
      break;
    }

    cursor =
      records[records.length - 1].id;
  }

  // ==========================================
  // 3. SCHOOL REFERENCES
  // ==========================================

  const schools =
    new Map<string, string>();

  for (const ids of chunk(
    unique(
      participants.map(
        (participant) =>
          participant.school_id
      )
    ),
    REFERENCE_BATCH_SIZE
  )) {
    const { data, error } =
      await supabase
        .from("schools")
        .select("id,name")
        .in("id", ids);

    if (error) {
      handleDatabaseError(error);
    }

    for (const school of data ?? []) {
      schools.set(
        school.id,
        school.name
      );
    }
  }

  // ==========================================
  // 4. STATE REFERENCES
  // ==========================================

  const states =
    new Map<string, string>();

  for (const ids of chunk(
    unique(
      participants.map(
        (participant) =>
          participant.state_id
      )
    ),
    REFERENCE_BATCH_SIZE
  )) {
    const { data, error } =
      await supabase
        .from("states")
        .select("id,name")
        .in("id", ids);

    if (error) {
      handleDatabaseError(error);
    }

    for (const state of data ?? []) {
      states.set(
        state.id,
        state.name
      );
    }
  }

  // ==========================================
  // 5. DOCUMENT AVAILABILITY
  // ==========================================

  const documentAvailability =
    new Map<
      string,
      DocumentAvailabilityRecord
    >();

  let documentRecords = 0;

  const includeDocuments =
    reportType !== "BIOMETRIC_COMPLIANCE";

  if (includeDocuments) {
    for (const ids of chunk(
      participants.map(
        (participant) => participant.id
      ),
      REFERENCE_BATCH_SIZE
    )) {
      for (
        let offset = 0;
        ;
        offset += PAGE_SIZE
      ) {
        let query = supabase
          .from("participant_documents")
          .select(`
            id,
            participant_id,
            document_type
          `)
          .in("participant_id", ids)
          .in("document_type", [
            COMPLIANCE_DOCUMENT_TYPES.PASSPORT,

            COMPLIANCE_DOCUMENT_TYPES.SIGNED_FORM,
          ])
          .eq("is_current", true)
          .eq("upload_status", "READY")
          .is("storage_deleted_at", null);

        if (stateId) {
          query = query.eq(
            "state_id",
            stateId
          );
        }

        const { data, error } =
          await query
            .order("id")
            .range(
              offset,
              offset + PAGE_SIZE - 1
            );

        if (error) {
          handleDatabaseError(error);
        }

        const records = data ?? [];

        documentRecords += records.length;

        if (
          documentRecords >
          MAX_DOCUMENT_RECORDS
        ) {
          throw new BulkManagementError(
            "Too many document records. Narrow the report scope.",
            "VALIDATION_ERROR"
          );
        }

        for (const document of records) {
          const availability =
            documentAvailability.get(
              document.participant_id
            ) ?? {
              passport: false,
              signedForm: false,
            };

          if (
            document.document_type ===
            COMPLIANCE_DOCUMENT_TYPES.PASSPORT
          ) {
            availability.passport = true;
          }

          if (
            document.document_type ===
            COMPLIANCE_DOCUMENT_TYPES.SIGNED_FORM
          ) {
            availability.signedForm = true;
          }

          documentAvailability.set(
            document.participant_id,
            availability
          );
        }

        if (records.length < PAGE_SIZE) {
          break;
        }
      }
    }
  }

  // ==========================================
  // 6. BUILD COMPLIANCE ROWS
  // ==========================================

  const allRows: ParticipantComplianceRow[] =
    participants.map((participant) => {
      const availability =
        documentAvailability.get(
          participant.id
        ) ?? {
          passport: false,
          signedForm: false,
        };

      const missingDocuments: string[] = [];

      if (includeDocuments) {
        if (!availability.passport) {
          missingDocuments.push(
            "Passport Photograph"
          );
        }

        if (!availability.signedForm) {
          missingDocuments.push(
            "Signed Registration Form"
          );
        }
      }

      return {
        registrationId:
          participant.registration_id,

        surname:
          participant.surname,

        firstName:
          participant.first_name,

        state:
          states.get(participant.state_id) ??
          "Unavailable state",

        school:
          schools.get(participant.school_id) ??
          "Unavailable school",

        verificationStatus:
          String(
            participant.verification_status
          ),

        biometricStatus:
          String(
            participant.biometric_status
          ),

        passportStatus:
          availability.passport
            ? "AVAILABLE"
            : "MISSING",

        signedFormStatus:
          availability.signedForm
            ? "AVAILABLE"
            : "MISSING",

        missingDocuments,
      };
    });

  // ==========================================
  // 7. SUMMARY AND OUTSTANDING FILTER
  // ==========================================

  const summary =
    calculateSummary(allRows);

  let rows = allRows;

  if (request.outstandingOnly) {
    if (reportType === "VERIFICATION") {
      rows = allRows.filter(
        (row) =>
          row.verificationStatus !==
          "VERIFIED"
      );
    }

    if (
      reportType === "DOCUMENT_COMPLIANCE"
    ) {
      rows = allRows.filter(
        (row) =>
          row.missingDocuments.length > 0
      );
    }
  }

  rows.sort(
    (first, second) =>
      first.state.localeCompare(
        second.state
      ) ||
      first.school.localeCompare(
        second.school
      ) ||
      first.registrationId.localeCompare(
        second.registrationId
      )
  );

  return {
    reportType,

    reportName:
      COMPLIANCE_REPORT_LABELS[reportType],

    editionName:
      `${edition.name} (${edition.year})`,

    stateName,

    generatedAt:
      new Date().toISOString(),

    outstandingOnly:
      request.outstandingOnly,

    summary,

    rows,
  };
}