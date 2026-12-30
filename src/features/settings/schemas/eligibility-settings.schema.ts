import { z } from "zod";

const ageSchema = z
  .number()
  .int()
  .min(0)
  .max(100);

const dateSchema = z.iso.date();

const championshipStatusSchema = z.enum([
  "DRAFT",
  "REGISTRATION_OPEN",
  "REGISTRATION_CLOSED",
  "COMPLETED",
  "ARCHIVED",
]);

export const editionEligibilitySettingsSchema = z.object({
  editionId: z.uuid(),
  name: z.string().min(1),
  year: z.number().int().min(2000).max(2100),
  status: championshipStatusSchema,
  isCurrent: z.boolean(),

  minimumAge: ageSchema.nullable(),
  maximumAge: ageSchema.nullable(),
  referenceDate: dateSchema.nullable(),

  version: z.number().int().positive(),
});

export const eligibilitySettingsRecordSchema = z.object({
  canManage: z.boolean(),

  editions: z.array(
    editionEligibilitySettingsSchema
  ),
});

export const updateEligibilitySettingsSchema = z
  .object({
    requestId: z.uuid(),
    editionId: z.uuid(),

    expectedVersion: z
      .number()
      .int()
      .positive(),

    minimumAge: ageSchema.nullable(),
    maximumAge: ageSchema.nullable(),
    referenceDate: dateSchema.nullable(),
  })
  .strict()
  .superRefine((value, context) => {
    const disabled =
      value.minimumAge === null &&
      value.maximumAge === null &&
      value.referenceDate === null;

    if (disabled) {
      return;
    }

    if (
      value.minimumAge === null ||
      value.maximumAge === null ||
      value.referenceDate === null
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Minimum age, maximum age and reference date are required.",
        path: ["minimumAge"],
      });

      return;
    }

    if (value.minimumAge > value.maximumAge) {
      context.addIssue({
        code: "custom",
        message:
          "Maximum age cannot be lower than minimum age.",
        path: ["maximumAge"],
      });
    }
  });

export const participantVerificationReadinessSchema =
  z.object({
    participantId: z.uuid(),
    editionId: z.uuid(),

    eligibilityVersion: z
      .number()
      .int()
      .positive(),

    ready: z.boolean(),

    checks: z.object({
      registrationActive: z.boolean(),
      ageEligible: z.boolean(),
      schoolEligible: z.boolean(),
      passportPhoto: z.boolean(),
      signedRegistrationForm: z.boolean(),
      biometrics: z.boolean(),
      sportsRegistration: z.boolean(),
    }),

    biometricBasis: z.enum([
      "HARDWARE",
      "APPROVED_EXEMPTION",
      "INCOMPLETE",
    ]),
  });