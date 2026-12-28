import { z } from "zod";

import {
  ID_CARD_STATUSES,
  ID_CARD_EVENT_TYPES,
} from "../constants/id-card.constants";

import {
  ID_CARD_LIFECYCLE_LIMITS,
} from "../constants/id-card-lifecycle.constants";

const dateTimeSchema = z.iso.datetime({
  offset: true,
});

const reasonSchema = z
  .string()
  .trim()
  .min(1)
  .max(
    ID_CARD_LIFECYCLE_LIMITS
      .MAX_REASON_LENGTH
  );

export const idCardReissuanceRequestSchema =
  z.object({
    cardId: z.uuid(),

    requestId: z.uuid(),

    reason: reasonSchema,
  }).strict();

export const idCardReissuanceResultSchema =
  z.object({
    cardId: z.uuid(),

    cardNumber: z
      .string()
      .min(5)
      .max(80),

    participantId: z.uuid(),

    previousCardId: z.uuid(),

    version: z
      .number()
      .int()
      .min(2),

    status: z.literal("ACTIVE"),

    issuedAt: dateTimeSchema,

    expiresAt: dateTimeSchema,

    reused: z.boolean(),
  }).strict().superRefine(
    (value, context) => {
      if (
        value.cardId ===
        value.previousCardId
      ) {
        context.addIssue({
          code: "custom",

          path: ["cardId"],

          message:
            "Replacement card must have a new identifier.",
        });
      }

      if (
        Date.parse(value.expiresAt) <=
        Date.parse(value.issuedAt)
      ) {
        context.addIssue({
          code: "custom",

          path: ["expiresAt"],

          message:
            "Invalid card validity period.",
        });
      }
    }
  );

export const idCardLifecycleRequestSchema =
  z.object({
    participantId: z.uuid(),
  }).strict();

export const idCardLifecycleEventSchema =
  z.object({
    eventId: z.uuid(),

    eventType: z.enum(
      ID_CARD_EVENT_TYPES
    ),

    performedBy:
      z.uuid().nullable(),

    reason:
      z.string().max(500).nullable(),

    createdAt: dateTimeSchema,
  }).strict();

export const idCardLifecycleCardSchema =
  z.object({
    cardId: z.uuid(),

    cardNumber:
      z.string().min(5).max(80),

    version:
      z.number().int().min(1),

    status:
      z.enum(ID_CARD_STATUSES),

    issuedAt:
      dateTimeSchema,

    expiresAt:
      dateTimeSchema,

    issuedBy:
      z.uuid(),

    invalidatedAt:
      dateTimeSchema.nullable(),

    invalidatedBy:
      z.uuid().nullable(),

    invalidationReason:
      z.string().max(500).nullable(),

    previousCardId:
      z.uuid().nullable(),

    replacementReason:
      z.string().max(500).nullable(),

    events: z
      .array(
        idCardLifecycleEventSchema
      )
      .max(
        ID_CARD_LIFECYCLE_LIMITS
          .MAX_EVENTS_PER_CARD
      ),
  }).strict();

export const participantIdCardLifecycleSchema =
  z.object({
    participantId: z.uuid(),

    stateId: z.uuid(),

    editionId: z.uuid(),

    totalCards: z
      .number()
      .int()
      .nonnegative(),

    cards: z
      .array(
        idCardLifecycleCardSchema
      )
      .max(
        ID_CARD_LIFECYCLE_LIMITS
          .MAX_HISTORY_CARDS
      ),
  }).strict().superRefine(
    (value, context) => {
      if (
        value.cards.length >
        value.totalCards
      ) {
        context.addIssue({
          code: "custom",

          path: ["totalCards"],

          message:
            "Invalid card history count.",
        });
      }

      const activeCards =
        value.cards.filter(
          (card) =>
            card.status === "ACTIVE"
        );

      if (activeCards.length > 1) {
        context.addIssue({
          code: "custom",

          path: ["cards"],

          message:
            "Multiple active cards detected.",
        });
      }

      const versions =
        value.cards.map(
          (card) => card.version
        );

      if (
        new Set(versions).size !==
        versions.length
      ) {
        context.addIssue({
          code: "custom",

          path: ["cards"],

          message:
            "Duplicate card versions detected.",
        });
      }
    }
  );