export const ID_CARD_ELIGIBILITY_CHECKS = [
  "registrationActive",
  "verified",
  "passportPhoto",
  "signedRegistrationForm",
  "biometrics",
  "sportsRegistration",
  "editionValid",
] as const;

export const ID_CARD_BIOMETRIC_BASES = [
  "HARDWARE",
  "APPROVED_EXEMPTION",
  "INCOMPLETE",
] as const;

export const ID_CARD_ELIGIBILITY_LABELS = {
  registrationActive:
    "Active participant registration",

  verified:
    "Participant verification completed",

  passportPhoto:
    "Passport photograph available",

  signedRegistrationForm:
    "Signed registration form available",

  biometrics:
    "Biometric requirements satisfied",

  sportsRegistration:
    "Sports registration completed",

  editionValid:
    "Championship edition valid",
} as const;

export const ID_CARD_ELIGIBILITY_MESSAGES = {
  registrationActive:
    "The participant registration is archived.",

  verified:
    "The assigned state administrator must verify this participant.",

  passportPhoto:
    "Upload a valid passport photograph.",

  signedRegistrationForm:
    "Upload the signed registration form.",

  biometrics:
    "Complete both hardware thumbprint captures or obtain an approved biometric exemption.",

  sportsRegistration:
    "Register the participant for at least one sport.",

  editionValid:
    "The championship card validity period has ended.",
} as const;

export const ID_CARD_ISSUANCE_MESSAGES = {
  SUCCESS:
    "Participant ID card issued successfully.",

  EXISTING:
    "The existing active ID card has been retrieved.",

  INELIGIBLE:
    "The participant does not meet all ID card eligibility requirements.",
} as const;