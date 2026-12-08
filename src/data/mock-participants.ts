
import { NIGERIAN_STATES } from "@/constants/states";

import {
  participantDefaults,
} from "@/features/participants/schemas/participant.schema";

import type {
  Participant,
} from "@/features/participants/types/participant.types";

const firstNames = [
  "Samuel",
  "David",
  "Joseph",
  "Emmanuel",
  "Daniel",
  "Michael",
  "Joshua",
  "Isaac",
];

const surnames = [
  "Adebayo",
  "Okafor",
  "Ibrahim",
  "Adeyemi",
  "Eze",
  "Balogun",
  "Musa",
  "Afolabi",
];

const schools = [
  "Government College",
  "Community High School",
  "Unity Secondary School",
  "Model Secondary School",
];

export const mockParticipants: Participant[] =
  NIGERIAN_STATES.flatMap((state, stateIndex) =>
    Array.from({ length: 12 }, (_, index): Participant => {
      const hasDocuments = index % 3 === 0;

      return {
        ...participantDefaults,

        id: `${state.code}-participant-${index + 1}`,

        registrationId:
          `NPC-2027-${state.code}-${String(index + 1).padStart(6, "0")}`,

        edition: 2027,

        surname:
          surnames[(stateIndex + index) % surnames.length],

        firstName:
          firstNames[index % firstNames.length],

        dateOfBirth: "2011-05-15",
        placeOfBirth: state.name,
        nationality: "Nigerian",

        stateId: state.code,

        schoolName: schools[index % schools.length],

        schoolId:
          `${state.code}-school-${(index % schools.length) + 1}`,

        schoolAddress: `Demo school, ${state.name}`,

        admissionNumber:
          `DEMO-${state.code}-${index + 1}`,

        yearAdmitted: "2023",

        hobbies: "Football and reading",
        height: String(145 + index),
        weight: String(40 + index),
        shoeSize: "40",
        shirtSize: "M",
        // position: "MIDFIELDER",
        // jerseyNumber: String(index + 1),
        sportEntries: [],

        passportPhoto: hasDocuments
          ? "demo-passport.jpg"
          : "",

        signedForm: hasDocuments
          ? "demo-signed-form.pdf"
          : "",

        // Phase 2B.3 biometric status
        biometricStatus: "NOT_ENROLLED",

        // Verification defaults
        verificationStatus: "PENDING",
        verificationRemarks: "",

        // Legacy biometric structure
        // Retained for compatibility with older components
        biometrics: {
          leftThumb: false,
          rightThumb: false,
          exemptionReason: "",
          exemptionEvidence: "",
          exemptionApproved: false,
        },

        createdAt: "2026-12-01T10:00:00Z",
        updatedAt: "2026-12-01T10:00:00Z",
        createdBy: "Demo Administrator",

        verifiedAt: null,
        verifiedBy: null,

        deletedAt: null,
      };
    })
  );
