
export type VerificationStatus =
  | "PENDING"
  | "VERIFIED"
  | "CORRECTION_REQUIRED"
  | "REJECTED";

export type VerificationDecision =
  Exclude<VerificationStatus, "PENDING">;

export interface VerificationChecklist {
  personalInformation: boolean;
  schoolInformation: boolean;
  sportsInformation: boolean;
  passportPhotograph: boolean;
  signedRegistrationForm: boolean;
  identityReviewed: boolean;
}

export const DEFAULT_VERIFICATION_CHECKLIST:
  VerificationChecklist = {
    personalInformation: false,
    schoolInformation: false,
    sportsInformation: false,
    passportPhotograph: false,
    signedRegistrationForm: false,
    identityReviewed: false,
  };

export const VERIFICATION_CHECKLIST_ITEMS: {
  key: keyof VerificationChecklist;
  label: string;
  description: string;
}[] = [
  {
    key: "personalInformation",
    label: "Personal Information",
    description:
      "Review name, date of birth, nationality and identity information.",
  },
  {
    key: "schoolInformation",
    label: "School Information",
    description:
      "Confirm school, admission number and enrolment information.",
  },
  {
    key: "sportsInformation",
    label: "Sports Information",
    description:
      "Review the participant's sports registration details.",
  },
  {
    key: "passportPhotograph",
    label: "Passport Photograph",
    description:
      "Confirm that the required passport photograph is available.",
  },
  {
    key: "signedRegistrationForm",
    label: "Signed Registration Form",
    description:
      "Review evidence containing the three required official signatures.",
  },
  {
    key: "identityReviewed",
    label: "Identity and Eligibility",
    description:
      "Confirm eligibility and resolve any known identity concerns.",
  },
];

export interface VerificationRecord {
  id: string;
  participantId: string;
  stateId: string;

  previousStatus: VerificationStatus;
  decision: VerificationDecision;

  checklist: VerificationChecklist;
  remarks: string;

  reviewedBy: string;
  reviewerName: string;
  reviewedAt: string;
}
