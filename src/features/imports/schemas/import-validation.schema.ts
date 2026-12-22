
import { z } from "zod";
import { PARTICIPANT_REFERENCE_PATTERN } from "../constants/import-parser.constants";

import {
  IMPORT_VALIDATION_LIMITS as LIMITS,
} from "../constants/import-validation.constants";

const boundedText = z
  .string()
  .trim()
  .max(LIMITS.MAX_TEXT_LENGTH);

const nullableText = boundedText.nullable();

const referenceSchema = z
  .string()
  .trim()
  .min(1)
  .max(LIMITS.MAX_REFERENCE_LENGTH)
  .regex(PARTICIPANT_REFERENCE_PATTERN)
  .transform((value) => value.toUpperCase());

const sourceSchema = z
  .object({
    worksheet: z
      .string()
      .trim()
      .min(1)
      .max(100),

    rowNumber: z
      .number()
      .int()
      .min(2)
      .max(1048576),

    column: z
      .string()
      .max(100)
      .optional(),
  })
  .strict();

const attributeKeySchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]{0,39}$/)
  .refine(
    (value) =>
      ![
        "__proto__",
        "constructor",
        "prototype",
      ].includes(value),
    "Unsupported attribute key."
  );

const attributeValueSchema = z.union([
  z
    .string()
    .max(LIMITS.MAX_ATTRIBUTE_VALUE_LENGTH),

  z.number().finite(),

  z.boolean(),

  z.null(),
]);

const attributesSchema = z
  .record(
    attributeKeySchema,
    attributeValueSchema
  )
  .refine(
    (value) =>
      Object.keys(value).length <=
      LIMITS.MAX_ATTRIBUTES_PER_ENTRY,
    "Too many sporting attributes."
  );

export const importValidationPersonalSchema = z
  .object({
    surname: boundedText,

    firstName: boundedText,

    otherNames: nullableText,

    nickname: nullableText,

    dateOfBirth: z.string().max(30),

    gender: z.string().max(20),

    nationality: boundedText,

    placeOfBirth: boundedText,

    nin: z.string().max(30).nullable(),

    email: z.string().max(254).nullable(),

    phone: z.string().max(30).nullable(),

    admissionNumber: boundedText,

    yearAdmitted: z
      .number()
      .int()
      .nullable(),

    hobbies: z
      .string()
      .max(LIMITS.MAX_HOBBIES_LENGTH)
      .nullable(),
  })
  .strict();

export const importValidationMeasurementsSchema = z
  .object({
    height: z
      .number()
      .finite()
      .nullable(),

    weight: z
      .number()
      .finite()
      .nullable(),

    shoeSize: z
      .string()
      .max(30)
      .nullable(),

    shirtSize: z
      .string()
      .max(20)
      .nullable(),
  })
  .strict();

export const importValidationSportEntrySchema = z
  .object({
    source: sourceSchema,

    participantRef: referenceSchema,

    sportCode: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .transform((value) =>
        value.toUpperCase()
      ),

    eventCode: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .transform((value) =>
        value.toUpperCase()
      )
      .nullable(),

    attributes: attributesSchema,
  })
  .strict();

export const importValidationParticipantSchema = z
  .object({
    source: sourceSchema,

    participantRef: referenceSchema,

    schoolCode: z
      .string()
      .trim()
      .min(1)
      .max(100),

    personal:
      importValidationPersonalSchema,

    measurements:
      importValidationMeasurementsSchema,

    passportFilename: z
      .string()
      .max(255)
      .nullable(),

    passportMatchingKey: z
      .string()
      .max(255)
      .nullable(),

    sports: z
      .array(
        importValidationSportEntrySchema
      )
      .min(1)
      .max(
        LIMITS.MAX_SPORTS_PER_PARTICIPANT
      ),
  })
  .strict()
  .superRefine((participant, context) => {
    participant.sports.forEach(
      (entry, index) => {
        if (
          entry.participantRef !==
          participant.participantRef
        ) {
          context.addIssue({
            code: "custom",

            path: [
              "sports",
              index,
              "participantRef",
            ],

            message:
              "Sport entry participant reference does not match its parent record.",
          });
        }
      }
    );
  });

export const importValidationRequestSchema = z
  .object({
    stateId: z.string().uuid(),

    editionId: z.string().uuid(),

    participants: z
      .array(
        importValidationParticipantSchema
      )
      .min(1)
      .max(LIMITS.MAX_PARTICIPANTS),
  })
  .strict()
  .superRefine((request, context) => {
    // Each participant has one unique source row. Persisted rows use
    // (job_id, row_number), not the client-supplied worksheet label.
    const seenRows = new Set<number>();
    for (const [index, participant] of request.participants.entries()) {
      if (seenRows.has(participant.source.rowNumber)) {
        context.addIssue({
          code: "custom",
          path: ["participants", index, "source", "rowNumber"],
          message: "Participant source row numbers must be unique.",
        });
      }
      seenRows.add(participant.source.rowNumber);
    }

    const totalSportEntries =
      request.participants.reduce(
        (total, participant) =>
          total + participant.sports.length,
        0
      );

    if (
      totalSportEntries >
      LIMITS.MAX_SPORT_ENTRIES
    ) {
      context.addIssue({
        code: "custom",

        path: ["participants"],

        message:
          "The request exceeds the maximum number of sporting entries.",
      });
    }
  });

export const importValidationContextSchema = z
  .object({
    stateId: z.string().uuid(),

    editionId: z.string().uuid(),
  })
  .strict();

export type ImportValidationRequest =
  z.infer<
    typeof importValidationRequestSchema
  >;

export type ImportValidationParticipantInput =
  z.infer<
    typeof importValidationParticipantSchema
  >;

export type ImportValidationSportEntryInput =
  z.infer<
    typeof importValidationSportEntrySchema
  >;
