import { z } from "zod";

import {
  IMPORT_TEMPLATE_VERSION,
  IMPORT_PARSER_LIMITS,
  PARTICIPANT_REFERENCE_PATTERN,
  SPORT_CODE_PATTERN,
  EVENT_CODE_PATTERN,
  ISO_DATE_PATTERN,
} from "../constants/import-parser.constants";

export const importParsingContextSchema =
  z.object({
    stateId: z.string().uuid(),

    stateCode: z
      .string()
      .trim()
      .min(1)
      .max(20),

    editionId: z.string().uuid(),

    editionYear: z
      .number()
      .int()
      .min(1900)
      .max(9999),
  }).strict();

export const importWorkbookMetadataSchema =
  z.object({
    templateVersion: z.literal(
      IMPORT_TEMPLATE_VERSION
    ),

    stateId: z.string().uuid(),

    stateCode: z
      .string()
      .trim()
      .min(1)
      .max(20),

    editionId: z.string().uuid(),

    editionYear: z
      .number()
      .int()
      .min(1900)
      .max(9999),

    generatedAt: z
      .string()
      .datetime({ offset: true })
      .nullable(),
  }).strict();

export const participantReferenceSchema =
  z.string()
    .trim()
    .min(1)
    .max(
      IMPORT_PARSER_LIMITS
        .MAX_PARTICIPANT_REFERENCE_LENGTH
    )
    .regex(
      PARTICIPANT_REFERENCE_PATTERN,
      "Use letters, numbers, underscores or hyphens."
    );

export const importSchoolCodeSchema =
  z.string()
    .trim()
    .min(1)
    .max(100);

export const importSportCodeSchema =
  z.string()
    .trim()
    .toUpperCase()
    .regex(
      SPORT_CODE_PATTERN,
      "Invalid sport code."
    );

export const importEventCodeSchema =
  z.string()
    .trim()
    .toUpperCase()
    .regex(
      EVENT_CODE_PATTERN,
      "Invalid event code."
    )
    .nullable();

export const importAttributeKeySchema =
  z.string()
    .regex(
      /^[a-z][a-z0-9_]{0,39}$/,
      "Invalid registration attribute key."
    );

export const importAttributeValueSchema =
  z.union([
    z.string().max(
      IMPORT_PARSER_LIMITS
        .MAX_CELL_TEXT_LENGTH
    ),

    z.number().finite(),

    z.boolean(),

    z.null(),
  ]);

export const importAttributesSchema =
  z.record(
    importAttributeKeySchema,
    importAttributeValueSchema
  );

export const importDateSchema =
  z.string()
    .regex(
      ISO_DATE_PATTERN,
      "Use YYYY-MM-DD date format."
    )
    .refine((value) => {
      const date = new Date(
        `${value}T00:00:00.000Z`
      );

      if (
        Number.isNaN(date.getTime())
      ) {
        return false;
      }

      return (
        date.toISOString().slice(0, 10) ===
        value
      );
    }, "Invalid calendar date.");

export const importSourceLocationSchema =
  z.object({
    worksheet: z.string().min(1).max(100),

    rowNumber: z
      .number()
      .int()
      .positive(),

    column: z
      .string()
      .max(200)
      .optional(),
  });

export const parsedSportEntrySchema =
  z.object({
    source: importSourceLocationSchema,

    participantRef:
      participantReferenceSchema,

    sportCode: importSportCodeSchema,

    eventCode: importEventCodeSchema,

    attributes: importAttributesSchema,
  });

export type ImportParsingContextValues =
  z.infer<
    typeof importParsingContextSchema
  >;

export type ImportWorkbookMetadataValues =
  z.infer<
    typeof importWorkbookMetadataSchema
  >;