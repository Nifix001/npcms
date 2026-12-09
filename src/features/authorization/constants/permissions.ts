
import type { AdminRole } from "@/types/auth.types";

export const PERMISSIONS = {
  // Dashboard
  DASHBOARD_VIEW: "dashboard.view",

  // Participants
  PARTICIPANTS_VIEW: "participants.view",
  PARTICIPANTS_CREATE: "participants.create",
  PARTICIPANTS_UPDATE: "participants.update",
  PARTICIPANTS_ARCHIVE: "participants.archive",

  // Schools
  SCHOOLS_VIEW: "schools.view",
  SCHOOLS_CREATE: "schools.create",
  SCHOOLS_UPDATE: "schools.update",
  SCHOOLS_ARCHIVE: "schools.archive",

  // States
  STATES_VIEW: "states.view",

  // Sports and championship events
  SPORTS_VIEW: "sports.view",
  SPORTS_MANAGE: "sports.manage",
  CHAMPIONSHIP_EVENTS_MANAGE: "championship_events.manage",

  // Verification
  VERIFICATION_VIEW: "verification.view",
  PARTICIPANTS_VERIFY: "participants.verify",
  PARTICIPANTS_REJECT: "participants.reject",
  PARTICIPANTS_REQUEST_CORRECTION:
    "participants.request_correction",

  // Biometrics
  BIOMETRICS_VIEW: "biometrics.view",
  BIOMETRICS_ENROLL: "biometrics.enroll",
  BIOMETRICS_REQUEST_EXEMPTION:
    "biometrics.request_exemption",
  BIOMETRICS_APPROVE_EXEMPTION:
    "biometrics.approve_exemption",
  BIOMETRICS_REJECT_EXEMPTION:
    "biometrics.reject_exemption",

  // Data management
  IMPORTS_VIEW: "imports.view",
  IMPORTS_CREATE: "imports.create",

  PHOTOS_VIEW: "photos.view",
  PHOTOS_UPLOAD: "photos.upload",

  DOCUMENTS_VIEW: "documents.view",
  DOCUMENTS_UPLOAD: "documents.upload",

  ID_CARDS_VIEW: "id_cards.view",
  ID_CARDS_GENERATE: "id_cards.generate",

  EXPORTS_VIEW: "exports.view",
  EXPORTS_CREATE: "exports.create",

  // Administration
  ADMINISTRATORS_VIEW: "administrators.view",

  ADMINISTRATORS_MANAGE_STATE:
    "administrators.manage_state",

  ADMINISTRATORS_MANAGE_NATIONAL:
    "administrators.manage_national",

  AUDIT_LOGS_VIEW: "audit_logs.view",

  SETTINGS_VIEW: "settings.view",
  SETTINGS_UPDATE: "settings.update",

  // Account
  PROFILE_VIEW: "profile.view",
  PROFILE_UPDATE: "profile.update",
} as const;

export type Permission =
  (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const P = PERMISSIONS;

const COMMON_PERMISSIONS: readonly Permission[] = [
  P.DASHBOARD_VIEW,

  P.PARTICIPANTS_VIEW,
  P.PARTICIPANTS_CREATE,
  P.PARTICIPANTS_UPDATE,
  P.PARTICIPANTS_ARCHIVE,

  P.SCHOOLS_VIEW,
  P.SCHOOLS_CREATE,
  P.SCHOOLS_UPDATE,
  P.SCHOOLS_ARCHIVE,

  P.SPORTS_VIEW,

  P.VERIFICATION_VIEW,

  P.BIOMETRICS_VIEW,
  P.BIOMETRICS_ENROLL,
  P.BIOMETRICS_REQUEST_EXEMPTION,

  P.IMPORTS_VIEW,
  P.IMPORTS_CREATE,

  P.PHOTOS_VIEW,
  P.PHOTOS_UPLOAD,

  P.DOCUMENTS_VIEW,
  P.DOCUMENTS_UPLOAD,

  P.ID_CARDS_VIEW,
  P.ID_CARDS_GENERATE,

  P.EXPORTS_VIEW,
  P.EXPORTS_CREATE,

  P.AUDIT_LOGS_VIEW,

  P.PROFILE_VIEW,
  P.PROFILE_UPDATE,
];

export const ROLE_PERMISSIONS: Record<
  AdminRole,
  readonly Permission[]
> = {
  SUPER_ADMIN: [
    ...COMMON_PERMISSIONS,

    P.STATES_VIEW,

    P.PARTICIPANTS_VERIFY,
    P.PARTICIPANTS_REJECT,
    P.PARTICIPANTS_REQUEST_CORRECTION,

    P.BIOMETRICS_APPROVE_EXEMPTION,
    P.BIOMETRICS_REJECT_EXEMPTION,

    P.ADMINISTRATORS_VIEW,
    P.ADMINISTRATORS_MANAGE_STATE,
    P.ADMINISTRATORS_MANAGE_NATIONAL,

    P.SETTINGS_VIEW,
    P.SETTINGS_UPDATE,

    P.SPORTS_MANAGE,
    P.CHAMPIONSHIP_EVENTS_MANAGE,
  ],

  NATIONAL_ADMIN: [
    ...COMMON_PERMISSIONS,

    P.STATES_VIEW,

    P.PARTICIPANTS_VERIFY,
    P.PARTICIPANTS_REJECT,
    P.PARTICIPANTS_REQUEST_CORRECTION,

    P.BIOMETRICS_APPROVE_EXEMPTION,
    P.BIOMETRICS_REJECT_EXEMPTION,

    P.ADMINISTRATORS_VIEW,
    P.ADMINISTRATORS_MANAGE_STATE,

    P.SPORTS_MANAGE,
    P.CHAMPIONSHIP_EVENTS_MANAGE,
  ],

  STATE_ADMIN: [
    ...COMMON_PERMISSIONS,

    P.PARTICIPANTS_VERIFY,
    P.PARTICIPANTS_REJECT,
    P.PARTICIPANTS_REQUEST_CORRECTION,

    P.BIOMETRICS_APPROVE_EXEMPTION,
    P.BIOMETRICS_REJECT_EXEMPTION,
  ],
};
