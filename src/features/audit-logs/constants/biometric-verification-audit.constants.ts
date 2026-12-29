export const BIOMETRIC_AUDIT_EVENTS = [

  "BIOMETRIC_ENROLLED",

  "BIOMETRIC_REENROLLED",

  "BIOMETRIC_EXEMPTION_REQUESTED",

  "BIOMETRIC_EXEMPTION_APPROVED",

  "BIOMETRIC_EXEMPTION_REJECTED",

] as const;


export const VERIFICATION_AUDIT_EVENTS = [

  "PARTICIPANT_VERIFIED",

  "PARTICIPANT_REJECTED",

  "PARTICIPANT_CORRECTION_REQUESTED",

  "PARTICIPANT_VERIFICATION_INVALIDATED",

] as const;


export const BIOMETRIC_VERIFICATION_AUDIT_EVENTS = [

  ...BIOMETRIC_AUDIT_EVENTS,

  ...VERIFICATION_AUDIT_EVENTS,

] as const;


export type BiometricAuditEvent =

  (typeof BIOMETRIC_AUDIT_EVENTS)[number];


export type VerificationAuditEvent =

  (typeof VERIFICATION_AUDIT_EVENTS)[number];


export type BiometricVerificationAuditEvent =

  (typeof BIOMETRIC_VERIFICATION_AUDIT_EVENTS)[number];


export const STATE_VERIFIER_ONLY_AUDIT_EVENTS = [

  "BIOMETRIC_EXEMPTION_APPROVED",

  "BIOMETRIC_EXEMPTION_REJECTED",

  "PARTICIPANT_VERIFIED",

  "PARTICIPANT_REJECTED",

  "PARTICIPANT_CORRECTION_REQUESTED",

] as const;


export const BIOMETRIC_VERIFICATION_AUDIT_LABELS: Readonly<

  Record<BiometricVerificationAuditEvent, string>

> = {

  BIOMETRIC_ENROLLED:

    "Biometric enrolment completed",

  BIOMETRIC_REENROLLED:

    "Biometric capture replaced",

  BIOMETRIC_EXEMPTION_REQUESTED:

    "Biometric exemption requested",

  BIOMETRIC_EXEMPTION_APPROVED:

    "Biometric exemption approved",

  BIOMETRIC_EXEMPTION_REJECTED:

    "Biometric exemption rejected",

  PARTICIPANT_VERIFIED:

    "Participant verified",

  PARTICIPANT_REJECTED:

    "Participant rejected",

  PARTICIPANT_CORRECTION_REQUESTED:

    "Participant correction requested",

  PARTICIPANT_VERIFICATION_INVALIDATED:

    "Participant verification invalidated",

};


export const BIOMETRIC_VERIFICATION_AUDIT_DESCRIPTIONS: Readonly<

  Record<BiometricVerificationAuditEvent, string>

> = {

  BIOMETRIC_ENROLLED:

    "Both required thumbprint captures were completed.",

  BIOMETRIC_REENROLLED:

    "A previously successful thumbprint capture was replaced.",

  BIOMETRIC_EXEMPTION_REQUESTED:

    "A biometric exemption request was submitted for review.",

  BIOMETRIC_EXEMPTION_APPROVED:

    "The assigned state administrator approved a biometric exemption.",

  BIOMETRIC_EXEMPTION_REJECTED:

    "The assigned state administrator rejected a biometric exemption.",

  PARTICIPANT_VERIFIED:

    "The assigned state administrator verified the participant.",

  PARTICIPANT_REJECTED:

    "The assigned state administrator rejected the participant.",

  PARTICIPANT_CORRECTION_REQUESTED:

    "The assigned state administrator requested corrections to the participant registration.",

  PARTICIPANT_VERIFICATION_INVALIDATED:

    "The participant's previous verification is no longer valid.",

};