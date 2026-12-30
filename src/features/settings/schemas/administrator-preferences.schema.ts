import { z } from "zod";

import {
  ADMINISTRATOR_THEMES,
} from "../types/administrator-preferences.types";

export const administratorThemeSchema =
  z.enum(ADMINISTRATOR_THEMES);

export const administratorPageSizeSchema =
  z.union([
    z.literal(10),
    z.literal(20),
    z.literal(50),
    z.literal(100),
  ]);

export const administratorPreferencesSchema = z
  .object({
    theme: administratorThemeSchema,

    sidebarCollapsed: z.boolean(),

    tablePageSize:
      administratorPageSizeSchema,
  })
  .strict();

export const administratorPreferencesRecordSchema =
  administratorPreferencesSchema
    .extend({
      userId: z.uuid(),

      version: z.number().int().positive(),

      updatedAt: z
        .iso.datetime({
          offset: true,
        })
        .nullable(),
    })
    .strict();

export const updateAdministratorPreferencesSchema =
  administratorPreferencesSchema
    .extend({
      requestId: z.uuid(),

      expectedVersion: z
        .number()
        .int()
        .positive(),
    })
    .strict();