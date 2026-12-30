import { z } from "zod";

import {
  SETTINGS_HISTORY_CATEGORIES,
} from "../types/settings-history.types";

export const settingsHistoryCategorySchema =
  z.enum(SETTINGS_HISTORY_CATEGORIES);

export const settingsHistoryFilterCategorySchema =
  z.enum([
    "ALL",
    ...SETTINGS_HISTORY_CATEGORIES,
  ]);

export const settingsHistoryPageSizeSchema =
  z.union([
    z.literal(10),
    z.literal(20),
    z.literal(50),
    z.literal(100),
  ]);

export const settingsHistoryFiltersSchema = z
  .object({
    category:
      settingsHistoryFilterCategorySchema,

    page: z
      .number()
      .int()
      .min(1)
      .max(10000),

    pageSize:
      settingsHistoryPageSizeSchema,
  })
  .strict();

const settingsHistoryValueSchema =
  z.record(
    z.string(),
    z.unknown()
  );

export const settingsHistoryRecordSchema = z
  .object({
    id: z.uuid(),

    category:
      settingsHistoryCategorySchema,

    action: z
      .string()
      .min(1)
      .max(100),

    actorId: z.uuid().nullable(),

    editionId: z.uuid().nullable(),

    previousVersion: z
      .number()
      .int()
      .nonnegative()
      .nullable(),

    newVersion: z
      .number()
      .int()
      .positive()
      .nullable(),

    previousValue:
      settingsHistoryValueSchema.nullable(),

    newValue:
      settingsHistoryValueSchema.nullable(),

    changedFields: z
      .array(z.string())
      .max(50),

    changedAt: z.iso.datetime({
      offset: true,
    }),

    source: z.enum([
      "FULL_HISTORY",
      "AUDIT_EVENT",
    ]),
  })
  .strict();

export const settingsHistoryResponseSchema = z
  .object({
    canViewGlobalHistory: z.boolean(),

    page: z
      .number()
      .int()
      .positive(),

    pageSize:
      settingsHistoryPageSizeSchema,

    total: z
      .number()
      .int()
      .nonnegative(),

    records: z
      .array(settingsHistoryRecordSchema)
      .max(100),
  })
  .strict();