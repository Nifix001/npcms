import {

  BIOMETRIC_AUDIT_EVENTS,

  VERIFICATION_AUDIT_EVENTS,

  BIOMETRIC_VERIFICATION_AUDIT_EVENTS,

  BIOMETRIC_VERIFICATION_AUDIT_LABELS,

  BIOMETRIC_VERIFICATION_AUDIT_DESCRIPTIONS,

  STATE_VERIFIER_ONLY_AUDIT_EVENTS,

  type BiometricAuditEvent,

  type VerificationAuditEvent,

  type BiometricVerificationAuditEvent,

} from "../constants/biometric-verification-audit.constants";


const biometricEvents = new Set<string>(

  BIOMETRIC_AUDIT_EVENTS

);


const verificationEvents = new Set<string>(

  VERIFICATION_AUDIT_EVENTS

);


const allEvents = new Set<string>(

  BIOMETRIC_VERIFICATION_AUDIT_EVENTS

);


const stateVerifierEvents = new Set<string>(

  STATE_VERIFIER_ONLY_AUDIT_EVENTS

);


export function isBiometricAuditEvent(

  value: unknown

): value is BiometricAuditEvent {

  return (

    typeof value === "string" &&

    biometricEvents.has(value)

  );

}


export function isVerificationAuditEvent(

  value: unknown

): value is VerificationAuditEvent {

  return (

    typeof value === "string" &&

    verificationEvents.has(value)

  );

}


export function isBiometricVerificationAuditEvent(

  value: unknown

): value is BiometricVerificationAuditEvent {

  return (

    typeof value === "string" &&

    allEvents.has(value)

  );

}


export function requiresStateVerifier(

  action: unknown

): boolean {

  return (

    typeof action === "string" &&

    stateVerifierEvents.has(action)

  );

}


export function getBiometricVerificationAuditLabel(

  action: string

): string {

  if (!isBiometricVerificationAuditEvent(action)) {

    return "Biometric or verification activity";

  }


  return BIOMETRIC_VERIFICATION_AUDIT_LABELS[action];

}


export function getBiometricVerificationAuditDescription(

  action: string

): string {

  if (!isBiometricVerificationAuditEvent(action)) {

    return "A biometric or verification activity was recorded.";

  }


  return BIOMETRIC_VERIFICATION_AUDIT_DESCRIPTIONS[action];

}


export function getBiometricVerificationAuditCategory(

  action: string

): "BIOMETRIC" | "VERIFICATION" | "UNKNOWN" {

  if (isBiometricAuditEvent(action)) {

    return "BIOMETRIC";

  }


  if (isVerificationAuditEvent(action)) {

    return "VERIFICATION";

  }


  return "UNKNOWN";

}