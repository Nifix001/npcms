import { z } from "zod";

import {
  BULK_ID_CARD_FORMATS,
  BULK_ID_CARD_LIMITS,
} from "../constants/bulk-id-card.constants";

export const bulkIdCardFormatSchema =
  z.enum(BULK_ID_CARD_FORMATS);

export const bulkIdCardCandidateFiltersSchema =
  z.object({
    stateId: z.uuid().optional(),

    schoolId: z.uuid().optional(),

    editionId: z.uuid().optional(),

    search: z
      .string()
      .trim()
      .max(100)
      .regex(/^[\p{L}\p{M}\p{N} '\-]*$/u)
      .optional(),

    page: z
      .number()
      .int()
      .min(1)
      .max(10000)
      .default(1),

    pageSize: z
      .number()
      .int()
      .min(1)
      .max(
        BULK_ID_CARD_LIMITS.MAX_PAGE_SIZE
      )
      .default(
        BULK_ID_CARD_LIMITS.DEFAULT_PAGE_SIZE
      ),
  }).strict();

export const bulkIdCardPrintRequestSchema =
  z.object({
    cardIds: z
      .array(z.uuid())
      .min(1)
      .max(
        BULK_ID_CARD_LIMITS.MAX_CARDS_PER_PDF
      )
      .refine(
        (ids) =>
          new Set(ids).size === ids.length,
        "Duplicate card IDs are not allowed."
      ),

    format: bulkIdCardFormatSchema,
  }).strict();

export const bulkIdCardSelectionSchema =
  z.array(z.uuid())
    .min(1)
    .max(
      BULK_ID_CARD_LIMITS.MAX_SELECTION
    )
    .refine(
      (ids) =>
        new Set(ids).size === ids.length,
      "Duplicate participants are not allowed."
    );