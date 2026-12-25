import { z } from "zod";

import {
  ID_CARD_STATUSES,
  ID_CARD_LIMITS,
} from "../constants/id-card.constants";

export const idCardStatusSchema =
  z.enum(ID_CARD_STATUSES);

export const idCardIdSchema =
  z.object({
    cardId: z.uuid(),
  }).strict();

export const idCardParticipantSchema =
  z.object({
    participantId: z.uuid(),
  }).strict();

export const idCardListFiltersSchema =
  z.object({
    editionId:
      z.uuid().optional(),

    stateId:
      z.uuid().optional(),

    participantId:
      z.uuid().optional(),

    status:
      idCardStatusSchema.optional(),

    search:
      z.string()
        .trim()
        .min(1)
        .max(ID_CARD_LIMITS.MAX_SEARCH_LENGTH)
        .regex(
          /^[A-Za-z0-9 -]+$/,
          "Search using a valid card number."
        )
        .optional(),

    page:
      z.number()
        .int()
        .min(1)
        .max(ID_CARD_LIMITS.MAX_PAGE)
        .default(1),

    pageSize:
      z.number()
        .int()
        .min(1)
        .max(ID_CARD_LIMITS.MAX_PAGE_SIZE)
        .default(ID_CARD_LIMITS.DEFAULT_PAGE_SIZE),
  }).strict();

export const idCardRevocationSchema =
  z.object({
    cardId:
      z.uuid(),

    reason:
      z.string()
        .trim()
        .min(1, "A revocation reason is required.")
        .max(ID_CARD_LIMITS.MAX_REASON_LENGTH),
  }).strict();

export const idCardReissueSchema =
  z.object({
    cardId:
      z.uuid(),

    reason:
      z.string()
        .trim()
        .min(1, "A reissuance reason is required.")
        .max(ID_CARD_LIMITS.MAX_REASON_LENGTH),

    requestId:
      z.uuid(),
  }).strict();

export const idCardIssuanceSchema =
  z.object({
    participantId:
      z.uuid(),

    requestId:
      z.uuid(),
  }).strict();

export type IdCardListFiltersInput =
  z.input<typeof idCardListFiltersSchema>;

export type ValidatedIdCardListFilters =
  z.output<typeof idCardListFiltersSchema>;

export type IdCardIssuanceInput =
  z.infer<typeof idCardIssuanceSchema>;

export type IdCardRevocationInput =
  z.infer<typeof idCardRevocationSchema>;

export type IdCardReissueInput =
  z.infer<typeof idCardReissueSchema>;