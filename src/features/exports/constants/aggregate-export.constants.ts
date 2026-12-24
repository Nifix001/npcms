export const AGGREGATE_REPORT_TYPES = [
  "SCHOOLS",
  "STATES",
  "SPORTS",
  "NATIONAL_SUMMARY",
] as const;

export const AGGREGATE_EXPORT_FORMATS = [
  "XLSX",
  "CSV",
] as const;

export const AGGREGATE_REPORT_LABELS = {
  SCHOOLS: "School Participation Report",
  STATES: "State Participation Report",
  SPORTS: "Sports Participation Report",
  NATIONAL_SUMMARY: "National Championship Summary",
} as const;

export const AGGREGATE_EXPORT_LIMITS = {
  PAGE_SIZE: 500,
  MAX_PARTICIPANTS: 50000,
  MAX_SPORT_ENTRIES: 200000,
  MAX_REFERENCE_RECORDS: 50000,
  MAX_FILE_SIZE_BYTES: 4 * 1024 * 1024,
  MAX_REQUEST_BYTES: 16 * 1024,
} as const;

export const AGGREGATE_EXPORT_COLUMNS = {
  SCHOOLS: [
    "State",
    "School Code",
    "School",
    "Total Participants",
    "Male",
    "Female",
    "Verified",
    "Pending",
    "Rejected",
    "Other Verification Status",
    "Biometric Enrolled",
    "Biometric Exempted",
    "Biometric Outstanding",
    "Sports Represented",
    "Sport Entries",
    "Verification Rate (%)",
  ],

  STATES: [
    "State",
    "Participating Schools",
    "Total Participants",
    "Male",
    "Female",
    "Verified",
    "Pending",
    "Rejected",
    "Other Verification Status",
    "Biometric Enrolled",
    "Biometric Exempted",
    "Biometric Outstanding",
    "Sports Represented",
    "Sport Entries",
    "Verification Rate (%)",
  ],

  SPORTS: [
    "Sport Code",
    "Sport",
    "Unique Participants",
    "Male",
    "Female",
    "Verified",
    "Participating Schools",
    "Participating States",
    "Events Represented",
    "Total Sport Entries",
  ],

  NATIONAL_SUMMARY: [
    "Metric",
    "Value",
  ],
} as const;