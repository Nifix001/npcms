export const PARTICIPANT_EXPORT_COLUMNS = [
  {
    key: "registrationId",
    label: "Registration ID",
    width: 27,
    required: true,
    defaultSelected: true,
  },
  {
    key: "surname",
    label: "Surname",
    width: 22,
    required: false,
    defaultSelected: true,
  },
  {
    key: "firstName",
    label: "First Name",
    width: 22,
    required: false,
    defaultSelected: true,
  },
  {
    key: "otherNames",
    label: "Other Names",
    width: 25,
    required: false,
    defaultSelected: false,
  },
  {
    key: "gender",
    label: "Gender",
    width: 14,
    required: false,
    defaultSelected: true,
  },
  {
    key: "dateOfBirth",
    label: "Date of Birth",
    width: 18,
    required: false,
    defaultSelected: false,
  },
  {
    key: "state",
    label: "State",
    width: 22,
    required: false,
    defaultSelected: true,
  },
  {
    key: "school",
    label: "School",
    width: 40,
    required: false,
    defaultSelected: true,
  },
  {
    key: "admissionNumber",
    label: "Admission Number",
    width: 23,
    required: false,
    defaultSelected: false,
  },
  {
    key: "yearAdmitted",
    label: "Year Admitted",
    width: 18,
    required: false,
    defaultSelected: false,
  },
  {
    key: "sports",
    label: "Sports",
    width: 35,
    required: false,
    defaultSelected: true,
  },
  {
    key: "events",
    label: "Championship Events",
    width: 40,
    required: false,
    defaultSelected: true,
  },
  {
    key: "verificationStatus",
    label: "Verification Status",
    width: 23,
    required: false,
    defaultSelected: true,
  },
  {
    key: "biometricStatus",
    label: "Biometric Status",
    width: 25,
    required: false,
    defaultSelected: true,
  },
  {
    key: "registrationDate",
    label: "Registration Date",
    width: 24,
    required: false,
    defaultSelected: true,
  },
] as const;

export type ParticipantExportColumnKey =
  (typeof PARTICIPANT_EXPORT_COLUMNS)[number]["key"];

export const DEFAULT_PARTICIPANT_EXPORT_COLUMNS =
  PARTICIPANT_EXPORT_COLUMNS
    .filter((column) => column.defaultSelected)
    .map((column) => column.key);

export const PARTICIPANT_EXPORT_LIMITS = {
  PAGE_SIZE: 500,

  MAX_RECORDS: 5000,

  MAX_SPORT_ENTRIES: 50000,

  MAX_FILE_SIZE_BYTES: 4 * 1024 * 1024,

  REFERENCE_BATCH_SIZE: 100,
} as const;