import type {
  ExportColumn,
  ExportCategory,
} from "../types/export.types";

export const PARTICIPANT_EXPORT_COLUMNS: ExportColumn[] = [
  {
    key: "registrationId",
    label: "Registration ID",
    width: 28,
    defaultSelected: true,
  },
  {
    key: "fullName",
    label: "Full Name",
    width: 35,
    defaultSelected: true,
  },
  {
    key: "schoolName",
    label: "School",
    width: 40,
    defaultSelected: true,
  },
  {
    key: "state",
    label: "State",
    width: 22,
    defaultSelected: true,
  },
  {
    key: "verificationStatus",
    label: "Verification Status",
    width: 25,
    defaultSelected: true,
  },
  {
    key: "biometricStatus",
    label: "Biometric Status",
    width: 25,
    defaultSelected: true,
  },
  {
    key: "dateOfBirth",
    label: "Date of Birth",
    width: 18,
    defaultSelected: false,
  },
  {
    key: "position",
    label: "Playing Position",
    width: 20,
    defaultSelected: false,
  },
  {
    key: "jerseyNumber",
    label: "Jersey Number",
    width: 18,
    defaultSelected: false,
  },
  {
    key: "admissionNumber",
    label: "Admission Number",
    width: 25,
    defaultSelected: false,
  },
  {
    key: "maskedNin",
    label: "Masked NIN",
    width: 20,
    defaultSelected: false,
  },
  {
    key: "registeredAt",
    label: "Registration Date",
    width: 25,
    defaultSelected: true,
  },
];

export const SCHOOL_EXPORT_COLUMNS: ExportColumn[] = [
  {
    key: "schoolCode",
    label: "School Code",
    width: 22,
    defaultSelected: true,
  },
  {
    key: "name",
    label: "School Name",
    width: 40,
    defaultSelected: true,
  },
  {
    key: "state",
    label: "State",
    width: 22,
    defaultSelected: true,
  },
  {
    key: "lga",
    label: "Local Government Area",
    width: 28,
    defaultSelected: true,
  },
  {
    key: "schoolType",
    label: "School Type",
    width: 18,
    defaultSelected: true,
  },
  {
    key: "address",
    label: "Address",
    width: 45,
    defaultSelected: true,
  },
  {
    key: "totalParticipants",
    label: "Total Participants",
    width: 22,
    defaultSelected: true,
  },
  {
    key: "verifiedParticipants",
    label: "Verified Participants",
    width: 24,
    defaultSelected: true,
  },
];

export function getExportColumns(
  category: ExportCategory
): ExportColumn[] {
  if (category === "SCHOOLS") {
    return SCHOOL_EXPORT_COLUMNS;
  }

  if (category === "VERIFICATION") {
    return PARTICIPANT_EXPORT_COLUMNS.filter((column) =>
      [
        "registrationId",
        "fullName",
        "schoolName",
        "state",
        "verificationStatus",
        "registeredAt",
      ].includes(column.key)
    );
  }

  if (category === "BIOMETRICS") {
    return PARTICIPANT_EXPORT_COLUMNS.filter((column) =>
      [
        "registrationId",
        "fullName",
        "schoolName",
        "state",
        "biometricStatus",
      ].includes(column.key)
    );
  }

  return PARTICIPANT_EXPORT_COLUMNS;
}