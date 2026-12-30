import { z } from "zod";

import {
  CHAMPIONSHIP_STATUSES,
} from "../types/championship-settings.types";

export const championshipStatusSchema = z.enum(
  CHAMPIONSHIP_STATUSES
);

const championshipNameSchema = z
  .string()
  .trim()
  .min(3, "Enter at least 3 characters.")
  .max(120, "Name cannot exceed 120 characters.");

const timestampSchema = z.iso.datetime({
  offset: true,
});

const nullableTimestampSchema =
  timestampSchema.nullable();

export const championshipEditionSchema = z.object({
  id: z.uuid(),
  year: z.number().int().min(2000).max(2100),
  name: championshipNameSchema,
  status: championshipStatusSchema,
  isCurrent: z.boolean(),
  registrationEnabled: z.boolean(),
  registrationAvailable: z.boolean(),
  registrationOpensAt: nullableTimestampSchema,
  registrationClosesAt: nullableTimestampSchema,
  version: z.number().int().positive(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

export const championshipSettingsSchema = z.object({
  editions: z.array(championshipEditionSchema),
  canManage: z.boolean(),
  serverTime: timestampSchema,
});

export const createChampionshipEditionSchema = z
  .object({
    year: z.number().int().min(2000).max(2100),
    name: championshipNameSchema,
  })
  .strict();

export const updateChampionshipEditionSchema = z
  .object({
    editionId: z.uuid(),
    expectedVersion: z.number().int().positive(),
    name: championshipNameSchema,
    status: championshipStatusSchema,
    registrationEnabled: z.boolean(),
    registrationOpensAt: nullableTimestampSchema,
    registrationClosesAt: nullableTimestampSchema,
    makeCurrent: z.boolean(),
  })
  .strict()
  .superRefine((values, context) => {
    const opens = values.registrationOpensAt;
    const closes = values.registrationClosesAt;

    if (Boolean(opens) !== Boolean(closes)) {
      context.addIssue({
        code: "custom",
        path: ["registrationClosesAt"],
        message:
          "Provide both registration opening and closing dates.",
      });
    }

    if (
      opens &&
      closes &&
      Date.parse(closes) <= Date.parse(opens)
    ) {
      context.addIssue({
        code: "custom",
        path: ["registrationClosesAt"],
        message:
          "Closing date must be after the opening date.",
      });
    }

    if (
      values.status === "REGISTRATION_OPEN" &&
      (!opens || !closes)
    ) {
      context.addIssue({
        code: "custom",
        path: ["registrationOpensAt"],
        message:
          "Registration dates are required before opening registration.",
      });
    }

    if (
      values.registrationEnabled &&
      values.status !== "REGISTRATION_OPEN"
    ) {
      context.addIssue({
        code: "custom",
        path: ["registrationEnabled"],
        message:
          "Registration can only be enabled for an open edition.",
      });
    }

    if (
      values.makeCurrent &&
      values.status === "ARCHIVED"
    ) {
      context.addIssue({
        code: "custom",
        path: ["makeCurrent"],
        message:
          "An archived edition cannot become current.",
      });
    }
  });