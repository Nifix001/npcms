export const ADMINISTRATOR_AUDIT_EVENTS = [
  "ADMIN_INVITATION_CREATED",
  "ADMIN_INVITATION_STATUS_CHANGED",
  "ADMIN_ACCOUNT_CREATED",
  "ADMIN_ROLE_CHANGED",
  "ADMIN_STATE_REASSIGNED",
  "ADMIN_ACCOUNT_ACTIVATED",
  "ADMIN_ACCOUNT_DEACTIVATED",
  "ADMIN_PROFILE_UPDATED",
] as const;

export const AUTHENTICATION_AUDIT_EVENTS = [
  "AUTH_LOGIN",
  "AUTH_LOGOUT",
  "AUTH_RECOVERY_REQUESTED",
  "AUTH_USER_MODIFIED",
  "AUTH_USER_INVITED",
  "PASSWORD_CHANGED",
] as const;

export const ADMINISTRATOR_SECURITY_AUDIT_EVENTS = [
  ...ADMINISTRATOR_AUDIT_EVENTS,
  ...AUTHENTICATION_AUDIT_EVENTS,
] as const;

export type AdministratorAuditEvent =
  (typeof ADMINISTRATOR_AUDIT_EVENTS)[number];

export type AuthenticationAuditEvent =
  (typeof AUTHENTICATION_AUDIT_EVENTS)[number];

export type AdministratorSecurityAuditEvent =
  (typeof ADMINISTRATOR_SECURITY_AUDIT_EVENTS)[number];

export type AdministratorAuditCategory =
  | "ADMINISTRATORS"
  | "AUTHENTICATION"
  | "PROFILE";

export const ADMINISTRATOR_WARNING_EVENTS = [
  "ADMIN_ROLE_CHANGED",
  "ADMIN_STATE_REASSIGNED",
  "ADMIN_ACCOUNT_ACTIVATED",
  "ADMIN_ACCOUNT_DEACTIVATED",
  "PASSWORD_CHANGED",
] as const;

export const ADMINISTRATOR_AUDIT_SOURCES = [
  "CENTRALIZED",
  "ADMINISTRATOR_ACTIVITY",
  "SUPABASE_AUTH",
] as const;

export type AdministratorAuditSource =
  (typeof ADMINISTRATOR_AUDIT_SOURCES)[number];

export const ADMINISTRATOR_SECURITY_AUDIT_LABELS: Readonly<
  Record<AdministratorSecurityAuditEvent, string>
> = {
  ADMIN_INVITATION_CREATED:
    "Administrator invitation created",

  ADMIN_INVITATION_STATUS_CHANGED:
    "Invitation status changed",

  ADMIN_ACCOUNT_CREATED:
    "Administrator account created",

  ADMIN_ROLE_CHANGED:
    "Administrator role changed",

  ADMIN_STATE_REASSIGNED:
    "Administrator state reassigned",

  ADMIN_ACCOUNT_ACTIVATED:
    "Administrator account activated",

  ADMIN_ACCOUNT_DEACTIVATED:
    "Administrator account deactivated",

  ADMIN_PROFILE_UPDATED:
    "Administrator profile updated",

  AUTH_LOGIN:
    "Administrator sign-in",

  AUTH_LOGOUT:
    "Administrator sign-out",

  AUTH_RECOVERY_REQUESTED:
    "Account recovery requested",

  AUTH_USER_MODIFIED:
    "Authentication account modified",

  AUTH_USER_INVITED:
    "Authentication invitation recorded",

  PASSWORD_CHANGED:
    "Administrator password changed",
};

export const ADMINISTRATOR_SECURITY_AUDIT_DESCRIPTIONS: Readonly<
  Record<AdministratorSecurityAuditEvent, string>
> = {
  ADMIN_INVITATION_CREATED:
    "An administrator invitation was created.",

  ADMIN_INVITATION_STATUS_CHANGED:
    "The status of an administrator invitation changed.",

  ADMIN_ACCOUNT_CREATED:
    "A new administrator account was created.",

  ADMIN_ROLE_CHANGED:
    "An administrator's assigned role changed.",

  ADMIN_STATE_REASSIGNED:
    "An administrator's assigned state changed.",

  ADMIN_ACCOUNT_ACTIVATED:
    "An administrator account was activated.",

  ADMIN_ACCOUNT_DEACTIVATED:
    "An administrator account was deactivated.",

  ADMIN_PROFILE_UPDATED:
    "An administrator's personal profile was updated.",

  AUTH_LOGIN:
    "The authentication provider recorded a sign-in event.",

  AUTH_LOGOUT:
    "The authentication provider recorded a sign-out event.",

  AUTH_RECOVERY_REQUESTED:
    "The authentication provider recorded an account recovery request.",

  AUTH_USER_MODIFIED:
    "The authentication provider recorded an account modification.",

  AUTH_USER_INVITED:
    "The authentication provider recorded an invitation.",

  PASSWORD_CHANGED:
    "An administrator password change was recorded.",
};