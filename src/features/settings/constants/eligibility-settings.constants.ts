import type {
  VerificationReadinessChecks,
} from "../types/eligibility-settings.types";

export const ELIGIBILITY_AGE_LIMITS = {
  MINIMUM: 0,
  MAXIMUM: 100,
} as const;

export const ELIGIBILITY_MESSAGES = {
  UPDATED: "Eligibility settings updated successfully.",

  LOAD_FAILED:
    "Unable to load eligibility settings.",

  UPDATE_FAILED:
    "Unable to update eligibility settings.",

  CONFLICT:
    "Settings have changed. Reload before saving again.",

  NO_CHANGES:
    "No eligibility settings have changed.",
} as const;

export const VERIFICATION_REQUIREMENTS = [
  {
    title: "Active school",
    description:
      "Participant must belong to an active registered school.",
  },
  {
    title: "Passport photograph",
    description:
      "A current, successfully uploaded passport photograph is required.",
  },
  {
    title: "Signed registration form",
    description:
      "The official registration form must contain all required signatures.",
  },
  {
    title: "Two thumbprints",
    description:
      "Both left and right thumbprints must be captured using supported hardware.",
  },
  {
    title: "Documented biometric exemption",
    description:
      "An approved exemption must reference valid supporting evidence.",
  },
  {
    title: "Sports registration",
    description:
      "At least one championship sport must be registered.",
  },
  {
    title: "State administrator verification",
    description:
      "Only the assigned state administrator may make verification decisions.",
  },
] as const;

export const READINESS_CHECK_LABELS: Record<
  keyof VerificationReadinessChecks,
  string
> = {
  registrationActive: "Active participant registration",
  ageEligible: "Age eligibility",
  schoolEligible: "Eligible school",
  passportPhoto: "Passport photograph",
  signedRegistrationForm: "Signed registration form",
  biometrics: "Biometric compliance",
  sportsRegistration: "Sports registration",
};