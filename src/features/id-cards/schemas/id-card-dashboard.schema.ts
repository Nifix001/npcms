import { z } from "zod";

import {
  ID_CARD_STATUSES,
} from "../constants/id-card.constants";

const countSchema =
  z.number().int().nonnegative();

const dateTimeSchema =
  z.iso.datetime({
    offset: true,
  });

export const idCardDashboardFiltersSchema =
  z.object({
    stateId:
      z.uuid().optional(),

    editionId:
      z.uuid().optional(),

    status:
      z.enum(ID_CARD_STATUSES)
        .optional(),

    search:
      z.string()
        .trim()
        .max(100)
        .optional(),

    page:
      z.number()
        .int()
        .min(1)
        .max(10000)
        .default(1),

    pageSize:
      z.number()
        .int()
        .min(1)
        .max(100)
        .default(20),
  }).strict();

export const idCardDashboardSummarySchema =
  z.object({
    totalCards: countSchema,

    activeCards: countSchema,

    revokedCards: countSchema,

    supersededCards: countSchema,

    expiredCards: countSchema,
  }).strict().refine(
    (value) =>
      value.totalCards ===
      value.activeCards +
      value.revokedCards +
      value.supersededCards +
      value.expiredCards,

    {
      message:
        "Invalid card summary totals.",
    }
  );

export const idCardDashboardRecordSchema =
  z.object({
    cardId: z.uuid(),

    cardNumber:
      z.string().min(5).max(80),

    participantId: z.uuid(),

    registrationId:
      z.string().min(1),

    participantName:
      z.string().min(1),

    stateId: z.uuid(),

    stateName:
      z.string().min(1),

    schoolName:
      z.string().min(1),

    editionId: z.uuid(),

    editionName:
      z.string().min(1),

    version:
      z.number().int().positive(),

    status:
      z.enum(ID_CARD_STATUSES),

    issuedAt:
      dateTimeSchema,

    expiresAt:
      dateTimeSchema,

    invalidatedAt:
      dateTimeSchema.nullable(),

    invalidationReason:
      z.string().max(500).nullable(),
  }).strict();

export const idCardDashboardResultSchema =
  z.object({
    summary:
      idCardDashboardSummarySchema,

    cards:
      z.array(
        idCardDashboardRecordSchema
      ).max(100),

    total:
      countSchema,

    page:
      z.number().int().min(1),

    pageSize:
      z.number().int().min(1).max(100),
  }).strict().superRefine(
    (value, context) => {
      if (
        value.cards.length >
        value.pageSize ||

        value.cards.length >
        value.total ||

        value.total >
        value.summary.totalCards
      ) {
        context.addIssue({
          code: "custom",

          message:
            "Invalid dashboard pagination.",
        });
      }
    }
  );

export const idCardDashboardOptionsSchema =
  z.object({
    states: z.array(
      z.object({
        id: z.uuid(),

        name:
          z.string().min(1),
      }).strict()
    ),

    editions: z.array(
      z.object({
        id: z.uuid(),

        name:
          z.string().min(1),

        year:
          z.number().int(),
      }).strict()
    ),
  }).strict();